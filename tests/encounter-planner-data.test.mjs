import assert from "node:assert/strict";
import test from "node:test";
import {
  buildEncounterDefinition,
  catalogLabel,
  describeMove,
  findSavedEncounter,
  normalizeEncounterStudioTab,
  validateTrainerState,
} from "../scripts/encounter/encounter-planner-data.mjs";
import { mergeTrainerRerollRows } from "../scripts/encounter/encounter-planner-generation.mjs";

test("a reroll keeps locked rows in place and fills the rest in order", () => {
  const current = [{ id: "a", locked: true }, { id: "b" }, { id: "c", locked: true }, { id: "d" }];
  const generated = [{ id: "x" }, { id: "y" }, { id: "z" }];
  assert.deepEqual(
    mergeTrainerRerollRows(current, generated).map(row => row.id),
    ["a", "x", "c", "y", "z"],
  );
  assert.deepEqual(
    mergeTrainerRerollRows(null, generated).map(row => row.id),
    ["x", "y", "z"],
  );
});

test("trainer encounters need named Trainers with at least one Pokémon", () => {
  const trainer = { id: "t1", name: "Brock" };
  assert.equal(validateTrainerState({ type: "wild", trainers: [], rows: [] }), null);
  assert.match(
    validateTrainerState({ type: "trainer", trainers: [], rows: [] }),
    /al menos un Entrenador/,
  );
  assert.match(
    validateTrainerState({ type: "trainer", trainers: [{ id: "t1", name: " " }], rows: [] }),
    /nombre/,
  );
  assert.match(
    validateTrainerState({ type: "trainer", trainers: [trainer], rows: [] }),
    /"Brock" requiere/,
  );
  assert.equal(
    validateTrainerState({ type: "trainer", trainers: [trainer], rows: [{ trainerId: "t1" }] }),
    null,
  );
});

test("the encounter definition groups rows under their Trainer", () => {
  const row = {
    pokemonId: "onix",
    level: 12,
    quantity: 1,
    trainerId: "t1",
    abilityId: " Sturdy ",
    itemId: "",
    moveIds: ["tackle"],
  };
  const state = {
    encounterKey: "k1",
    type: "trainer",
    optional: true,
    trainers: [{ id: "t1", name: " Brock ", archetypeId: "missing" }],
    rows: [row, { ...row, trainerId: "t2" }],
  };
  const definition = buildEncounterDefinition(state, "Pewter", "Gym");
  assert.equal(definition.optional, true);
  assert.deepEqual(definition.pokemon, []);
  assert.equal(definition.trainers.length, 1);
  const [brock] = definition.trainers;
  assert.equal(brock.name, "Brock");
  assert.equal(brock.archetypeId, "generic");
  assert.equal(brock.pokemon.length, 1);
  assert.equal(brock.pokemon[0].abilityId, "sturdy");
  assert.equal(brock.pokemon[0].itemId, null);
  assert.equal(brock.pokemon[0].itemResolved, false);
  assert.deepEqual(brock.pokemon[0].moveIds, ["tackle"]);

  const wild = buildEncounterDefinition(
    { ...state, type: "wild", optional: "yes" },
    "Route 1",
    "Grass",
  );
  assert.equal(wild.optional, false);
  assert.equal(wild.pokemon.length, 2);
  assert.deepEqual(wild.trainers, []);
});

test("biomes read in Spanish only when the module language is Spanish", () => {
  assert.equal(catalogLabel("polar-sea", "es"), "Mar polar");
  assert.equal(catalogLabel("bandland", "es"), "Tierras baldías");
  assert.equal(catalogLabel("polar-sea", "en"), "Polar Sea");
  assert.equal(catalogLabel("Kanto", "es"), "Kanto");
});

test("the old Entrenadores and Estrategia tabs open Sortear, or Composición in a wild encounter", () => {
  assert.equal(normalizeEncounterStudioTab("trainers", true), "generator");
  assert.equal(normalizeEncounterStudioTab("strategy", true), "generator");
  assert.equal(normalizeEncounterStudioTab("strategy", false), "composition");
  assert.equal(normalizeEncounterStudioTab("options", false), "options");
  assert.equal(normalizeEncounterStudioTab("nope", true), "composition");
});

test("a Move's line says how it is used and, at the level, its damage or its effect", () => {
  const tackle = {
    activation: { type: "action" },
    range: { raw: "melee" },
    attack: { scope: "melee" },
    damage: { dice: { 1: "1d6", 5: "1d10", 10: "2d8" }, modifier: "MOVE", type: ["normal"] },
  };
  assert.match(describeMove(tackle, 7, "es"), /^Acción · cuerpo a cuerpo · ataque · 1d10 \+ MOV /);
  const growl = {
    activation: { type: "bonus" },
    range: { raw: "self (30ft radius)" },
    save: { attribute: ["wis"] },
    description: { es: ["Gruñes con fuerza. Los enemigos pierden ánimo."] },
  };
  assert.equal(
    describeMove(growl, 3, "es"),
    "Acción adicional · personal (radio de 30 pies) · salvación de SAB · Gruñes con fuerza.",
  );
  // Some Moves keep one word, not a list, as their damage type.
  const heal = {
    activation: { type: "action" },
    range: { raw: "varies" },
    damage: { dice: { 1: "1d8" }, modifier: "MOVE", type: "healing" },
  };
  assert.equal(describeMove(heal, 1, "es"), "Acción · variable · 1d8 + MOV de curación");
  assert.equal(
    describeMove({ ...heal, damage: { ...heal.damage, type: "typeless" } }, 1, "es"),
    "Acción · variable · 1d8 + MOV",
  );
});

test("the library search finds a saved encounter by «name · place», and nothing while half typed", () => {
  const saved = [
    { key: "a", name: "Emboscada", location: "Ruta 3" },
    { key: "b", name: "Emboscada", location: "Ruta 4" },
  ];
  assert.equal(findSavedEncounter(saved, " Emboscada · Ruta 4 ")?.key, "b");
  assert.equal(findSavedEncounter(saved, "Embos"), null);
  assert.equal(findSavedEncounter(saved, ""), null);
});
