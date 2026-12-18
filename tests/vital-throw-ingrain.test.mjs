import assert from "node:assert/strict";
import test from "node:test";
import { installFoundryUtils } from "./helpers/foundry-mocks.mjs";

installFoundryUtils();
globalThis.CONST = { ACTIVE_EFFECT_MODES: { ADD: 2, MULTIPLY: 1, OVERRIDE: 5 } };
const warnings = [];
globalThis.ui = { notifications: { warn: text => warnings.push(text) } };
globalThis.game = {
  settings: { get: () => "es" },
  combat: { started: true },
  user: { targets: new Set() },
};
const { onPreRoll } = await import("../scripts/moves/charge-moves.mjs");
const { buildMoveModifierEffects } = await import("../scripts/combat/modifier-effects.mjs");

const charge = sourceMove => ({
  disabled: false,
  getFlag: (_m, key) => ({ kind: "pokemon-modifier", sourceMove, nextTurnStarted: true })[key],
});
const move = (id, actor) => ({
  name: id,
  actor,
  getFlag: (_m, key) => ({ kind: "move", sourceId: id })[key],
});

test("Vital Throw's release skips the attack roll and lets the damage roll", () => {
  const user = { effects: [charge("vital-throw")] };
  const item = move("vital-throw", user);
  assert.equal(onPreRoll({ subject: { item }, hookNames: ["attack"], rolls: [{}] }), false);
  assert.match(warnings.at(-1), /acierta solo/);
  assert.equal(onPreRoll({ subject: { item }, hookNames: ["damage"], rolls: [{}] }), true);
});

test("Ingrain roots its user and heals with its level's dice at the end of its turns", () => {
  const {
    effects: [effect],
  } = buildMoveModifierEffects({ id: "ingrain" }, "es", { level: 10 });
  const flags = effect.flags["poke5e-local"];
  assert.deepEqual(flags.endTurnHealing, {
    formula: "2d8 + @abilities.con.mod",
    source: "ingrain",
  });
  assert.ok(
    effect.changes.some(change => change.key.endsWith("movement.walk") && change.value === "0"),
  );
  assert.equal(effect.duration.rounds, 3);
});
