const MODULE_ID = "poke5e-local";

const EMBEDDED = { Item: "items", ActiveEffect: "effects" };

// Only the documents that changed are rebuilt, with their own ids.
async function removeChanged(pokemon, snapshot, type) {
  const saved = new Map(snapshot[EMBEDDED[type]].map(source => [source._id, source]));
  const unchanged = new Set();
  const stale = [];

  for (const source of pokemon.toObject()[EMBEDDED[type]]) {
    const same = JSON.stringify(saved.get(source._id)) === JSON.stringify(source);

    if (same) {
      unchanged.add(source._id);
    } else {
      stale.push(source._id);
    }
  }

  if (stale.length) {
    await pokemon.deleteEmbeddedDocuments(type, stale);
  }

  return [...saved.values()].filter(source => !unchanged.has(source._id));
}

/**
 * Puts a Pokémon back as it was after a level up of the same species fails halfway.
 * @param {Actor} pokemon - The Actor that was being leveled.
 * @param {object} snapshot - Its `toObject()` from before the level up.
 */
export async function restorePokemonState(pokemon, snapshot) {
  const { name, img, prototypeToken, system } = snapshot;
  const { pokemonProgression = {}, ...moduleFlags } = snapshot.flags[MODULE_ID];

  const missingItems = await removeChanged(pokemon, snapshot, "Item");
  const missingEffects = await removeChanged(pokemon, snapshot, "ActiveEffect");

  await pokemon.update({
    name,
    img,
    prototypeToken,
    system,
    // "==" replaces: a merge would keep the HP roll and increases of the failed level.
    flags: { [MODULE_ID]: { ...moduleFlags, "==pokemonProgression": pokemonProgression } },
  });

  const options = { keepId: true, keepEmbeddedIds: true };

  if (missingItems.length) {
    await pokemon.createEmbeddedDocuments("Item", missingItems, options);
  }

  if (missingEffects.length) {
    await pokemon.createEmbeddedDocuments("ActiveEffect", missingEffects, options);
  }
}
