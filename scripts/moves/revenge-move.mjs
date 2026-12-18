import { originatingMoveItem } from "../combat/damage-engine.mjs";

/**
 * Revenge: when a Pokémon that knows it takes damage from a melee Move, the hit is remembered on it; its Revenge
 * then rolls with disadvantage and deals that same damage as fighting (at most 5 × its level). The reaction itself
 * is offered by reaction-move-reminders.
 * shortcut: Revenge doesn't check that its target is the attacker; the GM targets it.
 */

const MODULE_ID = "poke5e-local";
const FLAG = "revengeDamage";

const moveIdOf = item =>
  item?.getFlag?.(MODULE_ID, "kind") === "move" ? item.getFlag(MODULE_ID, "sourceId") : null;
const knowsRevenge = actor =>
  Array.from(actor?.items ?? []).some(item => moveIdOf(item) === "revenge");
const melee = item =>
  [...(item?.system?.activities ?? [])].some(
    activity => (activity.attack?.type?.value ?? activity.attack?.type) === "melee",
  );

// dnd5e.applyDamage (on the client that applied it): remember the melee hit a Revenge user took.
export async function onApplyDamage(actor, amount, options) {
  const move = originatingMoveItem(options);
  if (!(Number(amount) > 0) || !moveIdOf(move) || !melee(move) || !knowsRevenge(actor)) {
    return;
  }
  await actor.setFlag(MODULE_ID, FLAG, {
    amount: Math.floor(Number(amount)),
    attackerUuid: move.actor?.uuid ?? null,
  });
}

export const revengeAmount = actor => {
  const amount = Number(actor?.getFlag?.(MODULE_ID, FLAG)?.amount) || 0;
  const level = Math.max(1, Number(actor?.getFlag?.(MODULE_ID, "level")) || 1);
  return Math.min(amount, 5 * level);
};

// dnd5e.preRollAttack: Revenge rolls with disadvantage.
export function onPreRollAttack(config) {
  if (moveIdOf(config?.subject?.item) !== "revenge") {
    return;
  }
  for (const roll of config.rolls ?? []) {
    roll.options ??= {};
    roll.options.disadvantage = true;
  }
}

// dnd5e.preRollDamage: Revenge deals back the damage remembered, as fighting.
export function onPreRollDamage(config) {
  const item = config?.subject?.item;
  const roll = config?.rolls?.[0];
  if (moveIdOf(item) !== "revenge" || !roll) {
    return;
  }
  roll.parts = [String(revengeAmount(item.actor))];
  roll.options ??= {};
  roll.options.type = "fighting";
  roll.options.types = ["fighting"];
}

// dnd5e.rollDamage: the remembered hit is spent.
export async function onRollDamage(_rolls, { subject } = {}) {
  const actor = subject?.item?.actor;
  if (moveIdOf(subject?.item) === "revenge" && actor?.isOwner && actor.getFlag(MODULE_ID, FLAG)) {
    await actor.unsetFlag(MODULE_ID, FLAG);
  }
}

let registered = false;

export function registerRevengeMove() {
  if (registered) {
    return;
  }
  registered = true;
  const logged = promise =>
    void promise.catch(error => console.error(`[${MODULE_ID}] revenge`, error));
  Hooks.on("dnd5e.applyDamage", (actor, amount, options) =>
    logged(onApplyDamage(actor, amount, options)),
  );
  Hooks.on("dnd5e.preRollAttack", onPreRollAttack);
  Hooks.on("dnd5e.preRollDamage", onPreRollDamage);
  Hooks.on("dnd5e.rollDamage", (rolls, data) => logged(onRollDamage(rolls, data)));
}
