import { getPokemonTrainerUuid } from "../trainer/trainer-party-service.mjs";

export const MODULE_ID =
  "poke5e-local";

export const DEFAULT_IMAGE =
  "icons/svg/mystery-man.svg";

export const ABILITY_IDS = [
  "str",
  "dex",
  "con",
  "int",
  "wis",
  "cha"
];

export const SKILL_DEFINITIONS = {

  acr: {
    ability: "dex",
    es: "Acrobacias",
    en: "Acrobatics"
  },

  ani: {
    ability: "wis",
    es: "Trato con Animales",
    en: "Animal Handling"
  },

  arc: {
    ability: "int",
    es: "Arcano",
    en: "Arcana"
  },

  ath: {
    ability: "str",
    es: "Atletismo",
    en: "Athletics"
  },

  dec: {
    ability: "cha",
    es: "Engaño",
    en: "Deception"
  },

  his: {
    ability: "int",
    es: "Historia",
    en: "History"
  },

  ins: {
    ability: "wis",
    es: "Perspicacia",
    en: "Insight"
  },

  itm: {
    ability: "cha",
    es: "Intimidación",
    en: "Intimidation"
  },

  inv: {
    ability: "int",
    es: "Investigación",
    en: "Investigation"
  },

  med: {
    ability: "wis",
    es: "Medicina",
    en: "Medicine"
  },

  nat: {
    ability: "int",
    es: "Naturaleza",
    en: "Nature"
  },

  prc: {
    ability: "wis",
    es: "Percepción",
    en: "Perception"
  },

  prf: {
    ability: "cha",
    es: "Interpretación",
    en: "Performance"
  },

  per: {
    ability: "cha",
    es: "Persuasión",
    en: "Persuasion"
  },

  rel: {
    ability: "int",
    es: "Religión",
    en: "Religion"
  },

  slt: {
    ability: "dex",
    es: "Juego de Manos",
    en: "Sleight of Hand"
  },

  ste: {
    ability: "dex",
    es: "Sigilo",
    en: "Stealth"
  },

  sur: {
    ability: "wis",
    es: "Supervivencia",
    en: "Survival"
  }
};

const MOVEMENT_TYPES = [
  {
    id:
      "walk",

    icon:
      "fa-solid fa-person-walking"
  },

  {
    id:
      "fly",

    icon:
      "fa-solid fa-feather"
  },

  {
    id:
      "swim",

    icon:
      "fa-solid fa-water"
  },

  {
    id:
      "climb",

    icon:
      "fa-solid fa-mountain"
  },

  {
    id:
      "burrow",

    icon:
      "fa-solid fa-circle-down"
  }
];

const TYPE_LABELS = {
  es: {
    normal: "Normal",
    fire: "Fuego",
    water: "Agua",
    electric: "Eléctrico",
    grass: "Planta",
    ice: "Hielo",
    fighting: "Lucha",
    poison: "Veneno",
    ground: "Tierra",
    flying: "Volador",
    psychic: "Psíquico",
    bug: "Bicho",
    rock: "Roca",
    ghost: "Fantasma",
    dragon: "Dragón",
    dark: "Siniestro",
    steel: "Acero",
    fairy: "Hada",
    typeless: "Sin tipo"
  },

  en: {
    normal: "Normal",
    fire: "Fire",
    water: "Water",
    electric: "Electric",
    grass: "Grass",
    ice: "Ice",
    fighting: "Fighting",
    poison: "Poison",
    ground: "Ground",
    flying: "Flying",
    psychic: "Psychic",
    bug: "Bug",
    rock: "Rock",
    ghost: "Ghost",
    dragon: "Dragon",
    dark: "Dark",
    steel: "Steel",
    fairy: "Fairy",
    typeless: "Typeless"
  }
};

export const SIZE_LABELS = {
  es: {
    tiny: "Diminuto",
    sm: "Pequeño",
    med: "Mediano",
    lg: "Grande",
    huge: "Enorme",
    grg: "Gargantuesco"
  },

  en: {
    tiny: "Tiny",
    sm: "Small",
    med: "Medium",
    lg: "Large",
    huge: "Huge",
    grg: "Gargantuan"
  }
};

