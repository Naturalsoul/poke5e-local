import { escapeHtml } from "../core/html.mjs";
import { byLanguage, getLanguage } from "../core/i18n.mjs";
import { messageRollShown } from "../ui/chat-roll-display.mjs";
import { chargeOf } from "./charge-moves.mjs";

/**
 * Bide: charge-moves holds it for a turn (its marker comes from modifier-effects). While it waits, every damage its
 * user takes is added up; once the release's attack roll is shown, a typeless damage roll of double that total is
 * posted with dnd5e's apply-damage buttons, for the GM to apply on a hit.
 * shortcut: holding it a second turn at level 10 is the GM's: add that damage to the card by hand.
 */

const MODULE_ID = "poke5e-local";
const FLAG = "bideDamage";

const moveIdOf = item =>
  item?.getFlag?.(MODULE_ID, "kind") === "move" ? item.getFlag(MODULE_ID, "sourceId") : null;
const waiting = actor => {
  const charge = chargeOf(actor, "bide");
  return Boolean(charge) && charge.getFlag(MODULE_ID, "nextTurnStarted") !== true;
};
export const bideTotal = actor => Number(actor?.getFlag?.(MODULE_ID, FLAG)) || 0;

// createActiveEffect (on the client that made it): a new Bide charge starts counting from zero.
export async function onCreateEffect(effect, _options, userId) {
  const actor = effect?.parent;
  if (
    userId !== game.user?.id ||
    effect?.getFlag?.(MODULE_ID, "kind") !== "pokemon-modifier" ||
    effect.getFlag(MODULE_ID, "sourceMove") !== "bide" ||
    !bideTotal(actor)
  ) {
    return;
  }
  await actor.unsetFlag(MODULE_ID, FLAG);
}

// dnd5e.applyDamage (on the client that applied it): damage taken while Bide waits is added up.
export async function onApplyDamage(actor, amount) {
  if (!(Number(amount) > 0) || !waiting(actor)) {
    return;
  }
  await actor.setFlag(MODULE_ID, FLAG, bideTotal(actor) + Math.floor(Number(amount)));
}

// dnd5e.rollAttack: the release's attack posts double the stored damage as a typeless damage roll.
export async function onRollAttack(rolls, { subject } = {}) {
  const item = subject?.item;
  if (moveIdOf(item) !== "bide" || !item.isOwner || !chargeOf(item.actor, "bide")) {
    return;
  }
  const total = bideTotal(item.actor) * 2;
  await item.actor.unsetFlag(MODULE_ID, FLAG);
  await messageRollShown(rolls?.[0]?.parent);
  const language = getLanguage();
  const flavor = byLanguage(
    language,
    `${escapeHtml(item.name)}: double the damage taken (on a hit)`,
    `${escapeHtml(item.name)}: el doble del daño recibido (si impacta)`,
  );
  const roll = await new CONFIG.Dice.DamageRoll(String(total), {}, {}).evaluate();
  await roll.toMessage({
    speaker: ChatMessage.implementation.getSpeaker({ actor: item.actor }),
    flavor,
    flags: { dnd5e: { roll: { type: "damage" } } },
  });
}

let registered = false;

export function registerBideMove() {
  if (registered) {
    return;
  }
  registered = true;
  Hooks.on("dnd5e.applyDamage", (actor, amount) => {
    void onApplyDamage(actor, amount).catch(error => console.error(`[${MODULE_ID}] bide`, error));
  });
  Hooks.on("createActiveEffect", (effect, options, userId) => {
    void onCreateEffect(effect, options, userId).catch(error =>
      console.error(`[${MODULE_ID}] bide`, error),
    );
  });
  Hooks.on("dnd5e.rollAttack", (rolls, data) => {
    void onRollAttack(rolls, data).catch(error => console.error(`[${MODULE_ID}] bide`, error));
  });
}
