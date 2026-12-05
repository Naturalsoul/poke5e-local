const MODULE_ID = "poke5e-local";
const BALL_FLAG = "pokeball";

export const DEFAULT_POKE_BALL = "poke-ball";

// The balls a Pokémon can be caught in, by the id of their item; each has its render in assets/ui/pc-balls/.
export const POKE_BALLS = {
  "poke-ball": "Poké Ball", "great-ball": "Great Ball", "ultra-ball": "Ultra Ball", "master-ball": "Master Ball",
  "premier-ball": "Premier Ball", "dive-ball": "Dive Ball", "dream-ball": "Dream Ball", "dusk-ball": "Dusk Ball",
  "fast-ball": "Fast Ball", "friend-ball": "Friend Ball", "heal-ball": "Heal Ball", "heavy-ball": "Heavy Ball",
  "level-ball": "Level Ball", "love-ball": "Love Ball", "lure-ball": "Lure Ball", "luxury-ball": "Luxury Ball",
  "moon-ball": "Moon Ball", "nest-ball": "Nest Ball", "net-ball": "Net Ball", "quick-ball": "Quick Ball",
  "repeat-ball": "Repeat Ball", "safari-ball": "Safari Ball", "sport-ball": "Sport Ball", "timer-ball": "Timer Ball"
};

// A ball id the module knows, or the Poké Ball: unset, or saved by a version with balls this one lacks.
export const resolvePokeBall = id => (Object.hasOwn(POKE_BALLS, id) ? id : DEFAULT_POKE_BALL);

export const getPokemonBall = pokemon => resolvePokeBall(pokemon?.getFlag?.(MODULE_ID, BALL_FLAG));

export const pokeBallImage = id => `modules/${MODULE_ID}/assets/ui/pc-balls/${resolvePokeBall(id)}.webp`;

// The ball's item sprite: pixel art, 30 px square with the ball in its middle 18.
export const pokeBallSprite = id => `modules/${MODULE_ID}/assets/items/${resolvePokeBall(id)}/sprite.png`;

export async function setPokemonBall(pokemon, id) {
  await pokemon.setFlag(MODULE_ID, BALL_FLAG, resolvePokeBall(id));
}
