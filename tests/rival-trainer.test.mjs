import assert from "node:assert/strict";
import test from "node:test";
import {
  encounterPlaces,
  pickableEncounters,
  placeOf,
  rivalEncounters,
  rivalTrainerKey,
  rivalTrainerOf,
  speciesName,
} from "../scripts/encounter/rival-trainer.mjs";

const actor = flags => ({ getFlag: (scope, key) => flags[key] });
const rival = (trainer, extra = {}) =>
  actor({
    encounter: { type: "trainer", key: "ruta 6::rangers #1", name: "Rangers #1", trainer },
    ...extra,
  });

test("a rival's Pokémon belongs to its encounter's trainer", () => {
  const found = rivalTrainerOf(rival({ id: "trainer-3", name: "Pepe", onField: 2, order: 1 }));
  assert.deepEqual(found, {
    key: "ruta 6::rangers #1::trainer-3",
    name: "Pepe",
    encounterKey: "ruta 6::rangers #1",
    encounterName: "Rangers #1",
    onField: 2,
    archetypeId: null,
    order: 1,
  });
});

test("one Pokémon on the field when the encounter does not say", () => {
  assert.equal(rivalTrainerOf(rival({ id: "trainer-3" })).onField, 1);
});

test("wild, caught and player Pokémon have no rival trainer", () => {
  assert.equal(rivalTrainerKey(actor({ encounter: { type: "wild", key: "k" } })), null);
  assert.equal(rivalTrainerKey(actor({})), null);
  assert.equal(
    rivalTrainerKey(rival({ id: "trainer-3" }, { trainerOwnerUuid: "Actor.flinker" })),
    null,
  );
  assert.equal(rivalTrainerKey(null), null);
});

test("two trainers with the same id in different encounters are different teams", () => {
  const other = actor({
    encounter: { type: "trainer", key: "mt moon::hikers #2", trainer: { id: "trainer-3" } },
  });
  assert.notEqual(rivalTrainerKey(other), rivalTrainerKey(rival({ id: "trainer-3" })));
});

test("groups the rivals by encounter and trainer, trainers in their encounter order", () => {
  const member = (name, trainer, key = "ruta 6::rangers #1") => ({
    name,
    getFlag: (scope, flag) =>
      flag === "encounter" ? { type: "trainer", key, name: key, trainer } : undefined,
  });
  const pepe = { id: "trainer-3", name: "Pepe", order: 1 };
  const ana = { id: "trainer-4", name: "Ana", order: 0 };
  const encounters = rivalEncounters([
    member("Abra", pepe),
    member("Zubat", ana),
    member("Pidgey", pepe),
    member("Onix", { id: "trainer-9", name: "Brock" }, "plateada::brock"),
    actor({ encounter: { type: "wild", key: "k" } }),
  ]);
  assert.deepEqual([...encounters.keys()], ["ruta 6::rangers #1", "plateada::brock"]);
  const trainers = encounters.get("ruta 6::rangers #1").trainers;
  assert.deepEqual(
    trainers.map(trainer => trainer.name),
    ["Ana", "Pepe"],
  );
  assert.deepEqual(
    trainers[1].pokemon.map(pokemon => pokemon.name),
    ["Abra", "Pidgey"],
  );
});

test("places read as on a sign and names lose the generated level", () => {
  assert.equal(placeOf("ruta a lavanda::hikers #1"), "Ruta a Lavanda");
  assert.equal(placeOf("escondite guarderia::x"), "Escondite Guarderia");
  assert.equal(placeOf("ss anne::marineros #1"), "Ss Anne");
  assert.equal(speciesName("Koffing (Lv. 5)"), "Koffing");
  assert.equal(speciesName("Mr. Mime"), "Mr. Mime");
});

test("the scene's Pokémon tell which places to show", () => {
  const places = encounterPlaces([
    actor({ encounter: { type: "wild", key: "ruta a lavanda::salvajes #6" } }),
    actor({}),
    null,
  ]);
  assert.deepEqual([...places], ["Ruta a Lavanda"]);
});

test("picks encounters by search, place or recent use", () => {
  const encounter = (key, name, trainers) => ({
    key,
    name,
    trainers: trainers.map(each => ({ name: each })),
  });
  const all = [
    encounter("mt moon::hikers #2", "Hikers #2", ["Miles"]),
    encounter("torre pokemon::sr fuji", "Sr Fuji", ["Sr Fuji"]),
    encounter("bill::policias #1", "Policías #1", ["Ryudan"]),
  ];
  assert.deepEqual(
    pickableEncounters(all, { query: "POLICIAS" }).map(each => each.name),
    ["Policías #1"],
  );
  assert.deepEqual(
    pickableEncounters(all, { query: "moon miles" }).map(each => each.name),
    ["Hikers #2"],
  );
  assert.deepEqual(
    pickableEncounters(all, { place: "Torre Pokemon" }).map(each => each.name),
    ["Sr Fuji"],
  );
  assert.deepEqual(
    pickableEncounters(all, {
      place: "recent",
      recent: ["bill::policias #1", "gone", "mt moon::hikers #2"],
    }).map(each => each.name),
    ["Policías #1", "Hikers #2"],
  );
});
