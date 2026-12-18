import { byLanguage, getLanguage } from "../core/i18n.mjs";

/**
 * Moves charged on one turn and released on the next (their self buff, from modifier-effects, is the marker):
 * - using the Move starts the charge: no attack or damage rolls that turn;
 * - using it again on the next turn releases it without spending PP (the card's button works too);
 * - Dig and Fly: immune to Move damage while charging; the release attacks with advantage
 *   (Dig without it against a target with Tremorsense);
 * - Phantom Force: invisible while charging; the release attacks with advantage and can't be Protected;
 * - Focus Punch, Sky Attack, Meteor Beam, Razor Wind: the release needs the concentration it started;
 *   it ends with the damage;
 * - Vital Throw: the release skips the attack roll (it hits on its own); roll the damage from the card.
 * Outside combat nothing is enforced.
 * shortcut: the 10 ft of movement, failing while grappled, immunity to Move effects (not damage)
 * and Focus Punch's attack roll (its data only has damage) are the GM's.
 */

const MODULE_ID = "poke5e-local";
export const CHARGE_MOVES = Object.freeze({
  dig: { advantage: true, untouchable: true, tremorsense: true },
  fly: { advantage: true, untouchable: true },
  "phantom-force": { advantage: true, invisible: true },
  "focus-punch": { concentration: true },
  // Bide: bide-move adds up the damage taken while it waits and posts it doubled on the release.
  bide: {},
  "sky-attack": { concentration: true },
  "meteor-beam": { concentration: true },
  "razor-wind": { concentration: true },
  "vital-throw": { autoHit: true },
});

const moveIdOf = item =>
  item?.getFlag?.(MODULE_ID, "kind") === "move" ? item.getFlag(MODULE_ID, "sourceId") : null;
const fighting = () => Boolean(game.combat?.started);

// The charge marker this actor carries for that Move (the self buff of its modifier).
export const chargeOf = (actor, moveId) =>
  Array.from(actor?.effects ?? []).find(
    effect =>
      !effect.disabled &&
      effect.getFlag?.(MODULE_ID, "kind") === "pokemon-modifier" &&
      effect.getFlag(MODULE_ID, "sourceMove") === moveId,
  ) ?? null;
const released = charge => charge?.getFlag(MODULE_ID, "nextTurnStarted") === true;

function warn(item, key) {
  const language = getLanguage();
  const texts = {
    charging: byLanguage(
      language,
      `${item.name} is released on your next turn.`,
      `${item.name} se suelta en tu próximo turno.`,
    ),
    lost: byLanguage(language, `${item.name} lost its charge.`, `${item.name} perdió la carga.`),
    hits: byLanguage(
      language,
      `${item.name} hits on its own: roll its damage.`,
      `${item.name} acierta solo: tira su daño.`,
    ),
  };
  ui.notifications?.warn(texts[key]);
}

// dnd5e.preUseActivity: the first use charges (no rolls); the next turn's use releases it for free.
export function onPreUseActivity(activity, usageConfig, dialogConfig, messageConfig) {
  const item = activity?.item;
  const id = moveIdOf(item);
  if (!CHARGE_MOVES[id] || !fighting()) {
    return true;
  }
  const charge = chargeOf(item.actor, id);
  if (!charge) {
    usageConfig.subsequentActions = false;
    return true;
  }
  if (!released(charge)) {
    warn(item, "charging");
    return false;
  }
  usageConfig.consume = false;
  usageConfig.concentration = { begin: false, end: null };
  dialogConfig.configure = false;
  foundry.utils.setProperty(messageConfig, `data.flags.${MODULE_ID}.chargeRelease`, true);
  return true;
}

// dnd5e.preRollAttack / preRollDamage: nothing rolls while charging; the release gets its advantage.
export function onPreRoll(config) {
  const item = config?.subject?.item;
  const id = moveIdOf(item);
  const rules = CHARGE_MOVES[id];
  if (!rules || !fighting()) {
    return true;
  }
  const charge = chargeOf(item.actor, id);
  if (rules.concentration && !charge) {
    warn(item, "lost");
    return false;
  }
  if (charge && !released(charge)) {
    warn(item, "charging");
    return false;
  }
  return charge ? releaseAttack(config, item, rules) : true;
}

// The released attack: Vital Throw skips it (it hits on its own); Dig, Fly and Phantom Force get advantage.
function releaseAttack(config, item, rules) {
  if (!config.hookNames?.includes("attack")) {
    return true;
  }
  if (rules.autoHit) {
    warn(item, "hits");
    return false;
  }
  if (rules.advantage) {
    giveAdvantage(config, rules);
  }
  return true;
}

function giveAdvantage(config, rules) {
  if (felt(rules)) {
    return;
  }
  for (const roll of config.rolls ?? []) {
    roll.options ??= {};
    roll.options.advantage = true;
  }
}

// Dig's advantage is lost against a target that feels the ground.
function felt(rules) {
  if (!rules.tremorsense) {
    return false;
  }
  return [...(game.user?.targets ?? [])].some(token => {
    const senses = token.actor?.system?.attributes?.senses;
    return Number(senses?.ranges?.tremorsense ?? senses?.tremorsense) > 0;
  });
}

// dnd5e.rollAttack / rollDamage: the released Move ends its charge (Focus Punch, its concentration).
export async function onRolled(rolls, { subject } = {}) {
  const item = subject?.item;
  const id = moveIdOf(item);
  const charge = chargeOf(item?.actor, id);
  if (!released(charge) || !item.isOwner) {
    return;
  }
  if (CHARGE_MOVES[id].concentration) {
    const ended = await item.actor.endConcentration?.(item);
    if (ended?.length) {
      return;
    }
  }
  await charge.delete();
}

// dnd5e.preCalculateDamage: Move damage doesn't reach a Pokémon underground or in the air.
export function onPreCalculateDamage(actor, _damages, options) {
  const moveId = moveIdOf(options?.originatingMessage?.getAssociatedItem?.());
  if (!moveId || !fighting()) {
    return;
  }
  // Earthquake reaches a Pokémon under the ground with Dig, for double damage.
  if (moveId === "earthquake" && chargeOf(actor, "dig")) {
    options.multiplier = (options.multiplier ?? 1) * 2;
    return;
  }
  const hidden = Object.keys(CHARGE_MOVES).some(
    id => CHARGE_MOVES[id].untouchable && chargeOf(actor, id),
  );
  if (hidden) {
    options.multiplier = 0;
  }
}

// preCreateActiveEffect: Phantom Force's charge makes its user invisible.
export function onPreCreateEffect(effect) {
  const id = effect.getFlag?.(MODULE_ID, "sourceMove");
  if (effect.getFlag?.(MODULE_ID, "kind") === "pokemon-modifier" && CHARGE_MOVES[id]?.invisible) {
    effect.updateSource({ statuses: [...(effect.statuses ?? []), "invisible"] });
  }
}

let registered = false;

export function registerChargeMoves() {
  if (registered) {
    return;
  }
  registered = true;
  Hooks.on("dnd5e.preUseActivity", onPreUseActivity);
  Hooks.on("dnd5e.preRollAttack", onPreRoll);
  Hooks.on("dnd5e.preRollDamage", onPreRoll);
  Hooks.on("dnd5e.preCalculateDamage", onPreCalculateDamage);
  Hooks.on("preCreateActiveEffect", onPreCreateEffect);
  const rolled = (rolls, data) =>
    void onRolled(rolls, data).catch(error => console.error(`[${MODULE_ID}] charge`, error));
  Hooks.on("dnd5e.rollAttack", rolled);
  Hooks.on("dnd5e.rollDamage", rolled);
}
