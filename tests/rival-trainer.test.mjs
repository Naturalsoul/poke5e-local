import assert from "node:assert/strict";
import test from "node:test";
import { rivalEncounters, rivalTrainerKey, rivalTrainerOf } from "../scripts/rival-trainer.mjs";

const actor = flags => ({ getFlag: (scope, key) => flags[key] });
const rival = (trainer, extra = {}) => actor({ encounter: { type: "trainer", key: "ruta 6::rangers #1", name: "Rangers #1", trainer }, ...extra });

test("a rival's Pokémon belongs to its encounter's trainer", () => {
  const found = rivalTrainerOf(rival({ id: "trainer-3", name: "Pepe", onField: 2, order: 1 }));
  assert.deepEqual(found, { key: "ruta 6::rangers #1::trainer-3", name: "Pepe", encounterKey: "ruta 6::rangers #1",
    encounterName: "Rangers #1", onField: 2, order: 1 });
});

test("one Pokémon on the field when the encounter does not say", () => {
  assert.equal(rivalTrainerOf(rival({ id: "trainer-3" })).onField, 1);
});

test("wild, caught and player Pokémon have no rival trainer", () => {
  assert.equal(rivalTrainerKey(actor({ encounter: { type: "wild", key: "k" } })), null);
  assert.equal(rivalTrainerKey(actor({})), null);
  assert.equal(rivalTrainerKey(rival({ id: "trainer-3" }, { trainerOwnerUuid: "Actor.flinker" })), null);
  assert.equal(rivalTrainerKey(null), null);
});

test("two trainers with the same id in different encounters are different teams", () => {
  const other = actor({ encounter: { type: "trainer", key: "mt moon::hikers #2", trainer: { id: "trainer-3" } } });
  assert.notEqual(rivalTrainerKey(other), rivalTrainerKey(rival({ id: "trainer-3" })));
});

test("groups the rivals by encounter and trainer, trainers in their encounter order", () => {
  const member = (name, trainer, key = "ruta 6::rangers #1") => ({ name,
    getFlag: (scope, flag) => (flag === "encounter" ? { type: "trainer", key, name: key, trainer } : undefined) });
  const pepe = { id: "trainer-3", name: "Pepe", order: 1 };
  const ana = { id: "trainer-4", name: "Ana", order: 0 };
  const encounters = rivalEncounters([member("Abra", pepe), member("Zubat", ana), member("Pidgey", pepe),
    member("Onix", { id: "trainer-9", name: "Brock" }, "plateada::brock"), actor({ encounter: { type: "wild", key: "k" } })]);
  assert.deepEqual([...encounters.keys()], ["ruta 6::rangers #1", "plateada::brock"]);
  const trainers = encounters.get("ruta 6::rangers #1").trainers;
  assert.deepEqual(trainers.map(trainer => trainer.name), ["Ana", "Pepe"]);
  assert.deepEqual(trainers[1].pokemon.map(pokemon => pokemon.name), ["Abra", "Pidgey"]);
});
