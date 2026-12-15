import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";

import { createTrainer, installPokemonWorld } from "./helpers/pokemon-world.mjs";

const MODULE_ID = "poke5e-local";

let world = installPokemonWorld();

const { configureTrainerProgression, migrateTrainerWalkSpeed } =
  await import("../scripts/trainer/trainer-progression-service.mjs");
const { levelUpTrainer } = await import("../scripts/trainer/trainer-level-up-service.mjs");

beforeEach(() => {
  world = installPokemonWorld();
});

const flag = (document, key) => document.getFlag(MODULE_ID, key);
const progressionOf = trainer => flag(trainer, "trainerProgression");
const scores = trainer =>
  Object.fromEntries(
    Object.entries(trainer.system.abilities).map(([id, { value }]) => [id, value]),
  );
const skillsOf = trainer =>
  Object.fromEntries(
    Object.entries(trainer.system.skills)
      .filter(([, { value }]) => value > 0)
      .map(([id, { value }]) => [id, value]),
  );
const savesOf = trainer =>
  Object.keys(trainer.system.abilities).filter(id => trainer.system.abilities[id].proficient);
const featureKeys = trainer => trainer.items.map(item => flag(item, "featureKey")).sort();
const profEffects = trainer =>
  trainer.effects.filter(effect => flag(effect, "kind") === "trainer-proficiency");

const BASE = { str: 10, dex: 14, con: 12, int: 13, wis: 15, cha: 8 };

const configuration = (overrides = {}) => ({
  level: 1,
  baseAbilityScores: BASE,
  originId: "alolan",
  classSkillIds: ["ath", "prc"],
  specializationId: "hiker",
  ...overrides,
});

async function blankTrainer(system = {}) {
  const trainer = await createTrainer({ level: 1 });
  await trainer.update({
    system: {
      attributes: { hp: { value: 0, max: 0 }, movement: { walk: 30, climb: 0, swim: 0 } },
      traits: { ci: { value: [] } },
      ...system,
    },
  });
  trainer.calls = [];
  return trainer;
}

async function configured(overrides = {}) {
  const trainer = await blankTrainer();
  await configureTrainerProgression(trainer, configuration(overrides));
  trainer.calls = [];
  return trainer;
}

test("a level 1 trainer gets the scores, skills, HP and feats of its choices", async () => {
  const trainer = await blankTrainer();
  const progression = await configureTrainerProgression(trainer, configuration());

  assert.deepEqual(scores(trainer), { str: 10, dex: 14, con: 13, int: 15, wis: 15, cha: 9 });
  assert.deepEqual(skillsOf(trainer), { ani: 1, ath: 1, prc: 1, nat: 1 });
  assert.deepEqual(savesOf(trainer), ["cha"]);
  assert.deepEqual(trainer.system.attributes.hp, { value: 7, max: 7 });
  assert.deepEqual(trainer.system.traits.languages, { value: ["common"], custom: "Alolan" });
  assert.equal(flag(trainer, "trainerLevel"), 1);
  assert.equal(profEffects(trainer)[0].toObject().changes[0].value, "2");
  assert.ok(trainer.items.length > 0);

  assert.deepEqual(progression, {
    version: 2,
    baseMovement: { walk: 30, climb: 0, swim: 0 },
    baseAbilityScores: BASE,
    abilityScoreGains: { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 },
    abilityScoreIncreaseHistory: {},
    hpGains: {},
    origin: { id: "alolan", choices: {} },
    classSkillIds: ["ath", "prc"],
    specializationIds: ["hiker"],
    path: null,
    resources: {},
    managedSkillIds: ["ani", "ath", "prc", "nat"],
    managedSaveIds: ["cha"],
    trainerResolveSaveId: null,
    epicBoonFeatName: null,
    pendingFeat: null,
  });
  assert.deepEqual(progressionOf(trainer), progression);
});

