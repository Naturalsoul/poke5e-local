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

installPokemonWorld();

const { evolvePokemonForLevelUp, evolvePokemonOnDemand, getPokemonEvolutionPreview } =
  await import("../scripts/pokemon/pokemon-evolution-service.mjs");

beforeEach(t => {
  t.mock.method(console, "log", () => {});
  t.mock.method(console, "warn", () => {});
  t.mock.method(console, "debug", () => {});
  installPokemonWorld();
});

const sourceIdOf = pokemon => pokemon.getFlag(MODULE_ID, "sourceId");
const progressionOf = pokemon => pokemon.getFlag(MODULE_ID, "pokemonProgression");
const NINETALES_POINTS = { str: 4, dex: 4, wis: 4 };

async function vulpixWithStone({ level = 8, quantity = 1, ...options } = {}) {
  const trainer = await createTrainer({ items: [evolutionItem("ice-stone", quantity)] });
  const pokemon = await ownedPokemon("alolan-vulpix", level, {
    trainer,
    abilityId: "snow-cloak",
    ...options,
  });
  trainer.calls = [];
  return { trainer, pokemon };
}

async function candidateOf(pokemon, options = { onDemand: true }) {
  return (await getPokemonEvolutionPreview(pokemon, options)).candidates[0];
}

test("the preview needs both the level and the stone", async () => {
  const { pokemon } = await vulpixWithStone({ level: 7 });
  const now = await candidateOf(pokemon);
  assert.deepEqual([now.to, now.eligible], ["alolan-ninetales", false]);
  const onLevelUp = await candidateOf(pokemon, {});
  assert.deepEqual(
    [onLevelUp.eligible, onLevelUp.evolutionPoints, onLevelUp.requiredItemIds],
    [true, 12, ["ice-stone"]],
  );

  const { pokemon: withoutStone } = await vulpixWithStone({ quantity: 0 });
  assert.equal((await candidateOf(withoutStone)).eligible, false);
});

test("the Ability stays when the new species has it and must be chosen otherwise", async () => {
  const keeps = await ownedPokemon("abra", 6, { abilityId: "inner-focus" });
  const candidate = await candidateOf(keeps);
  assert.deepEqual(
    [candidate.currentAbilityValid, candidate.abilitySelectionRequired],
    [true, false],
  );

  const chooses = await ownedPokemon("abra", 6);
  const { key, abilitySelectionRequired, abilityChoices } = await candidateOf(chooses);
  assert.equal(abilitySelectionRequired, true);
  // Magic Guard is hidden and was never granted.
  assert.deepEqual(
    abilityChoices.map(choice => choice.id),
    ["synchronize", "inner-focus"],
  );

  chooses.calls = [];
  const choices = { evolutionKey: key, abilityScoreIncreases: { int: 4, wis: 4, dex: 2 } };
  await assert.rejects(evolvePokemonOnDemand(chooses, choices), /Debes elegir una Ability/);
  await assert.rejects(
    evolvePokemonOnDemand(chooses, { ...choices, activeAbilityId: "magic-guard" }),
    /magic-guard no está disponible/,
  );
  assert.deepEqual(chooses.calls, []);

  const result = await evolvePokemonOnDemand(chooses, {
    ...choices,
    activeAbilityId: "inner-focus",
  });
  assert.equal(result.activeAbilityId, "inner-focus");
  assert.equal(chooses.getFlag(MODULE_ID, "activeAbilityId"), "inner-focus");
});

