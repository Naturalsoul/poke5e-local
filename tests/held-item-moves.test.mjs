import assert from "node:assert/strict";
import test from "node:test";
import { installFoundryUtils } from "./helpers/foundry-mocks.mjs";

installFoundryUtils();
const MODULE_ID = "poke5e-local";
const chat = [];
const posted = [];
globalThis.game = { settings: { get: () => "es" }, user: { id: "me", isGM: true } };
globalThis.ui = { notifications: { warn: () => {} } };
globalThis.requestAnimationFrame = callback => setTimeout(callback, 0);
globalThis.ChatMessage = {
  implementation: { getSpeaker: () => ({}), create: async data => chat.push(data) },
};
globalThis.CONFIG = {
  Dice: {
    DamageRoll: class {
      constructor(formula, _data, options) {
        Object.assign(this, { formula, options });
      }
      async evaluate() {
        return this;
      }
      async toMessage(data) {
        posted.push({ formula: this.formula, type: this.options.type, ...data });
      }
    },
  },
};
const moves = await import("../scripts/moves/held-item-moves.mjs");
const { getPokemonHeldItem } = await import("../scripts/items/pokemon-held-item-service.mjs");

let ids = 0;
const pokemon = (name, { held = null, types = ["normal"], abilities = [] } = {}) => {
  const flags = { kind: "pokemon", types, level: 5 };
  const items = new Map();
  const actor = {
    name,
    uuid: `Actor.${name}`,
    type: "npc",
    documentName: "Actor",
    isOwner: true,
    system: { attributes: { prof: 3 } },
    items: Object.assign(items, {
      filter: predicate => [...items.values()].filter(predicate),
      [Symbol.iterator]: () => items.values(),
    }),
    getFlag: (_m, key) => flags[key],
    setFlag: async (_m, key, value) => {
      flags[key] = value;
    },
    unsetFlag: async (_m, key) => {
      delete flags[key];
    },
    createEmbeddedDocuments: async (_type, data) => data.map(source => addItem(actor, source)),
  };
  if (held) {
    flags.heldItemId = addItem(actor, { name: held, system: { price: { value: 4400 } } }).id;
  }
  flags.abilities = abilities;
  return actor;
};
function addItem(actor, source) {
  const id = `i${++ids}`;
  const flags = { ...source.flags?.[MODULE_ID], kind: "catalog-item", itemType: "held-item" };
  const item = {
    ...source,
    id,
    documentName: "Item",
    parent: actor,
    getFlag: (_m, key) => flags[key],
    toObject: () => ({
      name: source.name,
      system: source.system,
      flags: { [MODULE_ID]: { ...flags } },
    }),
    delete: async () => actor.items.delete(id),
  };
  actor.items.set(id, item);
  return item;
}
const heldName = actor => getPokemonHeldItem(actor)?.name ?? null;

test("Trick swaps the user's and the target's held items", async () => {
  const user = pokemon("abra", { held: "Choice Scarf" });
  const target = pokemon("snorlax", { held: "Leftovers" });
  assert.equal(await moves.moveHeldItems("trick", user, target), true);
  assert.equal(heldName(user), "Leftovers");
  assert.equal(heldName(target), "Choice Scarf");
});

test("Switcheroo needs the target to hold something; Bestow needs it to hold nothing", async () => {
  const user = pokemon("lopunny", { held: "Flame Orb" });
  const empty = pokemon("ditto");
  assert.equal(await moves.moveHeldItems("switcheroo", user, empty), false);
  assert.equal(await moves.moveHeldItems("bestow", user, empty), true);
  assert.equal(heldName(user), null);
  assert.equal(heldName(empty), "Flame Orb");
});

test("Fling throws the held item for its price / 100 as dark, plus STAB for a Dark user", async () => {
  const user = pokemon("sneasel", { held: "Leftovers", types: ["dark", "ice"] });
  const fling = {
    name: "Lanzamiento",
    actor: user,
    isOwner: true,
    getFlag: (_m, key) => ({ kind: "move", sourceId: "fling" })[key],
  };
  await moves.onRollAttack([{ parent: null }], { subject: { item: fling } });
  assert.equal(posted[0].formula, "47");
  assert.equal(posted[0].type, "dark");
  assert.equal(heldName(user), null, "the item is gone");
});