test("each origin applies its own choices", async () => {
  const galarian = await configured({
    originId: "galarian",
    originChoices: { galarianPattern: "dex2-str1" },
  });
  assert.deepEqual([scores(galarian).dex, scores(galarian).str], [16, 11]);

  const kantoan = await configured({
    originId: "kantoan",
    originChoices: { kantoAbilityIds: ["str", "cha"], kantoFeatName: "  Alert " },
  });
  assert.deepEqual([scores(kantoan).str, scores(kantoan).cha], [11, 9]);
  assert.equal(progressionOf(kantoan).pendingFeat, "Alert");

  const unovan = await configured({
    originId: "unovan",
    originChoices: { unovanExtraSkillIds: ["his", "arc"] },
  });
  assert.deepEqual(skillsOf(unovan), { ani: 1, ath: 1, prc: 1, ins: 1, his: 1, arc: 1 });

  const sinnoan = await configured({ originId: "sinnoan" });
  assert.deepEqual(savesOf(sinnoan).sort(), ["cha", "con"]);

  const movement = async hoennEnvironment =>
    (await configured({ originId: "hoennian", originChoices: { hoennEnvironment } })).system
      .attributes.movement;
  assert.deepEqual(await movement("coast"), { walk: 30, climb: 0, swim: 30 });
  assert.deepEqual(await movement("mountain"), { walk: 30, climb: 10, swim: 0 });
});

test("specializations stack and paths add their skills, resources and movement", async () => {
  const stacked = await configured({
    level: 7,
    pathId: "researcher",
    specializationIds: ["black-belt", "black-belt", "hiker"],
  });
  assert.equal(skillsOf(stacked).ath, 2);
  assert.deepEqual(progressionOf(stacked).specializationIds, ["black-belt", "black-belt", "hiker"]);
  assert.deepEqual(progressionOf(stacked).resources.researcherUses, {
    value: 3,
    max: 3,
    recovery: "long-rest",
  });

  const hobbyist = await configured({
    level: 2,
    pathId: "hobbyist",
    pathChoices: { hobbyistSpecializationId: "swimmer", hobbyistSkillIds: ["his", "arc"] },
  });
  assert.deepEqual(progressionOf(hobbyist).specializationIds, ["hiker", "swimmer"]);
  assert.equal(scores(hobbyist).dex, 15);
  assert.equal(skillsOf(hobbyist).his, 1);

  const ranger = await configured({ level: 2, pathId: "ranger" });
  assert.deepEqual(ranger.system.attributes.movement, { walk: 40, climb: 20, swim: 20 });
});

test("the level is truncated and decides the bonus, expertise and immunity", async () => {
  const trainer = await configured({ level: 1.9 });
  assert.equal(flag(trainer, "trainerLevel"), 1);

  const veteran = await configured({ level: 13, pathId: "ranger", trainerResolveSaveId: "dex" });
  assert.equal(skillsOf(veteran).ani, 2);
  assert.deepEqual(veteran.system.traits.ci.value, ["frightened"]);
  assert.deepEqual(savesOf(veteran).sort(), ["cha", "dex"]);
  assert.equal(profEffects(veteran)[0].toObject().changes[0].value, "5");
});

test("configuring again replaces what the module manages and keeps the rest", async () => {
  const trainer = await configured({
    level: 2,
    originId: "sinnoan",
    pathId: "ranger",
    hpGains: { 2: { mode: "roll", base: 6 } },
  });
  const { max } = trainer.system.attributes.hp;
  await trainer.update({
    "system.attributes.hp.value": max - 3,
    "system.traits.ci.value": ["poisoned", "frightened"],
  });

  const again = configuration({ level: 2, pathId: "ranger", classSkillIds: ["med", "ste"] });
  await configureTrainerProgression(trainer, again);

  assert.deepEqual(trainer.system.attributes.movement, { walk: 40, climb: 20, swim: 20 });
  assert.deepEqual(skillsOf(trainer), { ani: 1, nat: 1, sur: 1, med: 1, ste: 1 });
  assert.deepEqual(savesOf(trainer), ["cha"]);
  assert.deepEqual(trainer.system.traits.ci.value, ["poisoned"]);
  const { hp } = trainer.system.attributes;
  assert.deepEqual([hp.max, hp.max - hp.value], [14, 3]);
  assert.deepEqual(progressionOf(trainer).hpGains, { 2: { mode: "roll", base: 6 } });
  assert.equal(profEffects(trainer).length, 1);
  const keys = featureKeys(trainer);
  assert.equal(new Set(keys).size, keys.length);

  await trainer.update({ "system.traits.ci.value": ["poisoned"] });
  await configureTrainerProgression(trainer, { ...again, level: 10, trainerResolveSaveId: "wis" });
  assert.deepEqual(trainer.system.traits.ci.value, ["poisoned", "frightened"]);
});

