import assert from "node:assert/strict";
import test from "node:test";
import {
  abilityModifier,
  closestNumber,
  combatSeenSpecies,
  countsForPokedex,
  dexFilterOptions,
  ENTRY_TABS,
  entryTabs,
  evolutionFamily,
  evolutionStages,
  genderShares,
  gmDexMarks,
  habitatFacts,
  learnsetLists,
  listPosition,
  listRows,
  matchesDexFilters,
  matchesQuery,
  playerHeldSpecies,
  pokedexEntries,
  replaceWords,
  rowMark,
  searchTarget,
  isUntranslated,
  sortedRows,
  speciesWithSprites,
  withFeet,
  withNewIds,
} from "../scripts/pokemon/pokedex-entries.mjs";

const species = [
  { id: "ivysaur", name: "Ivysaur", dexNumber: 2 },
  { id: "aereon", name: "Aereon", dexNumber: 0 },
  { id: "bulbasaur", name: "Bulbasaur", dexNumber: 1 },
  { id: "pikachu", name: "Pikachu", dexNumber: 25 },
];

test("entries follow the national number, unnumbered species last", () => {
  assert.deepEqual(
    pokedexEntries(species).map(entry => entry.id),
    ["bulbasaur", "ivysaur", "pikachu", "aereon"],
  );
});

test("a player gets no data for unseen species, and caught counts as seen", () => {
  const entries = pokedexEntries(species, { seen: ["ivysaur"], caught: ["pikachu"] });
  assert.deepEqual(
    entries.map(entry => [entry.id, entry.state, Boolean(entry.species)]),
    [
      ["bulbasaur", "unknown", false],
      ["ivysaur", "seen", true],
      ["pikachu", "caught", true],
      ["aereon", "unknown", false],
    ],
  );
});

test("the GM sees every species with its real state", () => {
  const entries = pokedexEntries(species, { isGM: true });
  assert.ok(entries.every(entry => entry.species && entry.state === "unknown"));
});

test("the evolution family starts at the earliest form and follows every branch", () => {
  const evolutions = [
    { from: "eevee", to: "vaporeon" },
    { from: "eevee", to: "jolteon" },
    { from: "bulbasaur", to: "ivysaur" },
    { from: "ivysaur", to: "venusaur" },
  ];
  assert.deepEqual(evolutionFamily("venusaur", evolutions), ["bulbasaur", "ivysaur", "venusaur"]);
  assert.deepEqual(evolutionFamily("jolteon", evolutions), ["eevee", "vaporeon", "jolteon"]);
  assert.deepEqual(evolutionFamily("pikachu", evolutions), ["pikachu"]);
});

test("the test trainer's Pokémon do not count, whatever its capitals", () => {
  assert.equal(countsForPokedex(" Test "), false);
  assert.equal(countsForPokedex("Tester"), true);
  assert.equal(countsForPokedex(undefined), true);
});

test("the GM marks seen and caught by hand, but not a catch a trainer holds", () => {
  const context = { held: new Set(["pikachu"]), markedCaught: new Set(["eevee"]) };
  assert.deepEqual(gmDexMarks("pikachu", context), []);
  assert.deepEqual(gmDexMarks("eevee", context), ["caught"]);
  assert.deepEqual(gmDexMarks("abra", context), ["seen", "caught"]);
});

// A table: two players' trainers, a GM rival, the GM's test trainer. A Pokémon is { sourceId, trainer }.
const ash = { name: "Ash", hasPlayerOwner: true };
const misty = { name: "Misty", hasPlayerOwner: true };
const rival = { name: "Gary", hasPlayerOwner: false };
const tester = { name: "test", hasPlayerOwner: true };
const mon = (sourceId, trainer = null) => ({ sourceId, trainer });

// What the GM's client keeps, then what the Pokédex shows: held now plus everything recorded.
function record(stored, pokemon) {
  return withNewIds(stored, playerHeldSpecies(pokemon)) ?? stored;
}
function stateOf(id, { held, stored, seen = [] }) {
  const dex = [
    { id: "charmander" },
    { id: "charmeleon" },
    { id: "pidgey" },
    { id: "eevee" },
    { id: "rattata" },
    { id: "onix" },
  ].map(each => ({ ...each, name: each.id, dexNumber: 1 }));
  return pokedexEntries(dex, { seen, caught: [...playerHeldSpecies(held), ...stored] }).find(
    entry => entry.id === id,
  ).state;
}

