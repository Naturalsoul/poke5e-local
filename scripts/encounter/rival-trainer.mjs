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
  if (!trainer?.id || actor.getFlag(MODULE_ID, "trainerOwnerUuid")) {
    return null;
  }
  return {
    key: `${encounter.key}::${trainer.id}`,
    name: trainer.name ?? "",
    encounterKey: encounter.key,
    encounterName: encounter.name ?? "",
    onField: Number(trainer.onField) || 1,
    archetypeId: trainer.archetypeId ?? null,
    order: Number(trainer.order) || 0,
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
    if (!trainer) {
      continue;
    }
    const encounter =
      encounters.get(trainer.encounterKey) ??
      encounters
        .set(trainer.encounterKey, {
          key: trainer.encounterKey,
          name: trainer.encounterName,
          trainers: new Map(),
        })
        .get(trainer.encounterKey);
    const team =
      encounter.trainers.get(trainer.key) ??
      encounter.trainers.set(trainer.key, { ...trainer, pokemon: [] }).get(trainer.key);
    team.pokemon.push(actor);
  }
  for (const encounter of encounters.values()) {
    encounter.trainers = [...encounter.trainers.values()].sort((a, b) => a.order - b.order);
  }
  return encounters;
}

// An encounter key's place, as written on a sign: "ruta a lavanda::x" → "Ruta a Lavanda". Short words stay small.
export const placeOf = key =>
  String(key ?? "")
    .split("::")[0]
    .replace(/\p{L}+/gu, (word, at) =>
      at === 0 || word.length > 2 ? word[0].toUpperCase() + word.slice(1) : word,
    );

// A generated Pokémon's name without the level the generator adds to it: "Koffing (Lv. 5)" → "Koffing".
export const speciesName = name => String(name ?? "").replace(/\s*\((?:Lv|Nv)\.?\s*\d+\)\s*$/i, "");

const fold = value =>
  String(value ?? "")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase();

// The places of the encounters the given actors come from (a scene's or combat's Pokémon, wild or not).
export function encounterPlaces(actors) {
  return new Set(
    [...actors]
      .map(actor => actor?.getFlag?.(MODULE_ID, "encounter")?.key)
      .filter(Boolean)
      .map(placeOf),
  );
}

/**
 * The encounters the GM picks from. A search matches the place, the encounter or a trainer's name, accents and case
 * aside; without one, those of `place`, or of `recent` keys in that order when `place` is "recent".
 */
export function pickableEncounters(encounters, { query = "", place = null, recent = [] } = {}) {
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (words.length) {
    return encounters.filter(encounter => {
      const text = fold(
        [
          placeOf(encounter.key),
          encounter.name,
          ...encounter.trainers.map(trainer => trainer.name),
        ].join(" "),
      );
      return words.every(word => text.includes(word));
    });
  }
  if (place === "recent") {
    return recent.map(key => encounters.find(encounter => encounter.key === key)).filter(Boolean);
  }
  return encounters.filter(encounter => placeOf(encounter.key) === place);
}