export const LABELS = {
  es: {
    data:
      "Datos Pokémon",

    level:
      "Nv.",

    hp:
      "PS",

    stats:
      "Estadísticas",

    battle:
      "Combate",

    speed:
      "Velocidad",

    size:
      "Tamaño",

    trainer:
      "Trainer",

    noTrainer:
      "Sin Trainer",

    ability:
      "Ability activa",

    noAbility:
      "Sin Ability activa",

    matchups:
      "Afinidades de tipo",

    storingPower:
      "Type Master — Storing Power",

    resistances:
      "Resiste",

    weaknesses:
      "Débil a",

    immunities:
      "Inmune",

    none:
      "Ninguna",

    moves:
      "Moves",

    defaultMove:
      "Move predeterminado",

    attack:
      "Ataque",

    melee:
      "Cuerpo a cuerpo",

    ranged:
      "A distancia",

    use:
      "Usar",

    damage:
      "Daño",

    noActivity:
      "Sin actividad utilizable",

    save:
      "Salvación",

    utility:
      "Estado",

    range:
      "Rango",

    movement:
      "Movimiento",

    walk:
      "Tierra",

    fly:
      "Vuelo",

    swim:
      "Nado",

    climb:
      "Escalada",

    burrow:
      "Excavación",

    hover:
      "Hover",

    details:
      "Ver detalles",

    hpDecrease:
      "Reducir PS",

    hpIncrease:
      "Recuperar PS",

    editHp:
      "PS actuales o ajuste (+5 / -5)",

    openTrainer:
      "Abrir Trainer",

    technicalDetails:
      "Detalles",

    evolvePokemon:
      "Evolucionar",

    technicalData:
      "Datos técnicos",

    actorId:
      "Actor ID",

    actorUuid:
      "UUID",

    actorType:
      "Tipo de Actor",

    sourceId:
      "Source ID",

    primaryTypeId:
      "Tipo primario",

    activeAbilityId:
      "Ability activa",

    trainerUuid:
      "Trainer UUID",

    sheetClass:
      "Sheet Class",

    moveSlots:
      "Moves conocidos",

    checkShort:
      "Check",

    saveShort:
      "Save",

    abilityCheck:
      "Prueba de característica",

    editAbilityScore:
      "Editar valor permanente de característica",

    effectiveAbilityScore:
      "Valor efectivo",

    savingThrow:
      "Tirada de salvación",

    saveProficient:
      "Competente en salvaciones",

    skills:
      "Skills",

    rollSkill:
      "Tirar Skill",

    skillProficient:
      "Competente",

    skillExpertise:
      "Expertise",

    initiative:
      "Iniciativa",

    rollInitiative:
      "Tirar iniciativa",

    deleteMove:
      "Eliminar Move",

    movePowerAbilities:
      "Características disponibles para este Move",

    editMovePp:
      "Editar PP actuales",

    deleteAbility:
      "Eliminar Ability",

    experience:
      "Experiencia",

    experienceTotal:
      "XP total",

    experienceRemaining:
      "Faltan",

    atLevelCap:
      level =>
        `Al nivel de su Entrenador (Nv. ${level}): no sube más hasta que su Entrenador suba de nivel`,

    readyToLevel:
      "Listo para subir de nivel",

    maxLevel:
      "Nivel máximo",

    editExperience:
      "XP total o ajuste (+150 / -150)",

    heldItem:
      "Objeto",

    noHeldItem:
      "Sin objeto",

    removeHeldItem:
      "Quitar objeto",

    transferHeldItem:
      "Dar al Trainer",

    nature:
      "Naturaleza",

    noNature:
      "Sin Nature",

    natureNeutral:
      "Sin cambios",

    editNature:
      "Cambiar Nature del Pokémon",

    shiny:
      "Shiny",

    normalAppearance:
      "Normal",

    unresolvedShiny:
      "Sin resolver",

    editShiny:
      "Cambiar estado Shiny del Pokémon",

    editNickname:
      "Cambiar nombre o mote del Pokémon",

    statuses:
      "Estados",

    noStatuses:
      "Sin estados",

    addStatus:
      "Agregar estado",

    removeStatus:
      "Quitar estado",

    volatileStatus:
      "Volátil",

    nonVolatileStatus:
      "No volátil",

    activeStatus:
      "Estado activo",

    primaryType:
      "Tipo primario",

    secondaryType:
      "Tipo secundario",

    noSecondaryType:
      "Sin segundo tipo",

    editTypes:
      "Cambiar tipos del Pokémon",

    genderUnresolved:
      "Género sin resolver",

    editGender:
      "Cambiar género del Pokémon",
    
    concentration:
      "Concentración",

    concentrationMaintaining:
      "Manteniendo",

    endConcentration:
      "Finalizar concentración",
  },

  en: {
    data:
      "Pokémon Data",

    level:
      "Lv.",

    hp:
      "HP",

    stats:
      "Stats",

    battle:
      "Battle",

    speed:
      "Speed",

    size:
      "Size",

    trainer:
      "Trainer",

    noTrainer:
      "No Trainer",

    ability:
      "Active Ability",

    noAbility:
      "No active Ability",

    matchups:
      "Type Matchups",

    storingPower:
      "Type Master — Storing Power",

    resistances:
      "Resists",

    weaknesses:
      "Weak To",

    immunities:
      "Immune",

    none:
      "None",

    moves:
      "Moves",

    defaultMove:
      "Default Move",

    attack:
      "Attack",

    melee:
      "Melee",

    ranged:
      "Ranged",

    use:
      "Use",

    damage:
      "Damage",

    noActivity:
      "No usable activity",

    save:
      "Save",

    utility:
      "Status",

    range:
      "Range",

    movement:
      "Movement",

    walk:
      "Walk",

    fly:
      "Fly",

    swim:
      "Swim",

    climb:
      "Climb",

    burrow:
      "Burrow",

    hover:
      "Hover",

    details:
      "View details",

    hpDecrease:
      "Decrease HP",

    hpIncrease:
      "Restore HP",

    editHp:
      "Current HP or adjustment (+5 / -5)",

    openTrainer:
      "Open Trainer",

    technicalDetails:
      "Details",

    evolvePokemon:
      "Evolve",

    technicalData:
      "Technical Data",

    actorId:
      "Actor ID",

    actorUuid:
      "UUID",

    actorType:
      "Actor Type",

    sourceId:
      "Source ID",

    primaryTypeId:
      "Primary Type",

    activeAbilityId:
      "Active Ability",

    trainerUuid:
      "Trainer UUID",

    sheetClass:
      "Sheet Class",

    moveSlots:
      "Known Moves",

    checkShort:
      "Check",

    saveShort:
      "Save",

    abilityCheck:
      "Ability Check",

    editAbilityScore:
      "Edit permanent Ability Score",

    effectiveAbilityScore:
      "Effective score",

    savingThrow:
      "Saving Throw",

    saveProficient:
      "Proficient in saving throws",

    skills:
      "Skills",

    rollSkill:
      "Roll Skill",

    skillProficient:
      "Proficient",

    skillExpertise:
      "Expertise",

    initiative:
      "Initiative",

    rollInitiative:
      "Roll initiative",

    deleteMove:
      "Delete Move",

    movePowerAbilities:
      "Ability scores available for this Move",

    editMovePp:
      "Edit current PP",

    deleteAbility:
      "Delete Ability",

    experience:
      "Experience",

    experienceTotal:
      "Total XP",

    experienceRemaining:
      "Remaining",

    atLevelCap:
      level =>
        `At its trainer's level (Lv. ${level}): no more levels until the trainer levels up`,

    readyToLevel:
      "Ready to level up",

    maxLevel:
      "Maximum level",

    editExperience:
      "Total XP or adjustment (+150 / -150)",

    heldItem:
      "Held Item",

    noHeldItem:
      "No Item",

    removeHeldItem:
      "Remove Item",

    transferHeldItem:
      "Give to Trainer",

    nature:
      "Nature",

    noNature:
      "No Nature",

    natureNeutral:
      "No changes",

    editNature:
      "Change Pokémon Nature",

    shiny:
      "Shiny",

    normalAppearance:
      "Normal",

    unresolvedShiny:
      "Unresolved",

    editShiny:
      "Change Pokémon Shiny state",

    editNickname:
      "Change Pokémon name or nickname",

    statuses:
      "Statuses",

    noStatuses:
      "No statuses",

    addStatus:
      "Add status",

    removeStatus:
      "Remove status",

    volatileStatus:
      "Volatile",

    nonVolatileStatus:
      "Non-volatile",

    activeStatus:
      "Active status",

    primaryType:
      "Primary type",

    secondaryType:
      "Secondary type",

    noSecondaryType:
      "No secondary type",

    editTypes:
      "Change Pokémon types",

    genderUnresolved:
      "Unresolved gender",

    editGender:
      "Change Pokémon gender",

    concentration:
      "Concentration",

    concentrationMaintaining:
      "Maintaining",

    endConcentration:
      "End concentration",
  }
};