test("only players' trainers catch: wild, rival and test Pokémon do not count", () => {
  assert.deepEqual(
    playerHeldSpecies([
      mon("pidgey"),
      mon("onix", rival),
      mon("rattata", tester),
      mon("eevee", ash),
      mon("eevee", misty),
    ]),
    ["eevee"],
  );
});

test("an evolved Pokémon is caught, and so stays the species it evolved from", () => {
  let stored = record([], [mon("charmander", ash)]);
  const evolved = [mon("charmeleon", ash)];
  stored = record(stored, evolved);
  assert.deepEqual(stored, ["charmander", "charmeleon"]);
  assert.equal(stateOf("charmeleon", { held: evolved, stored }), "caught");
  assert.equal(stateOf("charmander", { held: evolved, stored }), "caught");
});

test("releasing, boxing or trading a Pokémon does not undo its catch", () => {
  const stored = record([], [mon("pidgey", ash)]);
  assert.equal(withNewIds(stored, playerHeldSpecies([])), null, "a release writes nothing");
  assert.equal(stateOf("pidgey", { held: [], stored }), "caught");
  // In the PC it keeps its trainer; traded, it has another player's trainer.
  assert.equal(stateOf("pidgey", { held: [mon("pidgey", ash)], stored: [] }), "caught");
  assert.equal(stateOf("pidgey", { held: [mon("pidgey", misty)], stored: [] }), "caught");
});

test("a rival's or the test trainer's Pokémon is never caught, even after a battle", () => {
  const stored = record([], [mon("onix", rival), mon("rattata", tester)]);
  assert.deepEqual(stored, []);
  assert.equal(stateOf("onix", { held: [mon("onix", rival)], stored }), "unknown");
});

test("the GM can undo a recorded catch once no player holds it, but not while one does", () => {
  const stored = record([], [mon("charmander", ash)]);
  const context = held => ({
    held: new Set(playerHeldSpecies(held)),
    markedCaught: new Set(stored),
  });
  assert.deepEqual(gmDexMarks("charmander", context([mon("charmander", ash)])), []);
  assert.deepEqual(gmDexMarks("charmander", context([mon("charmeleon", ash)])), ["caught"]);
});

test("a combat shows its wild, rival and players' Pokémon, but not hidden ones or the test trainer's", () => {
  const combatants = [
    { ...mon("pidgey"), hidden: false },
    { ...mon("onix", rival), hidden: false },
    { ...mon("eevee", ash), hidden: false },
    { ...mon("rattata"), hidden: true },
    { ...mon("charmander", tester), hidden: false },
    { ...mon("pidgey"), hidden: false },
  ];
  const seen = combatSeenSpecies(combatants);
  assert.deepEqual(seen, ["pidgey", "onix", "eevee"]);
  assert.equal(stateOf("onix", { held: [], stored: [], seen }), "seen");
  assert.equal(stateOf("rattata", { held: [], stored: [], seen }), "unknown");
  assert.deepEqual(
    withNewIds(["pidgey", "onix", "eevee"], seen),
    null,
    "the next turn writes nothing new",
  );
});

test("evolution stages carry each step's parent and conditions, branches side by side", () => {
  const level = value => [{ type: "level", value }];
  const evolutions = [
    { from: "wurmple", to: "silcoon", conditions: level(4) },
    { from: "wurmple", to: "cascoon", conditions: level(4) },
    { from: "silcoon", to: "beautifly", conditions: level(7) },
    { from: "cascoon", to: "dustox", conditions: level(7) },
    { from: "gimmighoul", to: "gholdengo", conditions: [{ type: "special", value: "999 coins" }] },
    { from: "gimmighoul-roaming", to: "gholdengo", conditions: [] },
  ];
  const stages = evolutionStages("dustox", evolutions);
  assert.deepEqual(
    stages.map(stage => stage.map(member => member.id)),
    [["wurmple"], ["silcoon", "cascoon"], ["beautifly", "dustox"]],
  );
  assert.deepEqual(stages[2][1], { id: "dustox", from: "cascoon", conditions: level(7) });
  assert.deepEqual(evolutionStages("gholdengo", evolutions)[1], [
    { id: "gholdengo", from: "gimmighoul", conditions: [{ type: "special", value: "999 coins" }] },
  ]);
  assert.deepEqual(evolutionStages("pikachu", evolutions), [
    [{ id: "pikachu", from: null, conditions: [] }],
  ]);
});

