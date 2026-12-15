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
  return !IGNORED_TRAINERS.has(
    String(trainerName ?? "")
      .trim()
      .toLowerCase(),
  );
}

/**
 * The species the Pokédex lists and the evolutions between them: all but `hidden`, the ids of species with no image to
 * show, which would leave an empty silhouette. An evolution to or from a left-out species goes too.
 */
export function speciesWithSprites(species, evolutions, hidden) {
  const listed = species.filter(entry => !hidden.has(entry.id));
  return {
    species: listed,
    evolutions: evolutions.filter(({ from, to }) => !hidden.has(from) && !hidden.has(to)),
  };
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
    if (caughtIds.has(entry.id)) {
      state = DEX_STATES.caught;
    }
    return {
      id: entry.id,
      number: Number(entry.dexNumber) || 0,
      state,
      species: isGM || state !== DEX_STATES.unknown ? entry : null,
    };
  });
}

/**
 * The list's rows: each entry with data on its own, and each run of entries the player knows nothing about folded into
 * one gap ({ from, to, count }, by national number), so the list is not a wall of "???". A gap counts numbers, not
 * forms, and leaves out a number the list already shows (a regional form shares its species' number), so its range
 * and count agree with the rows around it. Unnumbered species (Fakemon) get a gap of their own, counted one by one.
 * The GM's list has no gaps.
 */
export function listRows(entries) {
  const shown = new Set(
    entries.filter(entry => entry.species && entry.number).map(entry => entry.number),
  );
  const rows = [];
  for (const entry of entries) {
    const last = rows.at(-1);
    if (entry.species) {
      rows.push({ entry });
    } else if (shown.has(entry.number)) {
      continue;
    } else if (last?.gap && (last.gap.to === 0) === (entry.number === 0)) {
      // Entries come in number order, so a new number is one the gap has not counted yet.
      if (entry.number === 0 || entry.number !== last.gap.to) {
        last.gap.count += 1;
      }
      last.gap.to = entry.number;
    } else {
      rows.push({ gap: { from: entry.number, to: entry.number, count: 1 } });
    }
  }
  return rows;
}

/**
 * The row Enter opens from the search: the first name that starts with what was typed, else the first with a word that
 * does ("ra" finds "alolan raticate"), else the first one shown.
 */
export function searchTarget(names, query) {
  if (!names.length) {
    return -1;
  }
  const words = name => String(name).split(/[\s-]+/);
  const start = names.findIndex(name => String(name).startsWith(query));
  const word =
    start === -1
      ? names.findIndex(name => words(name).some(part => part.startsWith(query)))
      : start;
  return Math.max(word, 0);
}

/**
 * Whether a list row answers a search: its name holds the text, or the text is its national number ("25", "#025").
 * An empty search lets every row through.
 */
