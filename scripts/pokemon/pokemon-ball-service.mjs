import { rivalPokeBall } from "../encounter/rival-poke-ball.mjs";
import { rivalTrainerOf } from "../encounter/rival-trainer.mjs";

const MODULE_ID = "poke5e-local";
const BALL_FLAG = "pokeball";

export const DEFAULT_POKE_BALL = "poke-ball";

// The balls a Pokémon can be caught in, by the id of their item; each has its sprite in assets/items/<id>/.
export const POKE_BALLS = {
  "poke-ball": "Poké Ball",
  "great-ball": "Great Ball",
  "ultra-ball": "Ultra Ball",
  "master-ball": "Master Ball",
  "premier-ball": "Premier Ball",
  "dive-ball": "Dive Ball",
  "dream-ball": "Dream Ball",
  "dusk-ball": "Dusk Ball",
  "fast-ball": "Fast Ball",
  "friend-ball": "Friend Ball",
  "heal-ball": "Heal Ball",
  "heavy-ball": "Heavy Ball",
  "level-ball": "Level Ball",
  "love-ball": "Love Ball",
  "lure-ball": "Lure Ball",
  "luxury-ball": "Luxury Ball",
  "moon-ball": "Moon Ball",
  "nest-ball": "Nest Ball",
  "net-ball": "Net Ball",
  "quick-ball": "Quick Ball",
  "repeat-ball": "Repeat Ball",
  "safari-ball": "Safari Ball",
  "sport-ball": "Sport Ball",
  "timer-ball": "Timer Ball",
};

// A ball id the module knows, or the Poké Ball: unset, or saved by a version with balls this one lacks.
export const resolvePokeBall = id => (Object.hasOwn(POKE_BALLS, id) ? id : DEFAULT_POKE_BALL);

// A rival trainer's Pokémon with no ball of its own comes out of one drawn for it.
export function getPokemonBall(pokemon) {
  const own = pokemon?.getFlag?.(MODULE_ID, BALL_FLAG);
  const rival = own ? null : rivalTrainerOf(pokemon);
  if (!rival) {
    return resolvePokeBall(own);
  }
  const encounter = pokemon.getFlag(MODULE_ID, "encounter");
  const types = pokemon.getFlag(MODULE_ID, "types");
  return rivalPokeBall({
    seed: pokemon.id,
    level: encounter.level,
    types: Array.isArray(types) ? types : [],
    archetypeId: rival.archetypeId,
  });
}

// The ball's item sprite: pixel art, 30 px square with the ball in its middle 18.
export const pokeBallSprite = id =>
  `modules/${MODULE_ID}/assets/items/${resolvePokeBall(id)}/sprite.png`;

export async function setPokemonBall(pokemon, id) {
  await pokemon.setFlag(MODULE_ID, BALL_FLAG, resolvePokeBall(id));
}
