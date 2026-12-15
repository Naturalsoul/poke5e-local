import assert from "node:assert/strict";
import test from "node:test";

const { EncounterRandomCatalog } =
  await import("../scripts/encounter/encounter-random-catalog.mjs");

test("the misspelt bandland is listed and matched as badland", () => {
  const catalog = new EncounterRandomCatalog([
    { id: 1, habitat: { regions: ["kanto"], biomes: ["badland"] } },
    { id: 2, habitat: { regions: ["kanto"], biomes: ["bandland"] } },
  ]);
  assert.deepEqual(catalog.biomes("kanto"), ["badland"]);
});
