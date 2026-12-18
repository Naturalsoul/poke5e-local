import assert from "node:assert/strict";
import test from "node:test";
import { installFoundryUtils } from "./helpers/foundry-mocks.mjs";

installFoundryUtils();
globalThis.CONST = { ACTIVE_EFFECT_MODES: { ADD: 2, MULTIPLY: 1, OVERRIDE: 5 } };
const MODULE_ID = "poke5e-local";
const chat = [];
const posted = [];
let d20 = 20;
globalThis.game = { settings: { get: () => "es" }, user: { id: "me", isGM: true }, users: {} };
globalThis.requestAnimationFrame = callback => setTimeout(callback, 0);
globalThis.Hooks = { on: () => 0, off: () => {} };
globalThis.ChatMessage = {
  implementation: { getSpeaker: () => ({}), create: async data => chat.push(data) },
};
globalThis.Roll = class {
  async evaluate() {
    this.total = d20;
    return this;
  }
  async toMessage() {
    return { id: null, getFlag: () => null };
  }
};
globalThis.CONFIG = {
  Dice: {
    DamageRoll: class {
      constructor(formula) {
        this.formula = formula;
      }
      async evaluate() {
        return this;
      }
      async toMessage(data) {
        posted.push({ formula: this.formula, ...data });
      }
    },
  },
};
const actors = {};
globalThis.fromUuidSync = uuid => actors[uuid];
const knockout = await import("../scripts/moves/knockout-moves.mjs");
const guardSplit = await import("../scripts/moves/guard-split-move.mjs");

const pokemon = (uuid, { level = 5, hp = 30, types = ["normal"], ac = 12 } = {}) => {
  const flags = { level, types };
  const effects = [];
  const actor = {
    uuid,
    name: uuid,
    documentName: "Actor",
    isOwner: true,
    effects,
    system: {
      attributes: { hp: { value: hp, temp: 0 }, ac: { value: ac } },
      abilities: { str: { mod: 3 }, dex: { mod: 1 } },
    },
    getFlag: (_m, key) => flags[key],
    createEmbeddedDocuments: async (_type, data) => {
      data.forEach((each, index) =>
        effects.push({
          ...each,
          id: `e${effects.length + index}`,
          getFlag: (_m, key) => each.flags?.[MODULE_ID]?.[key],
        }),
      );
    },
    deleteEmbeddedDocuments: async (_type, ids) => {
      for (const id of ids) {
        effects.splice(
          effects.findIndex(each => each.id === id),
          1,
        );
      }
    },
  };
  actors[uuid] = actor;
  return actor;
};
const move = (id, actor) => ({
  name: id,
  actor,
  documentName: "Item",
  getFlag: (_m, key) =>
    ({ kind: "move", sourceId: id, moveDefinition: { powerAbilities: ["str"], range: "melee" } })[
      key
    ],
});
const usage = (item, targets) => ({
  type: "usage",
  author: { id: "me" },
  getAssociatedItem: () => item,
  getFlag: (_scope, key) => (key === "targets" ? targets.map(uuid => ({ uuid })) : undefined),
});

test("Horn Drill on a 20 posts the target's HP; a target 10 levels above is named instead", async () => {
  const rhyhorn = pokemon("rhyhorn", { level: 5 });
  pokemon("rattata", { level: 3, hp: 17 });
  pokemon("mewtwo", { level: 15 });
  await knockout.onCreateUsageMessage(usage(move("horn-drill", rhyhorn), ["rattata", "mewtwo"]));
  assert.equal(posted.length, 1);
  assert.equal(posted[0].formula, "17");
  assert.match(chat.at(-1).content, /mewtwo.*10 niveles/);

  d20 = 12;
  await knockout.onCreateUsageMessage(usage(move("guillotine", rhyhorn), ["rattata"]));
  assert.equal(posted.length, 1, "anything but a 20 does nothing");
  d20 = 20;
});

test("Fissure can't knock out a Flying target", () => {
  const dugtrio = pokemon("dugtrio");
  const pidgey = pokemon("pidgey", { types: ["normal", "flying"] });
  assert.match(knockout.knockoutBlocked("fissure", dugtrio, pidgey), /Volador/);
  assert.equal(knockout.knockoutBlocked("horn-drill", dugtrio, pidgey), null);
});

test("Fell Stinger adds its Move modifier again after a faint, until the end of the next turn", async () => {
  const beedrill = pokemon("beedrill");
  const hit = () => ({
    originatingMessage: { getAssociatedItem: () => move("fell-stinger", beedrill) },
  });
  await knockout.onApplyDamage(pokemon("alive", { hp: 4 }), 6, hit());
  assert.equal(beedrill.effects.length, 0, "no faint, no bonus");
  await knockout.onApplyDamage(pokemon("fainted", { hp: 0 }), 6, hit());
  const [effect] = beedrill.effects;
  assert.equal(effect.changes.length, 8);
  assert.ok(effect.changes.every(change => change.value === "3"));
  assert.equal(effect.flags[MODULE_ID].expireAtEndOfNextTurn, true);
});

test("Guard Split gives its user the averaged AC and takes it back with the marker", async () => {
  const shuckle = pokemon("shuckle", { ac: 21 });
  const target = pokemon("snorlax", { ac: 12 });
  const marker = {
    uuid: "marker",
    name: "Isoguardia",
    parent: target,
    getFlag: (_m, key) =>
      ({ kind: "pokemon-modifier", sourceMove: "guard-split", sourceActorUuid: "shuckle" })[key],
  };
  await guardSplit.onCreateEffect(marker);
  assert.equal(shuckle.effects[0].changes[0].value, "-5");
  await guardSplit.onDeleteEffect(marker);
  assert.equal(shuckle.effects.length, 0);
});