export function signedNumber(
  value
) {

  const numeric =
    Number(
      value
    );


  if (
    !Number.isFinite(
      numeric
    )
  ) {

    return "—";
  }


  return numeric >= 0
    ? `+${numeric}`
    : String(numeric);
}

export function cleanPokemonName(
  name
) {

  return String(
    name ??
    ""
  ).replace(
    /\s*\((?:Lv\.|Nv\.)\s*\d+\)\s*$/i,
    ""
  );
}

export function normalizeType(
  value
) {

  return String(
    value ??
    ""
  )
    .trim()
    .toLowerCase();
}

/* ============================================================
 * POKÉMON DATA
 * ============================================================ */

export function pokemonTypes(
  pokemon
) {

  const stored =
    pokemon.getFlag(
      MODULE_ID,
      "types"
    );


  const primary =
    normalizeType(
      pokemon.getFlag(
        MODULE_ID,
        "primaryType"
      )
    );


  const types =
    Array.isArray(
      stored
    )
      ? stored
          .map(
            normalizeType
          )
          .filter(Boolean)
      : [];


  if (
    !types.length &&
    primary
  ) {

    types.push(
      primary
    );
  }


  return [
    ...new Set(
      types
    )
  ];
}

export function pokemonPrimaryType(
  pokemon
) {

  return (
    normalizeType(
      pokemon.getFlag(
        MODULE_ID,
        "primaryType"
      )
    ) ||
    pokemonTypes(
      pokemon
    )[0] ||
    "typeless"
  );
}

