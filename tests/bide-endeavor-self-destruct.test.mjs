import assert from "node:assert/strict";
import test from "node:test";
import { createHooks, installFoundryUtils } from "./helpers/foundry-mocks.mjs";

installFoundryUtils();
createHooks();
const chat = [];
const posted = [];
globalThis.requestAnimationFrame = callback => setTimeout(callback, 0);
globalThis.game = { settings: { get: () => "es" }, user: { id: "gm" } };
globalThis.ChatMessage = {
  implementation: { getSpeaker: () => ({}), create: async data => chat.push(data) },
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
const bide = await import("../scripts/moves/bide-move.mjs");
const rules = await import("../scripts/moves/damage-rule-moves.mjs");

const pokemon = ({ hp = 20, max = 20, level = 3, effects = [] } = {}) => {
  const flags = { level };
  return {
    name: "Pokémon",
    isOwner: true,
    effects,
    system: { attributes: { hp: { value: hp, max } } },
    getFlag: (_m, key) => flags[key],
    setFlag: async (_m, key, value) => {
      flags[key] = value;
    },
    unsetFlag: async (_m, key) => {
      delete flags[key];
    },
    async update(changes) {
      this.system.attributes.hp.value = changes["system.attributes.hp.value"];
    },
  };
};
const move = (id, actor) => ({
  name: id,
  actor,
  isOwner: true,
  getFlag: (_m, key) => ({ kind: "move", sourceId: id })[key],
});
const marker = released => ({
  disabled: false,
  getFlag: (_m, key) =>
    ({ kind: "pokemon-modifier", sourceMove: "bide", nextTurnStarted: released })[key],
});

test("Bide adds up the damage taken while it waits and posts it doubled on the release", async () => {
  const user = pokemon({ effects: [marker(false)] });
  await bide.onApplyDamage(user, 6);
  await bide.onApplyDamage(user, 4);
  await bide.onApplyDamage(user, -3);
  assert.equal(bide.bideTotal(user), 10);

  user.effects = [marker(true)];
  await bide.onApplyDamage(user, 5);
  assert.equal(bide.bideTotal(user), 10, "damage after its next turn starts doesn't count");
  await bide.onRollAttack([{}], { subject: { item: move("bide", user) } });
  assert.equal(posted.at(-1).formula, "20");
  assert.equal(posted.at(-1).flags.dnd5e.roll.type, "damage");
  assert.equal(bide.bideTotal(user), 0);
});

test("Self-Destruct faints its user; with less than half HP its damage is halved", async () => {
  const flags = {};
  const card = {
    setFlag: async (_m, key, value) => {
      flags[key] = value;
    },
  };
  const strong = pokemon({ hp: 12, max: 20 });
  await rules.onSelfDestruct({ item: move("self-destruct", strong) }, { message: card });
  assert.equal(strong.system.attributes.hp.value, 0);
  assert.equal(flags.selfDestructWeak, undefined);

  const weak = pokemon({ hp: 9, max: 20 });
  await rules.onSelfDestruct({ item: move("self-destruct", weak) }, { message: card });
  assert.equal(flags.selfDestructWeak, true);

  const blast = Object.assign([{ type: "normal", value: 20, active: {} }], { amount: 20 });
  rules.onCalculateDamage(pokemon(), blast, {
    originatingMessage: {
      getAssociatedItem: () => ({ documentName: "Item", ...move("self-destruct", weak) }),
      getOriginatingMessage: () => ({ getFlag: (_m, key) => flags[key] }),
    },
  });
  assert.equal(blast.amount, 10);
});

test("Endeavor's failed save brings the target down to its user's HP, by at most 5 × its level", async () => {
  const user = pokemon({ hp: 4 });
  const target = pokemon({ hp: 30, max: 40, level: 3 });
  await rules.onSaveResolved({
    actor: target,
    outcome: { failure: true },
    move: move("endeavor", user),
  });
  assert.equal(target.system.attributes.hp.value, 15, "30 − 5 × 3");
  await rules.onSaveResolved({
    actor: target,
    outcome: { failure: true },
    move: move("endeavor", user),
  });
  assert.equal(target.system.attributes.hp.value, 4);
  await rules.onSaveResolved({
    actor: target,
    outcome: { failure: false },
    move: move("endeavor", pokemon({ hp: 1 })),
  });
  assert.equal(target.system.attributes.hp.value, 4, "a success changes nothing");
  assert.equal(chat.length, 2);
});