export function matchesQuery(name, number, query) {
  if (!query) {
    return true;
  }
  const digits = query.replace(/^#/, "");
  if (/^\d+$/.test(digits) && Number(digits) === number) {
    return true;
  }
  return String(name ?? "").includes(query);
}

/**
 * Where the open species sits among the rows a search or filter leaves: "2/7", or no label for the whole list.
 * `alone` when stepping could only land on the open species again.
 */
export function listPosition(shownIds, id, total) {
  const index = shownIds.indexOf(id);
  const alone = !shownIds.length || (shownIds.length === 1 && index === 0);
  if (shownIds.length >= total) {
    return { label: null, alone };
  }
  return { label: `${index < 0 ? "–" : index + 1}/${shownIds.length}`, alone };
}

/** The sizes from smallest to largest, for the size gauge; "varies" has no place on it. */
export const SIZE_STEPS = Object.freeze(["tiny", "small", "medium", "large", "huge", "gargantuan"]);

/** A gender ratio as the data writes it, female to male ("1:7"), as percents to one decimal; null for none ("0:0"). */
export function genderShares(ratio) {
  const match = /^(\d+):(\d+)$/.exec(String(ratio ?? "").trim());
  const [female, male] = match ? [Number(match[1]), Number(match[2])] : [0, 0];
  if (!female && !male) {
    return null;
  }
  const share = Math.round((female * 1000) / (female + male)) / 10;
  return { female: share, male: Math.round((100 - share) * 10) / 10 };
}

/** Whether a text kept per language has no translation for `language`: only English, or the same words in both. */
export function isUntranslated(value, language) {
  if (language === "en" || !value || typeof value !== "object" || !value.en) {
    return false;
  }
  return !value[language] || JSON.stringify(value[language]) === JSON.stringify(value.en);
}

export const DEX_SORTS = Object.freeze(["number", "name", "type"]);

/**
 * The list's rows in the chosen order. By number, as listRows gives them. By name or by type (the first one, by its
 * label; then by number) only the species with data are listed: a gap means nothing outside the number order. By type,
 * a { group: type } row heads each type's run.
 */
export function sortedRows(entries, sort, typeLabel = type => type) {
  if (sort !== "name" && sort !== "type") {
    return listRows(entries);
  }
  const known = entries.filter(entry => entry.species);
  const key = entry =>
    sort === "name" ? entry.species.name : typeLabel(entry.species.types?.[0] ?? "");
  // Array sort is stable, so equal keys keep the Pokédex order.
  const sorted = known.sort((a, b) => String(key(a)).localeCompare(String(key(b))));
  if (sort === "name") {
    return sorted.map(entry => ({ entry }));
  }
  return sorted.flatMap((entry, index) => {
    const type = entry.species.types?.[0] ?? "";
    return index === 0 || type !== (sorted[index - 1].species.types?.[0] ?? "")
      ? [{ group: type }, { entry }]
      : [{ entry }];
  });
}

/** The index of the number closest to `wanted` (the first on a tie), or -1 when there are none. */
export function closestNumber(numbers, wanted) {
  let best = -1;
  numbers.forEach((number, index) => {
    if (best === -1 || Math.abs(number - wanted) < Math.abs(numbers[best] - wanted)) {
      best = index;
    }
  });
  return best;
}

/** `text` with each distance in feet ("30 ft", "100ft") written with `word` instead: "30 pies". */
export function withFeet(text, word) {
  return String(text ?? "").replace(/(\d)\s?ft\b/g, `$1 ${word}`);
}

/** The mark a list row shows for its state: a Poké Ball once caught, an eye once only seen, nothing before. */
export function rowMark(state) {
  return { [DEX_STATES.caught]: "ball", [DEX_STATES.seen]: "eye" }[state] ?? null;
}

/** An ability score's modifier, signed: 14 gives "+2", 8 gives "-1". */
export function abilityModifier(score) {
  const modifier = Math.floor((Number(score) - 10) / 2);
  return modifier >= 0 ? `+${modifier}` : String(modifier);
}

/** Every species in the evolution family of `id`, from its earliest form down every branch, in that order. */
export function evolutionFamily(id, evolutions) {
  // A species with two pre-evolutions (Gholdengo) climbs through the first one listed.
  const parentOf = new Map();
  for (const { from, to } of evolutions) {
    if (!parentOf.has(to)) {
      parentOf.set(to, from);
    }
  }
  let root = id;
  const climbed = new Set([root]);
  while (parentOf.has(root) && !climbed.has(parentOf.get(root))) {
    root = parentOf.get(root);
    climbed.add(root);
  }
  const family = [root];
  for (let index = 0; index < family.length; index += 1) {
    for (const evolution of evolutions) {
      if (evolution.from === family[index] && !family.includes(evolution.to)) {
        family.push(evolution.to);
      }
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
// The source data spells one badland «bandland»: every list reads it as the same biome.
export const BIOME_ALIASES = Object.freeze({ bandland: "badland" });

// What each list filter reads from a species. A species may hold several values; any one matches.
const FILTER_VALUES = {
  region: species =>
    [species.habitat?.nativeRegion, ...(species.habitat?.regions ?? [])].filter(Boolean),
  biome: species => (species.habitat?.biomes ?? []).map(biome => BIOME_ALIASES[biome] ?? biome),
  eggGroup: species => species.biology?.eggGroups ?? [],
  type: species => species.types ?? [],
};

export const DEX_FILTER_KEYS = Object.freeze(["state", ...Object.keys(FILTER_VALUES)]);

/** Where a species lives and breeds, for its Data page: its regions (native first), biomes and egg groups, each once. */
export function habitatFacts(species) {
  const unique = key => [...new Set(FILTER_VALUES[key](species))];
  return { regions: unique("region"), biomes: unique("biome"), eggGroups: unique("eggGroup") };
}

/** The values each data filter offers, sorted: every one that some listed species has. */
export function dexFilterOptions(species) {
  return Object.fromEntries(
    Object.entries(FILTER_VALUES).map(([key, read]) => [
      key,
      [...new Set(species.flatMap(read))].sort(),
    ]),
  );
}

/**
 * Whether an entry passes the list's filters (an empty value lets everything through). "seen" includes the caught;
 * "unknown" (the GM's) keeps only what the party has not seen. A
 * species the player has not seen carries no data, so a data filter leaves it out rather than give away what it is.
 */
export function matchesDexFilters(entry, filters) {
  if (filters.state === DEX_STATES.seen && entry.state === DEX_STATES.unknown) {
    return false;
  }
  if (filters.state === DEX_STATES.caught && entry.state !== DEX_STATES.caught) {
    return false;
  }
  if (filters.state === DEX_STATES.unknown && entry.state !== DEX_STATES.unknown) {
    return false;
  }
  return Object.entries(FILTER_VALUES).every(
    ([key, read]) =>
      !filters[key] || (entry.species !== null && read(entry.species).includes(filters[key])),
  );
}

export const ENTRY_TABS = Object.freeze([
  "info",
  "stats",
  "abilities",
  "moves",
  "matchups",
  "evolutions",
]);

/** The tabs of an entry: a player sees only the general info of a species until the party catches one; the GM sees all. */
export function entryTabs(state, isGM) {
  return isGM || state === DEX_STATES.caught ? ENTRY_TABS : ENTRY_TABS.slice(0, 1);
}

export const MOVE_LISTS = Object.freeze(["level", "tm", "egg"]);

/**
 * A species' learnset as the three lists the Moves page shows: by level (lowest first, a move per row with its level),
 * by TM (by number) and egg moves (each once). A missing list is empty.
 */
export function learnsetLists(learnset = {}) {
  const level = [...(learnset.level ?? [])]
    .sort((a, b) => a.level - b.level)
    .flatMap(({ level: at, moveIds }) => (moveIds ?? []).map(id => ({ id, level: at })));
  const tm = [...(learnset.tms ?? [])]
    .sort((a, b) => a.id - b.id)
    .map(({ id, moveId }) => ({ id: moveId, tm: id }));
  const egg = [...new Set(learnset.eggMoveIds ?? [])].map(id => ({ id }));
  return { level, tm, egg };
}

/**
 * `text` with each whole word or phrase of `dictionary` replaced, longest first, whatever its capitals; a replaced word
 * that started with a capital keeps one. Words the dictionary lacks stay as they are.
 */
export function replaceWords(text, dictionary) {
  const keys = Object.keys(dictionary).sort((a, b) => b.length - a.length);
  if (!text || !keys.length) {
    return text;
  }
  const escaped = keys.map(key => key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const pattern = new RegExp(`\\b(${escaped.join("|")})\\b`, "gi");
  return String(text).replace(pattern, found => {
    const word = dictionary[found.toLowerCase()];
    const capital = found[0] !== found[0].toLowerCase();
    return capital ? word[0].toUpperCase() + word.slice(1) : word;
  });
}

/**
 * The marks the GM may flip by hand on a species. None while a trainer holds one: that catch is not the GM's to undo.
 * One the GM marked caught can only be unmarked, which leaves it as seen or not as it was before.
 */
export function gmDexMarks(id, { held, markedCaught }) {
  if (held.has(id)) {
    return [];
  }
  return markedCaught.has(id) ? [DEX_STATES.caught] : [DEX_STATES.seen, DEX_STATES.caught];
}

const uniqueIds = list => [...new Set(list.map(({ sourceId }) => sourceId))];

/**
 * The species the players hold, from views of Pokémon actors ({ sourceId, trainer }): those of a trainer a player owns.
 * Wild Pokémon have no trainer and the GM's rivals have no player owner, so neither counts; nor does the test trainer.
 */
export function playerHeldSpecies(pokemon) {
  return uniqueIds(
    pokemon.filter(
      ({ sourceId, trainer }) =>
        sourceId && trainer?.hasPlayerOwner && countsForPokedex(trainer.name),
    ),
  );
}

/** The species of a started combat the table can see: every Pokémon combatant not hidden, but the test trainer's. */
export function combatSeenSpecies(combatants) {
  return uniqueIds(
    combatants.filter(
      ({ sourceId, trainer, hidden }) => sourceId && !hidden && countsForPokedex(trainer?.name),
    ),
  );
}

/** `stored` with what `found` adds, or null when nothing is new, so that nothing gets written. */
export function withNewIds(stored, found) {
  const missing = found.filter(id => !stored.includes(id));
  return missing.length ? [...stored, ...missing] : null;
}