test("species without an image are left out, with the evolutions that lead to them", () => {
  const listed = speciesWithSprites(
    [{ id: "eevee" }, { id: "vaporeon" }, { id: "aereon" }],
    [
      { from: "eevee", to: "vaporeon" },
      { from: "eevee", to: "aereon" },
    ],
    new Set(["aereon"]),
  );
  assert.deepEqual(
    listed.species.map(entry => entry.id),
    ["eevee", "vaporeon"],
  );
  assert.deepEqual(listed.evolutions, [{ from: "eevee", to: "vaporeon" }]);
});

test("the list filters by state, region, biome, egg group and type, and never through an unseen species", () => {
  const charmander = {
    id: "charmander",
    name: "Charmander",
    dexNumber: 4,
    types: ["fire"],
    habitat: { nativeRegion: "Kanto", regions: ["Johto"], biomes: ["volcano", "bandland"] },
    biology: { eggGroups: ["monster", "dragon"] },
  };
  const psyduck = {
    id: "psyduck",
    name: "Psyduck",
    dexNumber: 54,
    types: ["water"],
    habitat: { nativeRegion: "Kanto", regions: [], biomes: ["lake"] },
    biology: { eggGroups: ["water 1", "field"] },
  };
  const vulpix = {
    id: "vulpix",
    name: "Vulpix",
    dexNumber: 37,
    types: ["fire"],
    habitat: { regions: ["Alola"], biomes: [] },
    biology: {},
  };
  const dex = [charmander, psyduck, vulpix];
  const shown = filters =>
    pokedexEntries(dex, { seen: ["psyduck"], caught: ["charmander"] })
      .filter(entry => matchesDexFilters(entry, filters))
      .map(entry => entry.id);
  assert.deepEqual(shown({}), ["charmander", "vulpix", "psyduck"]);
  assert.deepEqual(shown({ state: "seen" }), ["charmander", "psyduck"]);
  assert.deepEqual(shown({ state: "caught" }), ["charmander"]);
  assert.deepEqual(
    shown({ state: "unknown" }),
    ["vulpix"],
    "the GM's Not seen keeps only what the party has not met",
  );
  assert.deepEqual(
    shown({ type: "fire" }),
    ["charmander"],
    "the unseen Vulpix does not give away its type",
  );
  assert.deepEqual(shown({ region: "Johto" }), ["charmander"]);
  assert.deepEqual(shown({ region: "Kanto", eggGroup: "field" }), ["psyduck"]);
  assert.deepEqual(shown({ biome: "badland" }), ["charmander"]);
  assert.deepEqual(dexFilterOptions(dex), {
    region: ["Alola", "Johto", "Kanto"],
    biome: ["badland", "lake", "volcano"],
    eggGroup: ["dragon", "field", "monster", "water 1"],
    type: ["fire", "water"],
  });
});

test("the learnset splits into moves by level, by TM and egg moves, each in order", () => {
  const lists = learnsetLists({
    level: [
      { level: 6, moveIds: ["scary-face"] },
      { level: 1, moveIds: ["growl", "scratch"] },
    ],
    tms: [
      { id: 10, moveId: "hidden-power" },
      { id: 2, moveId: "dragon-claw" },
    ],
    eggMoveIds: ["bite", "counter", "bite"],
  });
  assert.deepEqual(lists.level, [
    { id: "growl", level: 1 },
    { id: "scratch", level: 1 },
    { id: "scary-face", level: 6 },
  ]);
  assert.deepEqual(lists.tm, [
    { id: "dragon-claw", tm: 2 },
    { id: "hidden-power", tm: 10 },
  ]);
  assert.deepEqual(lists.egg, [{ id: "bite" }, { id: "counter" }]);
  assert.deepEqual(learnsetLists(undefined), { level: [], tm: [], egg: [] });
});

