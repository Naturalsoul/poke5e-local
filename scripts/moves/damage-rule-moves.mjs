import { originatingMoveItem } from "../combat/damage-engine.mjs";
import { hardenDie } from "../combat/modifier-effects.mjs";
import { ignore } from "../abilities/rider-ability-engine.mjs";
import { escapeHtml } from "../core/html.mjs";
import { messageRollShown } from "../ui/chat-roll-display.mjs";

/*
 * Moves that change how their damage lands
 *
 * - False Swipe: a hit that would make the target faint leaves it at 1 HP;
 * - Sonic Boom: always 16 (8 on a successful save), with no resistance, vulnerability, bonus or
 *   reduction; immunity still prevents it;
 * - Light Screen, Reflect and Aurora Veil halve the ranged, melee or any damage their user takes;
 *   Brick Break and Psychic Fangs go through them, and Psychic Fangs ends Aurora Veil;
 * - Harden: once a Move's damage roll is shown, each targeted Pokémon under Harden rolls its
 *   reduction (like Sturdy's d4); the result is stored on the message and taken off that damage;
 * - Foresight: the user's next Ghost, Normal or Fighting Move marks its usage card, and that Move's damage ignores
 *   type immunities. Odor Sleuth does the same for all of them while it lasts.
 *   shortcut: like Scrappy, the target's other type doesn't decide resistance or vulnerability; Odor Sleuth's 30 ft is the GM's.
 * - Self-Destruct: its user faints when it's used; if it had less than half its HP, the damage is halved (and the
 *   save's half makes it a quarter);
 * - Endeavor: a failed WIS save brings the target's HP down to its user's, by at most 5 × the target's level
 *   (move-requirement-engine keeps it out of the first round).
 */

const MODULE_ID = "poke5e-local";
const SONIC_BOOM_DAMAGE = 16;
const NOT_DAMAGE = new Set(["temphp", "maximum", "healing"]);
const SCREENS = { "light-screen": "ranged", reflect: "melee", "aurora-veil": "any" };
const IGNORES_SCREENS = new Set(["brick-break", "psychic-fangs"]);
const HARDEN_FLAG = "hardenReduction";
const FORESIGHT_FLAG = "foresight";
const SIXTH_SENSE = ["ghost", "normal", "fighting"];
const WEAK_BLAST_FLAG = "selfDestructWeak";

const moveId = options => {
  const item = originatingMoveItem(options);
  return item?.getFlag?.(MODULE_ID, "kind") === "move" ? item.getFlag(MODULE_ID, "sourceId") : null;
};

// "melee" or "ranged" for an attack, null for a save or no Move.
function attackScope(options) {
  const message = options?.originatingMessage;
  const activity =
    message?.getOriginatingMessage?.()?.getAssociatedActivity?.() ??
    message?.getAssociatedActivity?.();
  return activity?.type === "attack" ? (activity.attack?.type?.value ?? null) : null;
}

const screens = actor =>
  Array.from(actor?.effects ?? []).filter(
    effect =>
      !effect.disabled &&
      effect.getFlag?.(MODULE_ID, "kind") === "pokemon-modifier" &&
      SCREENS[effect.getFlag(MODULE_ID, "sourceMove")],
  );

// Harden's reduction rolled for this actor on this damage message, taken off part by part.
function reduceForHarden(actor, counted, damages, options) {
  let left = Number(options?.originatingMessage?.getFlag?.(MODULE_ID, HARDEN_FLAG)?.[actor?.uuid]);
  for (const damage of left > 0 ? counted : []) {
    const taken = Math.min(left, damage.value);
    damage.value -= taken;
    damages.amount -= taken;
    left -= taken;
  }
}

function halveForScreens(actor, counted, damages, options) {
  const scope = attackScope(options);
  const covered = screens(actor).some(effect => {
    const covers = SCREENS[effect.getFlag(MODULE_ID, "sourceMove")];
    return covers === "any" || covers === scope;
  });
  if (covered) {
    halve(counted, damages);
  }
}

