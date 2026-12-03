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

/**
 * The species the Pokédex lists and the evolutions between them: all but `hidden`, the ids of species with no image to
 * show, which would leave an empty silhouette. An evolution to or from a left-out species goes too.
 */
export function speciesWithSprites(species, evolutions, hidden) {
  const listed = species.filter(entry => !hidden.has(entry.id));
  return { species: listed, evolutions: evolutions.filter(({ from, to }) => !hidden.has(from) && !hidden.has(to)) };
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
  // A species with two pre-evolutions (Gholdengo) climbs through the first one listed.
  const parentOf = new Map();
  for (const { from, to } of evolutions) {if (!parentOf.has(to)) {parentOf.set(to, from);}}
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
 * The family of `id` as stages, from its earliest form down: each member with the species it evolves from and the
 * conditions of that step. A member reached from two forms keeps the first one met.
 */
export function evolutionStages(id, evolutions) {
  const family = evolutionFamily(id, evolutions);
  const depth = new Map([[family[0], 0]]);
  const stages = [[{ id: family[0], from: null, conditions: [] }]];
  // The family lists every parent before its children, so a member's parent already has a stage.
  for (const member of family.slice(1)) {
    const link = evolutions.find(evolution => evolution.to === member && depth.has(evolution.from));
    const stage = depth.get(link.from) + 1;
    depth.set(member, stage);
    (stages[stage] ??= []).push({ id: member, from: link.from, conditions: link.conditions ?? [] });
  }
  return stages;
}

// shortcut: the data spells one biome "bandland"; drop this alias once the data is fixed.
const BIOME_ALIASES = { bandland: "badland" };

// What each list filter reads from a species. A species may hold several values; any one matches.
const FILTER_VALUES = {
  region: species => [species.habitat?.nativeRegion, ...(species.habitat?.regions ?? [])].filter(Boolean),
  biome: species => (species.habitat?.biomes ?? []).map(biome => BIOME_ALIASES[biome] ?? biome),
  eggGroup: species => species.biology?.eggGroups ?? [],
  type: species => species.types ?? []
};

export const DEX_FILTER_KEYS = Object.freeze(["state", ...Object.keys(FILTER_VALUES)]);

/** The values each data filter offers, sorted: every one that some listed species has. */
export function dexFilterOptions(species) {
  return Object.fromEntries(Object.entries(FILTER_VALUES).map(([key, read]) => [key, [...new Set(species.flatMap(read))].sort()]));
}

/**
 * Whether an entry passes the list's filters (an empty value lets everything through). "seen" includes the caught. A
 * species the player has not seen carries no data, so a data filter leaves it out rather than give away what it is.
 */
export function matchesDexFilters(entry, filters) {
  if (filters.state === DEX_STATES.seen && entry.state === DEX_STATES.unknown) {return false;}
  if (filters.state === DEX_STATES.caught && entry.state !== DEX_STATES.caught) {return false;}
  return Object.entries(FILTER_VALUES).every(([key, read]) => !filters[key] || (entry.species !== null && read(entry.species).includes(filters[key])));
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
