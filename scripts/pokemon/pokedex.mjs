import { buildPokemonMedia } from "../import/builder.mjs";
import { dragByCasing } from "../items/device-drag.mjs";
import { escapeHtml } from "../core/html.mjs";
import { getLanguage } from "../core/i18n.mjs";
import { loadDatabase } from "../import/pokemon-repository.mjs";
import {
  abilityModifier,
  genderShares,
  SIZE_STEPS,
  combatSeenSpecies,
  DEX_FILTER_KEYS,
  DEX_STATES,
  dexFilterOptions,
  entryTabs,
  evolutionStages,
  gmDexMarks,
  closestNumber,
  DEX_SORTS,
  habitatFacts,
  learnsetLists,
  matchesDexFilters,
  MOVE_LISTS,
  playerHeldSpecies,
  pokedexEntries,
  replaceWords,
  listPosition,
  ENTRY_TABS,
  matchesQuery,
  rowMark,
  searchTarget,
  isUntranslated,
  sortedRows,
  withFeet,
  speciesWithSprites,
  withNewIds,
} from "./pokedex-entries.mjs";
import { localizedType } from "../trainer/trainer-command-center.mjs";
import { playPokemonCry } from "./pokemon-cry-service.mjs";
import { calculatePokemonDefenses } from "./types.mjs";

const MODULE_ID = "poke5e-local";
const APP_ID = "poke5e-pokedex";
const SEEN_SETTING = "pokedexSeen";
const CAUGHT_SETTING = "pokedexCaught";
const FALLBACK_SPRITE = "icons/svg/mystery-man.svg";
// Power and fold animations, kept in step with pokedex.css.
const BOOT_MS = 1200;
const POWER_OFF_MS = 560;
const FOLD_MS = 280;
const UNFOLD_MS = 420;

// A share as a whole percent; a little caught never reads as nothing.
function percent(part, total) {
  const value = total ? Math.round((part * 100) / total) : 0;
  return part > 0 && value === 0 ? "<1 %" : `${value} %`;
}

// The evolution items, as the Spanish games name them; the data gives only the English name.
const EVOLUTION_ITEMS_ES = {
  "Ice Stone": "Piedra Hielo",
  "Fire Stone": "Piedra Fuego",
  "Thunder Stone": "Piedra Trueno",
  "Water Stone": "Piedra Agua",
  "Leaf Stone": "Piedra Hoja",
  "Moon Stone": "Piedra Lunar",
  "Sun Stone": "Piedra Solar",
  "Dusk Stone": "Piedra Noche",
  "Shiny Stone": "Piedra Día",
  "Dawn Stone": "Piedra Alba",
  "Oval Stone": "Piedra Oval",
  "Alola Stone": "Piedra de Alola",
  "Toxic Stone": "Piedra Tóxica",
  "Deep Sea Scale": "Escama Marina",
  "Deep Sea Tooth": "Diente Marino",
  "Auspicious Armor": "Armadura Auspiciosa",
  "Malicious Armor": "Armadura Maldita",
  "Metal Alloy": "Metal Compuesto",
  "Reaper Cloth": "Tela Terrible",
  Electirizer: "Electrizador",
  Magmarizer: "Magmatizador",
  "Prism Scale": "Escama Bella",
  "Galarica Wreath": "Corona Galanuez",
  "Razor Fang": "Colmillo Agudo",
  "Razor Claw": "Garra Afilada",
  "Scroll of Waters": "Rollo del Agua",
  "Scroll of Darkness": "Rollo del Mal",
  Sweet: "Confite",
  "Metal Coat": "Revestimiento Metálico",
  "King's Rock": "Roca del Rey",
  "Unremarkable Teacup": "Cuenco Mediocre",
  "Cracked Pot": "Tetera Agrietada",
  Upgrade: "Mejora",
  "Dubious Disc": "Disco Extraño",
  Protector: "Protector",
  "Black Augurite": "Mineral Negro",
  "Dragon Scale": "Escama Dragón",
  Sachet: "Saquito Fragante",
  "Whipped Dream": "Dulce de Nata",
  "Peat Block": "Bloque de Turba",
};

