import assert from "node:assert/strict";
import test from "node:test";
import { installFoundryUtils } from "./helpers/foundry-mocks.mjs";

installFoundryUtils();
globalThis.CONST = { ACTIVE_EFFECT_MODES: { ADD: 2, MULTIPLY: 1 } };
const MODULE_ID = "poke5e-local";
const created = [];
globalThis.game = {
  settings: { get: () => "es" },
  user: { id: "gm", isGM: true },
  users: { activeGM: { id: "gm" } },
};
globalThis.ChatMessage = {
  implementation: { getSpeaker: () => ({}), create: async data => created.push(data) },
};
const revenge = await import("../scripts/moves/revenge-move.mjs");
const haze = await import("../scripts/moves/haze-move.mjs");
const { buildMoveModifierEffects } = await import("../scripts/combat/modifier-effects.mjs");

const move = (id, actor, attackType = "melee") => ({
  name: id,
  actor,
  documentName: "Item",
  system: { activities: [{ attack: { type: { value: attackType } } }] },
  getFlag: (_m, key) => ({ kind: "move", sourceId: id })[key],
});
const pokemon = (level, items = []) => {
  const flags = { level };
  const actor = {
    uuid: `Actor.${level}`,
    isOwner: true,
    items,
    getFlag: (_m, key) => flags[key],
    setFlag: async (_m, key, value) => {
      flags[key] = value;
    },
    unsetFlag: async (_m, key) => {
      delete flags[key];
    },
  };
  return actor;
};
const hitBy = item => ({ originatingMessage: { getAssociatedItem: () => item } });

test("Revenge remembers a melee Move's damage and deals it back as fighting, capped at 5 × level", async () => {
  const machop = pokemon(2);
  machop.items = [move("revenge", machop)];
  const rival = pokemon(9);
  await revenge.onApplyDamage(machop, 7, hitBy(move("ember", rival, "ranged")));
  assert.equal(revenge.revengeAmount(machop), 0, "a ranged hit isn't remembered");
  await revenge.onApplyDamage(machop, 14, hitBy(move("tackle", rival)));
  assert.equal(revenge.revengeAmount(machop), 10);

  const attack = { subject: { item: machop.items[0] }, rolls: [{}] };
  revenge.onPreRollAttack(attack);
  assert.equal(attack.rolls[0].options.disadvantage, true);
  const damage = { subject: { item: machop.items[0] }, rolls: [{ parts: ["1d6", "@mod"] }] };
  revenge.onPreRollDamage(damage);
  assert.deepEqual(damage.rolls[0].parts, ["10"]);
  assert.equal(damage.rolls[0].options.type, "fighting");
  await revenge.onRollDamage([], { subject: { item: machop.items[0] } });
  assert.equal(revenge.revengeAmount(machop), 0);
});

test("Metal Burst rolls with disadvantage and posts the melee damage taken as steel", async () => {
  const posted = [];
  globalThis.requestAnimationFrame = callback => setTimeout(callback, 0);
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
  const steelix = pokemon(3);
  steelix.items = [{ ...move("metal-burst", steelix), isOwner: true }];
  await revenge.onApplyDamage(steelix, 9, hitBy(move("tackle", pokemon(8))));
  const attack = { subject: { item: steelix.items[0] }, rolls: [{}] };
  revenge.onPreRollAttack(attack);
  assert.equal(attack.rolls[0].options.disadvantage, true);
  await revenge.onRollAttack([{ parent: null }], { subject: { item: steelix.items[0] } });
  assert.equal(posted[0].formula, "9");
  assert.equal(posted[0].type, "steel");
  assert.match(posted[0].flavor, /como acero/);
  assert.equal(revenge.revengeAmount(steelix), 0);
});

test("a Pokémon without Revenge keeps no record", async () => {
  const other = pokemon(5);
  await revenge.onApplyDamage(other, 8, hitBy(move("tackle", pokemon(3))));
  assert.equal(other.getFlag(MODULE_ID, "revengeDamage"), undefined);
});

test("Haze clears modifiers and periodic effects within 30 ft, the user included", async () => {
  const effect = kind => ({ id: kind, getFlag: (_m, key) => (key === "kind" ? kind : undefined) });
  const actorWith = (name, kinds) => {
    const actor = { name, effects: kinds.map(effect), deleted: [] };
    actor.deleteEmbeddedDocuments = async (_type, ids) => actor.deleted.push(...ids);
    return actor;
  };
  const user = actorWith("Weezing", ["pokemon-modifier"]);
  const near = actorWith("Ekans", ["pokemon-periodic", "pokemon-status"]);
  const far = actorWith("Pidgey", ["pokemon-modifier"]);
  const token = (actor, x) => ({ actor, center: { x, y: 0 } });
  const [mine, close, distant] = [token(user, 0), token(near, 25), token(far, 40)];
  user.getActiveTokens = () => [mine];
  globalThis.canvas = {
    tokens: { placeables: [mine, close, distant] },
    grid: { measurePath: ([a, b]) => ({ distance: Math.abs(a.x - b.x) }) },
  };
  created.length = 0;
  await haze.onCreateUsageMessage({ type: "usage", getAssociatedItem: () => move("haze", user) });
  assert.deepEqual(user.deleted, ["pokemon-modifier"]);
  assert.deepEqual(near.deleted, ["pokemon-periodic"]);
  assert.deepEqual(far.deleted, []);
  assert.match(created[0].content, /quita los cambios de: Weezing, Ekans/);
  delete globalThis.canvas;
});

test("Curse's non-Ghost form raises STR and CON by 2 and lowers DEX by 4 while concentrating", () => {
  const { effects } = buildMoveModifierEffects({ id: "curse" }, "es");
  assert.equal(effects.length, 1);
  assert.deepEqual(
    effects[0].changes.map(change => [change.key, Number(change.value)]),
    [
      ["system.abilities.str.value", 2],
      ["system.abilities.con.value", 2],
      ["system.abilities.dex.value", -4],
    ],
  );
});
