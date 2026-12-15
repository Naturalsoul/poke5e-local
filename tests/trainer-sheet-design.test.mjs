import assert from "node:assert/strict";
import test from "node:test";
import {
  currentTrainerSheetDesign,
  trainerSheetClassId,
} from "../scripts/trainer/trainer-sheet-design.mjs";

const withSetting = value => {
  globalThis.game = { settings: { get: () => value } };
};

test("both designs open the pixel sheet", () => {
  assert.equal(trainerSheetClassId("pc"), "poke5e-local.TrainerPixelSheet");
  assert.equal(trainerSheetClassId("rocket"), "poke5e-local.TrainerPixelSheet");
});

test("a world that still stores the retired classic design gets the pixel sheet", () => {
  withSetting("classic");
  assert.equal(currentTrainerSheetDesign(), "pc");
  assert.equal(trainerSheetClassId(), "poke5e-local.TrainerPixelSheet");
  assert.equal(trainerSheetClassId("classic"), "poke5e-local.TrainerPixelSheet");
});

test("the setting decides the sheet when none is asked for", () => {
  withSetting("rocket");
  assert.equal(currentTrainerSheetDesign(), "rocket");
  assert.equal(trainerSheetClassId(), "poke5e-local.TrainerPixelSheet");
});