const LABELS = {
  es: {
    title: "Pokédex",
    search: "Buscar por nombre",
    searchHint: "Buscar  /",
    sort: "Orden",
    sorts: { number: "Por número", name: "Por nombre", type: "Por tipo" },
    habitat: { regions: "Regiones", biomes: "Biomas", eggGroups: "Grupos huevo" },
    cry: "Escuchar su grito",
    untranslated: "Texto original en inglés: aún no está traducido",
    searchTarget: "Enter abre esta especie",
    noCry: "No hay grito: los gritos están desactivados o esta especie no tiene archivo.",
    filters: {
      state: "Estado",
      region: "Región",
      biome: "Bioma",
      eggGroup: "Grupo huevo",
      type: "Tipo",
    },
    filterLabel: "Filtros de la lista",
    any: "Todos",
    seenFilter: "Vistos",
    caughtFilter: "Capturados",
    unseenFilter: "No vistos",
    removeFilter: label => `Quitar el filtro ${label}`,
    clearFilters: "Limpiar filtros",
    filtersButton: "Filtros",
    showFilters: "Mostrar filtros",
    hideFilters: "Ocultar filtros",
    activeFilters: count => (count === 1 ? "1 filtro activo" : `${count} filtros activos`),
    showing: (shown, total, registered) =>
      `Mostrando ${shown} de ${total}${registered ? " registrados" : ""}`,
    noMatches: "Ningún Pokémon coincide con la búsqueda o los filtros.",
    onlyRegistered: "La Pokédex solo muestra las especies que el grupo ya ha visto.",
    clearSearch: "Borrar búsqueda",
    help: "Atajos y leyenda",
    helpClose: "Cerrar",
    helpKeys: [
      ["/", "Buscar"],
      ["Letras", "Empezar a buscar desde la lista"],
      ["Enter · ↓", "Desde la búsqueda: abrir o ir a la especie marcada con ↵"],
      ["↑ ↓ · Inicio · Fin", "Moverse por la lista"],
      ["Números", "Saltar a ese número: 2, 5 → #025"],
      ["← →", "En la ficha: especie anterior o siguiente; sobre las pestañas, cambiar de pestaña"],
      ["Esc", "Volver a la lista, plegar los filtros o cerrar esta ayuda"],
      ["?", "Abrir esta ayuda"],
    ],
    helpLegend: [
      ["ball", "Capturado: se ven todas sus pestañas"],
      ["eye", "Visto: solo sus datos generales"],
      ["gap", "#009–#019 · 11 sin registrar: números que el grupo aún no ha visto"],
    ],
    biomes: {
      abyss: "Abismo",
      badland: "Tierras baldías",
      beach: "Playa",
      cave: "Cueva",
      city: "Ciudad",
      desert: "Desierto",
      field: "Campo",
      forest: "Bosque",
      glacier: "Glaciar",
      grassland: "Pradera",
      industrial: "Zona industrial",
      jungle: "Jungla",
      lake: "Lago",
      mountain: "Montaña",
      ocean: "Océano",
      "polar-sea": "Mar polar",
      pond: "Estanque",
      reef: "Arrecife",
      river: "Río",
      riverside: "Ribera",
      ruin: "Ruinas",
      swamp: "Pantano",
      tundra: "Tundra",
      volcano: "Volcán",
      woodland: "Arboleda",
    },
    eggGroups: {
      amorphous: "Amorfo",
      bug: "Bicho",
      ditto: "Ditto",
      dragon: "Dragón",
      fairy: "Hada",
      field: "Campo",
      flying: "Volador",
      "gender unknown": "Sin género",
      grass: "Planta",
      "human-like": "Humanoide",
      mineral: "Mineral",
      monster: "Monstruo",
      undiscovered: "Desconocido",
      "water 1": "Agua 1",
      "water 2": "Agua 2",
      "water 3": "Agua 3",
    },
    counts: (seen, caught, total) =>
      `${caught} capturados · ${seen - caught} solo vistos · ${percent(caught, total)} de la Pokédex`,
    progress: (caught, total) => `${percent(caught, total)} de la Pokédex capturado`,
    gap: count => (count === 1 ? "1 sin registrar" : `${count} sin registrar`),
    sizes: {
      tiny: "Diminuto",
      small: "Pequeño",
      medium: "Mediano",
      large: "Grande",
      huge: "Enorme",
      gargantuan: "Gargantuesco",
      varies: "Variable",
    },
    speeds: {
      flying: "Vuelo",
      swimming: "Nado",
      climbing: "Trepar",
      burrowing: "Excavar",
      hover: "Levitar",
    },
    unknown: "???",
    seen: "Visto",
    caught: "Capturado",
    notSeen: "No visto",
    unknownEntry: "El grupo todavía no ha visto este Pokémon.",
    size: "Tamaño",
    ac: "CA",
    hp: "HP",
    hitDie: "Dado de golpe",
    speed: "Velocidad",
    sr: "SR",
    minLevel: "Nivel mínimo",
    hidden: "oculta",
    gender: "Género",
    genderless: "Sin género",
    male: "Macho",
    female: "Hembra",
    nativeRegion: "región de origen",
    saveShort: "TS",
    saveProficient: "Competente en esta tirada de salvación",
    walk: "Andar",
    sensesLabel: "Sentidos",
    skillsLabel: "Competencias",
    senses: {
      darkvision: "Visión en la oscuridad",
      tremorsense: "Sentido de la vibración",
      tremmorsense: "Sentido de la vibración",
      blindsight: "Vista ciega",
      truesight: "Visión verdadera",
    },
    skills: {
      acrobatics: "Acrobacias",
      "animal handling": "Trato con animales",
      arcana: "Arcanos",
      athletics: "Atletismo",
      deception: "Engaño",
      history: "Historia",
      insight: "Perspicacia",
      intimidation: "Intimidación",
      investigation: "Investigación",
      medicine: "Medicina",
      nature: "Naturaleza",
      perception: "Percepción",
      performance: "Interpretación",
      persuasion: "Persuasión",
      persuaion: "Persuasión",
      religion: "Religión",
      "sleight of hand": "Juego de manos",
      stealth: "Sigilo",
      survival: "Supervivencia",
    },
    evolutions: "Línea evolutiva",
    noEvolutions: "No evoluciona.",
    from: name => `desde ${name}`,
    conditions: {
      level: value => `Nv. ${value}`,
      move: value => `Sabiendo ${value}`,
      item: value => `Con ${EVOLUTION_ITEMS_ES[value] ?? value}`,
      time: value =>
        ({ day: "De día", night: "De noche", morning: "Por la mañana", afternoon: "Por la tarde" })[
          value
        ] ?? value,
      gender: value => (value === "female" ? "Solo hembras" : "Solo machos"),
      loyalty: value => `Lealtad ${value}`,
      "move-type": value => `Sabiendo un Move de tipo ${value}`,
    },
    gmMarks: "Registro del grupo · solo GM",
    markSeen: "Visto",
    markCaught: "Capturado",
    marked: (name, mark, on) =>
      `${name}: ${on ? "marcado" : "ya no está marcado"} como ${mark.toLowerCase()} para el grupo.`,
    locked: "Clasificado: captúralo para verlo",
    classified: "Datos clasificados",
    list: "Especies",
    back: "Lista",
    backLabel: "Volver a la lista (Esc)",
    previous: "Especie anterior (←)",
    next: "Especie siguiente (→)",
    tabs: {
      info: "Datos",
      stats: "Estadísticas",
      abilities: "Habilidades",
      moves: "Movimientos",
      matchups: "Tipos",
      evolutions: "Evoluciones",
    },
    tabsShort: {
      info: "Datos",
      stats: "Estad.",
      abilities: "Hab.",
      moves: "Movs.",
      matchups: "Tipos",
      evolutions: "Evol.",
    },
    noAbilities: "No tiene habilidades registradas.",
    moveLists: { level: "Por nivel", tm: "MT", egg: "Huevo" },
    moveListsLabel: "Lista de movimientos",
    noMoves: {
      level: "No aprende movimientos por nivel.",
      tm: "No aprende ninguna MT.",
      egg: "No tiene movimientos huevo.",
    },
    levelTag: level => `Nv. ${level}`,
    tmTag: number => `MT${String(number).padStart(2, "0")}`,
    pp: "PP",
    activation: "Uso",
    range: "Alcance",
    duration: "Duración",
    higherLevels: "A niveles superiores",
    moveAbilities: "Característica",
    abilityShort: { str: "FUE", dex: "DES", con: "CON", int: "INT", wis: "SAB", cha: "CAR" },
    abilityNames: {
      str: "Fuerza",
      dex: "Destreza",
      con: "Constitución",
      int: "Inteligencia",
      wis: "Sabiduría",
      cha: "Carisma",
    },
    abilityOr: " o ",
    abilityKinds: { none: "Ninguna", any: "Cualquiera", varies: "Varía" },
    catchForMore: "Captúralo para desbloquear estos datos.",
    // Distances: the data writes "30 ft" and "100ft".
    feet: value => withFeet(value, "pies"),
    // The data writes a move's use, range and duration in English, from these few words.
    moveWords: {
      "bonus action": "acción adicional",
      "while in battle": "mientras dure el combate",
      action: "acción",
      reaction: "reacción",
      charge: "carga",
      recharge: "recarga",
      concentration: "concentración",
      instantaneous: "instantáneo",
      varies: "variable",
      minute: "minuto",
      minutes: "minutos",
      round: "ronda",
      rounds: "rondas",
      turns: "turnos",
      self: "personal",
      melee: "cuerpo a cuerpo",
      reach: "alcance",
      cone: "cono",
      line: "línea",
      radius: "radio",
    },
    matchups: {
      vulnerabilities: "Débil a (×2)",
      resistances: "Resiste (×½)",
      immunities: "Inmune a (×0)",
    },
    matchupsNote: "Daño que recibe según el tipo del ataque.",
    noMatchup: "Ninguno.",
    pages: "Secciones de la ficha",
    failed: "No se pudo cargar la Pokédex. Revisa la consola (F12) para ver el detalle.",
    retry: "Reintentar",
    powerOff: "Apagar la Pokédex",
    fold: "Minimizar la Pokédex",
    unfold: "Restaurar la Pokédex",
    openFailed: "No se pudo abrir la Pokédex.",
    settingName: "Pokédex: especies vistas",
    caughtSettingName: "Pokédex: especies marcadas como capturadas",
  },
  en: {
    title: "Pokédex",
    search: "Search by name",
    searchHint: "Search  /",
    sort: "Order",
    sorts: { number: "By number", name: "By name", type: "By type" },
    habitat: { regions: "Regions", biomes: "Biomes", eggGroups: "Egg groups" },
    cry: "Hear its cry",
    untranslated: "Original English text",
    searchTarget: "Enter opens this species",
    noCry: "No cry: cries are turned off or this species has no file.",
    filters: {
      state: "State",
      region: "Region",
      biome: "Biome",
      eggGroup: "Egg group",
      type: "Type",
    },
    filterLabel: "List filters",
    any: "All",
    seenFilter: "Seen",
    caughtFilter: "Caught",
    unseenFilter: "Not seen",
    removeFilter: label => `Remove the ${label} filter`,
    clearFilters: "Clear filters",
    filtersButton: "Filters",
    showFilters: "Show filters",
    hideFilters: "Hide filters",
    activeFilters: count => (count === 1 ? "1 active filter" : `${count} active filters`),
    showing: (shown, total, registered) =>
      `Showing ${shown} of ${total}${registered ? " registered" : ""}`,
    noMatches: "No Pokémon matches the search or the filters.",
    onlyRegistered: "The Pokédex shows only the species the party has seen.",
    clearSearch: "Clear search",
    help: "Shortcuts and legend",
    helpClose: "Close",
    helpKeys: [
      ["/", "Search"],
      ["Letters", "Start a search from the list"],
      ["Enter · ↓", "From the search: open or go to the species marked ↵"],
      ["↑ ↓ · Home · End", "Move through the list"],
      ["Numbers", "Jump to that number: 2, 5 → #025"],
      ["← →", "On an entry: previous or next species; on the tabs, change tab"],
      ["Esc", "Back to the list, fold the filters or close this help"],
      ["?", "Open this help"],
    ],
    helpLegend: [
      ["ball", "Caught: every tab shows"],
      ["eye", "Seen: only its general info"],
      ["gap", "#009–#019 · 11 not registered: numbers the party has not seen yet"],
    ],
    biomes: {},
    eggGroups: {},
    counts: (seen, caught, total) =>
      `${caught} caught · ${seen - caught} seen only · ${percent(caught, total)} of the Pokédex`,
    progress: (caught, total) => `${percent(caught, total)} of the Pokédex caught`,
    gap: count => (count === 1 ? "1 not registered" : `${count} not registered`),
    sizes: {
      tiny: "Tiny",
      small: "Small",
      medium: "Medium",
      large: "Large",
      huge: "Huge",
      gargantuan: "Gargantuan",
      varies: "Varies",
    },
    speeds: {
      flying: "Fly",
      swimming: "Swim",
      climbing: "Climb",
      burrowing: "Burrow",
      hover: "Hover",
    },
    unknown: "???",
    seen: "Seen",
    caught: "Caught",
    notSeen: "Not seen",
    unknownEntry: "The party has not seen this Pokémon yet.",
    size: "Size",
    ac: "AC",
    hp: "HP",
    hitDie: "Hit die",
    speed: "Speed",
    sr: "SR",
    minLevel: "Minimum level",
    hidden: "hidden",
    gender: "Gender",
    genderless: "Genderless",
    male: "Male",
    female: "Female",
    nativeRegion: "native region",
    saveShort: "ST",
    saveProficient: "Proficient in this saving throw",
    walk: "Walk",
    sensesLabel: "Senses",
    skillsLabel: "Skills",
    senses: {
      darkvision: "Darkvision",
      tremorsense: "Tremorsense",
      tremmorsense: "Tremorsense",
      blindsight: "Blindsight",
      truesight: "Truesight",
    },
    skills: { persuaion: "Persuasion" },
    evolutions: "Evolution line",
    noEvolutions: "Does not evolve.",
    from: name => `from ${name}`,
    conditions: {
      level: value => `Lv. ${value}`,
      move: value => `Knowing ${value}`,
      item: value => `With ${value}`,
      time: value =>
        ({
          day: "By day",
          night: "At night",
          morning: "In the morning",
          afternoon: "In the afternoon",
        })[value] ?? value,
      gender: value => (value === "female" ? "Females only" : "Males only"),
      loyalty: value => `Loyalty ${value}`,
      "move-type": value => `Knowing a ${value}-type Move`,
    },
    gmMarks: "Party record · GM only",
    markSeen: "Seen",
    markCaught: "Caught",
    marked: (name, mark, on) =>
      `${name}: ${on ? "marked" : "no longer marked"} as ${mark.toLowerCase()} for the party.`,
    locked: "Classified: catch it to see it",
    classified: "Classified data",
    list: "Species",
    back: "List",
    backLabel: "Back to the list (Esc)",
    previous: "Previous species (←)",
    next: "Next species (→)",
    tabs: {
      info: "Info",
      stats: "Stats",
      abilities: "Abilities",
      moves: "Moves",
      matchups: "Matchups",
      evolutions: "Evolutions",
    },
    tabsShort: {
      info: "Info",
      stats: "Stats",
      abilities: "Abil.",
      moves: "Moves",
      matchups: "Types",
      evolutions: "Evol.",
    },
    noAbilities: "No abilities on record.",
    moveLists: { level: "By level", tm: "TM", egg: "Egg" },
    moveListsLabel: "Move list",
    noMoves: { level: "Learns no moves by level.", tm: "Learns no TMs.", egg: "Has no egg moves." },
    levelTag: level => `Lv. ${level}`,
    tmTag: number => `TM${String(number).padStart(2, "0")}`,
    pp: "PP",
    activation: "Use",
    range: "Range",
    duration: "Duration",
    higherLevels: "At higher levels",
    moveAbilities: "Ability",
    abilityShort: { str: "STR", dex: "DEX", con: "CON", int: "INT", wis: "WIS", cha: "CHA" },
    abilityNames: {
      str: "Strength",
      dex: "Dexterity",
      con: "Constitution",
      int: "Intelligence",
      wis: "Wisdom",
      cha: "Charisma",
    },
    abilityOr: " or ",
    abilityKinds: { none: "None", any: "Any", varies: "Varies" },
    catchForMore: "Catch it to unlock this data.",
    moveWords: {},
    feet: value => String(value),
    matchups: {
      vulnerabilities: "Weak to (×2)",
      resistances: "Resists (×½)",
      immunities: "Immune to (×0)",
    },
    matchupsNote: "Damage it takes by the attack's type.",
    noMatchup: "None.",
    pages: "Entry sections",
    failed: "The Pokédex could not be loaded. Check the console (F12) for details.",
    retry: "Retry",
    powerOff: "Turn off the Pokédex",
    fold: "Minimize the Pokédex",
    unfold: "Restore the Pokédex",
    openFailed: "The Pokédex could not be opened.",
    settingName: "Pokédex: seen species",
    caughtSettingName: "Pokédex: species marked as caught",
  },
};

const labels = () => LABELS[getLanguage()];
const dexNumber = number => (number ? `#${String(number).padStart(3, "0")}` : "#---");
const textOf = value =>
  typeof value === "string" ? value : (value?.[getLanguage()] ?? value?.en ?? "");

function seenSpecies() {
  return game.settings.get(MODULE_ID, SEEN_SETTING) ?? [];
}

function markedCaughtSpecies() {
  return game.settings.get(MODULE_ID, CAUGHT_SETTING) ?? [];
}

// A species with no token falls back to its portrait; the ids of those whose portrait file is missing too.
async function spritelessSpecies(species) {
  const imageExists = async path =>
    (await fetch(path, { method: "HEAD" }).catch(() => null))?.ok === true;
  const checks = species
    .filter(entry => !entry.media?.token)
    .map(async entry =>
      entry.media?.portrait && (await imageExists(buildPokemonMedia(entry).portrait))
        ? null
        : entry.id,
    );
  return new Set((await Promise.all(checks)).filter(Boolean));
}

const isPokemon = actor => actor?.getFlag(MODULE_ID, "kind") === "pokemon";

function pokemonView(actor) {
  const owner = actor.getFlag(MODULE_ID, "trainerOwnerUuid");
  return {
    sourceId: String(actor.getFlag(MODULE_ID, "sourceId") ?? ""),
    trainer: owner ? fromUuidSync(owner, { strict: false }) : null,
  };
}