function halve(counted, damages) {
  for (const damage of counted) {
    const halved = Math.trunc(damage.value / 2);
    damages.amount -= damage.value - halved;
    damage.value = halved;
  }
}

const weakBlast = options =>
  Boolean(
    options?.originatingMessage?.getOriginatingMessage?.()?.getFlag?.(MODULE_ID, WEAK_BLAST_FLAG),
  );

// dnd5e.postUseActivity: Self-Destruct's user faints right away; a weak one marks its card for half damage.
export async function onSelfDestruct(activity, results) {
  const item = activity?.item;
  const hp = item?.actor?.system?.attributes?.hp;
  if (rolledMoveId(item) !== "self-destruct" || !item.isOwner || !hp) {
    return;
  }
  if (Number(hp.value) < Number(hp.max) / 2) {
    await results?.message?.setFlag(MODULE_ID, WEAK_BLAST_FLAG, true);
  }
  await item.actor.update({ "system.attributes.hp.value": 0 });
}

// poke5eSaveResolved (the client that rolled it): Endeavor's failed save lowers the target's HP to its user's.
const hpOf = actor => Number(actor?.system?.attributes?.hp?.value);
const endeavors = ({ actor, outcome, move }) =>
  rolledMoveId(move) === "endeavor" &&
  Boolean(outcome?.failure && actor?.isOwner) &&
  hpOf(actor) > hpOf(move.actor);

export async function onSaveResolved(event = {}) {
  if (!endeavors(event)) {
    return;
  }
  const { actor, roll, move } = event;
  const userHp = hpOf(move.actor);
  const hp = hpOf(actor);
  const level = Math.max(1, Number(actor.getFlag?.(MODULE_ID, "level")) || 1);
  const lowered = Math.max(userHp, hp - 5 * level);
  await messageRollShown(roll?.parent);
  await actor.update({ "system.attributes.hp.value": lowered });
  await ChatMessage.implementation.create({
    speaker: ChatMessage.implementation.getSpeaker({ actor: move.actor }),
    content: `<div class="poke5e-turn-message"><strong>${escapeHtml(actor.name)}</strong> — ${escapeHtml(
      move.name,
    )}: ${hp} → ${lowered}</div>`,
  });
}

// dnd5e.calculateDamage: the last word on the amount, after resistances and modifications.
export function onCalculateDamage(actor, damages, options) {
  const id = moveId(options);
  const counted = damages.filter(damage => !NOT_DAMAGE.has(damage.type) && damage.value > 0);
  if (!counted.length) {
    return;
  }
  if (id === "self-destruct" && weakBlast(options)) {
    halve(counted, damages);
  }
  if (id !== "sonic-boom") {
    if (!IGNORES_SCREENS.has(id)) {
      reduceForHarden(actor, counted, damages, options);
      halveForScreens(actor, counted, damages, options);
    }
    return;
  }
  const immune = counted.some(
    damage => damage.active?.type?.immunity || damage.active?.all?.immunity,
  );
  const value = immune ? 0 : Math.trunc(SONIC_BOOM_DAMAGE * (options.multiplier ?? 1));
  counted.forEach((damage, index) => {
    damage.value = index === 0 ? value : 0;
  });
  damages.amount = value;
}

// dnd5e.preApplyDamage: False Swipe holds back at 1 HP; Psychic Fangs breaks Aurora Veil.
export function onPreApplyDamage(actor, _amount, updates, options) {
  const current = Number(actor?.system?.attributes?.hp?.value);
  if (moveId(options) === "psychic-fangs") {
    for (const veil of screens(actor).filter(
      effect => effect.getFlag(MODULE_ID, "sourceMove") === "aurora-veil",
    )) {
      void veil.delete();
    }
  }
  if (
    moveId(options) === "false-swipe" &&
    current > 0 &&
    Number(updates["system.attributes.hp.value"]) < 1
  ) {
    updates["system.attributes.hp.value"] = 1;
  }
}

const modifierFrom = (actor, sourceMove) =>
  Array.from(actor?.effects ?? []).find(
    effect =>
      !effect.disabled &&
      effect.getFlag?.(MODULE_ID, "kind") === "pokemon-modifier" &&
      effect.getFlag(MODULE_ID, "sourceMove") === sourceMove,
  );
