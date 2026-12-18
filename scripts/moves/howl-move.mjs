import { modifierFrom } from "./evasion-moves.mjs";
import { tokensWithin } from "./haze-move.mjs";

/**
 * Howl (its marker, until the end of the user's next turn, comes from modifier-effects): the user and its allies
 * roll Moves' melee attacks with advantage against a target within 5 ft of the user.
 */

const MODULE_ID = "poke5e-local";

const tokenOf = actor => actor?.getActiveTokens?.()[0] ?? null;
const howlers = (tokens = canvas?.tokens?.placeables ?? []) =>
  tokens.filter(token => modifierFrom(token.actor, "howl"));

// True when a howling ally of the attacker (or the attacker) stands within 5 ft of the target.
export function howlHelps(attacker, target, tokens) {
  const own = tokenOf(attacker);
  if (!own || !target) {
    return false;
  }
  return howlers(tokens).some(
    howler =>
      (howler === own || howler.document?.disposition === own.document?.disposition) &&
      tokensWithin(howler.actor, 5, [target]).length > 0,
  );
}

const meleeMove = activity =>
  activity?.item?.getFlag?.(MODULE_ID, "kind") === "move" &&
  (activity.attack?.type?.value ?? activity.attack?.type) === "melee";

// dnd5e.preRollAttack
export function onPreRollAttack(config) {
  const activity = config?.subject;
  if (!meleeMove(activity)) {
    return;
  }
  const targets = [...(game.user?.targets ?? [])];
  if (!targets.some(target => howlHelps(activity.item.actor, target))) {
    return;
  }
  for (const roll of config.rolls ?? []) {
    roll.options = { ...(roll.options ?? {}), advantage: true };
  }
}

let registered = false;

export function registerHowlMove() {
  if (registered) {
    return;
  }
  registered = true;
  Hooks.on("dnd5e.preRollAttack", onPreRollAttack);
}
