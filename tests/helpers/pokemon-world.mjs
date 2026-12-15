import { readFile } from "node:fs/promises";

import { deepClone, installFoundryUtils } from "./foundry-mocks.mjs";

const MODULE_ID = "poke5e-local";
const ROOT = new URL("../../", import.meta.url);

let sequence = 0;
const nextId = prefix => `${prefix}${String(++sequence).padStart(6, "0")}`;

const isPlainObject = value => value !== null && typeof value === "object" && !Array.isArray(value);

// Same rule as Document#update: dotted keys expand, objects merge, everything else is replaced.
// A "==" prefix replaces an object instead of merging it.
function mergeUpdate(target, changes) {
  for (const [path, value] of Object.entries(changes)) {
    const keys = path.split(".");
    const key = keys.pop();
    const last = key.replace(/^==/, "");
    let node = target;
    for (const step of keys) {
      node = node[step] ??= {};
    }
    if (key === last && isPlainObject(value) && isPlainObject(node[last])) {
      mergeUpdate(node[last], value);
    } else {
      node[last] = deepClone(value);
    }
  }
}

class MockDocument {
  constructor(documentName, source, parent = null) {
    this.documentName = documentName;
    this.parent = parent;
    this._source = deepClone(source);
    this._source._id ??= nextId(documentName);
    this._source.flags ??= {};
    this._source.sort ??= 0;
  }

  get id() {
    return this._source._id;
  }

  get uuid() {
    const own = `${this.documentName}.${this.id}`;
    return this.parent ? `${this.parent.uuid}.${own}` : own;
  }

  get name() {
    return this._source.name;
  }

  get type() {
    return this._source.type;
  }

  get img() {
    return this._source.img;
  }

  get sort() {
    return this._source.sort;
  }

  get color() {
    return this._source.color;
  }

  get sorting() {
    return this._source.sorting;
  }

  get flags() {
    return this._source.flags;
  }

  get system() {
    return this._source.system;
  }

  get prototypeToken() {
    return this._source.prototypeToken;
  }

  get folder() {
    return game.folders.find(folder => folder.id === this._source.folder) ?? null;
  }

  getFlag(scope, key) {
    return this._source.flags[scope]?.[key];
  }

  async setFlag(scope, key, value) {
    return this.update({ [`flags.${scope}.${key}`]: value });
  }

  async unsetFlag(scope, key) {
    delete this._source.flags[scope]?.[key];
    return this;
  }

  // An embedded document is written through its parent, so the parent records it.
  async update(changes) {
    if (this.parent) {
      await this.parent.updateEmbeddedDocuments(this.documentName, [{ _id: this.id, ...changes }]);
    } else {
      mergeUpdate(this._source, changes);
    }
    return this;
  }

  async delete() {
    await this.parent.deleteEmbeddedDocuments(this.documentName, [this.id]);
    return this;
  }

  toObject() {
    return deepClone(this._source);
  }
}

const COLLECTIONS = { Item: "items", ActiveEffect: "effects" };

export class MockActor extends MockDocument {
  constructor(source) {
    const { items = [], effects = [], ...rest } = deepClone(source);
    super("Actor", rest);
    this.calls = [];
    this.failures = [];
    this._source.items = [];
    this._source.effects = [];
    this.#add("Item", items);
    this.#add("ActiveEffect", effects);
  }

  #documents = { Item: [], ActiveEffect: [] };

  get items() {
    const list = [...this.#documents.Item];
    list.get = id => list.find(item => item.id === id);
    return list;
  }

  get effects() {
    return [...this.#documents.ActiveEffect];
  }

  #add(type, sources) {
    const created = sources.map(source => new MockDocument(type, source, this));
    this.#documents[type].push(...created);
    this._source[COLLECTIONS[type]] = this.#documents[type].map(document => document._source);
    return created;
  }

  // Makes the next write that matches throw, as a rejected database operation would.
  failOnce(matches, message) {
    this.failures.push({ matches, message });
  }

  #record(operation, detail) {
    this.calls.push(operation);
    const index = this.failures.findIndex(failure => failure.matches(operation, detail));
    if (index >= 0) {
      const [{ message }] = this.failures.splice(index, 1);
      throw new Error(message);
    }
  }

  async update(changes) {
    this.#record("update", changes);
    return super.update(changes);
  }

  async createEmbeddedDocuments(type, sources, { keepId = false } = {}) {
    this.#record(`create${type}`, sources);
    return this.#add(
      type,
      sources.map(({ _id, ...source }) => (keepId ? { _id, ...source } : source)),
    );
  }

  async updateEmbeddedDocuments(type, changes) {
    this.#record(`update${type}`, changes);
    return changes.map(({ _id, ...change }) => {
      const document = this.#documents[type].find(candidate => candidate.id === _id);
      mergeUpdate(document._source, change);
      return document;
    });
  }

  async deleteEmbeddedDocuments(type, ids) {
    this.#record(`delete${type}`, ids);
    this.#documents[type] = this.#documents[type].filter(document => !ids.includes(document.id));
    this._source[COLLECTIONS[type]] = this.#documents[type].map(document => document._source);
  }
}

