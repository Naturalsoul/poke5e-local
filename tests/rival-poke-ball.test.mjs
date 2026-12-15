import assert from "node:assert/strict";
import test from "node:test";
import { rivalBallWeights, rivalPokeBall } from "../scripts/encounter/rival-poke-ball.mjs";

const draw = (pokemon, count = 4000) => {
  const tally = {};
  for (let index = 0; index < count; index += 1) {
    const ball = rivalPokeBall({ seed: `actor-${index}`, ...pokemon });
    tally[ball] = (tally[ball] ?? 0) + 1;
  }
  return Object.fromEntries(Object.entries(tally).map(([ball, n]) => [ball, n / count]));
};
const share = (tally, balls) => balls.reduce((sum, ball) => sum + (tally[ball] ?? 0), 0);

test("the same Pokémon always comes out of the same ball", () => {
  const pokemon = { seed: "Ab12Cd34", level: 7, types: ["water"], archetypeId: "fisherman" };
  assert.equal(rivalPokeBall(pokemon), rivalPokeBall(pokemon));
});

test("no rival throws a Master, Safari or Dream Ball", () => {
  for (const level of [1, 8, 20]) {
    const weights = rivalBallWeights({ level, types: ["dragon"], archetypeId: "ace-trainer" });
    for (const ball of ["master-ball", "safari-ball", "dream-ball"]) {
      assert.equal(weights[ball], undefined);
    }
  }
});

test("its level sets the everyday ball", () => {
  const low = draw({ level: 3, types: ["normal"] });
  const high = draw({ level: 15, types: ["normal"] });
  assert.ok(low["poke-ball"] > 0.4 && low["ultra-ball"] < 0.05);
  assert.ok(high["ultra-ball"] > high["poke-ball"] * 2);
  assert.equal(high["nest-ball"], undefined);
});

test("about a third come out of a ball made for their type", () => {
  const water = share(draw({ level: 8, types: ["water"] }), ["dive-ball", "lure-ball", "net-ball"]);
  const fairy = share(draw({ level: 8, types: ["fairy"] }), ["moon-ball"]);
  for (const value of [water, fairy]) {
    assert.ok(value > 0.28 && value < 0.39, String(value));
  }
  assert.ok(
    share(draw({ level: 8, types: ["fire"] }), ["dive-ball", "lure-ball", "net-ball"]) < 0.06,
  );
});

test("the trainer's archetype leans towards its own balls", () => {
  const plain = draw({ level: 15, types: ["normal"] })["ultra-ball"];
  const ace = draw({ level: 15, types: ["normal"], archetypeId: "ace-trainer" })["ultra-ball"];
  assert.ok(ace > plain * 1.3);
});

test("a Pokémon saved without level or types still gets a ball", () => {
  assert.equal(typeof rivalPokeBall({ seed: "x", level: undefined, types: [] }), "string");
  assert.ok(rivalBallWeights({})["poke-ball"] > rivalBallWeights({})["ultra-ball"]);
});
