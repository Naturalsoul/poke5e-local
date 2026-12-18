import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { createFlagDocument, createHooks, installFoundryUtils } from "./helpers/foundry-mocks.mjs";

installFoundryUtils();
createHooks();
const MODULE_ID = "poke5e-local";
const created = [];
const emitted = [];
globalThis.game = {
  settings: { get: () => "es" },
  user: { id: "player", isGM: false },
  users: Object.assign(
    [
      { id: "gm", isGM: true },
      { id: "player", isGM: false },
    ],
    { activeGM: { id: "gm" } },
  ),
  socket: { emit: (channel, payload) => emitted.push({ channel, payload }) },
};
globalThis.requestAnimationFrame = callback => callback();
globalThis.ChatMessage = {
  implementation: { getSpeaker: () => ({}), create: async data => created.push(data) },
};
const { REACTION_MOVES, onAttackOutcome, onReminderRequest, reactionMovesFor, reminderContent } =
  await import("../scripts/moves/reaction-move-reminders.mjs");

const move = (id, spent = 0, max = 10) =>
  createFlagDocument({
    name: id,
    flags: { [MODULE_ID]: { kind: "move", sourceId: id } },
    system: { uses: { spent, max: String(max) } },
  });
const pokemon = (items, { effects = [], statuses = [] } = {}) => ({
  name: "Shuckle",
  items,
  effects,
  statuses: new Set(statuses),
});
const ids = list => list.map(item => item.getFlag(MODULE_ID, "sourceId"));

test("lists the reactions that answer this kind of attack, with PP left", () => {
  const holder = pokemon([
    move("tackle"),
    move("protect"),
    move("counter"),
    move("mirror-coat"),
    move("withdraw", 5, 5),
  ]);
  assert.deepEqual(ids(reactionMovesFor(holder, "melee")), ["protect", "counter"]);
  assert.deepEqual(ids(reactionMovesFor(holder, "ranged")), ["protect", "mirror-coat"]);
  assert.deepEqual(ids(reactionMovesFor(pokemon([move("tackle")]), "melee")), []);
});

test("every listed Move is a reaction in the data", () => {
  const { moves } = JSON.parse(
    readFileSync(new URL("../data/normalized/moves.json", import.meta.url), "utf8"),
  );
  const reactions = new Set(
    moves.filter(entry => entry.activation?.type === "reaction").map(entry => entry.id),
  );
  assert.deepEqual(
    Object.keys(REACTION_MOVES).filter(id => !reactions.has(id)),
    [],
  );
});

test("the whisper escapes names", () => {
  const html = reminderContent({ name: "<b>Mon</b>" }, "Tackle", [{ name: "Protect" }]);
  assert.match(html, /&#60;b&#62;Mon/);
  assert.match(html, /Puede reaccionar con: <strong>Protect<\/strong>/);
});

test("a Pokémon that cannot react gets no list", () => {
  const confused = createFlagDocument({ flags: { [MODULE_ID]: { status: "confused" } } });
  assert.deepEqual(
    reactionMovesFor(pokemon([move("protect")], { effects: [confused] }), "melee"),
    [],
  );
  assert.deepEqual(
    reactionMovesFor(pokemon([move("protect")], { statuses: ["incapacitated"] }), "melee"),
    [],
  );
});

test("a player attacking someone else's Pokémon asks the active GM, who whispers it", async () => {
  const rival = Object.assign(pokemon([move("protect")]), {
    documentName: "Actor",
    uuid: "Actor.rival",
    isOwner: false,
    getFlag: (scope, key) => (key === "kind" ? "pokemon" : undefined),
    testUserPermission: () => false,
  });
  globalThis.fromUuidSync = uuid => (uuid === rival.uuid ? rival : null);
  created.length = 0;
  emitted.length = 0;
  await onAttackOutcome(
    { targetActorUuid: rival.uuid },
    { activity: { attack: { type: { value: "melee" } }, item: { name: "Tackle" } }, roll: {} },
  );
  assert.equal(created.length, 0, "the attacker cannot write the whisper: it would see it");
  assert.equal(emitted.length, 1);
  const { channel, payload } = emitted[0];
  assert.equal(channel, "module.poke5e-local");
  assert.deepEqual(payload, {
    type: "reaction-move-reminder",
    targetGmId: "gm",
    pokemonUuid: "Actor.rival",
    attackName: "Tackle",
    attackKind: "melee",
    attackMove: null,
  });
  game.user = { id: "gm", isGM: true };
  try {
    await onReminderRequest(payload);
    assert.equal(created.length, 1);
    assert.deepEqual(created[0].whisper, ["gm"]);
    assert.match(created[0].content, /Puede reaccionar con: <strong>protect<\/strong>/);
    await onReminderRequest({ ...payload, targetGmId: "other-gm" });
    assert.equal(created.length, 1, "only the GM it was sent to answers");
  } finally {
    game.user = { id: "player", isGM: false };
  }
});

test("Pursuit is whispered to the other side when a Pokémon is switched out", async () => {
  const { onPokemonSwitched } = await import("../scripts/moves/reaction-move-reminders.mjs");
  const fighter = (name, disposition, items) =>
    Object.assign(pokemon(items), {
      name,
      documentName: "Actor",
      getFlag: (_scope, key) => (key === "kind" ? "pokemon" : undefined),
      system: { attributes: { hp: { value: 10 } } },
      getActiveTokens: () => [{ document: { disposition } }],
      testUserPermission: () => true,
    });
  const outgoing = fighter("Rattata", 1, []);
  const incoming = fighter("Raticate", 1, [move("pursuit")]);
  const ally = fighter("Pidgey", 1, [move("pursuit")]);
  const rival = fighter("Houndour", -1, [move("pursuit"), move("protect")]);
  const lazy = fighter("Snorlax", -1, [move("protect")]);
  globalThis.game.combat = {
    started: true,
    combatants: [ally, rival, lazy, incoming].map(actor => ({ actor })),
  };
  created.length = 0;
  await onPokemonSwitched({ outgoing, incoming });
  assert.equal(created.length, 1);
  assert.match(created[0].content, /Rattata<\/strong> se retira\. Entra <strong>Raticate/);
  assert.match(
    created[0].content,
    /Houndour<\/strong> puede reaccionar con: <strong>pursuit<\/strong>\./,
  );
  assert.deepEqual(ids(reactionMovesFor(rival, "ranged")), ["protect"]);
  delete globalThis.game.combat;
});

test("Phantom Force can't be answered with Protect or Detect", () => {
  const holder = pokemon([move("protect"), move("detect"), move("counter")]);
  assert.deepEqual(ids(reactionMovesFor(holder, "melee", "phantom-force")), ["counter"]);
  assert.deepEqual(ids(reactionMovesFor(holder, "melee", "tackle")), [
    "protect",
    "detect",
    "counter",
  ]);
});