const hardened = actor => Boolean(modifierFrom(actor, "harden"));

// dnd5e.preCalculateDamage: Foresight's marked Move and Odor Sleuth's user ignore type immunities.
export function onPreCalculateDamage(_actor, _damages, options) {
  const item = originatingMoveItem(options);
  const usage = options?.originatingMessage?.getOriginatingMessage?.();
  const sleuthing =
    SIXTH_SENSE.includes(item?.getFlag?.(MODULE_ID, "moveType")) &&
    modifierFrom(item.actor, "odor-sleuth");
  if (usage?.getFlag?.(MODULE_ID, FORESIGHT_FLAG) || sleuthing) {
    ignore(options, "immunity", SIXTH_SENSE);
  }
}

// dnd5e.postUseActivity: Foresight is spent on the next Ghost, Normal or Fighting Move, marked on its card.
export async function onPostUseActivity(activity, _config, results) {
  const item = activity?.item;
  const foresight = modifierFrom(item?.actor, "foresight");
  if (
    !foresight ||
    !results?.message ||
    item.getFlag(MODULE_ID, "sourceId") === "foresight" ||
    !SIXTH_SENSE.includes(item.getFlag(MODULE_ID, "moveType"))
  ) {
    return;
  }
  await results.message.setFlag(MODULE_ID, FORESIGHT_FLAG, true);
  await foresight.delete();
}

async function rollHarden(target) {
  const con = Number(target.system?.abilities?.con?.mod) || 0;
  const roll = await new Roll(
    `${hardenDie(target.getFlag?.(MODULE_ID, "level"))} + ${con}`,
  ).evaluate();
  await game.dice3d?.showForRoll(roll, game.user, true);
  const reduction = Math.max(0, roll.total);
  await ChatMessage.implementation.create({
    speaker: ChatMessage.implementation.getSpeaker({ actor: target }),
    content: `<div class="poke5e-turn-message"><strong>${escapeHtml(target.name)}</strong> — Harden: −${reduction}</div>`,
  });
  return reduction;
}

const rolledMoveId = item =>
  item?.getFlag?.(MODULE_ID, "kind") === "move" ? item.getFlag(MODULE_ID, "sourceId") : null;

// dnd5e.rollDamage: after Dice So Nice shows the damage, each hardened target rolls its reduction.
export async function onRollDamage(rolls, data) {
  const id = rolledMoveId(data?.subject?.item);
  const message = rolls?.[0]?.parent;
  if (!id || IGNORES_SCREENS.has(id) || message?.documentName !== "ChatMessage") {
    return;
  }
  const targets = [...(game.user.targets ?? [])].map(token => token.actor).filter(hardened);
  if (!targets.length) {
    return;
  }
  await messageRollShown(message);
  const reductions = {};
  for (const target of targets) {
    reductions[target.uuid] = await rollHarden(target);
  }
  await message.setFlag(MODULE_ID, HARDEN_FLAG, reductions);
}

let registered = false;

export function registerDamageRuleMoves() {
  if (registered) {
    return;
  }
  registered = true;
  Hooks.on("dnd5e.calculateDamage", onCalculateDamage);
  Hooks.on("dnd5e.preApplyDamage", onPreApplyDamage);
  Hooks.on("dnd5e.preCalculateDamage", onPreCalculateDamage);
  Hooks.on("dnd5e.postUseActivity", (activity, config, results) => {
    void onPostUseActivity(activity, config, results).catch(error =>
      console.error(`[${MODULE_ID}] foresight`, error),
    );
    void onSelfDestruct(activity, results).catch(error =>
      console.error(`[${MODULE_ID}] self-destruct`, error),
    );
  });
  Hooks.on("poke5eSaveResolved", event => {
    void onSaveResolved(event).catch(error => console.error(`[${MODULE_ID}] endeavor`, error));
  });
  Hooks.on("dnd5e.rollDamage", (rolls, data) => {
    void onRollDamage(rolls, data).catch(error => console.error(`[${MODULE_ID}] harden`, error));
  });
}