// What the players hold now. The caught list keeps them afterwards, so evolving or releasing one does not undo the catch.
function caughtSpecies() {
  return playerHeldSpecies(game.actors.filter(isPokemon).map(pokemonView));
}

function spriteMarkup(species) {
  const { token, portrait } = buildPokemonMedia(species);
  return `<img src="${escapeHtml(token)}" data-fallback="${escapeHtml(portrait)}" alt="" loading="lazy" decoding="async" draggable="false">`;
}

const typeChip = type =>
  `<span class="poke5e-pc__type" data-type="${escapeHtml(String(type).toLowerCase())}">${escapeHtml(localizedType(type))}</span>`;

function typesMarkup(species) {
  return `<p class="poke5e-pokedex__types">${(species.types ?? []).map(typeChip).join("")}</p>`;
}

// A text in the reader's language as paragraphs; moves keep theirs as a list, abilities as one string.
const paragraphs = value =>
  []
    .concat(textOf(value) || [])
    .filter(Boolean)
    .map(line => `<p>${escapeHtml(line)}</p>`)
    .join("");

const factsMarkup = facts =>
  facts.length
    ? `<dl class="poke5e-pokedex__facts">${facts.map(([label, value]) => `<dt>${label}</dt><dd>${escapeHtml(String(value))}</dd>`).join("")}</dl>`
    : "";

// A small labelled chip, with an icon when the value has a kind to show (a speed, a sense).
const tagMarkup = (label, icon) =>
  `<li class="poke5e-pokedex__tag">${icon ? `<i class="fa-solid ${icon}" aria-hidden="true"></i>` : ""}${escapeHtml(label)}</li>`;

// A row of chips under its name; a list the data leaves empty is left out.
function tagRowsMarkup(rows) {
  const shown = rows.filter(([, tags]) => tags.length);
  return shown.length
    ? `<dl class="poke5e-pokedex__tag-rows">${shown
        .map(
          ([label, tags]) =>
            `<dt>${label}</dt><dd><ul class="poke5e-pokedex__tags">${tags.join("")}</ul></dd>`,
        )
        .join("")}</dl>`
    : "";
}

const SPEED_ICONS = {
  walking: "fa-person-walking",
  flying: "fa-feather",
  swimming: "fa-water",
  climbing: "fa-mountain",
  burrowing: "fa-person-digging",
  hover: "fa-wind",
};

// The numbers asked for in a fight, read off at a glance: each with its icon over its name.
function readoutsMarkup(species) {
  const text = labels();
  const combat = species.combat ?? {};
  const readouts = [
    ["fa-shield-halved", text.ac, combat.ac],
    ["fa-heart", text.hp, combat.hp],
    ["fa-dice-d20", text.hitDie, combat.hitDie],
    ["fa-skull", text.sr, species.sr],
    ["fa-signal", text.minLevel, species.minimumLevel],
  ].filter(([, , value]) => value !== undefined && value !== null && value !== "");
  return `<ul class="poke5e-pokedex__readouts">${readouts
    .map(
      ([icon, label, value]) =>
        `<li><i class="fa-solid ${icon}" aria-hidden="true"></i><b>${escapeHtml(String(value))}</b><span>${label}</span></li>`,
    )
    .join("")}</ul>`;
}

function statsMarkup(species) {
  const text = labels();
  const combat = species.combat ?? {};
  const saves = new Set(combat.savingThrows ?? []);
  // The module's own words, not dnd5e's: those follow Foundry's language, which may not be the module's.
  // Each score fills a meter out of 30, the most a score can be.
  const scores = Object.entries(combat.attributes ?? {}).map(
    (
      [key, value],
      index,
    ) => `<li style="--i:${index}; --score:${Math.min(Math.max(Number(value) || 0, 0), 30)}">
      <abbr title="${text.abilityNames[key] ?? key}">${escapeHtml(text.abilityShort[key] ?? key.toUpperCase())}</abbr>
      <span class="poke5e-pokedex__meter" aria-hidden="true"></span>
      <span class="poke5e-pokedex__score">${escapeHtml(String(value))}</span><small>${abilityModifier(value)}</small>
      ${saves.has(key) ? `<abbr class="poke5e-pokedex__save" title="${text.saveProficient}">${text.saveShort}</abbr>` : ""}</li>`,
  );
  const speeds = (combat.speed ?? []).map(({ type, value, unit }) =>
    tagMarkup(
      text.feet(
        `${type === "walking" ? text.walk : (text.speeds[type] ?? type)} ${value} ${unit ?? ""}`.trim(),
      ),
      SPEED_ICONS[type] ?? SPEED_ICONS.walking,
    ),
  );
  const senses = (combat.senses ?? []).map(({ type, value }) =>
    tagMarkup(text.feet(`${text.senses[type] ?? capitalized(type)} ${value} ft`), "fa-eye"),
  );
  const skills = (combat.skills ?? []).map(id => tagMarkup(text.skills[id] ?? capitalized(id)));
  return `${readoutsMarkup(species)}
    <ul class="poke5e-pokedex__meters">${scores.join("")}</ul>
    ${tagRowsMarkup([
      [text.speed, speeds],
      [text.sensesLabel, senses],
      [text.skillsLabel, skills],
    ])}`;
}

function abilitiesMarkup(species, abilities) {
  const text = labels();
  const items = (species.abilities ?? []).map(({ id, hidden }) => {
    const ability = abilities.get(id);
    // A hidden ability is the rare one: its seal is red and broken, the others gold.
    return `<li class="poke5e-pokedex__ability${hidden ? " is-hidden" : ""}">
      <span class="poke5e-pokedex__ability-seal" aria-hidden="true"><i class="fa-solid ${hidden ? "fa-eye-slash" : "fa-star"}"></i></span>
      <div><h4>${escapeHtml(textOf(ability?.name) || id)}${hidden ? ` <span class="poke5e-pokedex__hidden-tag">${text.hidden}</span>` : ""}</h4>
      ${paragraphs(ability?.description)}</div></li>`;
  });
  return items.length
    ? `<ul class="poke5e-pokedex__ability-list">${items.join("")}</ul>`
    : `<p class="poke5e-pokedex__muted">${text.noAbilities}</p>`;
}

function moveTag({ level, tm }) {
  const text = labels();
  if (level !== undefined) {
    return text.levelTag(level);
  }
  return tm === undefined ? "" : text.tmTag(tm);
}

// The ability scores a move is used with: "STR/DEX" in its row, "Strength or Dexterity" when open.
function moveAbilities(move, short) {
  const text = labels();
  const value = move?.powerAbilities;
  if (!Array.isArray(value)) {
    return text.abilityKinds[value] ?? "";
  }
  const names = short ? text.abilityShort : text.abilityNames;
  return value
    .map(key => names[key] ?? String(key).toUpperCase())
    .join(short ? "/" : text.abilityOr);
}

function moveSummary(tag, id, move) {
  return `${tag ? `<span class="poke5e-pokedex__move-tag">${escapeHtml(tag)}</span>` : ""}
    <span class="poke5e-pokedex__move-name">${escapeHtml(textOf(move?.name) || id)}</span>
    <span class="poke5e-pokedex__move-abilities" title="${labels().moveAbilities}">${escapeHtml(moveAbilities(move, true))}</span>
    ${move?.type ? typeChip(move.type) : ""}
    ${move?.pp ? `<span class="poke5e-pokedex__move-pp">${labels().pp} ${escapeHtml(String(move.pp))}</span>` : ""}`;
}

// One move as a row that opens to what it does.
function moveMarkup(item, move) {
  const text = labels();
  const tag = moveTag(item);
  const facts = [
    [text.activation, move?.activation?.raw],
    [text.range, move?.range?.raw],
    [text.duration, move?.duration],
  ]
    .filter(([, value]) => value)
    .map(([label, value]) => [label, text.feet(replaceWords(String(value), text.moveWords))]);
  const abilities = moveAbilities(move, false);
  if (abilities) {
    facts.unshift([text.moveAbilities, abilities]);
  }
  const higher = textOf(move?.higherLevels);
  return `<li><details class="poke5e-pokedex__move" data-dex-move="${escapeHtml(item.id)}"><summary data-dex-focus="move-${escapeHtml(item.id)}">
${moveSummary(tag, item.id, move)}</summary>
    <div class="poke5e-pokedex__move-body">${paragraphs(move?.description)}
      ${higher ? `<p><b>${text.higherLevels}.</b> ${escapeHtml(higher)}</p>` : ""}
      ${factsMarkup(facts)}
    </div></details></li>`;
}

function movesMarkup(species, moves, view) {
  const text = labels();
  const lists = learnsetLists(species.learnset);
  const name = item => textOf(moves.get(item.id)?.name) || item.id;
  // Egg moves have no order of their own: alphabetical, in the reader's language.
  const items =
    view === "egg" ? [...lists.egg].sort((a, b) => name(a).localeCompare(name(b))) : lists[view];
  const switcher = MOVE_LISTS.map(
    key => `<button type="button" class="poke5e-pokedex__move-list" data-dex-moves="${key}" data-dex-focus="moves-${key}"
    aria-pressed="${key === view}" tabindex="${key === view ? 0 : -1}">${text.moveLists[key]} <small>${lists[key].length}</small></button>`,
  );
  const body = items.length
    ? `<ol class="poke5e-pokedex__moves">${items.map(item => moveMarkup(item, moves.get(item.id))).join("")}</ol>`
    : `<p class="poke5e-pokedex__muted">${text.noMoves[view]}</p>`;
  return `<div class="poke5e-pokedex__move-lists" role="group" aria-label="${text.moveListsLabel}">${switcher.join("")}</div>${body}`;
}

// Defensive matchups, in the table's terms: a double weakness or resistance counts once, as dnd5e applies it.
function matchupsMarkup(species) {
  const text = labels();
  const defenses = calculatePokemonDefenses(species.types ?? []);
  const groups = ["vulnerabilities", "resistances", "immunities"].map(
    key =>
      `<h4>${text.matchups[key]}</h4>${
        defenses[key].length
          ? `<p class="poke5e-pokedex__types">${defenses[key].map(typeChip).join("")}</p>`
          : `<p class="poke5e-pokedex__muted">${text.noMatchup}</p>`
      }`,
  );
  return `<p class="poke5e-pokedex__muted">${text.matchupsNote}</p>${groups.join("")}`;
}

// What a step needs, in words: "Lv. 16", "Knowing Rollout + By day". Unknown kinds (and the "special" ones) show their text.
function conditionText({ type, value }, moves) {
  const format = labels().conditions[type];
  if (type === "move") {
    return format(textOf(moves.get(value)?.name) || value);
  }
  if (type === "move-type") {
    return format(localizedType(value));
  }
  return format ? format(value) : String(value ?? type);
}

// After a redraw the keyboard goes back to the same control; whatever is gone, the screen keeps it,
// because on the page behind Esc would close the window and the keys would reach the map.
function refocus(content, focused) {
  let restore = focused.dataset.dexFocus
    ? `[data-dex-focus="${CSS.escape(focused.dataset.dexFocus)}"]`
    : null;
  if (focused.matches(".poke5e-pokedex__row")) {
    restore = ".poke5e-pokedex__row[aria-current]";
  }
  const target =
    (restore && content.querySelector(restore)) || content.querySelector("[data-dex-screen]");
  target?.focus({ preventScroll: true });
}

