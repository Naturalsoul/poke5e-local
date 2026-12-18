import assert from "node:assert/strict";
import test from "node:test";
import { createHooks, installFoundryUtils } from "./helpers/foundry-mocks.mjs";

installFoundryUtils();
createHooks();
const chat = [];
globalThis.game = {
  settings: { get: () => "es" },
  user: { isGM: true },
  users: { activeGM: null },
};
globalThis.ChatMessage = {
  implementation: { getSpeaker: () => ({}), create: async data => chat.push(data) },
};
const { onDamageActor } = await import("../scripts/moves/destiny-bond-move.mjs");

const bond = sourceActorUuid => ({
  disabled: false,
  getFlag: (_m, key) =>
    ({ kind: "pokemon-modifier", sourceMove: "destiny-bond", sourceActorUuid })[key],
});
const actor = (uuid, effects = []) => ({
  uuid,
  name: uuid,
  effects,
  taken: [],
  async applyDamage(amount) {
    this.taken.push(amount);
  },
});

test("Destiny Bond: the bonded target takes half of the user's damage, rounded down", async () => {
  const user = actor("Actor.user");
  const bonded = actor("Actor.bonded", [bond("Actor.user")]);
  const other = actor("Actor.other", [bond("Actor.someone")]);
  await onDamageActor(user, { total: -9 }, [user, bonded, other]);
  assert.deepEqual(bonded.taken, [4]);
  assert.deepEqual(other.taken, []);
  assert.match(chat.at(-1).content, /recibe 4 de daño/);

  await onDamageActor(user, { total: 6 }, [user, bonded]);
  await onDamageActor(user, { total: -1 }, [user, bonded]);
  assert.deepEqual(bonded.taken, [4], "healing and 1 damage share nothing");
});
