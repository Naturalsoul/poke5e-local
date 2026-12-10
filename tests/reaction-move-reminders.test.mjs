import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { createFlagDocument, createHooks, installFoundryUtils } from "./helpers/foundry-mocks.mjs";

installFoundryUtils();
createHooks();
const MODULE_ID = "poke5e-local";
globalThis.game = { settings: { get: () => "es" } };
const { REACTION_MOVES, reactionMovesFor, reminderContent } = await import("../scripts/reaction-move-reminders.mjs");

const move = (id, spent = 0, max = 10) => createFlagDocument({ name: id,
  flags: { [MODULE_ID]: { kind: "move", sourceId: id } }, system: { uses: { spent, max: String(max) } } });
const pokemon = items => ({ name: "Shuckle", items });
const ids = list => list.map(item => item.getFlag(MODULE_ID, "sourceId"));

test("lists the reactions that answer this kind of attack, with PP left", () => {
  const holder = pokemon([move("tackle"), move("protect"), move("counter"), move("mirror-coat"), move("withdraw", 5, 5)]);
  assert.deepEqual(ids(reactionMovesFor(holder, "melee")), ["protect", "counter"]);
  assert.deepEqual(ids(reactionMovesFor(holder, "ranged")), ["protect", "mirror-coat"]);
  assert.deepEqual(ids(reactionMovesFor(pokemon([move("tackle")]), "melee")), []);
});

test("every listed Move is a reaction in the data", () => {
  const { moves } = JSON.parse(readFileSync(new URL("../data/normalized/moves.json", import.meta.url), "utf8"));
  const reactions = new Set(moves.filter(entry => entry.activation?.type === "reaction").map(entry => entry.id));
  assert.deepEqual(Object.keys(REACTION_MOVES).filter(id => !reactions.has(id)), []);
});

test("the whisper escapes names", () => {
  const html = reminderContent({ name: "<b>Mon</b>" }, "Tackle", [{ name: "Protect" }]);
  assert.match(html, /&#60;b&#62;Mon/);
  assert.match(html, /Puede reaccionar con: <strong>Protect<\/strong>/);
});
