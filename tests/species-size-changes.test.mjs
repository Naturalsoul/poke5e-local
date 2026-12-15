import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  SPECIES_SIZE_CHANGES,
  revisedSpeciesSize,
  revisedTokenSize,
} from "../scripts/pokemon/species-size-changes.mjs";

const WORD = {
  tiny: "tiny",
  sm: "small",
  med: "medium",
  lg: "large",
  huge: "huge",
  grg: "gargantuan",
};
const species = JSON.parse(
  readFileSync(new URL("../data/normalized/pokemon.json", import.meta.url), "utf8"),
).items;

test("species data carries every revised size", () => {
  for (const [id, [, after]] of Object.entries(SPECIES_SIZE_CHANGES)) {
    assert.equal(species.find(each => each.id === id)?.size, WORD[after], id);
  }
});

test("no species is left with a size the builder cannot map", () => {
  assert.deepEqual(
    species.filter(each => !Object.values(WORD).includes(each.size)).map(each => each.id),
    [],
  );
});

test("actors resize only from the old species size", () => {
  assert.equal(revisedSpeciesSize("charizard", "med"), "lg");
  assert.equal(revisedSpeciesSize("charizard", "lg"), null);
  assert.equal(revisedSpeciesSize("charizard", "huge"), null);
  assert.equal(revisedSpeciesSize("pikachu", "tiny"), null);
});

test("placed tokens grow only when still at the old footprint", () => {
  assert.equal(revisedTokenSize("charizard", "lg", 1, 1), 2);
  assert.equal(revisedTokenSize("charizard", "lg", 3, 3), null);
  assert.equal(revisedTokenSize("charizard", "med", 1, 1), null);
  assert.equal(revisedTokenSize("machop", "sm", 0.5, 0.5), 1);
  assert.equal(revisedTokenSize("seviper", "med", 1, 1), null);
});