test("spent uses survive and never pass the new maximum", async () => {
  const setup = { pathId: "tactician" };
  const trainer = await configured({ ...setup, level: 6 });
  await trainer.update({
    [`flags.${MODULE_ID}.trainerProgression.resources.tacticalPoints.value`]: 5,
  });
  const points = () => {
    const { value, max } = progressionOf(trainer).resources.tacticalPoints;
    return [value, max];
  };
  await configureTrainerProgression(trainer, configuration({ ...setup, level: 7 }));
  assert.deepEqual(points(), [5, 7]);
  await configureTrainerProgression(trainer, configuration({ ...setup, level: 3 }));
  assert.deepEqual(points(), [3, 3]);
});

test("an invalid configuration is refused before anything is written", async () => {
  const path = { level: 2, pathId: "ranger" };
  const refusals = [
    [{ level: 0 }, /admite niveles 1 a 20/],
    [{ level: 21 }, /admite niveles 1 a 20/],
    [{ level: "x" }, /admite niveles 1 a 20/],
    [{ originId: "x", classSkillIds: [], level: 2 }, /Trainer Origin válido/],
    [{ level: 2, classSkillIds: [] }, /requiere un Trainer Path/],
    [{ level: 2, pathId: "pokemon-breeder" }, /requiere el subsistema breeding/],
    [{ baseAbilityScores: { str: "x" }, classSkillIds: [] }, /deben ser numéricos/],
    [{ originId: "galarian", classSkillIds: [] }, /Origin Galarian requiere/],
    [
      { originId: "kantoan", originChoices: { kantoAbilityIds: ["str", "str"] } },
      /dos Ability Scores diferentes/,
    ],
    [{ classSkillIds: ["ath", "ath"], specializationId: "x" }, /dos Skills válidas/],
    [{ classSkillIds: ["ath", "arc"] }, /dos Skills válidas/],
    [{ originId: "unovan" }, /Origin Unovan requiere/],
    [{ specializationId: "x", abilityScoreGains: { str: -1 } }, /Specialization válida/],
    [{ specializationIds: ["hiker", "x"] }, /Specialization inválida: x/],
    [
      { ...path, pathId: "hobbyist", pathChoices: { hobbyistSkillIds: ["ath", "arc"] } },
      /deben ser nuevas/,
    ],
    [
      { ...path, pathId: "hobbyist", pathChoices: { hobbyistSkillIds: ["his", "arc"] } },
      /Specialization adicional/,
    ],
    [{ abilityScoreGains: { str: -1 } }, /entero no negativo/],
    [{ ...path, level: 19 }, /Saving Throw válida/],
    [{ ...path, level: 19, trainerResolveSaveId: "cha" }, /Saving Throw nueva/],
    [{ ...path, level: 19, trainerResolveSaveId: "dex" }, /elección de Epic Boon/],
  ];
  const trainer = await blankTrainer();
  const before = trainer.toObject();

  for (const [overrides, message] of refusals) {
    await assert.rejects(
      configureTrainerProgression(trainer, configuration(overrides)),
      message,
      JSON.stringify(overrides),
    );
  }
  const stranger = await Actor.create({ name: "x" });
  await assert.rejects(
    configureTrainerProgression(stranger, configuration()),
    /no es un Trainer Poke5e/,
  );
  assert.deepEqual(trainer.calls, []);
  assert.deepEqual(trainer.toObject(), before);
});

