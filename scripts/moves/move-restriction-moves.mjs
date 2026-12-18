import { byLanguage, getLanguage } from "../core/i18n.mjs";

/*
 * Moves that keep a Pokémon from using its own Moves
 *
 * Their effect on the target comes from modifier-effects (failed save, concentration or until the
 * end of its next turn); this engine decides which Moves it blocks:
 * - Disable: the last Move the target activated, fixed when the effect is made;
 * - Encore: every Move except that last one;
 * - Imprison: every Move the user also knows;
 * - Odor Sleuth (on its user): its target can't use Moves that raise its AC, and loses the ones it had;
 * - Taunt, Rage Powder: only damaging Moves, and with targets, only at the user.
 */

const MODULE_ID = "poke5e-local";
const RESTRICTIONS = new Set(["disable", "encore", "imprison"]);
const LAST_MOVE = new Set(["disable", "encore"]);
const TAUNTS = new Set(["taunt", "rage-powder"]);

const moveIdOf = item =>
  item?.getFlag?.(MODULE_ID, "kind") === "move" ? item.getFlag(MODULE_ID, "sourceId") : null;

// The last Move usage card in chat that came from this actor (of that Move, if given).
export function lastUsage(actor, moveId = null, messages = game.messages?.contents ?? []) {
  for (const message of [...messages].reverse()) {
    if (message.type !== "usage") {
      continue;
    }
    const item = message.getAssociatedItem?.();
    if (
      item?.actor?.uuid === actor?.uuid &&
      moveIdOf(item) &&
      (!moveId || moveIdOf(item) === moveId)
    ) {
      return { message, moveId: moveIdOf(item) };
    }
  }
  return null;
}

export const lastMoveUsed = (actor, messages) => lastUsage(actor, null, messages)?.moveId ?? null;

const modifierEffects = actor =>
  Array.from(actor?.effects ?? []).filter(
    effect => !effect.disabled && effect.getFlag?.(MODULE_ID, "kind") === "pokemon-modifier",
  );
const raisesAc = changes =>
  Array.from(changes ?? []).some(
    change => change.key === "system.attributes.ac.bonus" && Number(change.value) > 0,
  );
// A self buff that raises AC (Harden-like Moves with no AC change don't count).
const acMove = item =>
  Array.from(item?.effects ?? []).some(
    effect =>
      effect.getFlag?.(MODULE_ID, "kind") === "pokemon-modifier" &&
      effect.getFlag(MODULE_ID, "target") === "self" &&
      raisesAc(effect.changes),
  );
const sleuthedBy = actor =>
  [...(game.combat?.combatants ?? [])]
    .map(combatant => combatant.actor)
    .flatMap(modifierEffects)
    .find(
      effect =>
        effect.getFlag(MODULE_ID, "sourceMove") === "odor-sleuth" &&
        effect.getFlag(MODULE_ID, "odorTarget") === actor?.uuid,
    ) ?? null;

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
export const restrictingEffect = (actor, moveId, item = null) => {
  if (!moveId) {
    return null;
  }
  return (
    restrictions(actor).find(effect => blocks(effect, moveId)) ??
    (acMove(item) ? sleuthedBy(actor) : null)
  );
};

// preCreateActiveEffect: Disable and Encore fix the target's last Move as it is made; Odor Sleuth its target.
export function onPreCreateEffect(effect) {
  const actor = effect.parent;
  if (
    actor?.documentName !== "Actor" ||
    effect.getFlag?.(MODULE_ID, "kind") !== "pokemon-modifier"
  ) {
    return;
  }
  if (effect.getFlag(MODULE_ID, "sourceMove") === "odor-sleuth") {
    const usage = lastUsage(actor, "odor-sleuth")?.message;
    const target = usage?.getFlag?.("dnd5e", "targets")?.[0]?.uuid ?? null;
    effect.updateSource({ [`flags.${MODULE_ID}.odorTarget`]: target });
    return;
  }
  if (!LAST_MOVE.has(effect.getFlag(MODULE_ID, "sourceMove"))) {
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

const damages = item => Boolean(item?.getFlag?.(MODULE_ID, "moveDefinition")?.damage);
const targetUuids = () =>
  [...(game.user?.targets ?? [])].map(token => token.actor?.uuid).filter(Boolean);

// The Taunt or Rage Powder that forbids this use: a Move without damage, or one aimed at someone else.
export const tauntingEffect = (actor, item, targets = targetUuids()) => {
  if (!moveIdOf(item)) {
    return null;
  }
  const aimedAway = taunter => targets.length > 0 && !targets.includes(taunter);
  return (
    modifierEffects(actor).find(
      effect =>
        TAUNTS.has(effect.getFlag(MODULE_ID, "sourceMove")) &&
        (!damages(item) || aimedAway(effect.getFlag(MODULE_ID, "sourceActorUuid"))),
    ) ?? null
  );
};

// dnd5e.preUseActivity: refuse a Move that Disable, Encore, Imprison, Odor Sleuth or a Taunt blocks.
export function onPreUseActivity(activity) {
  const item = activity?.item;
  const effect =
    restrictingEffect(item?.actor, moveIdOf(item), item) ?? tauntingEffect(item?.actor, item);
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

// createActiveEffect: Odor Sleuth's target loses the AC its Moves gave it.
export async function onCreateEffect(effect) {
  const target = effect.getFlag?.(MODULE_ID, "odorTarget");
  if (effect.getFlag?.(MODULE_ID, "sourceMove") !== "odor-sleuth" || !target) {
    return;
  }
  const actor = fromUuidSync(target, { strict: false });
  const ids = modifierEffects(actor?.actor ?? actor)
    .filter(each => raisesAc(each.changes))
    .map(each => each.id);
  if (ids.length) {
    await (actor?.actor ?? actor).deleteEmbeddedDocuments("ActiveEffect", ids);
  }
}

let registered = false;

export function registerMoveRestrictionMoves() {
  if (registered) {
    return;
  }
  registered = true;
  Hooks.on("preCreateActiveEffect", onPreCreateEffect);
  Hooks.on("createActiveEffect", (effect, _options, userId) => {
    if (userId === game.user.id) {
      void onCreateEffect(effect).catch(error =>
        console.error(`[${MODULE_ID}] odor sleuth`, error),
      );
    }
  });
  Hooks.on("dnd5e.preUseActivity", onPreUseActivity);
}
