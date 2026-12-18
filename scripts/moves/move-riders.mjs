import {
  activeTerrain,
  distanceBetween,
  hasWeather,
  isGrounded,
  setBattlefield,
} from "../combat/battlefield-service.mjs";
import { moveModifier as powerModifier } from "../abilities/rider-ability-engine.mjs";
import { hasPokemonAbility, pokemonTypes } from "../combat/status-runtime.mjs";
import { battleArmor } from "../abilities/passive-ability-engine.mjs";
import { buildAttackOutcome, subscribeAttackOutcome } from "../combat/attack-outcome-engine.mjs";
import {
  consumePokemonHeldItem,
  getPokemonHeldItem,
  knockOffPokemonHeldItem,
  stealPokemonHeldItem,
} from "../items/pokemon-held-item-service.mjs";
import { unnervedBy } from "../items/berry-eating.mjs";
import { CONDITION_KIND } from "../combat/condition-riders.mjs";
import { endOfNextTurnFlags } from "../combat/turn-duration-runtime.mjs";

/*
 * Move riders
 *
 * One-off effects of a few Moves, run by the active GM from the chat messages (after Dice So Nice):
 * - Clear Smog: on a hit, the target's stat changes are reset.
 * - Incinerate: on a hit, the target's held berry burns to ash.
 * - Bug Bite and Pluck: on a hit, the user eats the target's held berry (its effect is the GM's). Covet: on a hit, a
 *   user holding nothing steals the target's held item; Thief does the same on a hit and a failed save (from its
 *   modifier marker). Knock Off: on a hit, the target's held item counts as gone until the battle ends. Sticky
 *   Hold keeps the item.
 * - Jump Kick, High Jump Kick and Supercell Slam: on a miss, the user takes 1 (or its proficiency) damage.
 * - Eternabeam: its user is incapacitated until the end of its next turn.
 * - Moves with a wider critical range (19-20, Fickle Beam 17-20, Frost Breath 16-20), set on the roll itself.
 * - Feint Attack: always rolled with advantage.
 * - Damage that depends on hit points, added to the damage roll before it is rolled: Brine, Flail, Reversal
 *   (the formula repeated, so a critical still doubles its dice), Hex and Wring Out (MOVE again), Hard Press
 *   (+proficiency), Eruption (STAB again), Dragon Energy (+1d6 per 20 HP) and Rage Fist (+1 per 10 HP missing).
 *   The target is the one targeted when the damage is rolled.
 * - Damage that depends on the battle: Stored Power and Power Trip (+1 die per boost on the user), Punishment (per
 *   boost on the target), Stomping Tantrum (double dice) and Temper Flare (+1 die) after a missed attack, Fury Cutter
 *   and Ice Ball (dice doubling each consecutive round they hit, up to x8) and Power-Up Punch (+1 die per
 *   consecutive hit on the same target, up to double), from each Pokémon's recent attacks.
 * - Size and stats: Body Press (+MOVE against a smaller target), Heat Crash and Heavy Slam (+MOVE per size above it),
 *   Gyro Ball (double dice when its DEX is lower), Snipe Shot (double dice when rolled with advantage) and Lash Out
 *   (advantage and +MOVE while it has a status or a lowered stat).
 * - Hold Back: the damage it deals never takes the target below 1 HP.
 * - Chip Away, Sacred Sword, Secret Sword and Darkest Lariat ignore the AC the target gained in battle (as Unaware).
 * - While concentrating: Focus Energy widens the critical range by 2; Tail Glow and Calm Mind add STAB again.
 * - Collision Course and Electro Drift (+MOVE against a target vulnerable to it), Skitter Smack (+half its level in d6
 *   with advantage), Trump Card (+MOVE per PP spent before this use) and Last Respects (+2d6 per downed ally, up to 10d6).
 * - From the attacks in chat since the user's previous attack: Payback (double damage if the target hit the user) and
 *   Bolt Beak / Fishious Rend (MOVE again if the target didn't attack). Charge Beam: a natural 10+ hit powers MOVE up
 *   until the end of its next turn. Electro Ball: next tier of dice when faster. Laser Focus: its next attack crits.
 * - Status cures on use: Aromatherapy (allies within 10 ft), Jungle Healing (15 ft), Heal Bell (60 ft) and Purify (its
 *   targets; if it cures any, the user heals twice its level). Psychic Noise's mark blocks healing.
 * - Damage type picked for the player: Multi-Attack and Revelation Dance (the user's primary type), Techno Blast (its
 *   held Drive) and Weather Ball (the weather, with double dice). Still changeable in the damage dialog.
 * - Weather and terrain (the user standing on it): Solar Beam and Solar Blade (sun) and Electro Shot (rain) add MOVE
 *   again; Hydro Steam (sun) and Psyblade (Electric Terrain) roll with advantage; Expanding Force adds 1d6 on Psychic
 *   Terrain; Terrain Pulse takes the terrain's type; Misty Explosion deals half unless the user has half its HP or
 *   stands on Misty Terrain. Steel Roller and Ice Spinner end the terrain. Healing: Synthesis doubles its dice in sun,
 *   Shore Up adds MOVE again in a sandstorm and Floral Healing on Grassy Terrain.
 */

