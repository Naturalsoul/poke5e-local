import assert from "node:assert/strict";
import test from "node:test";

const chat = [];
globalThis.game = {
  settings: { get: () => "es" },
  users: [{ id: "player" }, { id: "gm" }, { id: "other" }],
  combat: null,
};
globalThis.ChatMessage = {
  implementation: { getSpeaker: () => ({}), create: async data => chat.push(data) },
};
const { promptDeployInitiative } = await import("../scripts/pokemon/deploy-initiative-prompt.mjs");

const pokemon = (tokens = 1) => ({
  uuid: "Actor.pikachu",
  name: "Pikachu",
  getActiveTokens: () => Array(tokens).fill({}),
  testUserPermission: user => user.id !== "other",
});

test("whispers the initiative card to owners and the GM while the combat has not started", async () => {
  chat.length = 0;
  game.combat = { id: "c1", started: false };
  await promptDeployInitiative({ incoming: pokemon(), reason: "deploy" });
  assert.equal(chat.length, 1);
  assert.deepEqual(chat[0].whisper, ["player", "gm"]);
  assert.deepEqual(chat[0].flags["poke5e-local"].deployInitiative, {
    actorUuid: "Actor.pikachu",
    combatId: "c1",
  });
  assert.match(chat[0].content, /data-action="poke5e-deploy-initiative"/);
});

test("stays quiet without a waiting combat, on a switch, or without a token", async () => {
  chat.length = 0;
  game.combat = null;
  await promptDeployInitiative({ incoming: pokemon(), reason: "deploy" });
  game.combat = { id: "c1", started: true };
  await promptDeployInitiative({ incoming: pokemon(), reason: "deploy" });
  game.combat = { id: "c1", started: false };
  await promptDeployInitiative({ incoming: pokemon(), reason: "switch" });
  await promptDeployInitiative({ incoming: pokemon(0), reason: "deploy" });
  assert.equal(chat.length, 0);
});
