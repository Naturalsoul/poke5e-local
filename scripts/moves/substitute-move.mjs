import { byLanguage, getLanguage } from "../core/i18n.mjs";
import { modifierFrom } from "./evasion-moves.mjs";

/**
 * Substitute (its concentration marker comes from modifier-effects):
 * - on use, a quarter of the user's current HP (rounded down) becomes temporary HP: the shield, which dnd5e already
 *   spends first and overflows into HP;
 * - while the shield holds, the user can't be healed and gains no new condition from others;
 * - when the shield reaches 0, its concentration ends.
 * shortcut: Sound Moves going through the shield, and old burn, poison or confusion skipping it, are the GM's.
 */

const MODULE_ID = "poke5e-local";
// Not conditions a shield stops: dnd5e's own bookkeeping and fainting from the overflow.
const UNBLOCKED = new Set(["concentrating", "dead", "unconscious"]);

const moveIdOf = item =>
  item?.getFlag?.(MODULE_ID, "kind") === "move" ? item.getFlag(MODULE_ID, "sourceId") : null;
const shielded = actor =>
  Boolean(modifierFrom(actor, "substitute")) &&
  Number(actor?.system?.attributes?.hp?.temp ?? 0) > 0;

// dnd5e.postUseActivity (owner): the quarter of current HP goes into the shield.
export async function onPostUseActivity(activity) {
  const item = activity?.item;
  const hp = item?.actor?.system?.attributes?.hp;
  if (moveIdOf(item) !== "substitute" || !item.isOwner || !hp) {
    return;
  }
  const shield = Math.floor(Number(hp.value) / 4);
  if (shield > 0) {
    await item.actor.update({
      "system.attributes.hp.value": Number(hp.value) - shield,
      "system.attributes.hp.temp": shield,
    });
  }
}

// dnd5e.preApplyDamage: no healing while the shield holds.
export function onPreApplyDamage(actor, amount) {
  return !(Number(amount) < 0 && shielded(actor));
}

// preCreateActiveEffect: a shielded user gains no new condition from someone else.
export function onPreCreateEffect(effect) {
  const actor = effect.parent;
  if (actor?.documentName !== "Actor" || !shielded(actor)) {
    return true;
  }
  const blocked = [...(effect.statuses ?? [])].some(status => !UNBLOCKED.has(status));
  const ownOrigin = String(effect.origin ?? "").startsWith(actor.uuid);
  if (!blocked || ownOrigin) {
    return true;
  }
  ui.notifications.info(
    byLanguage(
      getLanguage(),
      `${actor.name}'s Substitute blocks ${effect.name}.`,
      `El Sustituto de ${actor.name} bloquea ${effect.name}.`,
    ),
  );
  return false;
}

// updateActor (the client that made the change): the broken shield ends its concentration.
export async function onUpdateActor(actor, changes, _options, userId) {
  const temp = changes?.system?.attributes?.hp?.temp;
  if (userId !== game.user.id || temp === undefined || Number(temp) > 0) {
    return;
  }
  if (!modifierFrom(actor, "substitute")) {
    return;
  }
  const item = Array.from(actor.items ?? []).find(entry => moveIdOf(entry) === "substitute");
  const ended = item ? await actor.endConcentration?.(item) : null;
  if (!ended?.length) {
    await modifierFrom(actor, "substitute")?.delete();
  }
}

let registered = false;

export function registerSubstituteMove() {
  if (registered) {
    return;
  }
  registered = true;
  Hooks.on("dnd5e.postUseActivity", activity => {
    void onPostUseActivity(activity).catch(error =>
      console.error(`[${MODULE_ID}] substitute`, error),
    );
  });
  Hooks.on("dnd5e.preApplyDamage", onPreApplyDamage);
  Hooks.on("preCreateActiveEffect", onPreCreateEffect);
  Hooks.on("updateActor", (actor, changes, options, userId) => {
    void onUpdateActor(actor, changes, options, userId).catch(error =>
      console.error(`[${MODULE_ID}] substitute`, error),
    );
  });
}
