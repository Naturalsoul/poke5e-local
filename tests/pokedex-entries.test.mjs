import assert from "node:assert/strict";
import test from "node:test";
import { countsForPokedex, evolutionFamily, gmDexMarks, pokedexEntries } from "../scripts/pokedex-entries.mjs";

const species = [
  { id: "ivysaur", name: "Ivysaur", dexNumber: 2 },
  { id: "aereon", name: "Aereon", dexNumber: 0 },
  { id: "bulbasaur", name: "Bulbasaur", dexNumber: 1 },
  { id: "pikachu", name: "Pikachu", dexNumber: 25 }
];

test("entries follow the national number, unnumbered species last", () => {
  assert.deepEqual(pokedexEntries(species).map(entry => entry.id), ["bulbasaur", "ivysaur", "pikachu", "aereon"]);
});

test("a player gets no data for unseen species, and caught counts as seen", () => {
  const entries = pokedexEntries(species, { seen: ["ivysaur"], caught: ["pikachu"] });
  assert.deepEqual(entries.map(entry => [entry.id, entry.state, Boolean(entry.species)]), [
    ["bulbasaur", "unknown", false], ["ivysaur", "seen", true], ["pikachu", "caught", true], ["aereon", "unknown", false]
  ]);
});

test("the GM sees every species with its real state", () => {
  const entries = pokedexEntries(species, { isGM: true });
  assert.ok(entries.every(entry => entry.species && entry.state === "unknown"));
});

test("the evolution family starts at the earliest form and follows every branch", () => {
  const evolutions = [
    { from: "eevee", to: "vaporeon" }, { from: "eevee", to: "jolteon" },
    { from: "bulbasaur", to: "ivysaur" }, { from: "ivysaur", to: "venusaur" }
  ];
  assert.deepEqual(evolutionFamily("venusaur", evolutions), ["bulbasaur", "ivysaur", "venusaur"]);
  assert.deepEqual(evolutionFamily("jolteon", evolutions), ["eevee", "vaporeon", "jolteon"]);
  assert.deepEqual(evolutionFamily("pikachu", evolutions), ["pikachu"]);
});

test("the test trainer's Pokémon do not count, whatever its capitals", () => {
  assert.equal(countsForPokedex(" Test "), false);
  assert.equal(countsForPokedex("Tester"), true);
  assert.equal(countsForPokedex(undefined), true);
});

test("the GM marks seen and caught by hand, but not a catch a trainer holds", () => {
  const context = { held: new Set(["pikachu"]), markedCaught: new Set(["eevee"]) };
  assert.deepEqual(gmDexMarks("pikachu", context), []);
  assert.deepEqual(gmDexMarks("eevee", context), ["caught"]);
  assert.deepEqual(gmDexMarks("abra", context), ["seen", "caught"]);
});