const MODULE_ID = "poke5e-local";

const LABELS = {
  es: {
    cleared: "pierde sus cambios de estadísticas",
    burned: name => `se queda sin ${name}: se ha reducido a cenizas`,
    worn: "Eternabeam — Incapacitado",
    cured: "se cura de",
    purified: "recupera PG con Purify",
    charged: "Charge Beam — MOVE doble",
    crash: "se estrella y recibe",
    ate: (user, berry) => `${user} se come su ${berry}; el GM aplica su efecto`,
    unnerved: name => `no puede comerse la baya: ${name} lo pone nervioso`,
    stole: (user, item) => `pierde su ${item}: se lo quita ${user}`,
    knocked: item => `pierde su ${item} hasta que termine el combate`,
    sticky: item => `no suelta su ${item} (Sticky Hold)`,
  },
  en: {
    cleared: "loses its stat changes",
    burned: name => `loses its ${name}: it burned to ash`,
    worn: "Eternabeam — Incapacitated",
    cured: "is cured of",
    purified: "regains HP from Purify",
    charged: "Charge Beam — MOVE doubled",
    crash: "crashes and takes",
    ate: (user, berry) => `${user} eats its ${berry}; the GM applies its effect`,
    unnerved: name => `can't eat the berry: ${name} unnerves it`,
    stole: (user, item) => `loses its ${item}: ${user} takes it`,
    knocked: item => `loses its ${item} until the battle ends`,
    sticky: item => `keeps its ${item} (Sticky Hold)`,
  },
};
const text = () => LABELS[game.settings.get(MODULE_ID, "language") === "en" ? "en" : "es"];
const escape = value => foundry.utils.escapeHTML(String(value ?? ""));
const authority = () =>
  game.user.isGM && (!game.users?.activeGM || game.users.activeGM.id === game.user.id);
const moveId = item =>
  item?.getFlag?.(MODULE_ID, "kind") === "move" ? item.getFlag(MODULE_ID, "sourceId") : null;
const actorFromUuid = uuid => {
  const document = uuid ? fromUuidSync(uuid, { strict: false }) : null;
  return document?.actor ?? document;
};

async function chat(actor, html) {
  await ChatMessage.implementation.create({
    speaker: ChatMessage.implementation.getSpeaker({ actor }),
    content: `<div class="poke5e-turn-message">${html}</div>`,
  });
}

const stuck = (target, held) => {
  if (!hasPokemonAbility(target, "sticky-hold")) {
    return false;
  }
  void chat(target, `<strong>${escape(target.name)}</strong> ${text().sticky(escape(held.name))}.`);
  return true;
};

async function eatBerry(target, user) {
  const held = getPokemonHeldItem(target);
  if (!user || held?.getFlag?.(MODULE_ID, "itemType") !== "berry") {
    return;
  }
  const unnerved = unnervedBy(user);
  if (unnerved) {
    await chat(
      user,
      `<strong>${escape(user.name)}</strong> ${text().unnerved(escape(unnerved.name))}.`,
    );
    return;
  }
  await consumePokemonHeldItem(target);
  await chat(
    target,
    `<strong>${escape(target.name)}</strong>: ${text().ate(escape(user.name), escape(held.name))}.`,
  );
}

export async function stealItem(target, user) {
  const held = getPokemonHeldItem(target);
  if (!user || !held || getPokemonHeldItem(user) || stuck(target, held)) {
    return;
  }
  if (await stealPokemonHeldItem(user, target)) {
    await chat(
      target,
      `<strong>${escape(target.name)}</strong> ${text().stole(escape(user.name), escape(held.name))}.`,
    );
  }
}

export const MISS_RIDERS = Object.freeze({
  "jump-kick": () => 1,
  "high-jump-kick": () => 1,
  "supercell-slam": user => Number(user?.system?.attributes?.prof) || 0,
});

async function crash(user, amount) {
  if (!user || amount <= 0) {
    return;
  }
  await user.applyDamage(amount);
  await chat(user, `<strong>${escape(user.name)}</strong> ${text().crash} ${amount}.`);
}

