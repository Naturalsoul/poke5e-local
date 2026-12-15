import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";

import {
  createTrainer,
  evolutionItem,
  installPokemonWorld,
  ownedPokemon,
  visibleState,
} from "./helpers/pokemon-world.mjs";

const MODULE_ID = "poke5e-local";

let world = installPokemonWorld();

const { importPokemon } = await import("../scripts/import/pokemon-import-service.mjs");
const { buildMoveItem } = await import("../scripts/import/builder.mjs");
const { repository } = await import("../scripts/import/pokemon-repository.mjs");
const { getPokemonLevelUpPreview, levelUpPokemon } =
  await import("../scripts/pokemon/pokemon-level-up-service.mjs");

beforeEach(t => {
  t.mock.method(console, "log", () => {});
  t.mock.method(console, "warn", () => {});
  t.mock.method(console, "debug", () => {});
  world = installPokemonWorld();
});

const progressionOf = pokemon => pokemon.getFlag(MODULE_ID, "pokemonProgression");
const levelOf = pokemon => pokemon.getFlag(MODULE_ID, "level");
const hpOf = pokemon => {
  const { value, max, temp } = pokemon.system.attributes.hp;
  return { value, max, temp };
};

const evolveInto = (candidateKey, extra = {}) => ({
  evolve: true,
  evolutionKey: candidateKey,
  ...extra,
});

async function ninetalesKey(pokemon) {
  const { getPokemonEvolutionPreview } =
    await import("../scripts/pokemon/pokemon-evolution-service.mjs");
  return (await getPokemonEvolutionPreview(pokemon)).candidates[0].key;
}

test("a level up adds the rolled HP and records the roll", async () => {
  const abra = await ownedPokemon("abra", 5, { hp: { value: 30, temp: 4 } });
  world.rolls.push(5);

  const result = await levelUpPokemon(abra);

  assert.equal(result.pokemon, abra);
  assert.deepEqual([result.previousLevel, result.level], [5, 6]);
  assert.deepEqual(result.hpGain, { dieSides: 6, dieResult: 5, conModifier: -1, total: 4 });
  assert.equal(result.evolution, null);
  assert.equal(levelOf(abra), 6);
  // 10 HP were missing and still are; temporary HP stay.
  assert.deepEqual(hpOf(abra), { value: 34, max: 44, temp: 4 });
  assert.deepEqual(progressionOf(abra), {
    experience: { version: 1, total: 12000 },
    version: 3,
    baseLevel: 5,
    baseHpMax: 40,
    hpGains: { 6: { dieSides: 6, dieResult: 5 } },
    abilityScoreGains: { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 },
    abilityScoreIncreaseHistory: {},
  });
});

test("a negative CON modifier never lowers the gain below 1", async () => {
  const abra = await ownedPokemon("abra", 5);
  world.rolls.push(1);
  assert.equal((await levelUpPokemon(abra)).hpGain.total, 1);
  assert.deepEqual(hpOf(abra), { value: 41, max: 41, temp: 0 });
});

test("a fainted Pokémon stays at 0 HP", async () => {
  const abra = await ownedPokemon("abra", 5, { hp: { value: 0 } });
  world.rolls.push(6);
  await levelUpPokemon(abra);
  assert.deepEqual(hpOf(abra), { value: 0, max: 45, temp: 0 });
});

test("two level ups in a row keep both rolls", async () => {
  const abra = await ownedPokemon("abra", 5);
  await abra.setFlag(MODULE_ID, "pokemonProgression", { experience: { version: 1, total: 20000 } });
  world.rolls.push(3, 4);
  await levelUpPokemon(abra);
  await levelUpPokemon(abra);
  assert.deepEqual(progressionOf(abra).hpGains, {
    6: { dieSides: 6, dieResult: 3 },
    7: { dieSides: 6, dieResult: 4 },
  });
  assert.equal(progressionOf(abra).baseLevel, 5);
  assert.equal(hpOf(abra).max, 40 + 2 + 3);
});

test("the ability increase follows the evolution line, and CON also raises earlier HP", async () => {
  const vulpix = await ownedPokemon("alolan-vulpix", 7);
  const preview = await getPokemonLevelUpPreview(vulpix);
  assert.deepEqual(
    (({ required, kind, points, cap, evolutionStages }) => ({
      required,
      kind,
      points,
      cap,
      evolutionStages,
    }))(preview.abilityScoreIncrease),
    { required: true, kind: "standard", points: 3, cap: 20, evolutionStages: 2 },
  );

  world.rolls.push(4);
  const result = await levelUpPokemon(vulpix, { abilityScoreIncreases: { con: 1, dex: 2 } });

  assert.equal(vulpix.system.abilities.con.value, 12);
  assert.equal(vulpix.system.abilities.dex.value, 14);
  // CON went from +0 to +1: one HP for each of the 7 earlier levels, and 4 + 1 for this one.
  assert.equal(result.retroactiveConAdjustment, 7);
  assert.equal(hpOf(vulpix).max, 40 + 7 + 5);
  assert.deepEqual(progressionOf(vulpix).abilityScoreIncreaseHistory[8].increases, {
    str: 0,
    dex: 2,
    con: 1,
    int: 0,
    wis: 0,
    cha: 0,
  });
});