test("evolving on demand keeps the level, adds 2 HP per level and spends the last stone", async () => {
  const { trainer, pokemon } = await vulpixWithStone({ hp: { value: 30, temp: 2 } });
  const { key } = await candidateOf(pokemon);

  const result = await evolvePokemonOnDemand(pokemon, {
    evolutionKey: key,
    abilityScoreIncreases: NINETALES_POINTS,
  });

  assert.equal(result.actor, pokemon);
  assert.equal(sourceIdOf(pokemon), "alolan-ninetales");
  assert.equal(pokemon.getFlag(MODULE_ID, "level"), 8);
  assert.deepEqual(result.hp.hp, { value: 46, max: 56, temp: 2 });
  assert.deepEqual(result.consumedItems, ["ice-stone"]);
  assert.equal(trainer.items.length, 0);

  // The individual's own scores grow; the new species' table is not copied over them.
  const scores = { str: 14, dex: 16, con: 11, int: 6, wis: 14, cha: 12 };
  assert.deepEqual(result.abilityScoreBase, scores);
  assert.deepEqual(
    Object.fromEntries(Object.keys(scores).map(id => [id, pokemon.system.abilities[id].value])),
    scores,
  );
  const { version, abilityScoreBase, evolutionHistory, experience } = progressionOf(pokemon);
  assert.equal(version, 3);
  assert.deepEqual(abilityScoreBase, scores);
  assert.equal(experience.total, 44000);
  assert.deepEqual(
    evolutionHistory.map(({ from, to, level, hpBonus }) => ({ from, to, level, hpBonus })),
    [{ from: "alolan-vulpix", to: "alolan-ninetales", level: 8, hpBonus: 16 }],
  );
});

test("more CON also raises the HP of earlier levels", async () => {
  const { pokemon } = await vulpixWithStone();
  const { key } = await candidateOf(pokemon);
  const { hp } = await evolvePokemonOnDemand(pokemon, {
    evolutionKey: key,
    abilityScoreIncreases: { con: 3, str: 4, dex: 4, wis: 1 },
  });
  // CON 11 to 14 is +0 to +2: 2 HP for each of 8 levels, plus the bonus of 16.
  assert.equal(hp.retroactiveConAdjustment, 16);
  assert.equal(hp.hp.max, 72);
});

test("an evolution that is not allowed writes nothing", async () => {
  const { trainer, pokemon } = await vulpixWithStone();
  const { key } = await candidateOf(pokemon);
  const choices = { evolutionKey: key, abilityScoreIncreases: NINETALES_POINTS };

  await assert.rejects(
    evolvePokemonOnDemand(pokemon, { ...choices, evolutionKey: "other" }),
    /no pertenece a este Pokémon/,
  );
  await assert.rejects(
    evolvePokemonOnDemand(pokemon, { ...choices, abilityScoreIncreases: { str: 4 } }),
  );
  await assert.rejects(
    evolvePokemonForLevelUp(pokemon, { ...choices, evolutionLevel: 8 }),
    /durante el Level Up a Nv\. 9/,
  );
  game.user.isGM = false;
  await assert.rejects(evolvePokemonOnDemand(pokemon, choices), /Solo el GM/);

  assert.deepEqual(pokemon.calls, []);
  assert.deepEqual(trainer.calls, []);
});

test("a failure at any write of the evolution restores the Pokémon", async () => {
  const { pokemon: sample } = await vulpixWithStone();
  const { key } = await candidateOf(sample);
  const choices = { evolutionKey: key, abilityScoreIncreases: NINETALES_POINTS };
  await evolvePokemonOnDemand(sample, choices);
  const writes = sample.calls.length;
  assert.ok(writes > 5);

  // Deleting items is not a fair failure: the importer catches it and tries other ways.
  const points = sample.calls.flatMap((operation, index) =>
    operation === "deleteItem" ? [] : [index],
  );
  for (const point of points) {
    const { trainer, pokemon } = await vulpixWithStone({ hp: { value: 25, temp: 3 } });
    const before = visibleState(pokemon);
    pokemon.failOnce(() => pokemon.calls.length === point + 1, `boom ${point}`);
    await assert.rejects(evolvePokemonOnDemand(pokemon, choices), {
      message: `boom ${point}`,
    });
    assert.deepEqual(visibleState(pokemon), before, `write ${point}: ${sample.calls[point]}`);
    assert.equal(trainer.items.length, 1);
  }
});

test("failing to spend the stone undoes the evolution", async () => {
  const { trainer, pokemon } = await vulpixWithStone();
  const { key } = await candidateOf(pokemon);
  const before = visibleState(pokemon);
  trainer.failOnce(operation => operation === "deleteItem", "stone boom");

  await assert.rejects(
    evolvePokemonOnDemand(pokemon, { evolutionKey: key, abilityScoreIncreases: NINETALES_POINTS }),
    { message: "stone boom" },
  );
  assert.deepEqual(visibleState(pokemon), before);
  assert.equal(trainer.items.length, 1);
});
