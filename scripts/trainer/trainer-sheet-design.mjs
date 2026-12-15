/* ============================================================
 * TRAINER SHEET DESIGN
 *
 * The GM picks the trainer sheet for the whole table. Both designs
 * are trainer-pixel-sheet.mjs; "rocket" only recolours "pc". Worlds
 * that still store the retired "classic" design fall back to "pc".
 * ============================================================ */

const MODULE_ID = "poke5e-local";
const SETTING = "trainerSheetDesign";

const TRAINER_SHEET_DESIGNS = Object.freeze({
  pc: { es: "Pixel Base", en: "Pixel Base", sheet: "TrainerPixelSheet" },
  rocket: { es: "Pixel Team Rocket", en: "Pixel Team Rocket", sheet: "TrainerPixelSheet" },
});

export function currentTrainerSheetDesign() {
  const design = game.settings.get(MODULE_ID, SETTING);
  return TRAINER_SHEET_DESIGNS[design] ? design : "pc";
}

export function trainerSheetClassId(design = currentTrainerSheetDesign()) {
  return `${MODULE_ID}.${(TRAINER_SHEET_DESIGNS[design] ?? TRAINER_SHEET_DESIGNS.pc).sheet}`;
}

export function registerTrainerSheetDesign() {
  const lang = game.settings.get(MODULE_ID, "language") === "en" ? "en" : "es";
  game.settings.register(MODULE_ID, SETTING, {
    name: lang === "en" ? "Poke5e - Trainer sheet" : "Poke5e - Hoja de entrenador",
    hint:
      lang === "en"
        ? "Both designs are the same sheet with Pokémon, Details and Features; only the look changes. Items are in the Bag. Applies to everyone and reloads the world."
        : "Los dos diseños son la misma hoja con Pokémon, Detalles y Rasgos; solo cambia el aspecto. Los objetos están en la Mochila. Se aplica a todos y recarga el mundo.",
    scope: "world",
    config: true,
    type: String,
    default: "pc",
    requiresReload: true,
    choices: Object.fromEntries(
      Object.entries(TRAINER_SHEET_DESIGNS).map(([id, design]) => [id, design[lang]]),
    ),
  });
}
