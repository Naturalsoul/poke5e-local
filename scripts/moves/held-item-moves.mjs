import { hasPokemonAbility, pokemonTypes } from "../combat/status-runtime.mjs";
import { actorFromUuid } from "../core/foundry-runtime.mjs";
import { escapeHtml } from "../core/html.mjs";
import { byLanguage, getLanguage } from "../core/i18n.mjs";
import {
  consumePokemonHeldItem,
  getPokemonHeldItem,
  stealPokemonHeldItem,
  swapPokemonHeldItems,
} from "../items/pokemon-held-item-service.mjs";
import { messageRollShown } from "../ui/chat-roll-display.mjs";

/**
 * Moves that move held items. Their markers come from modifier-effects and are dropped once read:
 * - Trick (on a hit) and Switcheroo (on a failed save) swap the user's item and the target's. Switcheroo needs the
 *   target to hold one; Sticky Hold keeps it.
 * - Bestow (its card's button, on a willing target) gives the user's item to a target holding nothing.
 * - Fling: once its attack is shown, the user's item is gone and a dark damage roll of its price / 100 (plus the
 *   proficiency bonus for a Dark user) is posted with dnd5e's apply buttons, for a hit.
 * shortcut: Fling's extra effect for each item is the GM's.
 */

const MODULE_ID = "poke5e-local";
const MARKERS = new Set(["trick", "switcheroo", "bestow"]);

const moveIdOf = item =>
  item?.getFlag?.(MODULE_ID, "kind") === "move" ? item.getFlag(MODULE_ID, "sourceId") : null;
const say = async (actor, en, es) =>
  ChatMessage.implementation.create({
    speaker: ChatMessage.implementation.getSpeaker({ actor }),
    content: `<p>${byLanguage(getLanguage(), en, es)}</p>`,
  });

// What each marker does, from its user to the target it landed on. Returns false when nothing moved.
export async function moveHeldItems(moveId, user, target) {
  const theirs = getPokemonHeldItem(target);
  const name = actor => `<strong>${escapeHtml(actor.name)}</strong>`;
  if (moveId === "bestow") {
    const mine = getPokemonHeldItem(user);
    if (!mine || theirs || !(await stealPokemonHeldItem(target, user))) {
      return false;
    }
    const item = escapeHtml(mine.name);
    await say(
      target,
      `${name(user)} gives ${item} to ${name(target)}.`,
      `${name(user)} le da ${item} a ${name(target)}.`,
    );
    return true;
  }
  if (
    (moveId === "switcheroo" && !theirs) ||
    (theirs && hasPokemonAbility(target, "sticky-hold"))
  ) {
    return false;
  }
  if (!(await swapPokemonHeldItems(user, target))) {
    return false;
  }
  await say(
    user,
    `${name(user)} and ${name(target)} swap items.`,
    `${name(user)} y ${name(target)} se cambian los objetos.`,
  );
  return true;
}

// createActiveEffect (on the client that made it): the marker moves the items, then goes.
export async function onCreateEffect(effect, _options, userId) {
  const moveId =
    effect?.getFlag?.(MODULE_ID, "kind") === "pokemon-modifier"
      ? effect.getFlag(MODULE_ID, "sourceMove")
      : null;
  const target = effect?.parent;
  if (userId !== game.user?.id || !MARKERS.has(moveId) || target?.documentName !== "Actor") {
    return;
  }
  const user = actorFromUuid(effect.getFlag(MODULE_ID, "sourceActorUuid"));
  if (user && user !== target) {
    await moveHeldItems(moveId, user, target);
  }
  await effect.delete();
}

// Fling: the item's price / 100, plus the proficiency bonus (STAB) for a Dark user.
export const flingDamage = (actor, held) =>
  Math.floor((Number(held.system?.price?.value) || 0) / 100) +
  (pokemonTypes(actor).includes("dark") ? Number(actor.system?.attributes?.prof) || 0 : 0);

// dnd5e.rollAttack: Fling throws the held item, then posts its damage once the attack is shown.
export async function onRollAttack(rolls, { subject } = {}) {
  const item = subject?.item;
  const actor = item?.actor;
  if (moveIdOf(item) !== "fling" || !item.isOwner) {
    return;
  }
  const held = getPokemonHeldItem(actor);
  if (!held) {
    ui.notifications.warn(
      byLanguage(
        getLanguage(),
        `${actor.name} holds nothing to fling.`,
        `${actor.name} no lleva nada que lanzar.`,
      ),
    );
    return;
  }
  const amount = flingDamage(actor, held);
  await consumePokemonHeldItem(actor);
  await messageRollShown(rolls?.[0]?.parent);
  const roll = await new CONFIG.Dice.DamageRoll(String(amount), {}, { type: "dark" }).evaluate();
  await roll.toMessage({
    speaker: ChatMessage.implementation.getSpeaker({ actor }),
    flavor: byLanguage(
      getLanguage(),
      `${escapeHtml(item.name)}: ${escapeHtml(held.name)}, as dark (on a hit)`,
      `${escapeHtml(item.name)}: ${escapeHtml(held.name)}, como siniestro (si impacta)`,
    ),
    flags: { dnd5e: { roll: { type: "damage" } } },
  });
}

let registered = false;

export function registerHeldItemMoves() {
  if (registered) {
    return;
  }
  registered = true;
  const logged = promise =>
    void promise.catch(error => console.error(`[${MODULE_ID}] held item moves`, error));
  Hooks.on("createActiveEffect", (effect, options, userId) =>
    logged(onCreateEffect(effect, options, userId)),
  );
  Hooks.on("dnd5e.rollAttack", (rolls, data) => logged(onRollAttack(rolls, data)));
}