export function pokemonHp(
  pokemon
) {

  const hp =
    pokemon.system
      ?.attributes
      ?.hp;


  const value =
    Number(
      hp?.value ??
      0
    );


  const max =
    Number(
      hp?.max ??
      0
    );


  return {
    value:
      Number.isFinite(value)
        ? value
        : 0,

    max:
      Number.isFinite(max)
        ? max
        : 0
  };
}

export function pokemonMovement(
  pokemon,
  labels
) {

  const movement =
    pokemon.system
      ?.attributes
      ?.movement ??
    {};


  const units =
    String(
      movement.units ??
      "ft"
    );


  const entries =
    MOVEMENT_TYPES
      .map(
        definition => {

          const value =
            Number(
              movement[
                definition.id
              ] ??
              0
            );


          if (
            !Number.isFinite(value) ||
            value <= 0
          ) {

            return null;
          }


          return {
            id:
              definition.id,

            icon:
              definition.icon,

            label:
              labels[
                definition.id
              ],

            value,
            units
          };
        }
      )
      .filter(Boolean);


  return {
    entries,

    hover:
      Boolean(
        movement.hover
      ) &&
      entries.some(
        entry =>
          entry.id ===
          "fly"
      )
  };
}

export function pokemonInitiative(
  pokemon
) {

  const initiative =
    pokemon.system
      ?.attributes
      ?.init ??
    {};


  const total =
    Number(
      initiative.total
    );


  const configuredAbility =
    String(
      initiative.ability ??
      ""
    )
      .trim()
      .toLowerCase();


  const defaultAbility =
    String(
      CONFIG.DND5E
        ?.defaultAbilities
        ?.initiative ??
      "dex"
    )
      .trim()
      .toLowerCase();


  return {
    total:
      Number.isFinite(
        total
      )
        ? total
        : null,

    abilityId:
      configuredAbility ||
      defaultAbility
  };
}

export function hpPercent(
  hp
) {

  if (
    hp.max <= 0
  ) {

    return 0;
  }


  return Math.max(
    0,
    Math.min(
      100,
      (
        hp.value /
        hp.max
      ) *
      100
    )
  );
}

export function pokemonTrainer(
  pokemon
) {

  const trainerUuid =
    getPokemonTrainerUuid(
      pokemon
    );


  if (!trainerUuid) {

    return null;
  }


  return (
    game.actors.find(
      actor =>
        actor.uuid ===
        trainerUuid
    ) ??
    null
  );
}

export function pokemonActiveAbility(
  pokemon
) {

  const activeAbilityId =
    normalizeType(
      pokemon.getFlag(
        MODULE_ID,
        "activeAbilityId"
      )
    );


  if (!activeAbilityId) {

    return null;
  }


  return (
    pokemon.items.find(
      item =>
        item.getFlag(
          MODULE_ID,
          "kind"
        ) === "ability" &&
        normalizeType(
          item.getFlag(
            MODULE_ID,
            "sourceId"
          )
        ) === activeAbilityId
    ) ??
    null
  );
}

/* ============================================================
 * TEXT
 * ============================================================ */

export function htmlToText(
  value
) {

  const element =
    document.createElement(
      "div"
    );


  element.innerHTML =
    String(
      value ??
      ""
    );


  return String(
    element.textContent ??
    ""
  )
    .replace(
      /\s+/g,
      " "
    )
    .trim();
}

/* ============================================================
 * DISPLAY
 * ============================================================ */

export function formatDexNumber(
  value
) {

  const numeric =
    Number(
      value
    );


  if (
    !Number.isFinite(
      numeric
    )
  ) {

    return "#???";
  }


  return `#${String(
    Math.trunc(
      numeric
    )
  ).padStart(
    3,
    "0"
  )}`;
}

export function formatSr(
  value
) {

  const numeric =
    Number(
      value
    );


  if (
    !Number.isFinite(
      numeric
    )
  ) {

    return "—";
  }


  const fractions =
    new Map([
      [
        0.125,
        "1/8"
      ],
      [
        0.25,
        "1/4"
      ],
      [
        0.5,
        "1/2"
      ]
    ]);


  return (
    fractions.get(
      numeric
    ) ??
    String(numeric)
  );
}

export function typeLabel(
  type,
  language
) {

  const normalized =
    normalizeType(
      type
    );


  return (
    TYPE_LABELS[
      language
    ]?.[
      normalized
    ] ??
    TYPE_LABELS.en[
      normalized
    ] ??
    normalized
  );
}