function evolutionCard(id, byId, current) {
  const member = byId.get(id);
  const here = id === current ? 'aria-current="true"' : "";
  if (!member?.species) {
    return `<span class="poke5e-pokedex__evo" ${here}>${labels().unknown}</span>`;
  }
  return `<button type="button" class="poke5e-pokedex__evo" data-dex-pick="${escapeHtml(id)}" data-dex-focus="evo-${escapeHtml(id)}" ${here}>
    ${spriteMarkup(member.species)}<span>${escapeHtml(member.species.name)}</span></button>`;
}

// The family top to bottom: each stage a row, each evolution under an arrow saying what it takes.
function evolutionsMarkup(entry, data) {
  const text = labels();
  const { byId, evolutions, moves } = data;
  const stages = evolutionStages(entry.id, evolutions);
  if (stages.length < 2) {
    return `<h4>${text.evolutions}</h4><p class="poke5e-pokedex__muted">${text.noEvolutions}</p>`;
  }
  const arrow = '<i class="fa-solid fa-arrow-down" aria-hidden="true"></i>';
  const parentName = id => escapeHtml(text.from(byId.get(id)?.species?.name ?? text.unknown));
  const rows = stages.map((stage, index) => {
    const several = index > 1 && stages[index - 1].length > 1;
    // Several evolutions of one species: one arrow from it over a grid, so side by side cards never read as a chain.
    const branch =
      stage.length > 1 && new Set(stage.map(({ from }) => from)).size === 1 && stage[0].from;
    const members = stage.map(({ id, from, conditions }) => {
      if (!from) {
        return `<li class="poke5e-pokedex__evo-member">${evolutionCard(id, byId, entry.id)}</li>`;
      }
      // How it evolves shows even while the species itself stays unknown.
      const how = `<span>${escapeHtml(conditions.map(condition => conditionText(condition, moves)).join(" + "))}</span>`;
      if (branch) {
        return `<li class="poke5e-pokedex__evo-member">${evolutionCard(id, byId, entry.id)}<span class="poke5e-pokedex__evo-step">${how}</span></li>`;
      }
      const parent = several ? `<small>${parentName(from)}</small>` : "";
      return `<li class="poke5e-pokedex__evo-member">
        <span class="poke5e-pokedex__evo-step">${arrow}${how}${parent}</span>
        ${evolutionCard(id, byId, entry.id)}</li>`;
    });
    const head = branch
      ? `<p class="poke5e-pokedex__evo-step poke5e-pokedex__evo-head">${arrow}<span>${parentName(branch)}</span></p>`
      : "";
    return `<li>${head}<ol class="poke5e-pokedex__evo-stage${branch ? " is-branch" : ""}">${members.join("")}</ol></li>`;
  });
  // A line without branches reads left to right, so a three-stage family fits the page without scrolling.
  const line = stages.every(stage => stage.length === 1) ? " is-line" : "";
  return `<h4>${text.evolutions}</h4><ol class="poke5e-pokedex__evo-tree${line}">${rows.join("")}</ol>`;
}

function stateLabel(state) {
  const text = labels();
  return {
    [DEX_STATES.caught]: text.caught,
    [DEX_STATES.seen]: text.seen,
    [DEX_STATES.unknown]: text.notSeen,
  }[state];
}

// The item after (or before) `current`, wrapping around.
const neighbour = (items, current, direction) =>
  items[(items.indexOf(current) + direction + items.length) % items.length];

// The GM's switches for what the party has met, apart from what is read: each shows whether it is on.
function marksMarkup(entry, data) {
  const text = labels();
  const marks = game.user.isGM ? gmDexMarks(entry.id, data) : [];
  const toggle = (
    action,
    focus,
    label,
    on,
  ) => `<button type="button" class="poke5e-pokedex__mark" data-action="${action}"
    data-dex-focus="${focus}" aria-pressed="${on}"><i class="poke5e-pokedex__led" aria-hidden="true"></i>${label}</button>`;
  const buttons = marks.map(mark =>
    mark === DEX_STATES.seen
      ? toggle("toggleSeen", "seen", text.markSeen, entry.state === DEX_STATES.seen)
      : toggle("toggleCaught", "caught", text.markCaught, data.markedCaught.has(entry.id)),
  );
  return buttons.length
    ? `<div class="poke5e-pokedex__marks" role="group" aria-labelledby="${APP_ID}-marks">
    <span class="poke5e-pokedex__marks-title" id="${APP_ID}-marks">${text.gmMarks}</span>${buttons.join("")}</div>`
    : "";
}

// What catching it would show, blacked out like a stolen file: the locked tabs' names over redaction bars.
function classifiedMarkup(entry) {
  const text = labels();
  const locked = ENTRY_TABS.filter(id => !entryTabs(entry.state, game.user.isGM).includes(id));
  if (!locked.length) {
    return "";
  }
  return `<div class="poke5e-pokedex__classified"><p class="poke5e-pokedex__classified-title">${text.classified}</p>
    <ul>${locked.map(id => `<li><span>${text.tabs[id]}</span><i aria-hidden="true"></i></li>`).join("")}</ul>
    <p class="poke5e-pokedex__catch-note">${text.catchForMore}</p></div>`;
}

// The species' text; one the data has only in English says so, in English, rather than pass for a translation.
function descriptionMarkup(description) {
  const text = textOf(description);
  if (!text) {
    return "";
  }
  if (!isUntranslated(description, getLanguage())) {
    return `<p class="poke5e-pokedex__description">${escapeHtml(text)}</p>`;
  }
  const note = labels().untranslated;
  return `<p class="poke5e-pokedex__description is-untranslated" lang="en"><abbr class="poke5e-pokedex__lang" title="${note}"
    aria-label="${note}">EN</abbr> ${escapeHtml(text)}</p>`;
}

const capitalized = value => value.replace(/(^|[\s-])\p{L}/gu, letter => letter.toUpperCase());

// A region, biome, egg group or type as the reader's label, for the filters and the Data page alike.
function valueLabel(key, value) {
  const text = labels();
  if (key === "biome") {
    return text.biomes[value] ?? capitalized(value);
  }
  if (key === "eggGroup") {
    return text.eggGroups[value] ?? capitalized(value);
  }
  return key === "type" ? localizedType(value) : value;
}

// Where it lives and breeds, as chips; the region it comes from first and marked.
function habitatMarkup(species) {
  const text = labels();
  const { regions, biomes, eggGroups } = habitatFacts(species);
  const native = species.habitat?.nativeRegion;
  const regionTags = [...regions]
    .sort((a, b) => (b === native) - (a === native))
    .map(region =>
      region === native
        ? `<li class="poke5e-pokedex__tag is-native"><i class="fa-solid fa-location-dot" aria-hidden="true"></i>${escapeHtml(valueLabel("region", region))}
      <span class="poke5e-pokedex__sr">(${text.nativeRegion})</span></li>`
        : tagMarkup(valueLabel("region", region)),
    );
  return tagRowsMarkup([
    [text.habitat.regions, regionTags],
    [text.habitat.biomes, biomes.map(biome => tagMarkup(valueLabel("biome", biome)))],
    [text.habitat.eggGroups, eggGroups.map(group => tagMarkup(valueLabel("eggGroup", group)))],
  ]);
}

// The size as a meter of rising bars, lit up to this species' size.
function sizeMarkup(size) {
  const text = labels();
  const step = SIZE_STEPS.indexOf(size);
  const bars = SIZE_STEPS.map(
    (id, index) => `<i class="${index <= step ? "is-on" : ""}" style="--h:${index + 1}"></i>`,
  ).join("");
  return `<div class="poke5e-pokedex__trait"><span class="poke5e-pokedex__trait-label">${text.size}</span>
    <span class="poke5e-pokedex__size-gauge" aria-hidden="true">${bars}</span>
    <b>${escapeHtml(text.sizes[size] ?? size ?? "—")}</b></div>`;
}

// How many of its kind are male and female, as one split bar; a species without gender says so.
function genderMarkup(ratio) {
  const text = labels();
  const shares = genderShares(ratio);
  const share = (
    value,
    icon,
    label,
  ) => `<span><i class="fa-solid ${icon}" aria-hidden="true"></i><span class="poke5e-pokedex__sr">${label}</span>
    ${value.toLocaleString(getLanguage())} %</span>`;
  const body = shares
    ? `<span class="poke5e-pokedex__gender-bar" style="--female:${shares.female}%" aria-hidden="true"></span>
      <span class="poke5e-pokedex__gender-split">${share(shares.male, "fa-mars", text.male)}${share(shares.female, "fa-venus", text.female)}</span>`
    : `<b>${text.genderless}</b>`;
  return `<div class="poke5e-pokedex__trait"><span class="poke5e-pokedex__trait-label">${text.gender}</span>${body}</div>`;
}

function infoMarkup(entry) {
  const { species } = entry;
  return `${descriptionMarkup(species.description)}
    <div class="poke5e-pokedex__traits">${sizeMarkup(species.size)}${genderMarkup(species.biology?.genderRatio)}</div>
    ${habitatMarkup(species)}
    ${classifiedMarkup(entry)}`;
}

const PAGES = {
  info: infoMarkup,
  stats: entry => statsMarkup(entry.species),
  abilities: (entry, data) => abilitiesMarkup(entry.species, data.abilities),
  moves: (entry, data, view) => movesMarkup(entry.species, data.moves, view.moves),
  matchups: entry => matchupsMarkup(entry.species),
  evolutions: evolutionsMarkup,
};

// Each tab's icon, over its short name.
const TAB_ICONS = {
  info: "fa-circle-info",
  stats: "fa-chart-simple",
  abilities: "fa-star",
  moves: "fa-hand-fist",
  matchups: "fa-shield-halved",
  evolutions: "fa-angles-up",
};

// Under the portrait, on every tab: whether the party has caught or only seen it, and its types.
function summaryMarkup(entry) {
  return `<div class="poke5e-pokedex__summary">
      <p class="poke5e-pokedex__state" data-state="${entry.state}">${stateMarkMarkup(entry.state, { decorative: true })}${stateLabel(entry.state)}</p>
      ${typesMarkup(entry.species)}</div>`;
}

