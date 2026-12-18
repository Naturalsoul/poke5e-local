import { originatingMoveItem } from "../combat/damage-engine.mjs";
import { escapeHtml } from "../core/html.mjs";
import { byLanguage, getLanguage } from "../core/i18n.mjs";
import { messageRollShown } from "../ui/chat-roll-display.mjs";

/**
 * Moves that make their user hard to reach (their self buff, from modifier-effects, marks them):
 * - Kinesis: ranged attacks against it take −2 (its +2 AC against them); its +20 speed is the buff's;
 * - Magnet Rise: Ground Moves deal it no damage;
 * - Double Team: once a Move's damage roll is shown, each targeted Pokémon with the image rolls a d4 (like Harden);
 *   on a 3 or 4 the image takes that damage instead and disappears (its concentration ends when the damage is
 *   applied). Attackers with Truesight, and a user grappled or restrained, skip the roll.
 * shortcut: Double Team rolls for any Move with a damage roll, whatever its area, and the effects a Move without
 * damage would leave are the GM's; Kinesis's −2 covers every target of that roll.
 */

const MODULE_ID = "poke5e-local";
const DODGE_FLAG = "doubleTeamDodge";
const HELD = ["grappled", "restrained"];

const moveIdOf = item =>
  item?.getFlag?.(MODULE_ID, "kind") === "move" ? item.getFlag(MODULE_ID, "sourceId") : null;
export const modifierFrom = (actor, sourceMove) =>
  Array.from(actor?.effects ?? []).find(
    effect =>
      !effect.disabled &&
      effect.getFlag?.(MODULE_ID, "kind") === "pokemon-modifier" &&
      effect.getFlag(MODULE_ID, "sourceMove") === sourceMove,
  ) ?? null;
const sense = (actor, key) => {
  const senses = actor?.system?.attributes?.senses;
  return Number(senses?.ranges?.[key] ?? senses?.[key]) || 0;
};
const targetActors = () =>
  [...(game.user?.targets ?? [])].map(token => token.actor).filter(Boolean);

// dnd5e.preRollAttack: a ranged attack against a Pokémon under Kinesis takes −2.
export function onPreRollAttack(config) {
  const activity = config?.subject;
  const scope = activity?.attack?.type?.value ?? activity?.attack?.type;
  if (!moveIdOf(activity?.item) || scope !== "ranged") {
    return;
  }
  if (!targetActors().some(actor => modifierFrom(actor, "kinesis"))) {
    return;
  }
  for (const roll of config.rolls ?? []) {
    roll.parts = [...(roll.parts ?? []), "-2"];
  }
}

const dodged = (actor, options) =>
  Boolean(options?.originatingMessage?.getFlag?.(MODULE_ID, DODGE_FLAG)?.[actor?.uuid]);

// dnd5e.preCalculateDamage: Magnet Rise against Ground Moves, and Double Team's image taking the hit.
export function onPreCalculateDamage(actor, _damages, options) {
  const item = originatingMoveItem(options);
  if (!moveIdOf(item)) {
    return;
  }
  const grounded = item.getFlag(MODULE_ID, "moveType") === "ground";
  if ((grounded && modifierFrom(actor, "magnet-rise")) || dodged(actor, options)) {
    options.multiplier = 0;
  }
}

// dnd5e.applyDamage (the client that applied it): the image that took the hit disappears.
export async function onApplyDamage(actor, _amount, options) {
  const image = modifierFrom(actor, "double-team");
  if (!image || !dodged(actor, options) || !actor.isOwner) {
    return;
  }
  const item = Array.from(actor.items ?? []).find(entry => moveIdOf(entry) === "double-team");
  const ended = item ? await actor.endConcentration?.(item) : null;
  if (!ended?.length && modifierFrom(actor, "double-team")) {
    await image.delete();
  }
}

const imageRolls = (target, attacker) =>
  Boolean(modifierFrom(target, "double-team")) &&
  !HELD.some(status => target.statuses?.has?.(status)) &&
  !sense(attacker, "truesight");

async function rollImage(target) {
  const roll = await new Roll("1d4").evaluate();
  await game.dice3d?.showForRoll(roll, game.user, true);
  const fooled = roll.total >= 3;
  const language = getLanguage();
  await ChatMessage.implementation.create({
    speaker: ChatMessage.implementation.getSpeaker({ actor: target }),
    content: `<div class="poke5e-turn-message"><strong>${escapeHtml(target.name)}</strong> — ${byLanguage(
      language,
      `Double Team: ${roll.total}${fooled ? ", the image takes the hit" : ""}`,
      `Doble Equipo: ${roll.total}${fooled ? ", la imagen recibe el golpe" : ""}`,
    )}</div>`,
  });
  return fooled;
}

// dnd5e.rollDamage: after Dice So Nice shows the damage, each targeted image rolls its d4.
export async function onRollDamage(rolls, data) {
  const item = data?.subject?.item;
  const message = rolls?.[0]?.parent;
  if (!moveIdOf(item) || message?.documentName !== "ChatMessage") {
    return;
  }
  const targets = targetActors().filter(target => imageRolls(target, item.actor));
  if (!targets.length) {
    return;
  }
  await messageRollShown(message);
  const fooled = {};
  for (const target of targets) {
    if (await rollImage(target)) {
      fooled[target.uuid] = true;
    }
  }
  if (Object.keys(fooled).length) {
    await message.setFlag(MODULE_ID, DODGE_FLAG, fooled);
  }
}

let registered = false;

export function registerEvasionMoves() {
  if (registered) {
    return;
  }
  registered = true;
  Hooks.on("dnd5e.preRollAttack", onPreRollAttack);
  Hooks.on("dnd5e.preCalculateDamage", onPreCalculateDamage);
  Hooks.on("dnd5e.applyDamage", (actor, amount, options) => {
    void onApplyDamage(actor, amount, options).catch(error =>
      console.error(`[${MODULE_ID}] double team`, error),
    );
  });
  Hooks.on("dnd5e.rollDamage", (rolls, data) => {
    void onRollDamage(rolls, data).catch(error =>
      console.error(`[${MODULE_ID}] double team`, error),
    );
  });
}