export const HIT_RIDERS = Object.freeze({
  "clear-smog": async target => {
    const ids = Array.from(target.effects ?? [])
      .filter(effect => effect.getFlag?.(MODULE_ID, "kind") === "pokemon-modifier")
      .map(effect => effect.id);
    if (!ids.length) {
      return;
    }
    await target.deleteEmbeddedDocuments("ActiveEffect", ids);
    await chat(target, `<strong>${escape(target.name)}</strong> ${text().cleared}.`);
  },
  "charge-beam": async (_target, { user, outcome }) => {
    if (!user || (outcome?.natural ?? 0) < 10) {
      return;
    }
    await user.createEmbeddedDocuments("ActiveEffect", [
      {
        name: text().charged,
        img: "icons/svg/lightning.svg",
        transfer: false,
        changes: [],
        flags: {
          [MODULE_ID]: {
            kind: CONDITION_KIND,
            condition: "charged",
            sourceMove: "charge-beam",
            ...endOfNextTurnFlags(),
          },
        },
      },
    ]);
  },
  "bug-bite": (target, { user }) => eatBerry(target, user),
  pluck: (target, { user }) => eatBerry(target, user),
  covet: (target, { user }) => stealItem(target, user),
  "knock-off": async target => {
    const held = getPokemonHeldItem(target);
    if (!held || stuck(target, held)) {
      return;
    }
    await knockOffPokemonHeldItem(target);
    await chat(
      target,
      `<strong>${escape(target.name)}</strong> ${text().knocked(escape(held.name))}.`,
    );
  },
  incinerate: async target => {
    const held = getPokemonHeldItem(target);
    if (held?.getFlag?.(MODULE_ID, "itemType") !== "berry") {
      return;
    }
    // A loaned berry also leaves its trainer's bag.
    await consumePokemonHeldItem(target);
    await chat(
      target,
      `<strong>${escape(target.name)}</strong> ${text().burned(escape(held.name))}.`,
    );
  },
});

const crit19 = [
  "air-cutter",
  "aqua-cutter",
  "attack-order",
  "blaze-kick",
  "crabhammer",
  "cross-chop",
  "drill-peck",
  "drill-run",
  "esper-wing",
  "hyper-fang",
  "ivy-cudgel",
  "karate-chop",
  "leaf-blade",
  "night-slash",
  "psycho-cut",
  "razor-leaf",
  "seismic-toss",
  "shadow-claw",
  "slash",
];
export const CRITICAL_RANGES = Object.freeze({
  ...Object.fromEntries(crit19.map(id => [id, 19])),
  "fickle-beam": 17,
  "frost-breath": 16,
});

// Terrain only reaches Pokémon on the ground.
const onTerrain = (actor, id) => activeTerrain() === id && isGrounded(actor);
const ADVANTAGE_RIDERS = Object.freeze({
  "feint-attack": () => true,
  "lash-out": user => frustrated(user),
  "hydro-steam": () => hasWeather("sun"),
  psyblade: user => onTerrain(user, "electric"),
});
const IGNORE_AC_BOOSTS = new Set(["chip-away", "sacred-sword", "secret-sword", "darkest-lariat"]);
const focusing = (actor, id) =>
  Array.from(actor?.effects ?? []).some(
    effect => !effect.disabled && effect.getFlag?.(MODULE_ID, "sourceMove") === id,
  );
const singleTarget = () =>
  game.user?.targets?.size === 1 ? ([...game.user.targets][0]?.actor ?? null) : null;

// Lowest threshold wins, so Super Luck or another source never narrows the Move's own range.
export function onPreRollAttackCritical(config) {
  const id = moveId(config?.subject?.item);
  const user = config?.subject?.actor;
  const threshold = CRITICAL_RANGES[id];
  const focused = focusing(user, "focus-energy");
  const laser = Array.from(user?.effects ?? []).find(
    effect => !effect.disabled && effect.getFlag?.(MODULE_ID, "sourceMove") === "laser-focus",
  );
  const ignoreBoosts = IGNORE_AC_BOOSTS.has(id) && !hasPokemonAbility(user, "unaware");
  const advantage = ADVANTAGE_RIDERS[id]?.(user) === true;
  if (!id || (!threshold && !focused && !laser && !ignoreBoosts && !advantage)) {
    return;
  }
  const armor = ignoreBoosts ? battleArmor(singleTarget()) : 0;
  // Spent on this attack.
  if (laser) {
    void laser.delete().catch(error => console.error(`[${MODULE_ID}] laser focus`, error));
  }
  for (const rollConfig of config.rolls ?? []) {
    rollConfig.options ??= {};
    if (threshold) {
      rollConfig.options.criticalSuccess = Math.min(
        rollConfig.options.criticalSuccess ?? 20,
        threshold,
      );
    }
    if (focused) {
      rollConfig.options.criticalSuccess = (rollConfig.options.criticalSuccess ?? 20) - 2;
    }
    if (laser) {
      rollConfig.options.criticalSuccess = 1;
    }
    if (armor) {
      (rollConfig.parts ??= []).push(String(armor));
    }
    if (advantage) {
      rollConfig.options.advantage = true;
    }
  }
}

