import assert from "node:assert/strict";
import test from "node:test";
import { createHooks, installFoundryUtils } from "./helpers/foundry-mocks.mjs";

installFoundryUtils();
createHooks();
const MODULE_ID = "poke5e-local";
const created = [];
globalThis.game = {
  settings: { get: () => "es" },
  combat: { started: true },
  users: [
    { id: "gm", isGM: true },
    { id: "player", isGM: false },
    { id: "other", isGM: false },
  ],
};
globalThis.requestAnimationFrame = callback => callback();
globalThis.ChatMessage = {
  implementation: { getSpeaker: () => ({}), create: async data => created.push(data) },
};
const { benchFor, onRollAttack, switchCardContent } =
  await import("../scripts/moves/switch-out-moves.mjs");

const actor = (uuid, kind, extra = {}) => ({
  uuid,
  name: uuid.split(".")[1],
  documentName: "Actor",
  getFlag: (_m, key) => ({ kind, ...extra.flags })[key],
  system: { attributes: { hp: { value: extra.hp ?? 10, max: 10 } } },
  ...extra,
});
const trainer = actor("Actor.Jessie", "trainer", {
  flags: {
    trainerParty: {
      pokemonUuids: ["Actor.Ekans", "Actor.Arbok", "Actor.Lickitung", "Actor.Wobbuffet"],
      activePokemonUuids: ["Actor.Ekans"],
    },
  },
  testUserPermission: user => user.id === "player",
});
const own = { flags: { trainerOwnerUuid: "Actor.Jessie" } };
const ekans = actor("Actor.Ekans", "pokemon", own);
const actors = {
  [trainer.uuid]: trainer,
  [ekans.uuid]: ekans,
  "Actor.Arbok": actor("Actor.Arbok", "pokemon", own),
  "Actor.Lickitung": actor("Actor.Lickitung", "pokemon", { ...own, hp: 0 }),
  "Actor.Wobbuffet": actor("Actor.Wobbuffet", "pokemon", own),
};
globalThis.fromUuidSync = uuid => actors[uuid] ?? null;
const uTurn = {
  actor: ekans,
  getFlag: (_m, key) => ({ kind: "move", sourceId: "u-turn" })[key],
};

test("the bench is every Pokémon of the party that isn't out or fainted", () => {
  assert.deepEqual(
    benchFor(trainer, ekans).map(each => each.name),
    ["Arbok", "Wobbuffet"],
  );
});

test("after U-turn's attack the trainer's owner and the GM get one button per Pokémon", async () => {
  created.length = 0;
  await onRollAttack([{}], { subject: { item: uTurn } });
  assert.equal(created.length, 1);
  assert.deepEqual(created[0].whisper, ["gm", "player"]);
  assert.match(created[0].content, /se retira \(acción gratuita\)/);
  assert.equal(created[0].content.match(/data-switch-in=/g).length, 2);
  assert.deepEqual(created[0].flags[MODULE_ID].switchOut, {
    trainerUuid: "Actor.Jessie",
    outgoingUuid: "Actor.Ekans",
  });
});

test("nothing outside combat, for other Moves, without a trainer or off the field", async () => {
  created.length = 0;
  game.combat = null;
  await onRollAttack([{}], { subject: { item: uTurn } });
  game.combat = { started: true };
  const tackle = {
    actor: ekans,
    getFlag: (_m, key) => ({ kind: "move", sourceId: "tackle" })[key],
  };
  await onRollAttack([{}], { subject: { item: tackle } });
  const wild = { ...uTurn, actor: actor("Actor.Wild", "pokemon") };
  await onRollAttack([{}], { subject: { item: wild } });
  const benched = { ...uTurn, actor: actors["Actor.Arbok"] };
  await onRollAttack([{}], { subject: { item: benched } });
  assert.equal(created.length, 0);
});

test("with an empty bench the card says so; names are escaped", () => {
  assert.match(switchCardContent({ name: "<i>Mon</i>" }, []), /&lt;i&gt;Mon.*no tiene con quién/);
});