test("a wrong ability distribution is refused before anything is written", async () => {
  const vulpix = await ownedPokemon("alolan-vulpix", 7);
  for (const [abilityScoreIncreases, message] of [
    [{}, /exactamente 3 puntos/],
    [{ dex: 4 }, /exactamente 3 puntos/],
    [{ dex: -1, con: 4 }, /entero no negativo/],
    [{ dex: 1.5, con: 1.5 }, /entero no negativo/],
  ]) {
    await assert.rejects(levelUpPokemon(vulpix, { abilityScoreIncreases }), message);
  }
  assert.deepEqual(vulpix.calls, []);
});

test("level 20 raises the cap to 30 from SR 15 and to 22 below it", async () => {
  const articuno = await ownedPokemon("articuno", 19);
  const abra = await ownedPokemon("abra", 19);
  const peak = async pokemon => {
    const { kind, points, cap } = (await getPokemonLevelUpPreview(pokemon)).abilityScoreIncrease;
    return { kind, points, cap };
  };
  assert.deepEqual(await peak(articuno), { kind: "peak-power", points: 4, cap: 30 });
  assert.deepEqual(await peak(abra), { kind: "peak-power", points: 2, cap: 22 });

  world.rolls.push(6);
  await levelUpPokemon(articuno, { abilityScoreIncreases: { str: 4 } });
  assert.equal(articuno.system.abilities.str.value, 22);
});

test("level ups that are not due are refused before anything is written", async () => {
  const lacking = await ownedPokemon("abra", 5);
  await lacking.setFlag(MODULE_ID, "pokemonProgression", {
    experience: { version: 1, total: 11000 },
  });
  lacking.calls = [];
  await assert.rejects(levelUpPokemon(lacking), /todavía necesita 1000 XP para subir a Nv\. 6/);

  const capped = await ownedPokemon("abra", 5, { trainer: await createTrainer({ level: 5 }) });
  await assert.rejects(levelUpPokemon(capped), /nivel de su Entrenador \(Nv\. 5\)/);

  const maxed = await ownedPokemon("abra", 20);
  await assert.rejects(levelUpPokemon(maxed), /hasta nivel 20/);

  const { actor: wild } = await importPokemon("abra", { level: 6 });
  wild.calls = [];
  await assert.rejects(levelUpPokemon(wild), /no pertenece a ningún Trainer/);

  for (const pokemon of [lacking, capped, maxed, wild]) {
    assert.deepEqual(pokemon.calls, []);
  }
});

async function teachTackle(pokemon) {
  const move = buildMoveItem(
    repository.moves.find(entry => entry.id === "tackle"),
    { id: "abra", types: ["psychic"], primaryType: "psychic", combat: { attributes: {} } },
    5,
    "es",
  );
  move.flags[MODULE_ID].importManaged = false;
  move.system.uses.spent = 2;
  return (await pokemon.createEmbeddedDocuments("Item", [move]))[0];
}

test("known Moves, spent PP, Ability, nickname and nature survive a level up", async () => {
  const abra = await ownedPokemon("abra", 5, { abilityId: "synchronize" });
  const created = await teachTackle(abra);
  await abra.setFlag(MODULE_ID, "nickname", "Cuchara");
  await abra.setFlag(MODULE_ID, "nature", { id: "bold", roll: 12 });
  world.rolls.push(3);

  const result = await levelUpPokemon(abra);

  assert.equal(result.movesRefreshed, 2);
  assert.equal(abra.items.get(created.id).system.uses.spent, 2);
  assert.equal(abra.name, "Cuchara");
  assert.equal(abra.getFlag(MODULE_ID, "activeAbilityId"), "synchronize");
  assert.deepEqual(abra.getFlag(MODULE_ID, "nature"), { id: "bold", roll: 12 });
});