const hpShare = actor => {
  const hp = actor?.system?.attributes?.hp;
  return hp?.max > 0 ? hp.value / hp.max : null;
};
const hasStatus = actor =>
  Array.from(actor?.effects ?? []).some(
    effect => !effect.disabled && effect.getFlag?.(MODULE_ID, "kind") === "pokemon-status",
  );
// MOVE: the modifier of the ability the Move attacks with.
const moveModifier = (actor, activity) =>
  Number(actor?.system?.abilities?.[activity?.attack?.ability]?.mod) || 0;
const proficiency = actor => Number(actor?.system?.attributes?.prof) || 0;
const lowHpMultiplier = user => {
  const share = hpShare(user);
  if (share === null) {
    return 1;
  }
  if (share <= 0.1) {
    return 3;
  }
  return share < 0.5 ? 2 : 1;
};

// A boost: an active stat change with a positive value (Leer-like debuffs and penalties don't count).
const boosts = actor =>
  Array.from(actor?.effects ?? []).filter(
    effect =>
      !effect.disabled &&
      effect.getFlag?.(MODULE_ID, "kind") === "pokemon-modifier" &&
      Array.from(effect.changes ?? []).some(change => Number(change.value) > 0),
  ).length;

// shortcut: kept in memory on the client that rolls the attacks, so a reload forgets it; move to actor flags if it matters.
const history = new Map();
export function recordAttack(outcome) {
  if (!outcome?.actorUuid || outcome.hit === null) {
    return;
  }
  const entries = history.get(outcome.actorUuid) ?? [];
  entries.push({
    moveId: outcome.moveId,
    hit: outcome.hit,
    targetUuid: outcome.targetActorUuid,
    round: game.combat?.round ?? null,
    advantage: outcome.advantage === true,
  });
  history.set(outcome.actorUuid, entries.slice(-10));
}
export const clearAttackHistory = () => history.clear();
// The attack being resolved is the latest; the one before it is "the last attack".
const attacks = actor => history.get(actor?.uuid) ?? [];
const missedLast = actor => attacks(actor).at(-2)?.hit === false;
// Consecutive hits with this Move ending with this one: each in the round after the previous (if `rounds`), on the same
// target (if `sameTarget`).
function streak(actor, id, { rounds = false, sameTarget = false } = {}) {
  const entries = attacks(actor);
  let count = 0;
  for (let index = entries.length - 1; index >= 0; index--) {
    const entry = entries[index];
    const later = entries[index + 1];
    if (entry.moveId !== id || !entry.hit) {
      break;
    }
    if (later && rounds && entry.round !== null && later.round !== entry.round + 1) {
      break;
    }
    if (later && sameTarget && entry.targetUuid !== later.targetUuid) {
      break;
    }
    count++;
  }
  return count;
}
const SIZES = ["tiny", "sm", "med", "lg", "huge", "grg"];
const sizeRank = actor => SIZES.indexOf(actor?.system?.traits?.size);
const sizesAbove = (user, target) =>
  sizeRank(user) < 0 || sizeRank(target) < 0 ? 0 : Math.max(0, sizeRank(user) - sizeRank(target));
const dexScore = actor => Number(actor?.system?.abilities?.dex?.value) || 0;
// Lash Out: a status, or a lowered stat (a penalty, or a Leer-like mark that helps its attackers).
export function frustrated(actor) {
  return (
    hasStatus(actor) ||
    Array.from(actor?.effects ?? []).some(
      effect =>
        !effect.disabled &&
        effect.getFlag?.(MODULE_ID, "kind") === "pokemon-modifier" &&
        (Boolean(effect.getFlag(MODULE_ID, "targetedAttack")) ||
          Array.from(effect.changes ?? []).some(change => Number(change.value) < 0)),
    )
  );
}
const vulnerableTo = (actor, item) => {
  const types = actor?.system?.traits?.dv?.value;
  const type = item?.getFlag?.(MODULE_ID, "moveDefinition")?.type;
  return Boolean(type && types && (types.has?.(type) ?? Array.from(types).includes(type)));
};
const levelOf = actor => Number(actor?.getFlag?.(MODULE_ID, "level")) || 0;
const disposition = actor =>
  actor?.getActiveTokens?.()[0]?.document?.disposition ?? actor?.prototypeToken?.disposition ?? 0;
