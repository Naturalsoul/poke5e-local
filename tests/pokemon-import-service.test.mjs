import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";

import { createTrainer, installPokemonWorld, ownedPokemon } from "./helpers/pokemon-world.mjs";

const MODULE_ID = "poke5e-local";

let world = installPokemonWorld();

const { importPokemon, rebuildPokemonAsSpecies } =
  await import("../scripts/import/pokemon-import-service.mjs");

beforeEach(t => {
  t.mock.method(console, "log", () => {});
  t.mock.method(console, "warn", () => {});
  t.mock.method(console, "debug", () => {});
  world = installPokemonWorld();
});

const flag = (document, key) => document.getFlag(MODULE_ID, key);
const score = (pokemon, ability) => pokemon.system.abilities[ability].value;

function folderPath(actor) {
  const names = [];
  for (let { folder } = actor; folder; { folder } = folder) {
    names.unshift(flag(folder, "kind"));
  }
  return names;
}

test("a new Pokémon lands in its species folder, sorted by level", async () => {
  const { status, actor, level, pokemon } = await importPokemon("abra", { level: 5 });

  assert.deepEqual([status, level, pokemon.id], ["created", 5, "abra"]);
  assert.deepEqual([flag(actor, "sourceId"), flag(actor, "level")], ["abra", 5]);
  assert.equal(actor.sort, 500000);
  assert.deepEqual(folderPath(actor), [
    "pokemon-root",
    "pokemon-type",
    "pokemon-sr",
    "pokemon-species",
  ]);
  assert.equal(flag(actor.folder, "sourceId"), "abra");
});

test("folders are reused by later imports", async () => {
  const { actor: first } = await importPokemon("abra", { level: 5 });
  const count = world.folders.length;
  const { actor: second } = await importPokemon("abra", { level: 6 });
  assert.equal(world.folders.length, count);
  assert.equal(second.folder, first.folder);
});

test("the level stays between the species minimum and 20", async () => {
  const levelFor = async (id, level) => (await importPokemon(id, { level })).level;
  assert.equal(await levelFor("articuno", 3), 15);
  assert.equal(await levelFor("articuno", undefined), 15);
  assert.equal(await levelFor("abra", 99), 20);
  assert.equal(await levelFor("abra", 5.9), 5);
  assert.equal(await levelFor("kadabra", "x"), 5);
});

test("an existing Pokémon is skipped unless an update or a new copy is asked for", async () => {
  const { actor } = await importPokemon("abra", { level: 5 });
  actor.calls = [];

  const skipped = await importPokemon("abra", { level: 5 });
  assert.deepEqual([skipped.status, skipped.actor], ["skipped", actor]);
  const targeted = await importPokemon("abra", { level: 8, targetActor: actor });
  assert.deepEqual([targeted.status, targeted.level], ["skipped", 8]);
  assert.deepEqual(actor.calls, []);

  const updated = await importPokemon("abra", { level: 5, updateExisting: true });
  assert.deepEqual([updated.status, updated.actor], ["updated", actor]);

  const copy = await importPokemon("abra", { level: 5, createNewInstance: true });
  assert.equal(copy.status, "created");
  assert.notEqual(copy.actor, actor);
  assert.equal(world.actors.length, 2);
});

test("an update never guesses between several copies nor takes a trainer's Pokémon", async () => {
  const owned = await ownedPokemon("abra", 5);
  await assert.rejects(
    importPokemon("abra", { level: 5, updateExisting: true }),
    /todas sus instancias pertenecen a Trainers/,
  );

  const { actor: free } = await importPokemon("abra", { level: 5, createNewInstance: true });
  const updated = await importPokemon("abra", { level: 5, updateExisting: true });
  assert.equal(updated.actor, free);

  await importPokemon("abra", { level: 5, createNewInstance: true });
  await assert.rejects(
    importPokemon("abra", { level: 5, updateExisting: true }),
    /Existen 2 instancias libres/,
  );
  assert.deepEqual(owned.calls, []);
});

test("Pokémon made for an encounter do not count as existing", async () => {
  const { actor } = await importPokemon("abra", { level: 5 });
  await actor.setFlag(MODULE_ID, "encounter", { key: "encounter-1" });
  assert.equal((await importPokemon("abra", { level: 5 })).status, "created");
});