// The species' screen: back to the list, step to the neighbours, its portrait, and one section at a time.
function entryMarkup(entry, data, view) {
  const text = labels();
  if (!entry) {
    return "";
  }
  const allowed = entryTabs(entry.state, game.user.isGM);
  // A tab this species does not show yet falls back to its info; the choice stays for the next species that has it.
  const tab = allowed.includes(view.tab) ? view.tab : allowed[0];
  const { species } = entry;
  const name = species ? escapeHtml(species.name) : text.unknown;
  // A tab not yet open to this reader stays in place, locked, so catching the species has a visible reward.
  const tabs = ENTRY_TABS.map(id =>
    allowed.includes(id)
      ? `<button type="button" role="tab" class="poke5e-pokedex__tab" data-dex-tab="${id}" data-dex-focus="tab-${id}"
    id="poke5e-dex-tab-${id}" aria-controls="poke5e-dex-page" aria-selected="${id === tab}" tabindex="${id === tab ? 0 : -1}">
    <i class="fa-solid ${TAB_ICONS[id]}" aria-hidden="true"></i><span aria-hidden="true">${text.tabsShort[id]}</span>
    <span class="poke5e-pokedex__sr">${text.tabs[id]}</span></button>`
      : `<button type="button" role="tab" class="poke5e-pokedex__tab is-locked" data-dex-focus="tab-${id}" aria-disabled="true" aria-selected="false" tabindex="-1"
    data-tooltip="${text.locked}"><i class="fa-solid fa-lock" aria-hidden="true"></i><span aria-hidden="true">${text.tabsShort[id]}</span>
    <span class="poke5e-pokedex__sr">${text.tabs[id]} · ${text.locked}</span></button>`,
  );
  const body = species
    ? `<div class="poke5e-pokedex__tabs" role="tablist" aria-label="${text.pages}">${tabs.join("")}</div>
      <div class="poke5e-pokedex__page" data-type="${escapeHtml(String(species?.primaryType ?? species?.types?.[0] ?? "").toLowerCase())}" id="poke5e-dex-page" role="tabpanel" aria-labelledby="poke5e-dex-tab-${tab}" data-dex-page>${PAGES[tab](entry, data, { ...view, tab })}</div>`
    : `<p class="poke5e-pokedex__muted">${text.unknownEntry}</p>`;
  return `<header class="poke5e-pokedex__bar">
      <button type="button" class="poke5e-pokedex__back" data-dex-back data-dex-focus="back" aria-label="${text.backLabel}" data-tooltip="${text.backLabel}">
        <i class="fa-solid fa-caret-left" aria-hidden="true"></i> ${text.back}</button>
      <button type="button" class="poke5e-pokedex__step" data-dex-step="-1" data-dex-focus="previous" aria-label="${text.previous}" data-tooltip="${text.previous}">
        <i class="fa-solid fa-chevron-left" aria-hidden="true"></i></button>
      <h2 class="poke5e-pokedex__title" aria-live="polite">${name} <span>${dexNumber(entry.number)}</span>
        <span class="poke5e-pokedex__position" data-dex-position hidden></span></h2>
      <button type="button" class="poke5e-pokedex__step" data-dex-step="1" data-dex-focus="next" aria-label="${text.next}" data-tooltip="${text.next}">
        <i class="fa-solid fa-chevron-right" aria-hidden="true"></i></button>
    </header>
    <div class="poke5e-pokedex__entry-body">
      <div class="poke5e-pokedex__aside">
        ${
          species
            ? `<button type="button" class="poke5e-pokedex__portrait" data-dex-cry data-dex-focus="cry" aria-label="${text.cry}" data-tooltip="${text.cry}" data-tooltip-direction="DOWN">
          ${spriteMarkup(species)}<i class="fa-solid fa-volume-high" aria-hidden="true"></i></button>`
            : `<div class="poke5e-pokedex__portrait"></div>`
        }
        ${species ? summaryMarkup(entry) : ""}
        ${species ? marksMarkup(entry, data) : ""}
      </div>
      <div class="poke5e-pokedex__sections">${body}</div>
    </div>`;
}

// Each data filter's choices as [value, label], in the reader's alphabetical order.
function filterChoices(options) {
  const text = labels();
  const choices = Object.fromEntries(
    Object.entries(options).map(([key, values]) => [
      key,
      values.map(value => [value, valueLabel(key, value)]).sort((a, b) => a[1].localeCompare(b[1])),
    ]),
  );
  const states = [
    [DEX_STATES.seen, text.seenFilter],
    [DEX_STATES.caught, text.caughtFilter],
  ];
  // Only the GM's list holds what the party has not seen.
  if (game.user.isGM) {
    states.push([DEX_STATES.unknown, text.unseenFilter]);
  }
  return { state: states, ...choices };
}

// The list's order: by number (with the gaps), by name or by type.
function sortMarkup(sort) {
  const text = labels();
  return `<label class="poke5e-pokedex__sort"><span class="poke5e-pokedex__sort-label">${text.sort}</span>
    <select data-dex-sort data-dex-focus="sort">${DEX_SORTS.map(id => `<option value="${id}" ${id === sort ? "selected" : ""}>${text.sorts[id]}</option>`).join("")}</select></label>`;
}

const FILTERS_ID = `${APP_ID}-filters`;
const activeFilterCount = filters => DEX_FILTER_KEYS.filter(key => filters[key]).length;

// The button that shows and hides the filters; its badge tells how many are on while they are hidden.
function filterToggleMarkup(filters, open) {
  const text = labels();
  const active = activeFilterCount(filters);
  return `<button type="button" class="poke5e-pokedex__filter-toggle" data-dex-filters-toggle data-dex-focus="filters-toggle"
    aria-expanded="${open}" aria-controls="${FILTERS_ID}" title="${open ? text.hideFilters : text.showFilters}">
    <i class="fa-solid fa-filter" aria-hidden="true"></i><span>${text.filtersButton}</span>
    <span class="poke5e-pokedex__filter-count" data-dex-filter-count ${active ? "" : "hidden"} title="${text.activeFilters(active)}"
      aria-label="${text.activeFilters(active)}">${active}</span></button>`;
}

function filtersMarkup(filters, options, open) {
  const text = labels();
  const choices = filterChoices(options);
  const select = key => `<label class="poke5e-pokedex__filter"><span>${text.filters[key]}</span>
    <select data-dex-filter="${key}" data-dex-focus="filter-${key}" class="${filters[key] ? "is-active" : ""}"><option value="">${text.any}</option>${choices[
      key
    ]
      .map(
        ([value, label]) =>
          `<option value="${escapeHtml(value)}" ${filters[key] === value ? "selected" : ""}>${escapeHtml(label)}</option>`,
      )
      .join("")}</select></label>`;
  return `<div class="poke5e-pokedex__filters" id="${FILTERS_ID}" role="group" aria-label="${text.filterLabel}" ${open ? "" : "hidden"}>
    ${DEX_FILTER_KEYS.map(select).join("")}
    <button type="button" class="poke5e-pokedex__clear" data-dex-clear data-dex-focus="clear" ${activeFilterCount(filters) ? "" : "disabled"}>
      ${text.clearFilters}</button></div>`;
}

// How far the party has got: the counts, and a bar with the seen share under the caught one.
function progressMarkup(seen, caught, total) {
  const text = labels();
  const share = part => (total ? (part * 100) / total : 0);
  return `<p class="poke5e-pokedex__counts"><span data-dex-counts>${text.counts(seen, caught, total)}</span><span data-dex-showing hidden></span></p>
    <div class="poke5e-pokedex__active-filters" data-dex-chips hidden></div>
    <div class="poke5e-pokedex__progress" role="img" aria-label="${text.progress(caught, total)}" title="${text.progress(caught, total)}"
      style="--seen: ${share(seen)}%; --caught: ${share(caught)}%"></div>`;
}

// A run of species the party has not met, as one quiet row: "#001–#006 · 6 not registered".
function gapMarkup({ from, to, count }) {
  const range = from === to ? dexNumber(from) : `${dexNumber(from)}–${dexNumber(to)}`;
  return `<li class="poke5e-pokedex__gap" data-dex-gap><span class="poke5e-pokedex__number">${range}</span>
    <span>${labels().gap(count)}</span></li>`;
}

// A Poké Ball for a caught species, an eye for one only seen; nothing for one not seen. Beside its written state the mark
// is only decoration, so a screen reader does not say it twice.
function stateMarkMarkup(state, { decorative = false } = {}) {
  const mark = rowMark(state);
  if (!mark) {
    return "";
  }
  const label = stateLabel(state);
  const named = decorative
    ? 'aria-hidden="true"'
    : `role="img" title="${label}" aria-label="${label}"`;
  return mark === "ball"
    ? `<i class="poke5e-pokedex__ball" ${named}></i>`
    : `<i class="poke5e-pokedex__eye fa-solid fa-eye" ${named}></i>`;
}

// When nothing shows: why, and the ways back. A player is told the list holds only what the party has seen.
function emptyMarkup() {
  const text = labels();
  return `<div class="poke5e-pokedex__empty" role="status" hidden><p>${text.noMatches}</p>
    ${game.user.isGM ? "" : `<p class="poke5e-pokedex__muted">${text.onlyRegistered}</p>`}
    <button type="button" class="poke5e-pokedex__clear" data-dex-clear-search data-dex-focus="empty-search">${text.clearSearch}</button>
    <button type="button" class="poke5e-pokedex__clear" data-dex-clear data-dex-focus="empty-filters">${text.clearFilters}</button></div>`;
}

// The shortcuts and what the list's marks mean, over the screen until closed.
function helpMarkup() {
  const text = labels();
  const mark = {
    ball: '<i class="poke5e-pokedex__ball" aria-hidden="true"></i>',
    eye: '<i class="poke5e-pokedex__eye fa-solid fa-eye" aria-hidden="true"></i>',
    gap: '<span class="poke5e-pokedex__help-gap" aria-hidden="true">#009</span>',
  };
  return `<div class="poke5e-pokedex__help" role="dialog" aria-modal="true" aria-labelledby="${APP_ID}-help-title" data-dex-help hidden>
    <h2 id="${APP_ID}-help-title">${text.help}</h2>
    <dl class="poke5e-pokedex__help-keys">${text.helpKeys.map(([keys, what]) => `<dt><kbd>${keys}</kbd></dt><dd>${what}</dd>`).join("")}</dl>
    <ul class="poke5e-pokedex__help-legend">${text.helpLegend.map(([key, what]) => `<li>${mark[key]}<span>${what}</span></li>`).join("")}</ul>
    <button type="button" class="poke5e-pokedex__clear" data-dex-help-close>${text.helpClose}</button>
  </div>`;
}

function rowMarkup(entry, selected) {
  const name = entry.species?.name ?? labels().unknown;
  const searchable = entry.species ? `data-dex-name="${escapeHtml(name.toLowerCase())}"` : "";
  return `<li><button type="button" class="poke5e-pokedex__row" data-dex-pick="${escapeHtml(entry.id)}" data-state="${entry.state}"
    ${searchable} tabindex="${selected ? 0 : -1}" ${selected ? 'aria-current="true"' : ""}>
    <span class="poke5e-pokedex__number">${dexNumber(entry.number)}</span>
    <span class="poke5e-pokedex__thumb">${entry.species ? spriteMarkup(entry.species) : ""}</span>
    <span class="poke5e-pokedex__row-name">${escapeHtml(name)}</span>
    ${stateMarkMarkup(entry.state)}
    <span class="poke5e-pokedex__row-types">${(entry.species?.types ?? []).map(typeChip).join("")}</span>
  </button></li>`;
}

// A type heading shows only while some species under it does.
function showGroupHeadings(list) {
  let group = null;
  for (const item of list?.children ?? []) {
    if (item.matches("[data-dex-group]")) {
      group = item;
      group.hidden = true;
    } else if (group && !item.hidden) {
      group.hidden = false;
    }
  }
}

// Where the window was when last closed: the species, the page and how the list was searched, filtered and sorted.
const remembered = {};
const REMEMBERED_KEYS = [
  "view",
  "selectedId",
  "tab",
  "moves",
  "query",
  "filters",
  "filtersOpen",
  "sort",
];

class Pokedex extends foundry.applications.api.ApplicationV2 {
  static DEFAULT_OPTIONS = {
    id: APP_ID,
    classes: ["poke5e-pokedex"],
    tagName: "div",
    position: { width: 980, height: 640 },
    window: { frame: true, positioned: true, resizable: true, icon: "poke5e-icon-dex" },
    actions: {
      toggleSeen: Pokedex.#toggleSeen,
      toggleCaught: Pokedex.#toggleCaught,
      retry: Pokedex.#retry,
      fold: Pokedex.#fold,
      powerOff: Pokedex.#powerOff,
    },
  };

