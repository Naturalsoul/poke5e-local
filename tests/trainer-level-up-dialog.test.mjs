import test from "node:test";
import assert from "node:assert/strict";
import { readTrainerChoices } from "../scripts/trainer/trainer-level-up-dialog.mjs";

const NOTHING_REQUIRED = { pathId: "ranger", abilityScoreIncrease: { required: false } };

function read(fields, preview = {}, language = "en") {
  const elements = Object.fromEntries(
    Object.entries(fields).map(([name, value]) => [name, { value }]),
  );
  elements.namedItem = name => elements[name] ?? null;
  return readTrainerChoices({ form: { elements } }, { ...NOTHING_REQUIRED, ...preview }, language);
}

test("trainer level up: a level without choices keeps the Path and uses fixed HP", () => {
  assert.deepEqual(read({}), {
    pathId: "ranger",
    pathChoices: {},
    specializationId: null,
    trainerResolveSaveId: null,
    epicBoonFeatName: null,
    hpMode: "fixed",
    abilityScoreIncreases: {},
  });
  assert.equal(read({ hpMode: "roll" }).hpMode, "roll");
  assert.throws(() => read({ hpMode: "max" }), /valid HP gain method/);
});

test("trainer level up: each required choice is read, and blocks the level up when empty", () => {
  const cases = [
    ["requiresSpecialization", "levelSpecializationId", "specializationId", /Specialization/],
    ["requiresTrainerResolveSave", "trainerResolveSaveId", "trainerResolveSaveId", /Resolve/],
    ["requiresEpicBoon", "epicBoonFeatName", "epicBoonFeatName", /Epic Boon/],
    ["requiresPath", "pathId", "pathId", /Trainer Path/],
  ];
  for (const [flag, field, key, message] of cases) {
    assert.equal(read({ [field]: " chosen " }, { [flag]: true })[key], "chosen");
    assert.throws(() => read({ [field]: "" }, { [flag]: true }), message);
    assert.throws(() => read({ [field]: " " }, { [flag]: true }, "es"), message);
  }
});

test("trainer level up: Hobbyist needs a Specialization and two different Skills", () => {
  const fields = {
    pathId: "hobbyist",
    hobbyistSpecializationId: "hiker",
    hobbyistSkill1: "ath",
    hobbyistSkill2: "sur",
  };
  assert.deepEqual(read(fields, { requiresPath: true }).pathChoices, {
    hobbyistSpecializationId: "hiker",
    hobbyistSkillIds: ["ath", "sur"],
  });
  for (const wrong of [
    { hobbyistSkill2: "ath" },
    { hobbyistSkill1: "" },
    { hobbyistSkill2: "" },
    { hobbyistSpecializationId: "" },
  ]) {
    assert.throws(() => read({ ...fields, ...wrong }, { requiresPath: true }), /two different/);
  }
  assert.deepEqual(read(fields, { pathId: "hobbyist" }).pathChoices, {});
});

test("trainer level up: level 9 Path features and Ability Scores", () => {
  const ace = { pathFeatureChoice: "ace-trainer-ability" };
  const master = { pathFeatureChoice: "type-master-resistance" };
  assert.deepEqual(read({ pathFeatureAbilityId: "dex" }, ace).pathChoices, {
    tacticalMasteryAbilityId: "dex",
  });
  assert.deepEqual(read({ pathFeatureResistanceType: "fire" }, master).pathChoices, {
    storingPowerResistanceType: "fire",
  });
  assert.throws(() => read({}, ace), /Tactical Mastery/);
  assert.throws(() => read({}, master), /Storing Power/);

  const increases = read(
    { "asi-str": "2" },
    { abilityScoreIncrease: { required: true } },
  ).abilityScoreIncreases;
  assert.equal(increases.str, 2);
  assert.equal(increases.dex, 0);
});
