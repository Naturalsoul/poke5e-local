import assert from "node:assert/strict";
import test from "node:test";
import {
  captureBlock,
  captureDc,
  captureSucceeds,
  manualDiscount,
  parseSr,
} from "../scripts/items/capture-rules.mjs";

const pokemon = overrides => ({
  wild: true,
  level: 2,
  sr: 0.125,
  hp: { value: 10, max: 10 },
  statuses: [],
  types: [],
  size: "sm",
  sourceId: "caterpie",
  ...overrides,
});

test("the rulebook's three worked examples give 12, 16 and 18", () => {
  assert.equal(captureDc({ ballId: "poke-ball", target: pokemon(), trainerLevel: 2 }).dc, 12);
  assert.equal(
    captureDc({
      ballId: "great-ball",
      target: pokemon({ level: 10, sr: 6, hp: { value: 40, max: 100 } }),
      trainerLevel: 10,
    }).dc,
    16,
  );
  assert.equal(
    captureDc({
      ballId: "safari-ball",
      target: pokemon({ level: 5, sr: 9 }),
      trainerLevel: 6,
      skills: { nat: 6 },
    }).dc,
    18,
  );
});

test("HP below a half and below a tenth each take 5 off", () => {
  const dc = value =>
    captureDc({
      ballId: "poke-ball",
      target: pokemon({ hp: { value, max: 100 } }),
      trainerLevel: 2,
    }).dc;
  assert.deepEqual([dc(100), dc(50), dc(49), dc(10), dc(9)], [12, 12, 7, 7, 2]);
});

test("each ball's own condition", () => {
  const dc = (ballId, target = {}, extra = {}) =>
    captureDc({ ballId, target: pokemon(target), trainerLevel: 2, ...extra }).dc;
  assert.equal(dc("ultra-ball"), 2);
  assert.equal(dc("net-ball", { types: ["bug"] }), 2);
  assert.equal(dc("net-ball", { types: ["fire"] }), 12);
  assert.equal(dc("heavy-ball", { size: "med" }), 2);
  assert.equal(dc("nest-ball", { level: 6 }, { trainerLevel: 6 }), 16);
  assert.equal(dc("nest-ball"), 7);
  assert.equal(dc("level-ball", {}, { trainerLevel: 3 }), 7);
  assert.equal(dc("level-ball"), 12);
  assert.equal(dc("moon-ball", { sourceId: "clefairy" }), 2);
  assert.equal(dc("dream-ball", { statuses: ["asleep"] }), 7);
  assert.equal(dc("quick-ball", {}, { context: { firstRound: true } }), -3);
  assert.equal(dc("repeat-ball", {}, { context: { caughtSpecies: new Set(["caterpie"]) } }), 2);
  assert.equal(dc("love-ball", {}, { context: { activeCharisma: 2 } }), 8);
  assert.equal(
    dc("friend-ball", {}, { skills: { per: -1 } }),
    12,
    "a negative Persuasion takes nothing off",
  );
});

test("the Master Ball is a sure catch and some balls wait on the GM", () => {
  const master = captureDc({ ballId: "master-ball", target: pokemon(), trainerLevel: 2 });
  assert.equal(captureSucceeds({ total: 1, ...master }), true);
  assert.equal(
    captureDc({ ballId: "dusk-ball", target: pokemon(), trainerLevel: 2 }).manual,
    "dusk-ball",
  );
  assert.equal(manualDiscount("dusk-ball", true), 10);
  assert.equal(manualDiscount("dusk-ball", false), 0);
  assert.equal(manualDiscount("timer-ball", 14), 10);
  assert.equal(manualDiscount("timer-ball", 3), 3);
  assert.equal(manualDiscount("great-ball", true), 0);
});

test("advantage, blocks and SR fractions", () => {
  assert.equal(
    captureDc({
      ballId: "poke-ball",
      target: pokemon({ statuses: ["paralysis"] }),
      trainerLevel: 2,
    }).advantage,
    true,
  );
  assert.equal(
    captureDc({ ballId: "poke-ball", target: pokemon({ statuses: ["flinched"] }), trainerLevel: 2 })
      .advantage,
    false,
  );
  assert.equal(
    captureBlock({ target: pokemon({ hp: { value: 0, max: 10 } }), trainerLevel: 2 }),
    "fainted",
  );
  assert.equal(captureBlock({ target: pokemon({ level: 3 }), trainerLevel: 2 }), "level");
  assert.equal(captureBlock({ target: pokemon({ wild: false }), trainerLevel: 2 }), "notWild");
  assert.equal(captureBlock({ target: pokemon(), trainerLevel: 2 }), null);
  assert.equal(parseSr("1/8"), 0.125);
  assert.equal(captureSucceeds({ total: 12, dc: 12, auto: false }), true);
  assert.equal(captureSucceeds({ total: 11, dc: 12, auto: false }), false);
});