  constructor(options) {
    super(options);
    // Like a handheld, it picks up where the party left it.
    Object.assign(this, structuredClone(remembered));
  }

  database = null;
  data = null;
  selectedId = null;
  query = "";
  filters = {};
  filtersOpen = false;
  sort = "number";
  // The digits typed on the list to jump to a number, and when they are dropped.
  typed = "";
  typedTimer = null;
  // The row Enter opens from the search, while one is typed.
  searchTarget = null;
  view = "list";
  folded = false;
  unfoldedHeight = null;
  tab = "info";
  moves = "level";

  get title() {
    return labels().title;
  }

  async _renderHTML() {
    const text = labels();
    try {
      // The species do not change while the window is open; who has seen or caught them does.
      this.database ??= await loadDatabase();
      const held = new Set(caughtSpecies());
      const markedCaught = new Set(markedCaughtSpecies());
      this.spriteless ??= await spritelessSpecies(this.database.pokemon);
      const listed = speciesWithSprites(
        this.database.pokemon,
        this.database.evolutions ?? [],
        this.spriteless,
      );
      const entries = pokedexEntries(listed.species, {
        seen: seenSpecies(),
        caught: [...held, ...markedCaught],
        isGM: game.user.isGM,
      });
      this.data = {
        entries,
        held,
        markedCaught,
        byId: new Map(entries.map(entry => [entry.id, entry])),
        abilities: new Map(this.database.abilities.map(ability => [ability.id, ability])),
        moves: new Map((this.database.moves ?? []).map(move => [move.id, move])),
        evolutions: listed.evolutions,
        // A player is offered only what the party has met: other values would match nothing and tell what is out there.
        options: dexFilterOptions(
          game.user.isGM
            ? listed.species
            : entries.flatMap(entry => (entry.species ? [entry.species] : [])),
        ),
      };
    } catch (error) {
      console.error(`[poke5e-local] ${APP_ID}`, error);
      return `<div class="poke5e-pokedex__message"><p>${text.failed}</p><button type="button" data-action="retry">${text.retry}</button></div>`;
    }
    const { entries, byId } = this.data;
    if (!byId.has(this.selectedId)) {
      this.selectedId = entries.find(entry => entry.species)?.id ?? entries[0]?.id ?? null;
    }
    const seen = entries.filter(entry => entry.state !== DEX_STATES.unknown).length;
    const caught = entries.filter(entry => entry.state === DEX_STATES.caught).length;
    const entry = this.view === "entry" ? byId.get(this.selectedId) : null;
    return `<div class="poke5e-pokedex__device">
      <div class="poke5e-pokedex__hinge" aria-hidden="true"><span class="poke5e-pokedex__lens"></span></div>
      <div class="poke5e-pokedex__screen" tabindex="-1" data-dex-screen>
        <span class="poke5e-pokedex__power" aria-hidden="true"><i></i></span>
        <section class="poke5e-pokedex__index" data-dex-view="list" ${entry ? "hidden" : ""}>
          <header class="poke5e-pokedex__header">
            <input type="search" data-dex-search data-dex-focus="search" value="${escapeHtml(this.query)}" placeholder="${text.searchHint}" aria-label="${text.search}" aria-keyshortcuts="/">
            ${sortMarkup(this.sort)}
            ${filterToggleMarkup(this.filters, this.filtersOpen)}
            <button type="button" class="poke5e-pokedex__help-toggle" data-dex-help-toggle data-dex-focus="help" aria-label="${text.help}"
              data-tooltip="${text.help} (?)" aria-keyshortcuts="?" aria-haspopup="dialog">?</button>
            ${progressMarkup(seen, caught, entries.length)}
            ${filtersMarkup(this.filters, this.data.options, this.filtersOpen)}
          </header>
          <ol class="poke5e-pokedex__list" aria-label="${text.list}">${sortedRows(
            entries,
            this.sort,
            localizedType,
          )
            .map(row => this.#rowMarkup(row))
            .join("")}</ol>
          ${emptyMarkup()}
        </section>
        <section class="poke5e-pokedex__entry" data-dex-view="entry" ${entry ? "" : "hidden"}>${entryMarkup(entry, this.data, this.#view)}</section>
        ${helpMarkup()}
      </div>
      <div class="poke5e-pokedex__panel">
        ${this.#switchesMarkup()}
        <span class="poke5e-pokedex__lights" aria-hidden="true"><i></i><i></i><i></i></span>
        <span class="poke5e-pokedex__grille" aria-hidden="true"></span>
      </div>
    </div>`;
  }

