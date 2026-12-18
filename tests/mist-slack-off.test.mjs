import assert from "node:assert/strict";
import test from "node:test";
import { createHooks, installFoundryUtils } from "./helpers/foundry-mocks.mjs";

installFoundryUtils();
createHooks();
const notes = [];
const chat = [];
globalThis.game = {
  settings: { get: () => "es" },
  user: { isGM: true },
  users: { activeGM: null },
};
globalThis.ui = { notifications: { info: text => notes.push(text) } };
globalThis.ChatMessage = {
  implementation: { getSpeaker: () => ({}), create: async data => chat.push(data) },
};
const mist = await import("../scripts/moves/mist-move.mjs");
const slackOff = await import("../scripts/moves/slack-off-move.mjs");

const flagsOf = flags => (_m, key) => flags[key];
const marker = (sourceMove, extra = {}) => {
  const flags = { kind: "pokemon-modifier", sourceMove, ...extra };
  return {
    disabled: false,
    deleted: false,
    getFlag: flagsOf(flags),
    async setFlag(_m, key, value) {
      flags[key] = value;
    },
    async delete() {
      this.deleted = true;
    },
  };
};

test("Mist blocks lowered stats from others and lets the rest through", () => {
  const actor = {
    uuid: "Actor.mist",
    name: "Pokémon",
    documentName: "Actor",
    effects: [marker("mist")],
  };
  const effect = (changes, sourceActorUuid = "Actor.foe", rollModes = null) => {
    const flags = { kind: "pokemon-modifier", sourceActorUuid, rollModes };
    return {
      parent: actor,
      name: "Growl",
      changes,
      flags: { "poke5e-local": flags },
      getFlag: flagsOf(flags),
    };
  };
  assert.equal(mist.onPreCreateEffect(effect([{ value: "-1" }])), false);
  assert.match(notes.at(-1), /Neblina/);
  assert.equal(mist.onPreCreateEffect(effect([], "Actor.foe", { against: 1 })), false);
  assert.equal(mist.onPreCreateEffect(effect([{ value: "2" }])), true);
  assert.equal(mist.onPreCreateEffect(effect([{ value: "-1" }], "Actor.mist")), true);
});

test("Slack Off incapacitates and heals half its max HP at the end of its second turn after", async () => {
  const rest = marker("slack-off");
  const statuses = [];
  slackOff.onPreCreateEffect({
    ...rest,
    statuses: new Set(),
    updateSource: data => statuses.push(...data.statuses),
  });
  assert.deepEqual(statuses, ["incapacitated"]);

  const healed = [];
  const actor = {
    name: "Slaking",
    effects: [rest],
    system: { attributes: { hp: { max: 41 } } },
    applyDamage: async amount => healed.push(amount),
  };
  const combat = { combatants: { get: () => ({ actor }) } };
  await slackOff.onCombatTurnChange(combat, { combatantId: "c" });
  await slackOff.onCombatTurnChange(combat, { combatantId: "c" });
  assert.deepEqual(healed, []);
  await slackOff.onCombatTurnChange(combat, { combatantId: "c" });
  assert.deepEqual(healed, [-20]);
  assert.equal(rest.deleted, true);
  assert.match(chat.at(-1).content, /recupera 20 PS/);
});
