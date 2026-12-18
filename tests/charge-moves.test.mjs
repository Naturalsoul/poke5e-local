import assert from "node:assert/strict";
import test from "node:test";
import { installFoundryUtils } from "./helpers/foundry-mocks.mjs";

installFoundryUtils();
const MODULE_ID = "poke5e-local";
const warnings = [];
globalThis.ui = { notifications: { warn: text => warnings.push(text) } };
globalThis.game = {
  settings: { get: () => "es" },
  combat: { started: true },
  user: { targets: new Set() },
};
const { onPreUseActivity, onPreRoll, onRolled, onPreCalculateDamage, onPreCreateEffect } =
  await import("../scripts/moves/charge-moves.mjs");

const charge = (sourceMove, nextTurnStarted) => ({
  disabled: false,
  deleted: false,
  getFlag: (_m, key) => ({ kind: "pokemon-modifier", sourceMove, nextTurnStarted })[key],
  async delete() {
    this.deleted = true;
  },
});
const pokemon = (effects = []) => ({ effects, ended: null });
const move = (id, actor) => ({
  name: id,
  actor,
  isOwner: true,
  getFlag: (_m, key) => ({ kind: "move", sourceId: id })[key],
});
const use = item => {
  const usage = {};
  const dialog = { configure: true };
  const message = {};
  return { result: onPreUseActivity({ item }, usage, dialog, message), usage, dialog, message };
};
const attack = item => ({ subject: { item }, hookNames: ["attack", "d20Test"], rolls: [{}] });

test("the first use charges without rolling; using it again that turn is refused", () => {
  const user = pokemon();
  const first = use(move("dig", user));
  assert.equal(first.result, true);
  assert.equal(first.usage.subsequentActions, false);
  assert.equal(first.usage.consume, undefined, "the charge spends its PP");

  user.effects = [charge("dig", false)];
  warnings.length = 0;
  assert.equal(use(move("dig", user)).result, false);
  assert.equal(onPreRoll(attack(move("dig", user))), false, "the card's button waits too");
  assert.equal(warnings.length, 2);
});

test("the next turn's use is free, keeps its marker and attacks with advantage", async () => {
  const marker = charge("dig", true);
  const user = pokemon([marker]);
  const release = use(move("dig", user));
  assert.equal(release.result, true);
  assert.equal(release.usage.consume, false);
  assert.equal(release.usage.subsequentActions, undefined);
  assert.equal(release.message.data.flags[MODULE_ID].chargeRelease, true);

  const roll = attack(move("dig", user));
  assert.equal(onPreRoll(roll), true);
  assert.equal(roll.rolls[0].options.advantage, true);
  await onRolled([], { subject: { item: move("dig", user) } });
  assert.equal(marker.deleted, true);
});

test("Dig has no advantage against a target with Tremorsense; Fly keeps it", () => {
  const user = pokemon([charge("dig", true), charge("fly", true)]);
  game.user.targets = new Set([
    { actor: { system: { attributes: { senses: { ranges: { tremorsense: 30 } } } } } },
  ]);
  const dig = attack(move("dig", user));
  onPreRoll(dig);
  assert.equal(dig.rolls[0].options?.advantage, undefined);
  const fly = attack(move("fly", user));
  onPreRoll(fly);
  assert.equal(fly.rolls[0].options.advantage, true);
  game.user.targets = new Set();
});

test("a Pokémon underground takes no Move damage", () => {
  const options = { originatingMessage: { getAssociatedItem: () => move("tackle", pokemon()) } };
  onPreCalculateDamage(pokemon([charge("dig", false)]), [], options);
  assert.equal(options.multiplier, 0);
  const exposed = { originatingMessage: { getAssociatedItem: () => move("tackle", pokemon()) } };
  onPreCalculateDamage(pokemon([charge("phantom-force", false)]), [], exposed);
  assert.equal(exposed.multiplier, undefined);
});

test("Earthquake reaches a Pokémon underground for double damage, but not one flying", () => {
  const quake = () => ({
    originatingMessage: { getAssociatedItem: () => move("earthquake", pokemon()) },
  });
  const dug = quake();
  onPreCalculateDamage(pokemon([charge("dig", false)]), [], dug);
  assert.equal(dug.multiplier, 2);
  const flying = quake();
  onPreCalculateDamage(pokemon([charge("fly", false)]), [], flying);
  assert.equal(flying.multiplier, 0);
});

test("Phantom Force's charge makes its user invisible", () => {
  const effect = {
    statuses: new Set(),
    getFlag: (_m, key) => ({ kind: "pokemon-modifier", sourceMove: "phantom-force" })[key],
    updateSource(changes) {
      this.statuses = new Set(changes.statuses);
    },
  };
  onPreCreateEffect(effect);
  assert.deepEqual([...effect.statuses], ["invisible"]);
});

test("Focus Punch needs its concentration and ends it with the damage", async () => {
  const lost = pokemon();
  warnings.length = 0;
  assert.equal(onPreRoll({ subject: { item: move("focus-punch", lost) }, rolls: [{}] }), false);
  assert.match(warnings[0], /perdió la carga/);

  const user = pokemon([charge("focus-punch", true)]);
  user.endConcentration = async item => {
    user.ended = item.name;
    return [{}];
  };
  const item = move("focus-punch", user);
  assert.equal(onPreRoll({ subject: { item }, hookNames: ["damage"], rolls: [{}] }), true);
  await onRolled([], { subject: { item } });
  assert.equal(user.ended, "focus-punch");
});

test("outside combat nothing is enforced", () => {
  game.combat = null;
  const user = pokemon([charge("dig", false)]);
  assert.equal(use(move("dig", user)).result, true);
  assert.equal(onPreRoll(attack(move("dig", user))), true);
  game.combat = { started: true };
});
