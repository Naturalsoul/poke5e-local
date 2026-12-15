// Leaf module: the trainer folder and ownership services need this, and trainer-party-service imports them.
const MODULE_ID = "poke5e-local";

export function isPokemonActor(actor) {
  return actor?.documentName === "Actor" && actor.getFlag(MODULE_ID, "kind") === "pokemon";
}
