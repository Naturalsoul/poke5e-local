/* ============================================================
 * POKÉDEX ENTRIES
 *
 * What each user may see of every species. No Foundry here, so the
 * rules can be tested with node --test.
 * ============================================================ */

export const DEX_STATES = Object.freeze({ caught: "caught", seen: "seen", unknown: "unknown" });

// The GM's test trainer: what it holds is not the party's.
const IGNORED_TRAINERS = new Set(["test"]);

export function countsForPokedex(trainerName) {
  return !IGNORED_TRAINERS.has(String(trainerName ?? "").trim().toLowerCase());
}

// Species without a national number (Fakemon, unofficial forms) go after the numbered ones.
function compareSpecies(left, right) {
  const a = Number(left.dexNumber) || Infinity;
  const b = Number(right.dexNumber) || Infinity;
  return a - b || String(left.name).localeCompare(String(right.name));
}

/**
 * One entry per species, in Pokédex order. Caught implies seen. A player gets no species data for what the party has not
 * seen, so nothing of it reaches the page; the GM gets every species, each still tagged with its real state.
 */
export function pokedexEntries(species, { seen = [], caught = [], isGM = false } = {}) {
  const seenIds = new Set(seen);
  const caughtIds = new Set(caught);
  return [...species].sort(compareSpecies).map(entry => {
    let state = seenIds.has(entry.id) ? DEX_STATES.seen : DEX_STATES.unknown;
    if (caughtIds.has(entry.id)) {state = DEX_STATES.caught;}
    return { id: entry.id, number: Number(entry.dexNumber) || 0, state, species: isGM || state !== DEX_STATES.unknown ? entry : null };
  });
}

/** Every species in the evolution family of `id`, from its earliest form down every branch, in that order. */
export function evolutionFamily(id, evolutions) {
  const parentOf = new Map(evolutions.map(evolution => [evolution.to, evolution.from]));
  let root = id;
  const climbed = new Set([root]);
  while (parentOf.has(root) && !climbed.has(parentOf.get(root))) {
    root = parentOf.get(root);
    climbed.add(root);
  }
  const family = [root];
  for (let index = 0; index < family.length; index += 1) {
    for (const evolution of evolutions) {
      if (evolution.from === family[index] && !family.includes(evolution.to)) {family.push(evolution.to);}
    }
  }
  return family;
}

/**
 * The marks the GM may flip by hand on a species. None while a trainer holds one: that catch is not the GM's to undo.
 * One the GM marked caught can only be unmarked, which leaves it as seen or not as it was before.
 */
export function gmDexMarks(id, { held, markedCaught }) {
  if (held.has(id)) {return [];}
  return markedCaught.has(id) ? [DEX_STATES.caught] : [DEX_STATES.seen, DEX_STATES.caught];
}

const uniqueIds = list => [...new Set(list.map(({ sourceId }) => sourceId))];

/**
 * The species the players hold, from views of Pokémon actors ({ sourceId, trainer }): those of a trainer a player owns.
 * Wild Pokémon have no trainer and the GM's rivals have no player owner, so neither counts; nor does the test trainer.
 */
export function playerHeldSpecies(pokemon) {
  return uniqueIds(pokemon.filter(({ sourceId, trainer }) => sourceId && trainer?.hasPlayerOwner && countsForPokedex(trainer.name)));
}

/** The species of a started combat the table can see: every Pokémon combatant not hidden, but the test trainer's. */
export function combatSeenSpecies(combatants) {
  return uniqueIds(combatants.filter(({ sourceId, trainer, hidden }) => sourceId && !hidden && countsForPokedex(trainer?.name)));
}

/** `stored` with what `found` adds, or null when nothing is new, so that nothing gets written. */
export function withNewIds(stored, found) {
  const missing = found.filter(id => !stored.includes(id));
  return missing.length ? [...stored, ...missing] : null;
}
