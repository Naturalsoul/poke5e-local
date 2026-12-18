import { isAuthority } from "../core/foundry-runtime.mjs";
import { escapeHtml } from "../core/html.mjs";
import { byLanguage, getLanguage } from "../core/i18n.mjs";
import { tokensWithin } from "./haze-move.mjs";

/**
 * Water Sport and Mud Sport: when the usage card is posted, the user and its allies within 5 ft take one step less
 * from fire (Water Sport) or electric (Mud Sport) damage for 1 minute: normal becomes resistance, resistance becomes
 * immunity, vulnerability becomes normal.
 * dnd5e applies resistances after preCalculateDamage, so halving here (or zeroing a resisted hit) shifts the step.
 */

const MODULE_ID = "poke5e-local";
const KIND = "pokemon-sport";
const RADIUS = 5;
export const SPORT_MOVES = Object.freeze({ "water-sport": "fire", "mud-sport": "electric" });

const moveIdOf = item =>
  item?.getFlag?.(MODULE_ID, "kind") === "move" ? item.getFlag(MODULE_ID, "sourceId") : null;
const hasTrait = (actor, trait, type) =>
  actor?.system?.traits?.[trait]?.value?.has?.(type) ?? false;

// The user and the tokens of its side within 5 ft.
export function sportTargets(user, tokens) {
  const origin = user?.getActiveTokens?.()[0];
  return tokensWithin(user, RADIUS, tokens).filter(
    token => token === origin || token.document?.disposition === origin?.document?.disposition,
  );
}

export function sportEffect(item, type) {
  return {
    name: item.name,
    img: item.img,
    transfer: false,
    duration: { rounds: 10 },
    flags: { [MODULE_ID]: { kind: KIND, sourceMove: moveIdOf(item), sportType: type } },
  };
}

const sportTypes = actor =>
  new Set(
    Array.from(actor?.effects ?? [])
      .filter(effect => effect.getFlag?.(MODULE_ID, "kind") === KIND && !effect.disabled)
      .map(effect => effect.getFlag(MODULE_ID, "sportType")),
  );

// dnd5e.preCalculateDamage: one step less damage from the covered type.
export function onPreCalculateDamage(actor, damages) {
  const types = sportTypes(actor);
  for (const damage of damages) {
    if (!types.has(damage.type) || !(damage.value > 0) || hasTrait(actor, "di", damage.type)) {
      continue;
    }
    if (hasTrait(actor, "dr", damage.type) && !hasTrait(actor, "dv", damage.type)) {
      damage.value = 0;
    } else {
      damage.value = Math.trunc(damage.value / 2);
    }
  }
}

// createChatMessage (active GM): the usage card covers the user and its allies in range, replacing an older cover.
export async function onCreateUsageMessage(message) {
  if (!isAuthority() || message.type !== "usage") {
    return;
  }
  const item = message.getAssociatedItem?.();
  const type = SPORT_MOVES[moveIdOf(item)];
  if (!type) {
    return;
  }
  const covered = [];
  for (const actor of new Set(sportTargets(item.actor).map(token => token.actor))) {
    const old = Array.from(actor.effects ?? [])
      .filter(
        effect =>
          effect.getFlag?.(MODULE_ID, "kind") === KIND &&
          effect.getFlag(MODULE_ID, "sportType") === type,
      )
      .map(effect => effect.id);
    if (old.length) {
      await actor.deleteEmbeddedDocuments("ActiveEffect", old);
    }
    await actor.createEmbeddedDocuments("ActiveEffect", [sportEffect(item, type)]);
    covered.push(escapeHtml(actor.name));
  }
  if (!covered.length) {
    return;
  }
  await ChatMessage.implementation.create({
    speaker: ChatMessage.implementation.getSpeaker({ actor: item.actor }),
    content: `<div class="poke5e-turn-message"><p>${byLanguage(
      getLanguage(),
      `${escapeHtml(item.name)} covers: ${covered.join(", ")}. One step less ${type} damage for 1 minute.`,
      `${escapeHtml(item.name)} cubre a: ${covered.join(", ")}. Un escalón menos de daño ${
        type === "fire" ? "de Fuego" : "Eléctrico"
      } por 1 minuto.`,
    )}</p></div>`,
  });
}

let registered = false;

export function registerSportMoves() {
  if (registered) {
    return;
  }
  registered = true;
  Hooks.on("dnd5e.preCalculateDamage", onPreCalculateDamage);
  Hooks.on(
    "createChatMessage",
    message =>
      void onCreateUsageMessage(message).catch(error =>
        console.error(`[${MODULE_ID}] sport moves`, error),
      ),
  );
}
