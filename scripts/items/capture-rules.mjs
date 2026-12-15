/* ============================================================
 * CAPTURE RULES
 *
 * poke5e's Throw Pokéball action, as written (2024 rules): an Animal Handling check against
 * 10 + SR (rounded down) + the Pokémon's level, 5 less below half HP and 5 less again below a
 * tenth, less whatever the ball takes off. No Foundry calls, so it can be tested on its own.
 * ============================================================ */

// Statuses that give advantage on the throw: poke5e's poisoned, restrained, asleep, burning, confused, paralyzed, frozen.
const ADVANTAGE_STATUSES = new Set([
  "poisoned",
  "badly-poisoned",
  "restrained",
  "asleep",
  "burned",
  "confused",
  "paralysis",
  "paralyzed",
  "frozen",
]);

// Species that evolve with a Moon Stone (data/normalized/evolutions.json), for the Moon Ball.
const MOON_STONE_SPECIES = new Set([
  "clefairy",
  "jigglypuff",
  "munna",
  "nidorina",
  "nidorino",
  "skitty",
]);
const MEDIUM_OR_LARGER = new Set(["med", "lg", "huge", "grg"]);

/**
 * Balls whose discount depends on what the module cannot see: the GM says whether it applies. `max` is the most it can
 * take off; the Timer Ball's discount is one per turn spent concentrating, so the GM gives that number.
 */
export const MANUAL_BALLS = Object.freeze({
  "lure-ball": { max: 10, perTurn: false },
  "dive-ball": { max: 10, perTurn: false },
  "dusk-ball": { max: 10, perTurn: false },
  "timer-ball": { max: 10, perTurn: true },
});

export function parseSr(value) {
  if (typeof value === "string" && value.includes("/")) {
    const [top, bottom] = value.split("/").map(Number);
    return bottom ? top / bottom : 0;
  }
  return Number(value) || 0;
}

const hasCaptureAdvantage = statuses =>
  [...(statuses ?? [])].some(status => ADVANTAGE_STATUSES.has(status));

// What keeps a ball from being thrown at all; null when it may be.
export function captureBlock({ target, trainerLevel }) {
  if (!target.wild) {
    return "notWild";
  }
  if (target.hp.max > 0 && target.hp.value <= 0) {
    return "fainted";
  }
  if (target.level > trainerLevel) {
    return "level";
  }
  return null;
}

// A skill the ball takes off the DC; a negative modifier takes nothing off rather than making the catch harder.
const skillDiscount = value => Math.max(0, Number(value) || 0);

/**
 * The DC and how it is reached, as parts ({ key, value }), for a ball thrown at `target` by a trainer of `trainerLevel`
 * with `skills` ({ nat, per, ath }: totals). `context`: { firstRound, activeCharisma, caughtSpecies: Set }.
 * `manual` names a ball whose discount the GM has to confirm; `auto` is the Master Ball's sure catch.
 */
export function captureDc({ ballId, target, trainerLevel, skills = {}, context = {} }) {
  const parts = [
    { key: "base", value: 10 },
    { key: "sr", value: Math.floor(parseSr(target.sr)) },
    { key: "level", value: target.level },
  ];
  const { value, max } = target.hp;
  if (max > 0 && value < max / 2) {
    parts.push({ key: "half", value: -5 });
  }
  if (max > 0 && value < max / 10) {
    parts.push({ key: "tenth", value: -5 });
  }
  const ball = ballDiscount(ballId, { target, trainerLevel, skills, context });
  if (ball) {
    parts.push({ key: "ball", value: -ball });
  }
  return {
    dc: parts.reduce((sum, part) => sum + part.value, 0),
    parts,
    auto: ballId === "master-ball",
    manual: MANUAL_BALLS[ballId] ? ballId : null,
    advantage: hasCaptureAdvantage(target.statuses),
  };
}

function ballDiscount(ballId, { target, trainerLevel, skills, context }) {
  const types = new Set(target.types ?? []);
  switch (ballId) {
    case "great-ball":
      return 5;
    case "ultra-ball":
      return 10;
    case "safari-ball":
      return skillDiscount(skills.nat);
    case "friend-ball":
      return skillDiscount(skills.per);
    case "sport-ball":
      return skillDiscount(skills.ath);
    case "love-ball":
      return skillDiscount(2 * (Number(context.activeCharisma) || 0));
    case "level-ball":
      return trainerLevel > target.level ? 5 : 0;
    case "heavy-ball":
      return MEDIUM_OR_LARGER.has(target.size) ? 10 : 0;
    case "moon-ball":
      return MOON_STONE_SPECIES.has(target.sourceId) ? 10 : 0;
    case "net-ball":
      return types.has("water") || types.has("bug") ? 10 : 0;
    case "nest-ball":
      return target.level <= 5 ? 5 : 0;
    case "repeat-ball":
      return context.caughtSpecies?.has(target.sourceId) ? 10 : 0;
    case "dream-ball":
      return new Set(target.statuses ?? []).has("asleep") ? 5 : 0;
    case "quick-ball":
      return context.firstRound ? 15 : 0;
    default:
      return 0;
  }
}

// The GM's word on a manual ball: true or false for most, the turns spent concentrating for the Timer Ball.
export function manualDiscount(ballId, answer) {
  const rule = MANUAL_BALLS[ballId];
  if (!rule) {
    return 0;
  }
  if (rule.perTurn) {
    return Math.min(rule.max, Math.max(0, Math.floor(Number(answer) || 0)));
  }
  return answer === true ? rule.max : 0;
}

export const captureSucceeds = ({ total, dc, auto }) => auto || Number(total) >= dc;
