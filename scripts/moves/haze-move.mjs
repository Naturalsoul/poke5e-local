import { isAuthority } from "../core/foundry-runtime.mjs";
import { escapeHtml } from "../core/html.mjs";
import { byLanguage, getLanguage } from "../core/i18n.mjs";
import { CHARGE_MOVES } from "./charge-moves.mjs";

/**
 * Haze: when its usage card is posted, every creature within 30 ft of the user (the user too) loses its Move
 * modifiers (stat changes, Focus Energy, Iron Defense, Disable...) and the periodic effects on it (Leech Seed...).
 * shortcut: status conditions (burned, poisoned...) stay; the GM removes them if the table reads them as included.
 */

const MODULE_ID = "poke5e-local";
const RADIUS = 30;
const CLEARED = new Set(["pokemon-modifier", "pokemon-periodic"]);

const moveIdOf = item =>
  item?.getFlag?.(MODULE_ID, "kind") === "move" ? item.getFlag(MODULE_ID, "sourceId") : null;

// The tokens within `radius` ft of the user's token, the user's own included.
export function tokensWithin(user, radius, tokens = canvas?.tokens?.placeables ?? []) {
  const origin = user?.getActiveTokens?.()[0];
  if (!origin) {
    return [];
  }
  return tokens.filter(
    token =>
      token.actor &&
      (token === origin ||
        canvas.grid.measurePath([origin.center, token.center]).distance <= radius),
  );
}

export const hazeTokens = (user, tokens) => tokensWithin(user, RADIUS, tokens);

// A Pokémon charging Dig or Fly is out of reach, so its charge stays.
export const clearableEffects = actor =>
  Array.from(actor?.effects ?? []).filter(
    effect =>
      CLEARED.has(effect.getFlag?.(MODULE_ID, "kind")) &&
      !CHARGE_MOVES[effect.getFlag(MODULE_ID, "sourceMove")],
  );

// createChatMessage (active GM): Haze's usage card clears the area.
export async function onCreateUsageMessage(message) {
  if (!isAuthority() || message.type !== "usage") {
    return;
  }
  const item = message.getAssociatedItem?.();
  if (moveIdOf(item) !== "haze") {
    return;
  }
  const cleared = [];
  for (const actor of new Set(hazeTokens(item.actor).map(token => token.actor))) {
    const ids = clearableEffects(actor).map(effect => effect.id);
    if (ids.length) {
      await actor.deleteEmbeddedDocuments("ActiveEffect", ids);
      cleared.push(escapeHtml(actor.name));
    }
  }
  const language = getLanguage();
  await ChatMessage.implementation.create({
    speaker: ChatMessage.implementation.getSpeaker({ actor: item.actor }),
    content: `<div class="poke5e-turn-message">${
      cleared.length
        ? byLanguage(
            language,
            `<p>${escapeHtml(item.name)} clears the changes on: ${cleared.join(", ")}.</p>`,
            `<p>${escapeHtml(item.name)} quita los cambios de: ${cleared.join(", ")}.</p>`,
          )
        : byLanguage(
            language,
            `<p>${escapeHtml(item.name)}: there was nothing to clear.</p>`,
            `<p>${escapeHtml(item.name)}: no había nada que quitar.</p>`,
          )
    }</div>`,
  });
}

let registered = false;

export function registerHazeMove() {
  if (registered) {
    return;
  }
  registered = true;
  Hooks.on(
    "createChatMessage",
    message =>
      void onCreateUsageMessage(message).catch(error =>
        console.error(`[${MODULE_ID}] haze`, error),
      ),
  );
}
