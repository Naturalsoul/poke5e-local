import {
  isTrainerActor
} from "./trainer-service.mjs";

import { TrainerPixelSheet } from "./trainer-pixel-sheet.mjs";
import { trainerSheetClassId } from "./trainer-sheet-design.mjs";


const MODULE_ID =
  "poke5e-local";

const TRAINER_KIND =
  "trainer";

/* ============================================================
 * SHEET ASSIGNMENT
 * ============================================================ */

function isTrainerSource(
  source
) {

  return (
    source?.type ===
      "character" &&
    source?.flags
      ?.[MODULE_ID]
      ?.kind ===
        TRAINER_KIND
  );
}


function onPreCreateActor(
  actor,
  source
) {

  if (
    !isTrainerSource(
      source
    )
  ) {
    return;
  }


  actor.updateSource({
    flags: {
      core: {
        sheetClass:
          trainerSheetClassId()
      }
    }
  });
}


async function assignTrainerSheetToExistingActors() {

  if (
    !game.user.isGM
  ) {
    return;
  }


  const sheetClass =
    trainerSheetClassId();


  const updates =
    game.actors
      .filter(
        isTrainerActor
      )
      .filter(
        trainer =>
          trainer.getFlag(
            "core",
            "sheetClass"
          ) !==
            sheetClass
      )
      .map(
        trainer => ({
          _id:
            trainer.id,

          "flags.core.sheetClass":
            sheetClass
        })
      );


  if (
    !updates.length
  ) {
    return;
  }


  await Actor.updateDocuments(
    updates
  );
}


/* ============================================================
 * REGISTER
 * ============================================================ */

export function registerTrainerActorSheet() {

  const DocumentSheetConfig =
    foundry.applications
      .apps
      .DocumentSheetConfig;


  DocumentSheetConfig
    .registerSheet(
      Actor,
      MODULE_ID,
      TrainerPixelSheet,
      {
        types: [
          "character"
        ],

        makeDefault:
          false,

        canConfigure:
          false,

        canBeDefault:
          false,

        label:
          "Poke5e Trainer Pixel"
      }
    );


  Hooks.on(
    "preCreateActor",
    onPreCreateActor
  );


  Hooks.once(
    "ready",
    assignTrainerSheetToExistingActors
  );
}