test("move facts translate word by word, phrases first, unknown words kept", () => {
  const words = {
    "bonus action": "acción adicional",
    action: "acción",
    minute: "minuto",
    concentration: "concentración",
    self: "personal",
    cone: "cono",
  };
  assert.equal(replaceWords("1 bonus action", words), "1 acción adicional");
  assert.equal(replaceWords("1 minute, concentration", words), "1 minuto, concentración");
  assert.equal(replaceWords("Self (15ft cone)", words), "Personal (15ft cono)");
  assert.equal(replaceWords("1 action, recharge", words), "1 acción, recharge");
  assert.equal(replaceWords(undefined, words), undefined);
});

test("a seen species shows players only its general info; a caught one, and the GM, every tab", () => {
  assert.deepEqual(entryTabs("seen", false), ["info"]);
  assert.deepEqual(entryTabs("caught", false), ENTRY_TABS);
  assert.deepEqual(entryTabs("seen", true), ENTRY_TABS);
  assert.deepEqual(entryTabs("unknown", true), ENTRY_TABS);
});

test("a player's list folds each run of unknown species into one gap; the GM's has none", () => {
  const dex = [1, 2, 3, 4, 5, 7]
    .map(number => ({ id: `s${number}`, name: `S${number}`, dexNumber: number }))
    .concat({ id: "fakemon", name: "Fakemon", dexNumber: 0 });
  const rows = listRows(pokedexEntries(dex, { seen: ["s4"], caught: ["s5"] }));
  assert.deepEqual(
    rows.map(row => row.gap ?? row.entry.id),
    [
      { from: 1, to: 3, count: 3 },
      "s4",
      "s5",
      { from: 7, to: 7, count: 1 },
      { from: 0, to: 0, count: 1 },
    ],
  );
  assert.ok(listRows(pokedexEntries(dex, { isGM: true })).every(row => row.entry));
});

test("ability modifiers are signed and round down", () => {
  assert.deepEqual([14, 10, 9, 8, 1, 20].map(abilityModifier), [
    "+2",
    "+0",
    "-1",
    "-1",
    "-5",
    "+5",
  ]);
});

test("a list row marks a caught species with a ball, a seen one with an eye, an unknown one with nothing", () => {
  assert.deepEqual(["caught", "seen", "unknown"].map(rowMark), ["ball", "eye", null]);
});

test("habitat facts list each region, biome and egg group once, native region first, with the biome alias fixed", () => {
  const facts = habitatFacts({
    habitat: {
      nativeRegion: "Kanto",
      regions: ["Johto", "Kanto"],
      biomes: ["bandland", "badland", "forest"],
    },
    biology: { eggGroups: ["monster"] },
  });
  assert.deepEqual(facts, {
    regions: ["Kanto", "Johto"],
    biomes: ["badland", "forest"],
    eggGroups: ["monster"],
  });
  assert.deepEqual(habitatFacts({}), { regions: [], biomes: [], eggGroups: [] });
});

test("the list sorts by number with gaps, or by name or type with only the known species", () => {
  const entries = [
    { id: "a", number: 1, species: { name: "Zubat", types: ["poison"] } },
    { id: "b", number: 2, species: null },
    { id: "c", number: 3, species: { name: "Abra", types: ["psychic"] } },
    { id: "d", number: 4, species: { name: "Ekans", types: ["poison"] } },
  ];
  assert.equal(sortedRows(entries, "number").length, 4);
  assert.deepEqual(
    sortedRows(entries, "name").map(row => row.entry.id),
    ["c", "d", "a"],
  );
  // Same type keeps the Pokédex order, and each type's run starts with its heading.
  const ids = rows => rows.map(row => row.entry?.id ?? `[${row.group}]`);
  assert.deepEqual(ids(sortedRows(entries, "type")), ["[poison]", "a", "d", "[psychic]", "c"]);
  assert.deepEqual(
    ids(sortedRows(entries, "type", type => ({ poison: "Veneno", psychic: "Psíquico" })[type])),
    ["[psychic]", "c", "[poison]", "a", "d"],
  );
});