// Allies down in this combat: combatants on the user's side at 0 HP.
function downedAllies(user) {
  const side = disposition(user);
  return Array.from(game.combat?.combatants ?? [])
    .map(combatant => combatant.actor)
    .filter(
      actor =>
        actor &&
        actor !== user &&
        disposition(actor) === side &&
        Number(actor.system?.attributes?.hp?.value) <= 0,
    ).length;
}
// The attacks in chat after the user's previous attack (the latest of its own is the one being resolved).
export function attacksSinceLastTurn(user) {
  const found = [];
  let own = 0;
  for (const message of Array.from(game.messages?.contents ?? []).reverse()) {
    if (message.getFlag?.("dnd5e", "roll.type") !== "attack" || !message.rolls?.[0]) {
      continue;
    }
    const outcome = buildAttackOutcome(message.rolls[0], message.getAssociatedActivity?.());
    if (outcome.actorUuid === user?.uuid && ++own === 2) {
      break;
    }
    if (outcome.actorUuid !== user?.uuid) {
      found.push(outcome);
    }
  }
  return found;
}
const hitBy = (user, target) =>
  attacksSinceLastTurn(user).some(
    outcome =>
      outcome.actorUuid === target?.uuid &&
      outcome.hit === true &&
      outcome.targetActorUuid === user.uuid,
  );
const attackedSince = (user, target) =>
  attacksSinceLastTurn(user).some(outcome => outcome.actorUuid === target?.uuid);
const topSpeed = actor =>
  Math.max(
    0,
    ...Object.values(actor?.system?.attributes?.movement ?? {})
      .map(Number)
      .filter(Number.isFinite),
  );
// Electro Ball: the dice of the next level threshold; past the last one, double dice.
function nextTierDice(item, user) {
  const table = item?.getFlag?.(MODULE_ID, "moveDefinition")?.damage?.dice ?? {};
  const levels = Object.keys(table)
    .map(Number)
    .filter(Number.isFinite)
    .sort((a, b) => a - b);
  const next = levels.find(level => level > levelOf(user));
  return next === undefined ? null : table[next];
}
const die = (dice, count) => (count > 0 && dice ? [`${dice.number * count}d${dice.faces}`] : []);
const oneDie = (dice, count) => (count > 0 && dice ? [`${count}d${dice.faces}`] : []);
const doubling = ({ user, item, dice }) => {
  const multiplier = Math.min(
    8,
    2 ** Math.max(0, streak(user, moveId(item), { rounds: true }) - 1),
  );
  return { extra: die(dice, multiplier - 1) };
};

const DRIVES = { burn: "fire", chill: "ice", douse: "water", shock: "electric" };
function heldDriveType(actor) {
  let held = null;
  try {
    held = getPokemonHeldItem(actor);
  } catch {
    return null;
  }
  const name = String(held?.name ?? "").toLowerCase();
  return Object.entries(DRIVES).find(([drive]) => name.includes(drive))?.[1] ?? null;
}
const WEATHER_TYPES = [
  ["sun", "fire"],
  ["rain", "water"],
  ["sandstorm", "rock"],
  ["hail", "ice"],
  ["snow", "ice"],
];
const weatherType = () => WEATHER_TYPES.find(([weather]) => hasWeather(weather))?.[1] ?? null;
const TERRAIN_PULSE_TYPES = {
  electric: "electric",
  grassy: "grass",
  misty: "fairy",
  psychic: "psychic",
};
const terrainPulseType = user =>
  (isGrounded(user) ? TERRAIN_PULSE_TYPES[activeTerrain()] : null) ?? "normal";
// MOVE for attack and save Moves alike: the best of the Move's power abilities.
const moveAgainIn =
  weather =>
  ({ user, item }) => ({ extra: hasWeather(weather) ? [powerModifier(user, item)] : [] });

