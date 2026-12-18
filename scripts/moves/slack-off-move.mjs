import { isAuthority } from "../core/foundry-runtime.mjs";
import { escapeHtml } from "../core/html.mjs";
import { byLanguage, getLanguage } from "../core/i18n.mjs";
import { modifierFrom } from "./evasion-moves.mjs";

/**
 * Slack Off (its marker comes from modifier-effects): its user is incapacitated from the moment it uses it; at the
 * end of its second turn after that one, it regains half its max HP and the marker goes.
 * shortcut: its trainer not switching it out is the GM's.
 */

const MODULE_ID = "poke5e-local";
const TURNS = "slackOffTurns";
// The use turn's end plus its next two.
const TURN_ENDS = 3;

// preCreateActiveEffect: the marker incapacitates.
export function onPreCreateEffect(effect) {
  if (
    effect.getFlag?.(MODULE_ID, "kind") === "pokemon-modifier" &&
    effect.getFlag(MODULE_ID, "sourceMove") === "slack-off"
  ) {
    effect.updateSource({ statuses: [...(effect.statuses ?? []), "incapacitated"] });
  }
}

// combatTurnChange (active GM): each end of its turn counts; the last one heals.
export async function onCombatTurnChange(combat, previous) {
  const actor = combat?.combatants?.get?.(previous?.combatantId)?.actor;
  const marker = modifierFrom(actor, "slack-off");
  if (!isAuthority() || !marker) {
    return;
  }
  const ends = Number(marker.getFlag(MODULE_ID, TURNS) ?? 0) + 1;
  if (ends < TURN_ENDS) {
    await marker.setFlag(MODULE_ID, TURNS, ends);
    return;
  }
  const hp = actor.system?.attributes?.hp;
  const healed = Math.floor(Number(hp?.max ?? 0) / 2);
  await marker.delete();
  if (healed > 0) {
    await actor.applyDamage(-healed);
  }
  const name = escapeHtml(actor.name);
  await ChatMessage.implementation.create({
    speaker: ChatMessage.implementation.getSpeaker({ actor }),
    content: `<div class="poke5e-turn-message">${byLanguage(
      getLanguage(),
      `<strong>${name}</strong> ends Slack Off and regains ${healed} HP.`,
      `<strong>${name}</strong> termina Relajo y recupera ${healed} PS.`,
    )}</div>`,
  });
}

let registered = false;

export function registerSlackOffMove() {
  if (registered) {
    return;
  }
  registered = true;
  Hooks.on("preCreateActiveEffect", onPreCreateEffect);
  Hooks.on("combatTurnChange", (combat, previous) => {
    void onCombatTurnChange(combat, previous).catch(error =>
      console.error(`[${MODULE_ID}] slack off`, error),
    );
  });
}