const LEVEL_CHOICES = {
  2: { pathId: "tactician" },
  4: { abilityScoreIncreases: { con: 2 } },
  7: { specializationId: "engineer" },
  8: { abilityScoreIncreases: { int: 1, wis: 1 } },
  10: { trainerResolveSaveId: "int" },
  12: { abilityScoreIncreases: { int: 2 } },
  16: { abilityScoreIncreases: { wis: 2 } },
  18: { specializationId: "hiker" },
  19: { epicBoonFeatName: "Boon of Fate" },
};

test("a trainer climbs from 1 to 20 one level at a time", async () => {
  const trainer = await configured();
  for (let level = 2; level <= 20; level += 1) {
    const result = await levelUpTrainer(trainer, LEVEL_CHOICES[level]);
    assert.deepEqual([result.previousLevel, result.level], [level - 1, level]);
    assert.equal(flag(trainer, "trainerLevel"), level);
  }
  const progression = progressionOf(trainer);
  assert.deepEqual(progression.specializationIds, ["hiker", "engineer", "hiker"]);
  assert.deepEqual(Object.keys(progression.abilityScoreIncreaseHistory), ["4", "8", "12", "16"]);
  assert.deepEqual(scores(trainer), { str: 10, dex: 14, con: 16, int: 19, wis: 18, cha: 9 });
  assert.equal(Object.keys(progression.hpGains).length, 19);
  assert.deepEqual(trainer.system.attributes.hp, { value: 142, max: 142 });
  assert.equal(progression.epicBoonFeatName, "Boon of Fate");
  assert.equal(progression.resources.masterTrainerUses.max, 2);
  await assert.rejects(levelUpTrainer(trainer), /hasta nivel 20/);
});

test("a rolled level uses the die and a wrong choice writes nothing", async () => {
  const trainer = await configured();
  world.rolls.push(6);
  const { hpGain } = await levelUpTrainer(trainer, { pathId: "guru", hpMode: "roll" });
  assert.deepEqual(hpGain, { mode: "roll", base: 6, conModifier: 1, total: 7 });

  await levelUpTrainer(trainer);
  trainer.calls = [];
  await assert.rejects(levelUpTrainer(trainer), /distribuir exactamente 2 puntos/);
  await assert.rejects(
    levelUpTrainer(trainer, { abilityScoreIncreases: { str: 3 } }),
    /debe ser 0, 1 o 2/,
  );
  const abilityScoreIncreases = { str: 2 };
  await assert.rejects(
    levelUpTrainer(trainer, { abilityScoreIncreases, hpMode: "x" }),
    /cómo obtener los HP/,
  );
  await assert.rejects(
    levelUpTrainer(trainer, { abilityScoreIncreases, pathId: "ranger" }),
    /no puede cambiarse/,
  );
  assert.deepEqual(trainer.calls, []);
});

test("a level up that fails at any write leaves the trainer as it was", async () => {
  const choices = { specializationId: "black-belt" };
  const start = { level: 6, pathId: "researcher", hpGains: { 6: { mode: "roll", base: 2 } } };
  const complete = await configured(start);
  await levelUpTrainer(complete, choices);
  const writes = complete.calls.length;
  assert.ok(writes >= 5);

  for (let failing = 1; failing <= writes; failing += 1) {
    const trainer = await configured(start);
    const before = trainer.toObject();
    const byId = (left, right) => left._id.localeCompare(right._id);
    let write = 0;
    trainer.failOnce(() => ++write === failing, "base de datos");

    await assert.rejects(levelUpTrainer(trainer, choices), /base de datos/);
    const after = trainer.toObject();
    for (const state of [before, after]) {
      state.items.sort(byId);
      state.effects.sort(byId);
    }
    assert.deepEqual(after, before, `write ${failing}`);

    const { level } = await levelUpTrainer(trainer, choices);
    assert.equal(level, 7);
    assert.deepEqual(progressionOf(trainer).specializationIds, ["hiker", "black-belt"]);
  }
});

test("a level up whose restore also fails reports both errors", async () => {
  const trainer = await configured({ level: 2, pathId: "guru" });
  trainer.failOnce(
    (operation, changes) => `flags.${MODULE_ID}.trainerProgression` in changes,
    "subida",
  );
  trainer.failOnce((operation, changes) => "flags" in changes, "restauración");
  await assert.rejects(levelUpTrainer(trainer), error => {
    assert.deepEqual(
      error.errors.map(({ message }) => message),
      ["subida", "restauración"],
    );
    return true;
  });
});

