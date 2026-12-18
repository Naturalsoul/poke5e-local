import { originatingMoveItem } from "../combat/damage-engine.mjs";
import { escapeHtml } from "../core/html.mjs";
import { byLanguage, getLanguage } from "../core/i18n.mjs";
import { messageRollShown } from "../ui/chat-roll-display.mjs";

/**
 * Revenge and Metal Burst: when a Pokémon that knows one takes damage from a melee Move, the hit is remembered on
 * it; the Move then rolls with disadvantage and deals that same damage (at most 5 × its level), fighting for
 * Revenge and steel for Metal Burst. Metal Burst has no damage roll of its own: once its attack is shown, a damage
 * roll with that amount is posted with dnd5e's apply buttons. The reaction itself is offered by
 * reaction-move-reminders.
 * shortcut: neither checks that its target is the attacker; the GM targets it.
 */

const MODULE_ID = "poke5e-local";
const FLAG = "revengeDamage";

const moveIdOf = item =>
  item?.getFlag?.(MODULE_ID, "kind") === "move" ? item.getFlag(MODULE_ID, "sourceId") : null;
const RETALIATION = Object.freeze({ revenge: "fighting", "metal-burst": "steel" });
const retaliates = item => Boolean(RETALIATION[moveIdOf(item)]);
const knowsRevenge = actor => Array.from(actor?.items ?? []).some(retaliates);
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

// dnd5e.preRollAttack: both roll with disadvantage.
export function onPreRollAttack(config) {
  if (!retaliates(config?.subject?.item)) {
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
  if (retaliates(subject?.item) && actor?.isOwner && actor.getFlag(MODULE_ID, FLAG)) {
    await actor.unsetFlag(MODULE_ID, FLAG);
  }
}

// dnd5e.rollAttack: Metal Burst posts the remembered damage as steel once its attack is shown.
export async function onRollAttack(rolls, { subject } = {}) {
  const item = subject?.item;
  if (moveIdOf(item) !== "metal-burst" || !item.isOwner) {
    return;
  }
  const amount = revengeAmount(item.actor);
  await item.actor.unsetFlag(MODULE_ID, FLAG);
  if (!amount) {
    return;
  }
  await messageRollShown(rolls?.[0]?.parent);
  const roll = await new CONFIG.Dice.DamageRoll(String(amount), {}, { type: "steel" }).evaluate();
  await roll.toMessage({
    speaker: ChatMessage.implementation.getSpeaker({ actor: item.actor }),
    flavor: byLanguage(
      getLanguage(),
      `${escapeHtml(item.name)}: the damage taken, as steel (on a hit)`,
      `${escapeHtml(item.name)}: el daño recibido, como acero (si impacta)`,
    ),
    flags: { dnd5e: { roll: { type: "damage" } } },
  });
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
  Hooks.on("dnd5e.rollAttack", (rolls, data) => logged(onRollAttack(rolls, data)));
}