// Each returns { times, extra, type, half }: the formula repeated `times` over, plus extra parts, the damage type,
// and `half` to halve the whole roll.
export const DAMAGE_RIDERS = Object.freeze({
  brine: ({ target }) => ({ times: hpShare(target) !== null && hpShare(target) < 0.5 ? 2 : 1 }),
  flail: ({ user }) => ({ times: lowHpMultiplier(user) }),
  reversal: ({ user }) => ({ times: lowHpMultiplier(user) }),
  hex: ({ user, target, activity }) => ({
    extra: hasStatus(target) ? [moveModifier(user, activity)] : [],
  }),
  "wring-out": ({ user, target, activity }) => ({
    extra: hpShare(target) >= 0.5 ? [moveModifier(user, activity)] : [],
  }),
  "hard-press": ({ user, target }) => ({ extra: hpShare(target) > 0.5 ? [proficiency(user)] : [] }),
  eruption: ({ user, item }) => ({
    extra:
      hpShare(user) >= 1 &&
      pokemonTypes(user).includes(item.getFlag(MODULE_ID, "moveDefinition")?.type)
        ? [proficiency(user)]
        : [],
  }),
  "dragon-energy": ({ user }) => {
    const dice = Math.floor((Number(user?.system?.attributes?.hp?.value) || 0) / 20);
    return { extra: dice > 0 ? [`${dice}d6`] : [] };
  },
  "rage-fist": ({ user }) => {
    const hp = user?.system?.attributes?.hp;
    const bonus = Math.floor(((Number(hp?.max) || 0) - (Number(hp?.value) || 0)) / 10);
    return { extra: bonus > 0 ? [bonus] : [] };
  },
  "body-press": ({ user, target, activity }) => ({
    extra: sizesAbove(user, target) > 0 ? [moveModifier(user, activity)] : [],
  }),
  "heat-crash": ({ user, target, activity }) => ({
    extra:
      sizesAbove(user, target) > 0 ? [moveModifier(user, activity) * sizesAbove(user, target)] : [],
  }),
  "heavy-slam": ({ user, target, activity }) => ({
    extra:
      sizesAbove(user, target) > 0 ? [moveModifier(user, activity) * sizesAbove(user, target)] : [],
  }),
  "grass-knot": ({ target, dice }) => ({
    extra: sizeRank(target) >= SIZES.indexOf("lg") ? die(dice, 1) : [],
  }),
  "gyro-ball": ({ user, target, dice }) => ({
    extra: target && dexScore(user) < dexScore(target) ? die(dice, 1) : [],
  }),
  "snipe-shot": ({ user, dice }) => ({
    extra: attacks(user).at(-1)?.advantage ? die(dice, 1) : [],
  }),
  "lash-out": ({ user, activity }) => ({
    extra: frustrated(user) ? [moveModifier(user, activity)] : [],
  }),
  "collision-course": ({ user, target, item, activity }) => ({
    extra: vulnerableTo(target, item) ? [moveModifier(user, activity)] : [],
  }),
  "electro-drift": ({ user, target, item, activity }) => ({
    extra: vulnerableTo(target, item) ? [moveModifier(user, activity)] : [],
  }),
  "skitter-smack": ({ user }) => ({
    extra:
      attacks(user).at(-1)?.advantage && levelOf(user) ? [`${Math.ceil(levelOf(user) / 2)}d6`] : [],
  }),
  // Its PP is spent when it is used, so this use is already counted.
  "trump-card": ({ user, item, activity }) => {
    const before = Math.max(0, (Number(item?.system?.uses?.spent) || 0) - 1);
    return { extra: before ? [moveModifier(user, activity) * before] : [] };
  },
  "last-respects": ({ user, dice }) => ({
    extra: oneDie(dice, Math.min(2 * downedAllies(user), 10 - (dice?.number ?? 1))),
  }),
  payback: ({ user, target }) => ({ times: target && hitBy(user, target) ? 2 : 1 }),
  "bolt-beak": ({ user, target, activity }) => ({
    extra: target && !attackedSince(user, target) ? [moveModifier(user, activity)] : [],
  }),
  "fishious-rend": ({ user, target, activity }) => ({
    extra: target && !attackedSince(user, target) ? [moveModifier(user, activity)] : [],
  }),
  "electro-ball": ({ user, target, item, dice }) => {
    if (!target || topSpeed(user) <= topSpeed(target)) {
      return {};
    }
    const next = nextTierDice(item, user);
    return next ? { replaceDice: next } : { extra: die(dice, 1) };
  },
  "multi-attack": ({ user }) => ({ type: pokemonTypes(user)[0] ?? null }),
  "revelation-dance": ({ user }) => ({ type: pokemonTypes(user)[0] ?? null }),
  "techno-blast": ({ user }) => ({ type: heldDriveType(user) }),
  "weather-ball": ({ dice }) =>
    weatherType() ? { type: weatherType(), extra: die(dice, 1) } : { type: "normal" },
  "stored-power": ({ user, dice }) => ({ extra: oneDie(dice, boosts(user)) }),
  "power-trip": ({ user, dice }) => ({ extra: oneDie(dice, boosts(user)) }),
  punishment: ({ target, dice }) => ({ extra: oneDie(dice, boosts(target)) }),
  "stomping-tantrum": ({ user, dice }) => ({ extra: missedLast(user) ? die(dice, 1) : [] }),
  "temper-flare": ({ user, dice }) => ({ extra: missedLast(user) ? oneDie(dice, 1) : [] }),
  "fury-cutter": context => doubling(context),
  "ice-ball": context => doubling(context),
  "power-up-punch": ({ user, item, dice }) => ({
    extra: oneDie(
      dice,
      Math.min(dice?.number ?? 0, streak(user, moveId(item), { sameTarget: true }) - 1),
    ),
  }),
  "solar-beam": moveAgainIn("sun"),
  "solar-blade": moveAgainIn("sun"),
  "electro-shot": moveAgainIn("rain"),
  "expanding-force": ({ user }) => ({ extra: onTerrain(user, "psychic") ? ["1d6"] : [] }),
  "terrain-pulse": ({ user }) => ({ type: terrainPulseType(user) }),
  "misty-explosion": ({ user }) => ({
    half: !onTerrain(user, "misty") && hpShare(user) !== null && hpShare(user) < 0.5,
  }),
});

