import assert from "node:assert/strict";
import test from "node:test";
import { createHooks, installFoundryUtils } from "./helpers/foundry-mocks.mjs";

installFoundryUtils();
createHooks();
globalThis.game = { settings: { get: () => "es" } };
const { onCalculateDamage, onPreApplyDamage } =
  await import("../scripts/moves/damage-rule-moves.mjs");

const from = id => ({
  originatingMessage: {
    getAssociatedItem: () => ({
      documentName: "Item",
      getFlag: (_module, key) => ({ kind: "move", sourceId: id })[key],
    }),
  },
});
const summary = (entries, amount) => Object.assign(entries, { amount });

test("Sonic Boom always deals 16, 8 on a successful save, ignoring resistance and bonuses but not immunity", () => {
  const resisted = summary(
    [{ type: "normal", value: 9, active: { type: { resistance: true } } }],
    9,
  );
  onCalculateDamage(null, resisted, from("sonic-boom"));
  assert.equal(resisted.amount, 16);
  assert.equal(resisted[0].value, 16);

  const saved = summary([{ type: "normal", value: 11, active: {} }], 11);
  onCalculateDamage(null, saved, { ...from("sonic-boom"), multiplier: 0.5 });
  assert.equal(saved.amount, 8);

  const ghost = summary([{ type: "normal", value: 0, active: { type: { immunity: true } } }], 0);
  onCalculateDamage(null, ghost, from("sonic-boom"));
  assert.equal(ghost.amount, 0);

  const tackle = summary([{ type: "normal", value: 5, active: {} }], 5);
  onCalculateDamage(null, tackle, from("tackle"));
  assert.equal(tackle.amount, 5);
});

test("False Swipe leaves at 1 HP a target it would make faint, and only that", () => {
  const target = hp => ({ system: { attributes: { hp: { value: hp } } } });
  const hit = value => ({ "system.attributes.hp.value": value });

  const fainting = hit(0);
  onPreApplyDamage(target(6), 9, fainting, from("false-swipe"));
  assert.equal(fainting["system.attributes.hp.value"], 1);

  const surviving = hit(3);
  onPreApplyDamage(target(6), 3, surviving, from("false-swipe"));
  assert.equal(surviving["system.attributes.hp.value"], 3);

  const alreadyDown = hit(0);
  onPreApplyDamage(target(0), 4, alreadyDown, from("false-swipe"));
  assert.equal(alreadyDown["system.attributes.hp.value"], 0);

  const tackled = hit(0);
  onPreApplyDamage(target(6), 9, tackled, from("tackle"));
  assert.equal(tackled["system.attributes.hp.value"], 0);
});