  #rowMarkup(row) {
    if (row.gap) {
      return gapMarkup(row.gap);
    }
    if (row.group !== undefined) {
      return `<li class="poke5e-pokedex__group" data-dex-group>${row.group ? typeChip(row.group) : "—"}</li>`;
    }
    return rowMarkup(row.entry, row.entry.id === this.selectedId);
  }

  get #view() {
    return { tab: this.tab, moves: this.moves };
  }

  _replaceHTML(result, content) {
    const focused = content.contains(document.activeElement) ? document.activeElement : null;
    // A redraw mid-read keeps the page where it was, with the same moves open.
    const page = content.querySelector("[data-dex-page]");
    const scrolled = page?.scrollTop ?? 0;
    const open = [...content.querySelectorAll("[data-dex-move][open]")].map(
      move => move.dataset.dexMove,
    );
    content.innerHTML = result;
    this.element.classList.toggle("is-folded", this.folded);
    for (const id of open) {
      content.querySelector(`[data-dex-move="${CSS.escape(id)}"]`)?.setAttribute("open", "");
    }
    this.#filter();
    // Focus first, without scrolling to it, then put the page back: focusing would scroll it.
    if (focused) {
      refocus(content, focused);
    }
    const redrawn = content.querySelector("[data-dex-page]");
    if (redrawn) {
      redrawn.scrollTop = scrolled;
    }
    content
      .querySelector(".poke5e-pokedex__row[aria-current]")
      ?.scrollIntoView({ block: "nearest" });
  }

  _onClose(options) {
    super._onClose(options);
    game.tooltip?.deactivate();
    for (const key of REMEMBERED_KEYS) {
      remembered[key] = structuredClone(this[key]);
    }
  }

  _onFirstRender(context, options) {
    super._onFirstRender(context, options);
    const root = this.element;
    // The keyboard starts in the window, not on the map behind it.
    const start =
      this.view === "entry"
        ? root.querySelector("[data-dex-back]")
        : root.querySelector(".poke5e-pokedex__row[aria-current]");
    (start ?? root.querySelector("[data-dex-screen]"))?.focus({ preventScroll: true });
    // A window reopened on a big family starts with the species in sight, once the window has its size.
    requestAnimationFrame(() => this.#revealCurrentEvolution());
    // A click on a blank part of the window would leave the keyboard to the page behind it, where Esc closes the window
    // and the arrows pan the canvas. The screen keeps it here instead.
    root.addEventListener("pointerup", () => {
      if (!root.contains(document.activeElement)) {
        root.querySelector("[data-dex-screen]")?.focus({ preventScroll: true });
      }
    });
    root.classList.add("is-booting");
    // The Pokédex powers on once: renders after the first must not replay it.
    setTimeout(() => root.classList.remove("is-booting"), BOOT_MS);
    // Image errors do not bubble.
    root.addEventListener(
      "error",
      event => {
        const image = event.target;
        if (image.tagName !== "IMG") {
          return;
        }
        const next =
          image.getAttribute("src") === image.dataset.fallback
            ? FALLBACK_SPRITE
            : image.dataset.fallback;
        if (next && next !== image.getAttribute("src")) {
          image.src = next;
        }
      },
      true,
    );
    // No frame: the casing around the screen carries the Pokédex around the table.
    root.addEventListener("pointerdown", event => {
      if (!event.target.closest?.("[data-dex-screen]")) {
        dragByCasing(this, event, ".poke5e-pokedex__device");
      }
    });
    root.addEventListener("click", event => this.#onClick(event));
    root.addEventListener("input", event => {
      const { dexFilter } = event.target.dataset;
      if (event.target.matches("[data-dex-sort]")) {
        this.sort = DEX_SORTS.includes(event.target.value) ? event.target.value : "number";
        this.render();
        return;
      }
      if (dexFilter) {
        this.filters[dexFilter] = event.target.value;
      } else if (event.target.matches("[data-dex-search]")) {
        this.query = event.target.value;
      } else {
        return;
      }
      this.#filter();
    });
    root.addEventListener("keydown", event => this.#onKeyDown(event));
  }

  #filter() {
    const query = this.query.trim().toLowerCase();
    let shown = 0;
    let firstShown = null;
    for (const row of this.element.querySelectorAll(".poke5e-pokedex__row")) {
      const named = matchesQuery(
        row.dataset.dexName,
        this.data.byId.get(row.dataset.dexPick)?.number,
        query,
      );
      row.parentElement.hidden = !(
        named && matchesDexFilters(this.data.byId.get(row.dataset.dexPick), this.filters)
      );
      row.tabIndex = row.hasAttribute("aria-current") ? 0 : -1;
      if (!row.parentElement.hidden) {
        shown += 1;
        firstShown ??= row;
      }
    }
    // A gap stands for species no filter or search can match, so it shows only while the list is unfiltered.
    const unfiltered = !query && activeFilterCount(this.filters) === 0;
    const gaps = this.element.querySelectorAll("[data-dex-gap]");
    for (const gap of gaps) {
      gap.hidden = !unfiltered;
    }
    // A party that has met nothing yet still sees its list of gaps, not the "no matches" notice.
    if (unfiltered) {
      shown += gaps.length;
    }
    showGroupHeadings(this.element.querySelector(".poke5e-pokedex__list"));
    this.#markSearchTarget(query);
    // Tab must still reach the list when the current species is filtered out.
    if (
      firstShown &&
      this.element.querySelector(".poke5e-pokedex__row[aria-current]")?.parentElement.hidden !==
        false
    ) {
      firstShown.tabIndex = 0;
    }
    this.#showFilterState(shown, Boolean(query));
  }

  // While a search is typed, the row Enter would open wears a mark; with no search, none does.
  #markSearchTarget(query) {
    const rows = this.#visibleRows();
    const index = query
      ? searchTarget(
          rows.map(row => row.dataset.dexName ?? ""),
          query,
        )
      : -1;
    this.searchTarget = rows[index] ?? null;
    for (const row of this.element.querySelectorAll(".poke5e-pokedex__row.is-search-target")) {
      row.classList.remove("is-search-target");
      row.removeAttribute("title");
    }
    this.searchTarget?.classList.add("is-search-target");
    this.searchTarget?.setAttribute("title", labels().searchTarget);
  }

  // What the filters leave: the active count on the toggle, the clear buttons, and how many species are showing.
  #showFilterState(shown, searching) {
    const text = labels();
    const active = activeFilterCount(this.filters);
    const badge = this.element.querySelector("[data-dex-filter-count]");
    if (!badge) {
      return;
    }
    badge.hidden = active === 0;
    badge.textContent = String(active);
    badge.title = text.activeFilters(active);
    badge.setAttribute("aria-label", text.activeFilters(active));
    for (const select of this.element.querySelectorAll("[data-dex-filter]")) {
      select.classList.toggle("is-active", Boolean(select.value));
    }
    const clear = this.element.querySelectorAll("[data-dex-clear]");
    for (const button of clear) {
      button.disabled = active === 0;
    }
    const showing = this.element.querySelector("[data-dex-showing]");
    showing.hidden = !active && !searching;
    // One line of progress at a time: what a search or filter leaves takes the place of the party's tally and its bar.
    this.element.querySelector("[data-dex-counts]").hidden = !showing.hidden;
    const bar = this.element.querySelector(".poke5e-pokedex__progress");
    if (bar) {
      bar.hidden = !showing.hidden;
    }
    this.#showFilterChips();
    // Out of what this reader can find: a player's registered species, the GM's whole Pokédex.
    showing.textContent = text.showing(
      shown,
      this.data.entries.filter(entry => entry.species).length,
      !game.user.isGM,
    );
    this.#showPosition();
    const empty = this.element.querySelector(".poke5e-pokedex__empty");
    empty.hidden = shown > 0;
    // An empty list would push the notice to the bottom of the screen; the notice takes its place.
    this.element.querySelector(".poke5e-pokedex__list").hidden = shown === 0;
    empty.querySelector("[data-dex-clear]").hidden = active === 0;
    empty.querySelector("[data-dex-clear-search]").hidden = !searching;
  }

  // With the filters folded away, the ones on stay in sight as chips, each one click from off.
  #showFilterChips() {
    const chips = this.element.querySelector("[data-dex-chips]");
    if (!chips) {
      return;
    }
    const choices = filterChoices(this.data.options);
    const on = this.filtersOpen ? [] : DEX_FILTER_KEYS.filter(key => this.filters[key]);
    chips.hidden = on.length === 0;
    chips.innerHTML = on
      .map(key => {
        const label =
          choices[key]?.find(([value]) => value === this.filters[key])?.[1] ?? this.filters[key];
        return `<button type="button" class="poke5e-pokedex__chip" data-dex-unfilter="${key}" data-dex-focus="unfilter-${key}"
        aria-label="${escapeHtml(labels().removeFilter(label))}">${escapeHtml(label)}<i class="fa-solid fa-xmark" aria-hidden="true"></i></button>`;
      })
      .join("");
  }

  #removeFilter(key) {
    delete this.filters[key];
    const select = this.element.querySelector(`[data-dex-filter="${key}"]`);
    if (select) {
      select.value = "";
    }
    this.#filter();
    // The chip pressed is gone: the next one, or the search, takes the keyboard.
    (
      this.element.querySelector("[data-dex-unfilter]") ??
      this.element.querySelector("[data-dex-search]")
    )?.focus();
  }

  #toggleFilters(open = !this.filtersOpen) {
    const text = labels();
    this.filtersOpen = open;
    this.#showFilterChips();
    const toggle = this.element.querySelector("[data-dex-filters-toggle]");
    toggle.setAttribute("aria-expanded", String(open));
    toggle.title = open ? text.hideFilters : text.showFilters;
    this.element.querySelector(`#${FILTERS_ID}`).hidden = !open;
    (open ? this.element.querySelector("[data-dex-filter]") : toggle).focus();
    // The panel takes or gives back room: keep the picked species in sight.
    this.element
      .querySelector(".poke5e-pokedex__row[aria-current]")
      ?.scrollIntoView({ block: "nearest" });
  }

  #clearFilters() {
    this.filters = {};
    for (const select of this.element.querySelectorAll("[data-dex-filter]")) {
      select.value = "";
    }
    this.#filter();
    this.element.querySelector("[data-dex-search]")?.focus();
  }

  #onClick(event) {
    const target = event.target.closest(
      "[data-dex-pick], [data-dex-back], [data-dex-step], [data-dex-tab], [data-dex-clear], [data-dex-filters-toggle], [data-dex-moves], [data-dex-cry], [data-dex-clear-search], [data-dex-help-toggle], [data-dex-help-close], [data-dex-unfilter]",
    );
    if (!target) {
      return;
    }
    if (target.dataset.dexUnfilter) {
      this.#removeFilter(target.dataset.dexUnfilter);
    } else if (target.matches("[data-dex-help-toggle], [data-dex-help-close]")) {
      this.#toggleHelp();
    } else if (target.matches("[data-dex-clear-search]")) {
      this.#clearSearch();
    } else if (target.matches("[data-dex-cry]")) {
      this.#cry();
    } else if (target.dataset.dexMoves) {
      this.#showMoves(target.dataset.dexMoves);
    } else if (target.matches("[data-dex-filters-toggle]")) {
      this.#toggleFilters();
    } else if (target.matches("[data-dex-clear]")) {
      this.#clearFilters();
    } else if (target.dataset.dexTab) {
      this.#showTab(target.dataset.dexTab);
    } else if (target.matches("[data-dex-back]")) {
      this.#showList();
    } else if (target.dataset.dexStep) {
      this.#step(Number(target.dataset.dexStep));
    } else {
      // From the evolution line the reader stays on the entry's tabs; from the list, Back is the next thing to reach.
      this.#open(target.dataset.dexPick, {
        focus: target.closest("[data-dex-view='entry']")
          ? "[data-dex-tab][aria-selected='true']"
          : "back",
      });
    }
  }

  #visibleRows() {
    return [...this.element.querySelectorAll(".poke5e-pokedex__row")].filter(
      row => !row.parentElement.hidden,
    );
  }

  // Moves the list's marker without redrawing it: a full render would rebuild a thousand rows.
  #mark(id) {
    this.selectedId = id;
    for (const row of this.element.querySelectorAll(".poke5e-pokedex__row")) {
      const current = row.dataset.dexPick === id;
      row.toggleAttribute("aria-current", current);
      row.tabIndex = current ? 0 : -1;
    }
  }

  // A species the user opens plays the scan; a tab of the same one only prints its page. Redraws after an actor update play nothing.
  #drawEntry(enter = "species") {
    const section = this.element.querySelector("[data-dex-view='entry']");
    section.setAttribute("data-enter", enter);
    section.innerHTML = entryMarkup(this.data.byId.get(this.selectedId), this.data, this.#view);
    this.#revealCurrentEvolution();
    this.#showPosition();
  }

  // With the list narrowed, the bar says where the open species sits in it, and the steps rest when there is nowhere to go.
  #showPosition() {
    const position = this.element.querySelector("[data-dex-position]");
    if (!position) {
      return;
    }
    const shown = this.#visibleRows().map(row => row.dataset.dexPick);
    const { label, alone } = listPosition(
      shown,
      this.selectedId,
      this.element.querySelectorAll(".poke5e-pokedex__row").length,
    );
    position.hidden = !label;
    position.textContent = label ? `· ${label}` : "";
    const steps = [...this.element.querySelectorAll("[data-dex-step]")];
    // A step button that turns off while focused would drop the keyboard onto the page, where Esc closes the window.
    if (alone && steps.includes(document.activeElement)) {
      this.element.querySelector("[data-dex-back]")?.focus();
    }
    for (const step of steps) {
      step.disabled = alone;
    }
  }

  #open(id, { focus = "back", enter = "species" } = {}) {
    if (!this.data?.byId.has(id)) {
      return;
    }
    this.#mark(id);
    this.view = "entry";
    this.#drawEntry(enter);
    this.element.querySelector("[data-dex-view='list']").hidden = true;
    this.element.querySelector("[data-dex-view='entry']").hidden = false;
    this.#revealCurrentEvolution();
    const selector = focus === "back" ? "[data-dex-back]" : focus;
    this.element.querySelector(`[data-dex-view='entry'] ${selector}`)?.focus();
  }

  // In a big family the open species may sit below the fold; a hidden page cannot scroll, so this runs once it shows.
  #revealCurrentEvolution() {
    this.element
      .querySelector("[data-dex-view='entry'] .poke5e-pokedex__evo[aria-current]")
      ?.scrollIntoView({ block: "nearest" });
  }

  #showList() {
    // A tooltip shown on the entry would stay over the list once the entry is hidden.
    game.tooltip?.deactivate();
    this.view = "list";
    this.element.querySelector("[data-dex-view='entry']").hidden = true;
    this.element.querySelector("[data-dex-view='list']").hidden = false;
    const row = this.element.querySelector(".poke5e-pokedex__row[aria-current]");
    row?.scrollIntoView({ block: "nearest" });
    row?.focus();
  }

  #step(direction) {
    const rows = this.#visibleRows();
    if (
      listPosition(
        rows.map(row => row.dataset.dexPick),
        this.selectedId,
        Infinity,
      ).alone
    ) {
      return;
    }
    const index = rows.findIndex(row => row.dataset.dexPick === this.selectedId);
    // A search or a filter may have hidden the open species: then the list's first or last is the neighbour.
    let from = index;
    if (from < 0) {
      from = direction > 0 ? -1 : rows.length;
    }
    const next = rows[(from + direction + rows.length) % rows.length];
    this.#open(next.dataset.dexPick, { focus: `[data-dex-step="${direction}"]`, enter: "step" });
  }

  #showMoves(list) {
    this.moves = MOVE_LISTS.includes(list) ? list : "level";
    this.#drawEntry("tab");
    this.element.querySelector(`[data-dex-moves="${this.moves}"]`)?.focus();
  }

  get #tabs() {
    return entryTabs(this.data.byId.get(this.selectedId)?.state, game.user.isGM);
  }

  #showTab(tab) {
    this.tab = this.#tabs.includes(tab) ? tab : "info";
    this.#drawEntry("tab");
    this.element.querySelector(`[data-dex-tab="${this.tab}"]`)?.focus();
  }

  // The cry service reads the species from an actor's flag; the Pokédex has only the species.
  async #cry() {
    const id = this.selectedId;
    // Reading the Pokédex is private: only whoever pressed the cry hears it.
    const played = await playPokemonCry(
      { getFlag: (scope, key) => (scope === MODULE_ID && key === "sourceId" ? id : undefined) },
      { broadcast: false },
    ).catch(error => console.error(`[poke5e-local] ${APP_ID} cry`, error));
    if (!played) {
      ui.notifications.info(labels().noCry);
    }
  }

  #onKeyDown(event) {
    // Tab is the browser's, to move between the window's controls: Foundry takes it on window to cycle the scene view.
    // In the help, the one control there is its own close button, so Tab stays on it.
    if (event.key === "Tab") {
      if (this.#helpOpen) {
        event.preventDefault();
      }
      event.stopPropagation();
      return;
    }
    const typing = event.target.matches?.("input, select, textarea");
    let handled;
    if (this.#helpOpen) {
      handled = event.key === "Escape" || event.key === "?" ? this.#toggleHelp(false) : false;
    } else if (event.key === "?" && !typing) {
      handled = this.#toggleHelp(true);
    } else if (event.key === "/" && !typing) {
      handled = this.#focusSearch();
    } else {
      handled = this.view === "entry" ? this.#onEntryKey(event) : this.#onListKey(event);
    }
    if (!handled) {
      return;
    }
    // Foundry pans the canvas with the arrow keys and closes windows with Esc from a listener on window.
    event.preventDefault();
    event.stopPropagation();
  }

  #onEntryKey(event) {
    const sideways = event.key === "ArrowLeft" || event.key === "ArrowRight";
    const direction = event.key === "ArrowRight" ? 1 : -1;
    const tab = event.target.closest?.("[data-dex-tab]");
    const list = event.target.closest?.("[data-dex-moves]");
    if (event.key === "Escape") {
      this.#showList();
    } else if (tab && sideways) {
      this.#showTab(neighbour(this.#tabs, tab.dataset.dexTab, direction));
    } else if (list && sideways) {
      this.#showMoves(neighbour(MOVE_LISTS, list.dataset.dexMoves, direction));
    } else if (sideways && !event.target.matches?.("input, select, textarea")) {
      this.#step(direction);
    } else {
      return false;
    }
    return true;
  }

  // "/" goes to the search from anywhere in the window, as on many sites.
  #focusSearch() {
    if (this.view === "entry") {
      this.#showList();
    }
    const search = this.element.querySelector("[data-dex-search]");
    search?.focus();
    search?.select();
    return true;
  }

  // The picked row, or the first one shown when the picked species is filtered out.
  #currentRow() {
    const current = this.element.querySelector(".poke5e-pokedex__row[aria-current]");
    return current && !current.parentElement.hidden ? current : (this.#visibleRows()[0] ?? null);
  }

  // A letter typed on the list starts a search with it.
  #typeAhead(event) {
    if (
      event.key.length !== 1 ||
      !/\p{L}/u.test(event.key) ||
      event.ctrlKey ||
      event.metaKey ||
      event.altKey
    ) {
      return false;
    }
    const search = this.element.querySelector("[data-dex-search]");
    search.focus();
    search.value = `${search.value}${event.key}`;
    search.dispatchEvent(new Event("input", { bubbles: true }));
    return true;
  }

  #clearSearch() {
    const search = this.element.querySelector("[data-dex-search]");
    search.value = "";
    this.query = "";
    this.#filter();
    search.focus();
  }

  get #helpOpen() {
    return this.element.querySelector("[data-dex-help]")?.hidden === false;
  }

  // The help over the screen: open it from where the reader was, and give the keyboard back there when it closes.
  #toggleHelp(open = !this.#helpOpen) {
    const help = this.element.querySelector("[data-dex-help]");
    if (!help) {
      return false;
    }
    if (open) {
      this.helpReturn = document.activeElement;
      help.hidden = false;
      help.querySelector("[data-dex-help-close]").focus();
    } else {
      help.hidden = true;
      game.tooltip?.deactivate();
      (this.element.contains(this.helpReturn)
        ? this.helpReturn
        : this.element.querySelector("[data-dex-screen]")
      )?.focus();
    }
    return true;
  }

  // From the search: Enter opens the first species shown, the down arrow goes to it in the list.
  #fromSearch(key) {
    const first =
      key === "Enter" || key === "ArrowDown" ? (this.searchTarget ?? this.#visibleRows()[0]) : null;
    if (!first) {
      return false;
    }
    if (key === "Enter") {
      this.#open(first.dataset.dexPick);
    } else {
      this.#mark(first.dataset.dexPick);
      first.focus();
    }
    return true;
  }

  // Digits typed on the list jump to the closest number shown: "2", "5" goes to #025.
  #jumpToNumber({ key: digit, ctrlKey, metaKey, altKey }) {
    if (ctrlKey || metaKey || altKey) {
      return false;
    }
    clearTimeout(this.typedTimer);
    this.typed = `${this.typed}${digit}`.slice(-4);
    this.typedTimer = setTimeout(() => {
      this.typed = "";
    }, 900);
    const rows = this.#visibleRows();
    const target =
      rows[
        closestNumber(
          rows.map(row => this.data.byId.get(row.dataset.dexPick)?.number ?? 0),
          Number(this.typed),
        )
      ];
    if (target) {
      this.#mark(target.dataset.dexPick);
      target.focus();
    }
    return true;
  }

  #onListKey(event) {
    // Esc in the filters folds them away instead of closing the window.
    if (event.key === "Escape" && event.target.closest?.(`#${FILTERS_ID}`)) {
      this.#toggleFilters(false);
      return true;
    }
    if (event.target.matches?.("[data-dex-search]")) {
      return this.#fromSearch(event.key);
    }
    // With the keyboard on the screen itself (after a click on a blank part, or on opening), the keys act on the list.
    const row =
      event.target.closest?.(".poke5e-pokedex__row") ??
      (event.target.matches?.("[data-dex-screen]") ? this.#currentRow() : null);
    return row ? this.#onRowKey(event, row) : false;
  }

  // A key on a list row: a letter starts a search, digits jump to a number, the arrows, Home and End move.
  #onRowKey(event, row) {
    if (this.#typeAhead(event)) {
      return true;
    }
    if (/^[0-9]$/.test(event.key)) {
      return this.#jumpToNumber(event);
    }
    if (!["ArrowUp", "ArrowDown", "Home", "End"].includes(event.key)) {
      return false;
    }
    const rows = this.#visibleRows();
    const index = rows.indexOf(row);
    const next = { ArrowUp: index - 1, ArrowDown: index + 1, Home: 0, End: rows.length - 1 }[
      event.key
    ];
    const target = rows[Math.max(0, Math.min(rows.length - 1, next))];
    if (target) {
      this.#mark(target.dataset.dexPick);
      target.focus();
    }
    return true;
  }

  static async #toggleSeen() {
    const seen = new Set(seenSpecies());
    const on = !seen.delete(this.selectedId);
    if (on) {
      seen.add(this.selectedId);
    }
    await game.settings.set(MODULE_ID, SEEN_SETTING, [...seen]);
    this.#notifyMark(labels().markSeen, on);
  }

  static async #toggleCaught() {
    const caught = new Set(markedCaughtSpecies());
    const on = !caught.delete(this.selectedId);
    if (on) {
      caught.add(this.selectedId);
    }
    await game.settings.set(MODULE_ID, CAUGHT_SETTING, [...caught]);
    this.#notifyMark(labels().markCaught, on);
  }

  // A mark changes every player's Pokédex at once, so the GM is told what changed.
  #notifyMark(mark, on) {
    const name = this.data?.byId.get(this.selectedId)?.species?.name ?? labels().unknown;
    ui.notifications.info(labels().marked(name, mark, on));
  }

  #switchesMarkup() {
    const text = labels();
    const fold = text[this.folded ? "unfold" : "fold"];
    return `<span class="poke5e-pokedex__switches">
      <button type="button" class="poke5e-pokedex__switch" data-action="powerOff" aria-label="${text.powerOff}" data-tooltip="${text.powerOff}">
        <i class="fa-solid fa-power-off" aria-hidden="true"></i></button>
      <button type="button" class="poke5e-pokedex__switch" data-action="fold" data-dex-focus="fold" aria-label="${fold}" data-tooltip="${fold}">
        <i class="fa-solid fa-${this.folded ? "window-maximize" : "minus"}" aria-hidden="true"></i></button></span>`;
  }

  // Minimized, the Pokédex folds down to its casing's top with the switches; restored, it gets its height back.
  // Folding, the screen goes dark and shuts like a lid before the casing shrinks; restored, the lid opens and the screen scans back on.
  static async #fold() {
    const root = this.element;
    if (root.matches(".is-folding, .is-unfolding")) {
      return;
    }
    const moving = !matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!this.folded && moving) {
      root.classList.add("is-folding");
      await new Promise(resolve => setTimeout(resolve, FOLD_MS));
      root.classList.remove("is-folding");
      // Switched off meanwhile: nothing left to fold.
      if (!this.rendered) {
        return;
      }
    }
    if (!this.folded) {
      this.unfoldedHeight = this.position.height;
    }
    this.folded = !this.folded;
    root.classList.toggle("is-folded", this.folded);
    this.setPosition({ height: this.folded ? "auto" : this.unfoldedHeight });
    const unfolding = !this.folded && moving;
    if (unfolding) {
      root.classList.add("is-unfolding");
    }
    // The redraw replaces the screen and restarts its animation, so the clock starts once it is in.
    await this.render();
    if (unfolding) {
      setTimeout(() => root.classList.remove("is-unfolding"), UNFOLD_MS);
    }
  }

  static #powerOff() {
    void this.close();
  }

  // Powering off plays out on the whole Pokédex before Foundry takes it off the table; that animation replaces Foundry's own.
  async _preClose(options) {
    await super._preClose(options);
    if (
      options.animate === false ||
      matchMedia("(prefers-reduced-motion: reduce)").matches ||
      !this.element?.isConnected
    ) {
      return;
    }
    options.animate = false;
    this.element.classList.remove("is-booting", "is-folding", "is-unfolding");
    this.element.classList.add("is-powering-off");
    // A timer rather than animationend: a background tab may never run the animation to its end.
    await new Promise(resolve => setTimeout(resolve, POWER_OFF_MS));
  }

  static #retry() {
    this.database = null;
    this.render();
  }
}