test("evolving while leveling uses the new species and spends the stone last", async () => {
  const trainer = await createTrainer({ items: [evolutionItem("ice-stone", 2)] });
  const vulpix = await ownedPokemon("alolan-vulpix", 7, { trainer, abilityId: "snow-cloak" });
  const evolution = evolveInto(await ninetalesKey(vulpix), {
    abilityScoreIncreases: { str: 4, dex: 4, wis: 4 },
  });
  world.rolls.push(10);

  const result = await levelUpPokemon(vulpix, { evolution, abilityScoreIncreases: { cha: 3 } });

  assert.equal(vulpix.getFlag(MODULE_ID, "sourceId"), "alolan-ninetales");
  assert.equal(levelOf(vulpix), 8);
  assert.deepEqual(result.evolution, {
    from: "alolan-vulpix",
    to: "alolan-ninetales",
    evolutionPoints: 12,
    hpBonus: 16,
    activeAbilityId: "snow-cloak",
    consumedItems: ["ice-stone"],
  });
  // Ninetales rolls a d10 where Vulpix rolled a d6.
  assert.deepEqual(result.hpGain, { dieSides: 10, dieResult: 10, conModifier: 0, total: 10 });
  assert.deepEqual(hpOf(vulpix), { value: 66, max: 66, temp: 0 });
  assert.equal(vulpix.system.abilities.str.value, 14);
  assert.equal(vulpix.system.abilities.cha.value, 15);
  assert.equal(trainer.items[0].system.quantity, 1);
  const { evolutionHistory, hpGains } = progressionOf(vulpix);
  assert.deepEqual([evolutionHistory.length, evolutionHistory[0].level], [1, 8]);
  assert.deepEqual(hpGains, { 8: { dieSides: 10, dieResult: 10 } });
});

test("a failure after evolving brings the old species back and keeps the stone", async () => {
  const trainer = await createTrainer({ items: [evolutionItem("ice-stone")] });
  const vulpix = await ownedPokemon("alolan-vulpix", 7, {
    trainer,
    abilityId: "snow-cloak",
    hp: { value: 25, temp: 3 },
  });
  const evolution = evolveInto(await ninetalesKey(vulpix), {
    abilityScoreIncreases: { str: 4, dex: 4, wis: 4 },
  });
  const before = visibleState(vulpix);
  world.rolls.push(10);
  // Evolution leaves 56 max HP; only the level up itself writes 66.
  vulpix.failOnce(
    (operation, data) => operation === "update" && data["system.attributes.hp.max"] === 66,
    "boom",
  );

  await assert.rejects(
    levelUpPokemon(vulpix, { evolution, abilityScoreIncreases: { cha: 3 } }),
    /^Error: boom$/,
  );

  assert.deepEqual(visibleState(vulpix), before);
  assert.equal(trainer.items[0].system.quantity, 1);
});

test("a failed rollback reports both errors", async () => {
  const trainer = await createTrainer({ items: [evolutionItem("ice-stone")] });
  const vulpix = await ownedPokemon("alolan-vulpix", 7, { trainer, abilityId: "snow-cloak" });
  const evolution = evolveInto(await ninetalesKey(vulpix), {
    abilityScoreIncreases: { str: 4, dex: 4, wis: 4 },
  });
  world.rolls.push(10);
  const writes = max => (operation, data) =>
    operation === "update" && data["system.attributes.hp.max"] === max;
  vulpix.failOnce(writes(66), "boom");
  vulpix.failOnce(writes(40), "rollback boom");

  await assert.rejects(
    levelUpPokemon(vulpix, { evolution, abilityScoreIncreases: { cha: 3 } }),
    error => {
      assert.ok(error instanceof AggregateError);
      assert.deepEqual(
        error.errors.map(entry => entry.message),
        ["boom", "rollback boom"],
      );
      return true;
    },
  );
});

test("a failure at any write of a level up without evolution restores the Pokémon", async () => {
  const increases = { abilityScoreIncreases: { con: 1, dex: 2 } };
  const prepare = async () => {
    const vulpix = await ownedPokemon("alolan-vulpix", 7, {
      abilityId: "snow-cloak",
      hp: { value: 25, temp: 3 },
    });
    await teachTackle(vulpix);
    vulpix.calls = [];
    world.rolls.length = 0;
    world.rolls.push(4);
    return vulpix;
  };
  const sample = await prepare();
  await levelUpPokemon(sample, increases);
  const { calls } = sample;
  assert.ok(calls.length > 5);

  for (const [point, operation] of calls.entries()) {
    // The importer recovers by itself when its own item deletion, the first one, fails.
    if (point === calls.indexOf("deleteItem")) {
      continue;
    }
    const vulpix = await prepare();
    const before = visibleState(vulpix);
    const ids = vulpix.items.map(item => item.id).sort();
    vulpix.failOnce(() => vulpix.calls.length === point + 1, `boom ${point}`);
    await assert.rejects(levelUpPokemon(vulpix, increases), { message: `boom ${point}` });
    assert.deepEqual(visibleState(vulpix), before, `write ${point}: ${operation}`);
    assert.deepEqual(vulpix.items.map(item => item.id).sort(), ids);
  }
});

test("a level up whose restore also fails reports both errors", async () => {
  const abra = await ownedPokemon("abra", 5);
  world.rolls.push(5);
  abra.failOnce((_operation, data) => data["system.attributes.hp.max"] === 44, "boom");
  abra.failOnce(operation => operation === "update" && abra.failures.length === 1, "restore boom");
  await assert.rejects(levelUpPokemon(abra), error => {
    assert.deepEqual(
      error.errors?.map(entry => entry.message),
      ["boom", "restore boom"],
    );
    return true;
  });
});
