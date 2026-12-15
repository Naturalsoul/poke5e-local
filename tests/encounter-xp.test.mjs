import assert from "node:assert/strict";
import test from "node:test";
import { installFoundryUtils } from "./helpers/foundry-mocks.mjs";

installFoundryUtils();
const {
  calculatePokemonEncounterXp,
  encounterShare,
  hasCombatResults,
  levelProgress,
  cappedProgress,
  poolExpShare,
  levelScaling,
} = await import("../scripts/encounter/encounter-xp-service.mjs");

test("poke5e's rule: 200 × Level × SR, capture a fifth", () => {
  assert.deepEqual(calculatePokemonEncounterXp({ level: 10, sr: 8 }), {
    defeated: 16000,
    captured: 3200,
  });
});

test("level scaling as in Gen V: weaker rivals give much less, stronger ones more", () => {
  assert.equal(levelScaling(10, 10), 1);
  assert.equal(levelScaling(8, 10).toFixed(2), "0.83");
  assert.equal(levelScaling(5, 10).toFixed(2), "0.57");
  assert.ok(levelScaling(12, 10) > 1);
  assert.equal(
    calculatePokemonEncounterXp({ level: 5, sr: 8, context: { scaling: true, partyLevel: 10 } })
      .defeated,
    Math.round(8000 * levelScaling(5, 10)),
  );
});

test("progress: a gain as a share of the level, where it lands, and how many like it make a level", () => {
  const halfway = 62000 + 10000;
  const { before, after, share, toLevel } = levelProgress(halfway, 4000);
  assert.deepEqual(before, { level: 10, progress: 0.5 });
  assert.deepEqual(after, { level: 10, progress: 0.7 });
  assert.equal(share, 0.2, "4 000 of the 20 000 from 10 to 11");
  assert.equal(toLevel, 3, "10 000 left: three like it");
  const across = levelProgress(halfway, 15000);
  assert.equal(across.after.level, 11, "it can cross into the next level");
  assert.equal(levelProgress(450000, 1000).toLevel, null, "level 20 has nowhere to go");
});

test("shares: an even split; with level scaling, the weaker Pokémon get more and the strongest less", () => {
  const rows = [{ level: 8, sr: 5, quantity: 2 }];
  assert.equal(encounterShare(rows, 10, 2), 8000, "2 × 8 000 between 2");
  const context = { scaling: true, partyLevel: 10 };
  const strongest = encounterShare(rows, 10, 2, { context });
  const weaker = encounterShare(rows, 4, 2, { context });
  assert.equal(strongest, Math.round(8000 * levelScaling(8, 10)));
  assert.ok(weaker > 8000 && strongest < 8000, `${weaker} > 8000 > ${strongest}`);
});

test("Exp. Share, house rule: the holder pools its trainer's XP as one more participant, nothing added", () => {
  const shares = [
    { trainer: "ash", xp: 600 },
    { trainer: "ash", xp: 400 },
    { trainer: "misty", xp: 4000 },
    { trainer: "ash", xp: 0, holder: true },
  ];
  assert.deepEqual(poolExpShare(shares), [333, 333, 4000, 333]);
  // Its trainer's Pokémon didn't fight: nothing to share.
  assert.deepEqual(
    poolExpShare([
      { trainer: "misty", xp: 900 },
      { trainer: "ash", xp: 0, holder: true },
    ]),
    [900, 0],
  );
  // Holding it and fighting: just a fighter.
  assert.deepEqual(
    poolExpShare([
      { trainer: "ash", xp: 500 },
      { trainer: "ash", xp: 500 },
    ]),
    [500, 500],
  );
});

test("the reward pays the defeated at full XP and the captured at capture XP", () => {
  const xp = calculatePokemonEncounterXp({ level: 10, sr: 4 });
  assert.equal(
    encounterShare([{ level: 10, sr: 4, quantity: 1, captured: 2 }], 10, 1),
    xp.defeated + 2 * xp.captured,
  );
  assert.equal(
    encounterShare([{ level: 10, sr: 4, quantity: 0 }], 10, 1),
    0,
    "nothing beaten, nothing paid",
  );
  assert.equal(hasCombatResults([{ defeated: 0, captured: 0 }, { defeated: 0 }]), false);
  assert.equal(hasCombatResults([{ defeated: 0, captured: 1 }]), true);
});

test("the trainer's level cap keeps the XP below its level and counts the rest as lost", async () => {
  const { getPokemonExperienceThreshold } =
    await import("../scripts/pokemon/pokemon-experience-service.mjs");
  const start = getPokemonExperienceThreshold(11);
  const roomLeft = getPokemonExperienceThreshold(12) - start;
  const capped = cappedProgress(start, roomLeft + 500, 12);
  assert.equal(capped.after.level, 12);
  assert.equal(capped.lost, 500);
  assert.equal(capped.atCap, false);
  const atCap = cappedProgress(getPokemonExperienceThreshold(12), 300, 12);
  assert.deepEqual([atCap.share, atCap.lost, atCap.atCap], [0, 300, true]);
  assert.equal(cappedProgress(start, 300, null).lost, 0, "no trainer, no cap");
});
