import assert from "node:assert/strict";
import test from "node:test";
import { createHooks, installFoundryUtils } from "./helpers/foundry-mocks.mjs";

installFoundryUtils();
createHooks();
const notes = [];
globalThis.game = { settings: { get: () => "es" }, user: { id: "u1", targets: new Set() } };
globalThis.ui = { notifications: { info: text => notes.push(text) } };
globalThis.canvas = {
  tokens: { placeables: [] },
  grid: { measurePath: ([a, b]) => ({ distance: Math.abs(a.x - b.x) }) },
};
const howl = await import("../scripts/moves/howl-move.mjs");
const substitute = await import("../scripts/moves/substitute-move.mjs");
const { reactionMovesFor } = await import("../scripts/moves/reaction-move-reminders.mjs");

const marker = sourceMove => ({
  disabled: false,
  getFlag: (_m, key) => ({ kind: "pokemon-modifier", sourceMove })[key],
});
const move = id => ({
  name: id,
  system: { uses: {} },
  getFlag: (_m, key) => ({ kind: "move", sourceId: id })[key],
});
const tokenAt = (x, disposition, effects = []) => {
  const token = { center: { x }, document: { disposition } };
  token.actor = { effects, getActiveTokens: () => [token] };
  return token;
};

test("Howl: melee advantage for the user's side against a target within 5 ft of it", () => {
  const howler = tokenAt(0, 1, [marker("howl")]);
  const ally = tokenAt(20, 1);
  const foe = tokenAt(5, -1);
  const far = tokenAt(40, -1);
  const tokens = [howler, ally, foe, far];
  assert.equal(howl.howlHelps(ally.actor, foe, tokens), true);
  assert.equal(howl.howlHelps(ally.actor, far, tokens), false);
  assert.equal(howl.howlHelps(foe.actor, howler, tokens), false, "the other side gets nothing");
});

test("Substitute: a quarter of HP becomes the shield, which blocks healing and others' conditions", async () => {
  const updates = [];
  const actor = {
    uuid: "Actor.sub",
    name: "Pokémon",
    documentName: "Actor",
    effects: [marker("substitute")],
    items: [],
    system: { attributes: { hp: { value: 30, temp: 0 } } },
    update: async data => updates.push(data),
  };
  await substitute.onPostUseActivity({
    item: { ...move("substitute"), actor, isOwner: true },
  });
  assert.deepEqual(updates[0], {
    "system.attributes.hp.value": 23,
    "system.attributes.hp.temp": 7,
  });

  actor.system.attributes.hp.temp = 7;
  assert.equal(substitute.onPreApplyDamage(actor, -5), false);
  assert.equal(substitute.onPreApplyDamage(actor, 5), true);
  const effect = (statuses, origin = "Actor.foe.Item.x") => ({
    parent: actor,
    name: "Prone",
    statuses: new Set(statuses),
    origin,
  });
  assert.equal(substitute.onPreCreateEffect(effect(["prone"])), false);
  assert.equal(substitute.onPreCreateEffect(effect(["concentrating"])), true);
  assert.equal(substitute.onPreCreateEffect(effect(["prone"], "Actor.sub.Item.y")), true);
  assert.match(notes.at(-1), /Sustituto/);
});

test("Feint can't be answered with Protect or Detect", () => {
  const pokemon = { statuses: new Set(), effects: [], items: [move("protect"), move("counter")] };
  assert.deepEqual(
    reactionMovesFor(pokemon, "melee", "feint").map(item => item.name),
    ["counter"],
  );
});