/**
 * Installs the Foundry globals the Pokémon import, evolution and level-up services use,
 * backed by documents in memory and by the module's real data files.
 */
export function installPokemonWorld() {
  installFoundryUtils();
  // Foundry adds it to Math at startup.
  Math.clamp ??= (value, min, max) => Math.min(Math.max(value, min), max);
  const actors = [];
  const folders = [];
  const rolls = [];

  globalThis.CONST = {
    ACTIVE_EFFECT_MODES: { CUSTOM: 0, MULTIPLY: 1, ADD: 2, DOWNGRADE: 3, UPGRADE: 4, OVERRIDE: 5 },
    TOKEN_DISPLAY_MODES: { ALWAYS: 50 },
    TOKEN_DISPOSITIONS: { HOSTILE: -1, NEUTRAL: 0, FRIENDLY: 1 },
  };
  globalThis.canvas = { tokens: { placeables: [] } };
  globalThis.game = {
    actors,
    folders,
    scenes: [],
    user: { id: "gm", isGM: true },
    modules: { get: () => ({ version: "test" }) },
    settings: { get: (_scope, key) => (key === "language" ? "es" : undefined) },
  };
  globalThis.fetch = async path => {
    const file = String(path).split("?")[0].replace(`modules/${MODULE_ID}/`, "");
    const text = await readFile(new URL(file, ROOT), "utf8");
    return { ok: true, status: 200, json: async () => JSON.parse(text) };
  };
  globalThis.fromUuidSync = uuid => actors.find(actor => actor.uuid === uuid) ?? null;
  globalThis.fromUuid = async uuid => globalThis.fromUuidSync(uuid);
  globalThis.Actor = {
    async create(source) {
      const actor = new MockActor(source);
      actors.push(actor);
      return actor;
    },
  };
  globalThis.Folder = {
    async create(source) {
      const folder = new MockDocument("Folder", source);
      folders.push(folder);
      return folder;
    },
  };
  globalThis.Roll = class {
    constructor(formula) {
      this.formula = formula;
    }

    async evaluate() {
      const next = rolls.shift();
      if (next === undefined) {
        throw new Error(`Unexpected roll: ${this.formula}`);
      }
      this.total = next;
      return this;
    }
  };

  return { actors, folders, rolls };
}

const flagsOf = flags => ({ [MODULE_ID]: flags });

export function createTrainer({ level = 20, items = [] } = {}) {
  return Actor.create({
    name: "Trainer",
    type: "character",
    img: "icons/svg/mystery-man.svg",
    prototypeToken: { actorLink: true },
    items,
    flags: flagsOf({ kind: "trainer", trainerLevel: level }),
  });
}

export const evolutionItem = (sourceId, quantity = 1) => ({
  name: sourceId,
  type: "consumable",
  system: { quantity },
  flags: flagsOf({ kind: "catalog-item", itemType: "evolution", sourceId }),
});

// Everything a player would notice; ids are left out because a rebuild gives Struggle a new one.
export function visibleState(pokemon) {
  const { items, effects, ...actor } = pokemon.toObject();
  const withoutId = ({ _id, ...document }) => document;
  const byName = (left, right) => left.name.localeCompare(right.name);
  return {
    ...actor,
    items: pokemon.items.map(item => withoutId(item.toObject())).sort(byName),
    effects: pokemon.effects.map(effect => withoutId(effect.toObject())).sort(byName),
  };
}

// A trainer's Pokémon with 40 HP and the XP for its next level. Imports wait for the globals.
export async function ownedPokemon(id, level, { trainer = null, abilityId = null, hp = {} } = {}) {
  const { importPokemon } = await import("../../scripts/import/pokemon-import-service.mjs");
  const { buildAbilityItem } = await import("../../scripts/import/builder.mjs");
  const { repository } = await import("../../scripts/import/pokemon-repository.mjs");
  const { getPokemonExperienceThreshold } =
    await import("../../scripts/pokemon/pokemon-experience-service.mjs");

  const { actor } = await importPokemon(id, { level, createNewInstance: true });
  const owner = trainer ?? (await createTrainer());
  await actor.update({
    "prototypeToken.actorLink": true,
    "system.attributes.hp": { value: 40, max: 40, temp: 0, ...hp },
    [`flags.${MODULE_ID}`]: {
      trainerOwnerUuid: owner.uuid,
      activeAbilityId: abilityId,
      pokemonProgression: {
        experience: { version: 1, total: getPokemonExperienceThreshold(Math.min(20, level + 1)) },
      },
    },
  });
  if (abilityId) {
    await actor.createEmbeddedDocuments("Item", [
      buildAbilityItem(repository.getAbility(abilityId), "es"),
    ]);
  }
  actor.calls = [];
  return actor;
}