test("a typed number goes to the closest one listed, the first on a tie", () => {
  assert.equal(closestNumber([1, 7, 20, 25], 25), 3);
  assert.equal(closestNumber([1, 7, 20, 25], 4), 0);
  assert.equal(closestNumber([7, 20], 13), 0);
  assert.equal(closestNumber([], 5), -1);
});

test("distances in feet take the reader's word, spaced or not, and nothing else changes", () => {
  assert.equal(withFeet("100ft", "pies"), "100 pies");
  assert.equal(withFeet("Nado 30 ft, line 15ft", "pies"), "Nado 30 pies, line 15 pies");
  assert.equal(withFeet("soft left", "pies"), "soft left");
  assert.equal(withFeet(undefined, "pies"), "");
});

test("a gap counts numbers, not forms, and leaves out a number the list already shows", () => {
  const dex = [
    { id: "raticate", name: "Raticate", dexNumber: 20 },
    { id: "alolan-raticate", name: "Alolan Raticate", dexNumber: 20 },
    { id: "spearow", name: "Spearow", dexNumber: 21 },
    { id: "fearow", name: "Fearow", dexNumber: 22 },
    { id: "galarian-fearow", name: "Galarian Fearow", dexNumber: 22 },
    { id: "pikachu", name: "Pikachu", dexNumber: 25 },
  ];
  const rows = listRows(pokedexEntries(dex, { seen: ["alolan-raticate", "pikachu"] }));
  assert.deepEqual(
    rows.map(row => row.gap ?? row.entry.id),
    ["alolan-raticate", { from: 21, to: 22, count: 2 }, "pikachu"],
  );
});

test("Enter from the search opens the first name that starts with the search, else the first shown", () => {
  assert.equal(searchTarget(["chimchar", "charmander", "pecharunt"], "char"), 1);
  assert.equal(searchTarget(["pecharunt"], "char"), 0);
  assert.equal(searchTarget(["parasect", "alolan raticate"], "ra"), 1);
  assert.equal(searchTarget([], "char"), -1);
});

test("a text is untranslated when the language has none or the same words as English", () => {
  assert.equal(isUntranslated({ en: "A mouse.", es: "A mouse." }, "es"), true);
  assert.equal(isUntranslated({ en: "A mouse." }, "es"), true);
  assert.equal(isUntranslated({ en: "A mouse.", es: "Un ratón." }, "es"), false);
  assert.equal(isUntranslated({ en: "A mouse.", es: "A mouse." }, "en"), false);
  assert.equal(isUntranslated("plain", "es"), false);
});

test("matchesQuery finds a species by its number, with or without # and zeros, or by part of its name", () => {
  assert.equal(matchesQuery("pikachu", 25, "25"), true);
  assert.equal(matchesQuery("pikachu", 25, "#025"), true);
  assert.equal(matchesQuery("pikachu", 25, "kach"), true);
  assert.equal(matchesQuery("pikachu", 25, ""), true);
  assert.equal(matchesQuery("pikachu", 25, "26"), false);
  assert.equal(matchesQuery("porygon2", 233, "2"), true);
  assert.equal(matchesQuery(undefined, undefined, "25"), false);
});

test("listPosition places the open species among the rows a search leaves, and says when stepping goes nowhere", () => {
  assert.deepEqual(listPosition(["a", "b", "c"], "b", 3), { label: null, alone: false });
  assert.deepEqual(listPosition(["a", "b"], "b", 10), { label: "2/2", alone: false });
  assert.deepEqual(listPosition(["a"], "a", 10), { label: "1/1", alone: true });
  assert.deepEqual(listPosition(["a"], "z", 10), { label: "–/1", alone: false });
  assert.deepEqual(listPosition([], "z", 10), { label: "–/0", alone: true });
});

test("genderShares reads the data's female to male ratio as percents, and none for a species without gender", () => {
  assert.deepEqual(genderShares("1:7"), { female: 12.5, male: 87.5 });
  assert.deepEqual(genderShares("1:1"), { female: 50, male: 50 });
  assert.deepEqual(genderShares("1:0"), { female: 100, male: 0 });
  assert.deepEqual(genderShares("0:1"), { female: 0, male: 100 });
  assert.equal(genderShares("0:0"), null);
  assert.equal(genderShares(undefined), null);
});
