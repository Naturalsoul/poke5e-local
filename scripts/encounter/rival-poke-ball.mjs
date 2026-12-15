/* ============================================================
 * A RIVAL'S POKÉ BALL
 *
 * The ball a rival trainer's Pokémon comes out of, drawn once from the Pokémon's own id: the same on every screen
 * and every time, with nothing written to the world. Its level sets the everyday balls (Poké at low levels, Great in
 * the middle, Ultra high up); a few special balls are rare; a ball made for its type comes up about a third of the
 * time; the trainer's archetype leans towards its own. No rival throws a Master Ball, a Safari Ball (the Safari
 * Zone's own) or a Dream Ball.
 * ============================================================ */

const EVERYDAY = [
  { upTo: 5, weights: { "poke-ball": 6, "great-ball": 2, "ultra-ball": 0.5 } },
  { upTo: 11, weights: { "poke-ball": 3, "great-ball": 4, "ultra-ball": 1.5 } },
  { upTo: Infinity, weights: { "poke-ball": 1, "great-ball": 3, "ultra-ball": 4 } },
];

const SPECIAL = [
  "premier-ball",
  "luxury-ball",
  "heal-ball",
  "friend-ball",
  "love-ball",
  "quick-ball",
  "timer-ball",
  "repeat-ball",
  "level-ball",
];
const SPECIAL_WEIGHT = 0.35;
// The Nest Ball works on young Pokémon: no rival keeps a strong one in it.
const NEST_UP_TO = 10;

// The balls made for some types: rare on any other Pokémon.
const TYPE_BALLS = {
  "dive-ball": ["water"],
  "lure-ball": ["water"],
  "net-ball": ["water", "bug"],
  "sport-ball": ["bug"],
  "dusk-ball": ["dark", "ghost"],
  "heavy-ball": ["rock", "steel"],
  "moon-ball": ["fairy"],
  "fast-ball": ["electric", "flying"],
};
const TYPE_BALL_WEIGHT = 0.25;
// The balls of its type, together, weigh half of all the rest: about one Pokémon in three comes out of one.
const TYPE_SHARE = 0.5;

const ARCHETYPE_BALLS = {
  fisherman: ["dive-ball", "lure-ball"],
  swimmer: ["dive-ball", "lure-ball"],
  sailor: ["dive-ball", "lure-ball"],
  "bug-catcher": ["net-ball", "sport-ball"],
  "ace-trainer": ["ultra-ball"],
  veteran: ["ultra-ball"],
  youngster: ["poke-ball"],
  "rocket-grunt": ["luxury-ball", "ultra-ball"],
  "rocket-agent": ["luxury-ball", "ultra-ball"],
  "rocket-admin": ["luxury-ball", "ultra-ball"],
  "rocket-executive": ["luxury-ball", "ultra-ball"],
};
const ARCHETYPE_BOOST = 3;

/** Every ball the Pokémon could come out of, with its weight. */
export function rivalBallWeights({ level, types = [], archetypeId = null } = {}) {
  // An encounter saved without its level counts as a low one.
  const at = Number(level) || 1;
  const weights = { ...EVERYDAY.find(tier => at <= tier.upTo).weights };
  for (const ball of SPECIAL) {
    weights[ball] = SPECIAL_WEIGHT;
  }
  if (at <= NEST_UP_TO) {
    weights["nest-ball"] = SPECIAL_WEIGHT;
  }
  const own = Object.keys(TYPE_BALLS).filter(ball =>
    TYPE_BALLS[ball].some(type => types.includes(type)),
  );
  for (const ball of Object.keys(TYPE_BALLS)) {
    if (!own.includes(ball)) {
      weights[ball] = TYPE_BALL_WEIGHT;
    }
  }
  for (const ball of ARCHETYPE_BALLS[archetypeId] ?? []) {
    if (weights[ball]) {
      weights[ball] *= ARCHETYPE_BOOST;
    }
  }
  const rest = Object.values(weights).reduce((sum, weight) => sum + weight, 0);
  for (const ball of own) {
    weights[ball] = (rest * TYPE_SHARE) / own.length;
    if ((ARCHETYPE_BALLS[archetypeId] ?? []).includes(ball)) {
      weights[ball] *= ARCHETYPE_BOOST;
    }
  }
  return weights;
}

// A number in [0, 1) that is always the same for the same text (FNV-1a, then one mulberry32 step).
function seededUnit(text) {
  let hash = 2166136261;
  for (const character of String(text)) {
    hash = Math.imul(hash ^ character.codePointAt(0), 16777619);
  }
  let t = (hash + 0x6d2b79f5) >>> 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** The ball drawn for `seed` (the Pokémon's id) among `rivalBallWeights`. */
export function rivalPokeBall({ seed, ...pokemon }) {
  const entries = Object.entries(rivalBallWeights(pokemon));
  let left = seededUnit(seed) * entries.reduce((sum, [, weight]) => sum + weight, 0);
  for (const [ball, weight] of entries) {
    left -= weight;
    if (left < 0) {
      return ball;
    }
  }
  return entries.at(-1)[0];
}
