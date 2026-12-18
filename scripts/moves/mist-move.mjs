import { byLanguage, getLanguage } from "../core/i18n.mjs";
import { modifierFrom } from "./evasion-moves.mjs";

/**
 * Mist (applied with the card's button to the chosen target, from modifier-effects): while it lasts, no new
 * lowered stat from someone else's Move lands on it; the ones it already had stay.
 */

const MODULE_ID = "poke5e-local";

const lowers = change => Number(change?.value) < 0;
// A stat change that hurts: a negative value, its own rolls at disadvantage, or attacks against it with advantage.
export function isNegativeModifier(effect) {
  const flags = effect.flags?.[MODULE_ID] ?? {};
  const modes = flags.rollModes ?? {};
  return (
    flags.kind === "pokemon-modifier" &&
    ((effect.changes ?? []).some(lowers) || Number(modes.own) < 0 || Number(modes.against) > 0)
  );
}

// preCreateActiveEffect
export function onPreCreateEffect(effect) {
  const actor = effect.parent;
  if (actor?.documentName !== "Actor" || !modifierFrom(actor, "mist")) {
    return true;
  }
  const source = effect.getFlag?.(MODULE_ID, "sourceActorUuid");
  if (!isNegativeModifier(effect) || !source || source === actor.uuid) {
    return true;
  }
  ui.notifications.info(
    byLanguage(
      getLanguage(),
      `${actor.name}'s Mist blocks ${effect.name}.`,
      `La Neblina de ${actor.name} bloquea ${effect.name}.`,
    ),
  );
  return false;
}

let registered = false;

export function registerMistMove() {
  if (registered) {
    return;
  }
  registered = true;
  Hooks.on("preCreateActiveEffect", onPreCreateEffect);
}