export async function togglePokedex() {
  const existing = foundry.applications.instances.get(APP_ID);
  if (existing) {
    await existing.close();
    return;
  }
  try {
    await new Pokedex().render({ force: true });
  } catch (error) {
    console.error(`[poke5e-local] ${APP_ID}`, error);
    ui.notifications.error(labels().openFailed);
  }
}

function rerender() {
  const app = foundry.applications.instances.get(APP_ID);
  if (app?.rendered) {
    app.render();
  }
}

// One client writes, and only a GM can write world settings.
const isActiveGm = () => game.users.activeGM?.isSelf === true;

function addSpecies(setting, found) {
  const next = withNewIds(game.settings.get(MODULE_ID, setting) ?? [], found);
  if (next) {
    game.settings
      .set(MODULE_ID, setting, next)
      .catch(error => console.error(`[poke5e-local] ${APP_ID}`, error));
  }
}

// shortcut: with no GM online, a catch that evolves or is released before a GM joins is not recorded; add a player-side request if that bites.
function recordCaught() {
  if (isActiveGm()) {
    addSpecies(CAUGHT_SETTING, caughtSpecies());
  }
}

function recordCombatSeen(combat) {
  if (!isActiveGm() || !combat.started) {
    return;
  }
  const combatants = combat.combatants
    .filter(combatant => isPokemon(combatant.actor))
    .map(combatant => ({ ...pokemonView(combatant.actor), hidden: combatant.hidden }));
  addSpecies(SEEN_SETTING, combatSeenSpecies(combatants));
}

export function registerPokedex() {
  game.settings.register(MODULE_ID, SEEN_SETTING, {
    name: labels().settingName,
    scope: "world",
    config: false,
    type: Array,
    default: [],
    onChange: rerender,
  });
  game.settings.register(MODULE_ID, CAUGHT_SETTING, {
    name: labels().caughtSettingName,
    scope: "world",
    config: false,
    type: Array,
    default: [],
    onChange: rerender,
  });
  Hooks.once("ready", recordCaught);
  Hooks.on("deleteActor", rerender);
  Hooks.on("createActor", () => {
    recordCaught();
    rerender();
  });
  // HP and the rest change all combat long; only who holds which species matters here. Evolving changes sourceId.
  Hooks.on("updateActor", (actor, changes) => {
    const flags = changes.flags?.[MODULE_ID] ?? {};
    if (
      !["kind", "trainerOwnerUuid", "sourceId"].some(key => key in flags || `-=${key}` in flags)
    ) {
      return;
    }
    recordCaught();
    rerender();
  });
  // Every turn, so a combatant the GM reveals mid-fight counts from the next turn on.
  Hooks.on("updateCombat", recordCombatSeen);
}