// Healing Moves: each returns the parts added to the healing roll.
export const HEALING_RIDERS = Object.freeze({
  synthesis: ({ dice }) => (hasWeather("sun") ? die(dice, 1) : []),
  "shore-up": ({ user, item }) => (hasWeather("sandstorm") ? [powerModifier(user, item)] : []),
  "floral-healing": ({ user, item }) =>
    activeTerrain() === "grassy" ? [powerModifier(user, item)] : [],
});

// Tail Glow and Calm Mind: a Move of the user's type adds its STAB (proficiency) once more.
function stabAgain(user, item) {
  const doubled = focusing(user, "tail-glow") || focusing(user, "calm-mind");
  return doubled && pokemonTypes(user).includes(item?.getFlag?.(MODULE_ID, "moveDefinition")?.type)
    ? proficiency(user)
    : 0;
}

// The first NdM of the roll, which the riders double, add to or replace.
function firstDice(roll) {
  const match = String(roll.parts?.[0] ?? "").match(/(\d+)d(\d+)/);

  return { match, dice: match ? { number: Number(match[1]), faces: Number(match[2]) } : null };
}

function addFocusBonuses(roll, activity, item) {
  const stab = stabAgain(activity.actor, item);

  if (stab) {
    (roll.parts ??= []).push(String(stab));
  }

  // Charge Beam's charge: MOVE once more on its damaging Moves.
  if (focusing(activity.actor, "charge-beam") && activity.attack?.ability) {
    (roll.parts ??= []).push(String(moveModifier(activity.actor, activity)));
  }
}

function applyDamageRider(roll, match, result) {
  const { times = 1, extra = [], type = null, replaceDice = null, half = false } = result;

  if (replaceDice && match) {
    roll.parts[0] = roll.parts[0].replace(match[0], replaceDice);
  }

  if (type) {
    roll.options ??= {};

    roll.options.type = type;

    roll.options.types = [...new Set([type, ...(roll.options.types ?? [])])];
  }

  const base = [...(roll.parts ?? [])];

  roll.parts = [
    ...Array.from({ length: times }, () => base).flat(),
    ...extra.filter(Boolean).map(String),
  ];

  if (half && roll.parts.length) {
    roll.parts = [`floor((${roll.parts.join(" + ")}) / 2)`];
  }
}

export function onPreRollDamageRiders(config) {
  const activity = config?.subject;

  const item = activity?.item;

  const roll = config?.rolls?.[0];

  const id = moveId(item);

  if (!id || !roll) {
    return;
  }

  if (HEALING_RIDERS[id]) {
    const extra = HEALING_RIDERS[id]({ user: activity.actor, item, dice: firstDice(roll).dice });

    roll.parts = [...(roll.parts ?? []), ...extra.map(String)];

    return;
  }

  if (config.isHealing) {
    return;
  }

  addFocusBonuses(roll, activity, item);

  const rider = DAMAGE_RIDERS[id];

  if (!rider) {
    return;
  }

  const { match, dice } = firstDice(roll);

  const result = rider({ user: activity.actor, target: singleTarget(), activity, item, dice });

  applyDamageRider(roll, match, result);
}

async function onAttackMessage(message) {
  const item = message.getAssociatedItem?.();
  const id = moveId(item);
  const roll = message.rolls?.[0];
  if (!roll || (!HIT_RIDERS[id] && !MISS_RIDERS[id])) {
    return;
  }
  await game.dice3d?.waitFor3DAnimationByMessageID?.(message.id);
  const outcome = buildAttackOutcome(roll, message.getAssociatedActivity?.());
  if (outcome.hit === false && MISS_RIDERS[id]) {
    await crash(item.actor, MISS_RIDERS[id](item.actor));
  }
  const target =
    outcome.hit === true && HIT_RIDERS[id] ? actorFromUuid(outcome.targetActorUuid) : null;
  if (target) {
    await HIT_RIDERS[id](target, { item, user: item.actor, outcome });
  }
}

const statusEffects = actor =>
  Array.from(actor?.effects ?? []).filter(
    effect => effect.getFlag?.(MODULE_ID, "kind") === "pokemon-status",
  );
const sideOf = actor => actor?.getActiveTokens?.()[0]?.document?.disposition ?? null;

// Allies on the scene (the user included) within `feet`.
export function alliesWithin(user, feet) {
  const side = sideOf(user);
  if (side === null) {
    return [user];
  }
  const actors = new Set(
    (globalThis.canvas?.tokens?.placeables ?? [])
      .filter(token => token.document?.disposition === side)
      .map(token => token.actor),
  );
  return [...actors].filter(
    actor => actor && (actor === user || distanceBetween(user, actor) <= feet),
  );
}

async function cureStatuses(actor) {
  const effects = statusEffects(actor);
  if (!effects.length) {
    return false;
  }
  await actor.deleteEmbeddedDocuments(
    "ActiveEffect",
    effects.map(effect => effect.id),
  );
  await chat(
    actor,
    `<strong>${escape(actor.name)}</strong> ${text().cured} ${effects.map(effect => escape(effect.name)).join(", ")}.`,
  );
  return true;
}

