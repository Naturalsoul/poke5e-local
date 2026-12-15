const MODULE_ID = "poke5e-local";

const EMBEDDED = { Item: "items", ActiveEffect: "effects" };

// Only the documents that changed are rebuilt, with their own ids.
async function removeChanged(actor, snapshot, type) {
  const saved = new Map(snapshot[EMBEDDED[type]].map(source => [source._id, source]));
  const unchanged = new Set();
  const stale = [];

  for (const source of actor.toObject()[EMBEDDED[type]]) {
    const same = JSON.stringify(saved.get(source._id)) === JSON.stringify(source);

    if (same) {
      unchanged.add(source._id);
    } else {
      stale.push(source._id);
    }
  }

  if (stale.length) {
    await actor.deleteEmbeddedDocuments(type, stale);
  }

  return [...saved.values()].filter(source => !unchanged.has(source._id));
}

/**
 * Puts a Pokémon or a trainer back as it was after a level up fails halfway.
 * @param {Actor} actor - The Actor that was being leveled.
 * @param {object} snapshot - Its `toObject()` from before the level up.
 * @param {string} progressionKey - The module flag that holds its progression.
 */
export async function restoreActorState(actor, snapshot, progressionKey) {
  const { name, img, prototypeToken, system } = snapshot;
  const { [progressionKey]: progression = {}, ...moduleFlags } = snapshot.flags[MODULE_ID];

  const missingItems = await removeChanged(actor, snapshot, "Item");
  const missingEffects = await removeChanged(actor, snapshot, "ActiveEffect");

  await actor.update({
    name,
    img,
    prototypeToken,
    system,
    // "==" replaces: a merge would keep the HP roll and increases of the failed level.
    flags: { [MODULE_ID]: { ...moduleFlags, [`==${progressionKey}`]: progression } },
  });

  const options = { keepId: true, keepEmbeddedIds: true };

  if (missingItems.length) {
    await actor.createEmbeddedDocuments("Item", missingItems, options);
  }

  if (missingEffects.length) {
    await actor.createEmbeddedDocuments("ActiveEffect", missingEffects, options);
  }
}
