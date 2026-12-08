/* ============================================================
 * RIVAL TRAINERS
 *
 * A rival trainer has no actor: it is one of a trainer encounter's trainers, and its Pokémon carry it in their
 * encounter flag. Its key tells its team apart from every other trainer's, in any encounter.
 * ============================================================ */

const MODULE_ID = "poke5e-local";

// The rival trainer whose team a Pokémon is in, or null for a wild one or a player's.
export function rivalTrainerOf(actor) {
  const encounter = actor?.getFlag?.(MODULE_ID, "encounter");
  const trainer = encounter?.type === "trainer" ? encounter.trainer : null;
  if (!trainer?.id || actor.getFlag(MODULE_ID, "trainerOwnerUuid")) {return null;}
  return {
    key: `${encounter.key}::${trainer.id}`,
    name: trainer.name ?? "",
    encounterKey: encounter.key,
    encounterName: encounter.name ?? "",
    onField: Number(trainer.onField) || 1,
    order: Number(trainer.order) || 0
  };
}

export const rivalTrainerKey = actor => rivalTrainerOf(actor)?.key ?? null;

/**
 * The trainer encounters among `actors`, each with its rival trainers in their encounter order and each trainer with
 * its team in the order given: Map encounterKey → { key, name, trainers: [{ ...rivalTrainerOf, pokemon: [actor] }] }.
 */
export function rivalEncounters(actors) {
  const encounters = new Map();
  for (const actor of actors) {
    const trainer = rivalTrainerOf(actor);
    if (!trainer) {continue;}
    const encounter = encounters.get(trainer.encounterKey)
      ?? encounters.set(trainer.encounterKey, { key: trainer.encounterKey, name: trainer.encounterName, trainers: new Map() }).get(trainer.encounterKey);
    const team = encounter.trainers.get(trainer.key) ?? encounter.trainers.set(trainer.key, { ...trainer, pokemon: [] }).get(trainer.key);
    team.pokemon.push(actor);
  }
  for (const encounter of encounters.values()) {encounter.trainers = [...encounter.trainers.values()].sort((a, b) => a.order - b.order);}
  return encounters;
}
