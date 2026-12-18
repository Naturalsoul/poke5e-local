import assert from "node:assert/strict";
import test from "node:test";
import { installFoundryUtils } from "./helpers/foundry-mocks.mjs";

installFoundryUtils();
const MODULE_ID = "poke5e-local";
const chat = [];
globalThis.game = {
  settings: { get: () => "es" },
  user: { id: "gm", isGM: true },
  users: { activeGM: { id: "gm" } },
};
globalThis.ChatMessage = {
  implementation: { getSpeaker: () => ({}), create: async data => chat.push(data) },
};
globalThis.canvas = {
  grid: { measurePath: ([a, b]) => ({ distance: Math.hypot(a.x - b.x, a.y - b.y) }) },
  tokens: { placeables: [] },
};
const sport = await import("../scripts/moves/sport-moves.mjs");
const { buildConditionEffects } = await import("../scripts/combat/condition-riders.mjs");

const traits = (dr = [], dv = [], di = []) => ({
  dr: { value: new Set(dr) },
  dv: { value: new Set(dv) },
  di: { value: new Set(di) },
});
const actor = (name, system = { traits: traits() }) => {
  const effects = [];
  return {
    name,
    system,
    effects,
    createEmbeddedDocuments: async (_type, data) =>
      data.forEach((entry, index) =>
        effects.push({
          ...entry,
          id: `${name}-${effects.length + index}`,
          getFlag: (_m, key) => entry.flags[MODULE_ID][key],
        }),
      ),
    deleteEmbeddedDocuments: async (_type, ids) => {
      for (const id of ids) {
        effects.splice(
          effects.findIndex(effect => effect.id === id),
          1,
        );
      }
    },
  };
};
const token = (owner, x, disposition) => {
  const placed = { actor: owner, center: { x, y: 0 }, document: { disposition } };
  owner.getActiveTokens = () => [placed];
  return placed;
};

test("Water Sport covers the user and allies within 5 ft, and fire damage drops one step", async () => {
  const user = actor("Squirtle");
  const ally = actor("Pikachu", { traits: traits(["fire"]) });
  const weak = actor("Oddish", { traits: traits([], ["fire"]) });
  const far = actor("Bulbasaur");
  const rival = actor("Charmander");
  canvas.tokens.placeables = [
    token(user, 0, 1),
    token(ally, 5, 1),
    token(weak, -5, 1),
    token(far, 15, 1),
    token(rival, 5, -1),
  ];
  const item = {
    name: "Water Sport",
    img: "",
    actor: user,
    getFlag: (_m, key) => ({ kind: "move", sourceId: "water-sport" })[key],
  };
  const message = { type: "usage", getAssociatedItem: () => item };
  await sport.onCreateUsageMessage(message);
  await sport.onCreateUsageMessage(message);
  assert.equal(user.effects.length, 1, "using it again replaces the cover");
  assert.equal(far.effects.length + rival.effects.length, 0);

  const hit = (target, type = "fire") => {
    const damages = [{ type, value: 10 }];
    sport.onPreCalculateDamage(target, damages);
    return damages[0].value;
  };
  assert.equal(hit(user), 5, "normal becomes resistance");
  assert.equal(hit(ally), 0, "resistance becomes immunity");
  assert.equal(hit(weak), 5, "vulnerability becomes normal once dnd5e doubles it");
  assert.equal(hit(user, "water"), 10);
  assert.equal(hit(far), 10);
  assert.match(chat.at(-1).content, /Squirtle, Pikachu, Oddish/);
});

test("Smokescreen blinds on a failed CON save, with a CON save at the start of each turn", () => {
  const [effect] = buildConditionEffects({ id: "smokescreen" }, "es");
  assert.deepEqual(effect.statuses, ["blinded"]);
  assert.equal(effect.flags[MODULE_ID].trigger, "failed-save");
  assert.equal(effect.flags[MODULE_ID].repeatSave, "con");
  assert.equal(effect.flags[MODULE_ID].repeatSaveAtStart, true);
  assert.deepEqual(effect.duration, { rounds: 10 });
});
