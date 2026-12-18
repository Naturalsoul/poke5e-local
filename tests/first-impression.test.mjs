import assert from "node:assert/strict";
import test from "node:test";
import { installFoundryUtils } from "./helpers/foundry-mocks.mjs";

installFoundryUtils();
const MODULE_ID = "poke5e-local";
const flags = {};
const scizor = { id: "scizor", token: null };
const combat = {
  started: true,
  combatants: { get: id => (id === "c1" ? { actor: scizor } : null) },
  getFlag: (_m, key) => flags[key],
  setFlag: async (_m, path, value) => {
    const [key, sub] = path.split(".");
    flags[key] = { ...flags[key], [sub]: value };
  },
  unsetFlag: async (_m, path) => {
    const [key, sub] = path.split(".");
    delete flags[key]?.[sub];
  },
};
globalThis.game = {
  settings: { get: () => "es" },
  user: { id: "gm", isGM: true },
  users: { activeGM: { id: "gm" } },
  combat,
};
const engine = await import("../scripts/moves/move-requirement-engine.mjs");

test("First Impression works until its user has had a turn, and again after a switch-in", async () => {
  assert.equal(engine.hadTurn(combat, scizor), false);
  await engine.onCombatTurnChange(combat, { combatantId: null });
  assert.equal(engine.hadTurn(combat, scizor), false, "the combat starting isn't a turn");

  await engine.onCombatTurnChange(combat, { combatantId: "c1" });
  assert.equal(engine.hadTurn(combat, scizor), true);
  assert.equal(flags.hadTurn.scizor, true, `stored on ${MODULE_ID}.hadTurn by actor id`);

  await engine.onPokemonSwitched({ incoming: scizor });
  assert.equal(engine.hadTurn(combat, scizor), false, "entering again resets it");
});
