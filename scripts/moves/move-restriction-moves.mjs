import { byLanguage, getLanguage } from "../core/i18n.mjs";

/*
 * Moves that keep a Pokémon from using its own Moves
 *
 * Their effect on the target comes from modifier-effects (failed save, concentration or until the
 * end of its next turn); this engine decides which Moves it blocks:
 * - Disable: the last Move the target activated, fixed when the effect is made;
 * - Encore: every Move except that last one;
 * - Imprison: every Move the user also knows.
 */

const MODULE_ID = "poke5e-local";
const RESTRICTIONS = new Set(["disable", "encore", "imprison"]);
const LAST_MOVE = new Set(["disable", "encore"]);

const moveIdOf = item =>
  item?.getFlag?.(MODULE_ID, "kind") === "move" ? item.getFlag(MODULE_ID, "sourceId") : null;

// The last Move usage card in chat that came from this actor.
export function lastMoveUsed(actor, messages = game.messages?.contents ?? []) {
  for (const message of [...messages].reverse()) {
    if (message.type !== "usage") {
      continue;
    }
    const item = message.getAssociatedItem?.();
    if (item?.actor?.uuid === actor?.uuid && moveIdOf(item)) {
      return moveIdOf(item);
    }
  }
  return null;
}

const restrictions = actor =>
  Array.from(actor?.effects ?? []).filter(
    effect =>
      !effect.disabled &&
      effect.getFlag?.(MODULE_ID, "kind") === "pokemon-modifier" &&
      RESTRICTIONS.has(effect.getFlag(MODULE_ID, "sourceMove")),
  );

function blocks(effect, moveId) {
  const locked = effect.getFlag(MODULE_ID, "lockedMove");
  switch (effect.getFlag(MODULE_ID, "sourceMove")) {
    case "disable":
      return moveId === locked;
    case "encore":
      return Boolean(locked) && moveId !== locked;
    default: {
      const user = fromUuidSync(effect.getFlag(MODULE_ID, "sourceActorUuid") ?? "", {
        strict: false,
      });
      return Array.from(user?.items ?? []).some(item => moveIdOf(item) === moveId);
    }
  }
}

// The effect that keeps this actor from using this Move, if any.
export const restrictingEffect = (actor, moveId) =>
  moveId ? (restrictions(actor).find(effect => blocks(effect, moveId)) ?? null) : null;

// preCreateActiveEffect: Disable and Encore fix the target's last Move as it is made.
export function onPreCreateEffect(effect) {
  const actor = effect.parent;
  if (
    actor?.documentName !== "Actor" ||
    effect.getFlag?.(MODULE_ID, "kind") !== "pokemon-modifier" ||
    !LAST_MOVE.has(effect.getFlag(MODULE_ID, "sourceMove"))
  ) {
    return;
  }
  const lockedMove = lastMoveUsed(actor);
  effect.updateSource({ [`flags.${MODULE_ID}.lockedMove`]: lockedMove });
  if (!lockedMove) {
    ui.notifications.info(
      byLanguage(
        getLanguage(),
        `${actor.name} hasn't used a Move yet: ${effect.name} has nothing to lock.`,
        `${actor.name} todavía no usa ningún Move: ${effect.name} no tiene qué bloquear.`,
      ),
    );
  }
}

// dnd5e.preUseActivity: refuse a Move that Disable, Encore or Imprison blocks.
export function onPreUseActivity(activity) {
  const item = activity?.item;
  const effect = restrictingEffect(item?.actor, moveIdOf(item));
  if (!effect) {
    return true;
  }
  ui.notifications.warn(
    byLanguage(
      getLanguage(),
      `${item.name} can't be used: ${effect.name}.`,
      `${item.name} no se puede usar: ${effect.name}.`,
    ),
  );
  return false;
}

let registered = false;

export function registerMoveRestrictionMoves() {
  if (registered) {
    return;
  }
  registered = true;
  Hooks.on("preCreateActiveEffect", onPreCreateEffect);
  Hooks.on("dnd5e.preUseActivity", onPreUseActivity);
}