const TERRAIN_BREAKERS = new Set(["steel-roller", "ice-spinner"]);
const messageTargets = message =>
  Array.from(message.getFlag?.("dnd5e", "targets") ?? [])
    .map(({ uuid }) => actorFromUuid(uuid))
    .filter(Boolean);
const CURE_RADIUS = { aromatherapy: 10, "jungle-healing": 15, "heal-bell": 60 };

export async function runCures(id, user, message) {
  if (CURE_RADIUS[id]) {
    for (const ally of alliesWithin(user, CURE_RADIUS[id])) {
      await cureStatuses(ally);
    }
    return;
  }
  if (id !== "purify") {
    return;
  }
  let cured = false;
  for (const target of messageTargets(message).filter(actor => actor !== user)) {
    cured = (await cureStatuses(target)) || cured;
  }
  const heal = 2 * (Number(user.getFlag?.(MODULE_ID, "level")) || 0);
  if (cured && heal) {
    await user.applyDamage(-heal);
    await chat(user, `<strong>${escape(user.name)}</strong> ${text().purified}: ${heal}.`);
  }
}

export function eternabeamEffect() {
  return {
    name: text().worn,
    img: "systems/dnd5e/icons/svg/statuses/incapacitated.svg",
    statuses: ["incapacitated"],
    transfer: false,
    changes: [],
    flags: {
      [MODULE_ID]: {
        kind: CONDITION_KIND,
        condition: "incapacitated",
        sourceMove: "eternabeam",
        ...endOfNextTurnFlags(),
      },
    },
  };
}

async function onUsageMessage(message) {
  const item = message.getAssociatedItem?.();
  if (item?.actor && (CURE_RADIUS[moveId(item)] || moveId(item) === "purify")) {
    await runCures(moveId(item), item.actor, message);
  }
  if (moveId(item) === "eternabeam" && item.actor) {
    await item.actor.createEmbeddedDocuments("ActiveEffect", [eternabeamEffect()]);
  }
  if (TERRAIN_BREAKERS.has(moveId(item)) && activeTerrain()) {
    await setBattlefield({ terrain: null });
  }
}

function onCreateChatMessage(message) {
  if (!authority()) {
    return;
  }
  const attack = message.getFlag?.("dnd5e", "roll.type") === "attack";
  if (message.type !== "usage" && !attack) {
    return;
  }
  void (attack ? onAttackMessage(message) : onUsageMessage(message)).catch(error =>
    console.error(`[${MODULE_ID}] move riders`, error),
  );
}

// Hold Back: whoever applies its damage from the chat card, the target keeps 1 HP.
export function onPreApplyDamage(actor, _amount, updates, options) {
  const hpNow = Number(actor?.system?.attributes?.hp?.value);
  // Psychic Noise: no healing while marked.
  const blocked = Array.from(actor?.effects ?? []).some(
    effect => !effect.disabled && effect.getFlag?.(MODULE_ID, "condition") === "heal-blocked",
  );
  if (blocked && updates?.["system.attributes.hp.value"] > hpNow) {
    updates["system.attributes.hp.value"] = hpNow;
  }
  if (moveId(options?.originatingMessage?.getAssociatedItem?.()) !== "hold-back") {
    return;
  }
  const hp = updates?.["system.attributes.hp.value"];
  if (hp !== undefined && hp < 1 && Number(actor?.system?.attributes?.hp?.value) >= 1) {
    updates["system.attributes.hp.value"] = 1;
  }
}

let registered = false;

export function registerMoveRiders() {
  if (registered) {
    return;
  }
  registered = true;
  Hooks.on("createChatMessage", onCreateChatMessage);
  Hooks.on("dnd5e.preRollAttack", onPreRollAttackCritical);
  Hooks.on("dnd5e.preRollDamage", onPreRollDamageRiders);
  subscribeAttackOutcome(recordAttack);
  Hooks.on("dnd5e.preApplyDamage", onPreApplyDamage);
  Hooks.on("createActiveEffect", (effect, _options, userId) => {
    if (userId === game.user.id) {
      void onThiefMarker(effect).catch(error => console.error(`[${MODULE_ID}] thief`, error));
    }
  });
}

// Thief's marker lands on a hit and a failed save (modifier-automation pairs them): steal, then drop it.
export async function onThiefMarker(effect) {
  const target = effect.parent;
  if (
    target?.documentName !== "Actor" ||
    effect.getFlag?.(MODULE_ID, "kind") !== "pokemon-modifier" ||
    effect.getFlag(MODULE_ID, "sourceMove") !== "thief"
  ) {
    return;
  }
  await stealItem(target, actorFromUuid(effect.getFlag(MODULE_ID, "sourceActorUuid")));
  await effect.delete();
}