test("a trainer made from a blank sheet walks 30 feet", async () => {
  const trainer = await blankTrainer();
  await trainer.update({ "system.attributes.movement": { walk: null, climb: null, swim: null } });
  await configureTrainerProgression(
    trainer,
    configuration({ originId: "hoennian", originChoices: { hoennEnvironment: "coast" } }),
  );
  assert.deepEqual(trainer.system.attributes.movement, { walk: 30, climb: 0, swim: 30 });
  assert.equal(progressionOf(trainer).baseMovement.walk, 30);
});

test("the migration repairs a speed of 0 once and keeps one typed by hand", async () => {
  // dnd5e stores speeds as text.
  const migrated = async (overrides, movement) => {
    const trainer = await configured(overrides);
    await trainer.update({
      "system.attributes.movement": movement,
      [`flags.${MODULE_ID}.trainerProgression.baseMovement`]: { walk: 0, climb: 0, swim: 0 },
    });
    await migrateTrainerWalkSpeed(trainer);
    trainer.calls = [];
    await migrateTrainerWalkSpeed(trainer);
    assert.deepEqual(trainer.calls, []);
    assert.equal(progressionOf(trainer).baseMovement.walk, 30);
    return trainer.system.attributes.movement;
  };
  const ranger = { level: 2, pathId: "ranger" };
  const zero = { walk: "0", climb: "0", swim: "0" };

  assert.deepEqual(await migrated({}, zero), { walk: 30, climb: 0, swim: 0 });
  assert.deepEqual(await migrated(ranger, { walk: "10", climb: "5", swim: "5" }), {
    walk: 40,
    climb: 20,
    swim: 20,
  });
  assert.deepEqual(await migrated({}, { ...zero, walk: "35" }), { walk: "35", climb: 0, swim: 0 });

  const unconfigured = await blankTrainer();
  await migrateTrainerWalkSpeed(unconfigured);
  assert.deepEqual(unconfigured.calls, []);
});

test("each level asks for its own choice and refuses to go on without it", async () => {
  const beginner = await configured();
  await assert.rejects(levelUpTrainer(beginner), /debes seleccionar un Trainer Path/);

  const refusals = [
    [6, {}, /Al alcanzar nivel 7 debes seleccionar una Specialization/],
    [17, { specializationId: "x" }, /Al alcanzar nivel 18 debes/],
    [9, {}, /Trainer's Resolve requiere seleccionar/],
    [9, { trainerResolveSaveId: "cha" }, /Saving Throw nueva/],
    [18, { epicBoonFeatName: "  " }, /Epic Boon requiere seleccionar un Feat/],
  ];
  for (const [level, choices, message] of refusals) {
    const trainer = await configured({ level, pathId: "guru", trainerResolveSaveId: "dex" });
    const before = trainer.toObject();
    await assert.rejects(levelUpTrainer(trainer, choices), message);
    assert.deepEqual(trainer.toObject(), before);
  }
  await assert.rejects(levelUpTrainer(await blankTrainer()), /estado de progresión válido/);
});

test("a level up adds its choices to the ones already made", async () => {
  const trainer = await configured({
    level: 8,
    pathId: "ace-trainer",
    pathChoices: { first: "a" },
    originId: "kantoan",
    originChoices: { kantoAbilityIds: ["str", "wis"] },
  });
  // Choices that belong to another level are ignored.
  const ignored = { specializationId: "punk", epicBoonFeatName: "Fate" };
  await levelUpTrainer(trainer, { pathChoices: { second: "b" }, ...ignored });

  const progression = progressionOf(trainer);
  assert.deepEqual(progression.path, {
    id: "ace-trainer",
    choices: { first: "a", second: "b" },
  });
  assert.deepEqual(progression.origin.choices, { kantoAbilityIds: ["str", "wis"] });
  assert.deepEqual(progression.specializationIds, ["hiker"]);
  assert.equal(progression.epicBoonFeatName, null);
});