test("invalid requests are refused", async () => {
  const { actor } = await importPokemon("abra", { level: 5 });
  actor.calls = [];
  const update = { updateExisting: true, targetActor: actor };
  await assert.rejects(importPokemon("missingno"), /Pokémon no encontrado: missingno/);
  await assert.rejects(importPokemon({ name: "x" }), /Pokémon inválido/);
  await assert.rejects(
    importPokemon("abra", { ...update, createNewInstance: true }),
    /no pueden utilizarse simultáneamente/,
  );
  await assert.rejects(importPokemon("kadabra", update), /no corresponde al Pokémon solicitado/);
  await assert.rejects(
    importPokemon("abra", { ...update, targetActor: actor.items[0] }),
    /no corresponde al Pokémon solicitado/,
  );
  assert.deepEqual(actor.calls, []);
  assert.equal(world.actors.length, 1);
});

test("a trainer's Pokémon stays in its folder and a free one goes back to its species", async () => {
  const party = await Folder.create({ name: "Equipo", type: "Actor" });
  const owned = await ownedPokemon("abra", 5);
  const { actor: free } = await importPokemon("abra", { level: 5, createNewInstance: true });
  for (const actor of [owned, free]) {
    await actor.update({ folder: party.id, sort: 7 });
    await importPokemon("abra", { level: 6, updateExisting: true, targetActor: actor });
  }
  assert.deepEqual([owned.folder, owned.sort], [party, 7]);
  assert.deepEqual([flag(free.folder, "sourceId"), free.sort], ["abra", 600000]);
});

test("an update keeps the individual's identity and missing HP", async () => {
  const abra = await ownedPokemon("abra", 5, { abilityId: "synchronize", hp: { temp: 4 } });
  const identity = {
    nickname: "Cuchara",
    nature: { id: "bold", roll: 12 },
    gender: { id: "female", roll: 2 },
    heldItemId: "item-1",
    knownMoveIds: ["teleport"],
    extraMoveSlots: 1,
  };
  await abra.update({ [`flags.${MODULE_ID}`]: identity });
  const { max } = (await importPokemon("abra", { level: 5, createNewInstance: true })).actor.system
    .attributes.hp;
  await abra.update({ "system.attributes.hp": { value: max - 6, max } });

  await importPokemon("abra", { level: 5, updateExisting: true, targetActor: abra });

  assert.equal(abra.name, "Cuchara");
  for (const [key, value] of Object.entries(identity)) {
    assert.deepEqual(flag(abra, key), value, key);
  }
  assert.equal(flag(abra, "activeAbilityId"), "synchronize");
  const { hp } = abra.system.attributes;
  assert.deepEqual([hp.value, hp.max, hp.temp], [max - 6, max, 4]);
});

test("stored gains, base scores and proficiencies apply unless the caller gives others", async () => {
  const abra = await ownedPokemon("abra", 5);
  await abra.setFlag(MODULE_ID, "pokemonProgression", {
    abilityScoreBase: { str: 11, dex: 14, con: 12, int: 15, wis: 12, cha: 10 },
    abilityScoreGains: { int: 2 },
    retainedProficiencies: {
      savingThrows: ["con"],
      skills: { ath: { value: 1, ability: "str" } },
    },
  });
  const update = { updateExisting: true, targetActor: abra, level: 5 };
  const result = () => ({
    str: score(abra, "str"),
    int: score(abra, "int"),
    con: abra.system.abilities.con.proficient,
    ath: abra.system.skills.ath?.value ?? 0,
  });

  await importPokemon("abra", update);
  assert.deepEqual(result(), { str: 11, int: 17, con: 1, ath: 1 });

  await importPokemon("abra", {
    ...update,
    abilityScoreBase: { str: 8, int: 13 },
    abilityScoreGains: { int: 1 },
    additionalSavingThrows: [],
  });
  const { str, int, con } = result();
  assert.deepEqual({ str, int, con }, { str: 8, int: 14, con: 0 });
});

test("rebuilding as another species keeps the Actor and respects the minimum level", async () => {
  const abra = await ownedPokemon("abra", 5, { trainer: await createTrainer() });
  const { uuid } = abra;

  const { actor, status } = await rebuildPokemonAsSpecies(abra, "kadabra", { level: 6 });
  assert.deepEqual([status, actor, actor.uuid], ["updated", abra, uuid]);
  assert.deepEqual([flag(abra, "sourceId"), flag(abra, "level")], ["kadabra", 6]);

  abra.calls = [];
  await assert.rejects(rebuildPokemonAsSpecies(abra, "articuno"), /como mínimo Nv\. 15/);
  await assert.rejects(rebuildPokemonAsSpecies(abra, "abra", { level: 21 }), /nivel válido/);
  await assert.rejects(rebuildPokemonAsSpecies(abra, "missingno"), /Pokémon no encontrado/);
  await assert.rejects(
    rebuildPokemonAsSpecies(await Actor.create({ name: "x" }), "abra"),
    /requiere un Actor Pokémon/,
  );
  assert.deepEqual(abra.calls, []);
});
