import { calculatePokemonDefenses } from "../pokemon/types.mjs";
import { STRUGGLE_MOVE_ID } from "../moves/struggle-rules.mjs";
import { clampInteger } from "../core/numbers.mjs";
import { normalizeId } from "../core/ids.mjs";
import { ABILITY_IDS, BUILDER_VERSION, MODULE_ID, localized, normalizeStringArray, normalizeType, positiveInteger, resolveModuleAsset } from "./builder-common.mjs";
import { buildFeatSystem, buildMoveDescription, buildWeaponSystem, createMoveItem, resolveMoveIcon } from "./move-item-builder.mjs";
import { createAbilityItem } from "./ability-item-builder.mjs";
import { buildAbilities, buildMovement, buildPokemonProficiencyEffect, buildSenses, buildSkills, buildTraits, calculatePokemonHp, extractDefenseMetadata, normalizeAbilityScoreBase, normalizeAbilityScoreGains, normalizeAdditionalSkillProficiencies, proficiency, validatePokemonDefenseTraits } from "./pokemon-stats-builder.mjs";
import { getDamagePartFormula, isValidFoundryFormula } from "./move-damage-builder.mjs";

const DEFAULT_POKEMON_ICON = "icons/svg/mystery-man.svg";

export function buildPokemonMedia(
  pokemon
) {

  const portrait =
    resolveModuleAsset(
      pokemon?.media?.portrait
    ) ??
    DEFAULT_POKEMON_ICON;


  const token =
    resolveModuleAsset(
      pokemon?.media?.token
    ) ??
    portrait;


  const tokenAnimated =
    resolveModuleAsset(
      pokemon?.media
        ?.tokenAnimated
    );


  const portraitShiny =
    resolveModuleAsset(
      pokemon?.media
        ?.portraitShiny
    );


  const tokenShiny =
    resolveModuleAsset(
      pokemon?.media
        ?.tokenShiny
    ) ??
    portraitShiny;


  const tokenShinyAnimated =
    resolveModuleAsset(
      pokemon?.media
        ?.tokenShinyAnimated
    );


  return {
    portrait,
    token,
    tokenAnimated,
    portraitShiny,
    tokenShiny,
    tokenShinyAnimated
  };
}

export function buildActorSource(arg1, arg2, arg3, arg4) {
  const input = normalizeBuildArguments(arg1, arg2, arg3, arg4);
  const context = createBuildContext(input);
  const source = buildPokemonActor(context);

  validateActorSource(source);

  return source;
}

export function buildMoveItem(move, pokemon, level, language = "es") {
  const context = createBuildContext({
    pokemon,
    moves: [move],
    abilities: [],
    language,
    forceLevel: level
  });

  return createMoveItem(move, context);
}

function buildMovePokemonSnapshotFromActor(
  actor,
  level
) {
  const configuredTypes =
    normalizeStringArray(
      actor.getFlag(
        MODULE_ID,
        "types"
      )
    );

  const primaryType =
    normalizeType(
      actor.getFlag(
        MODULE_ID,
        "primaryType"
      )
    ) ||
    configuredTypes[0] ||
    "normal";

  const types =
    configuredTypes.length
      ? configuredTypes
      : [
          primaryType
        ];

  const attributes =
    Object.fromEntries(
      ABILITY_IDS.map(
        abilityId => [
          abilityId,
          clampInteger(
            actor.system
              ?.abilities
              ?.[abilityId]
              ?.value,
            1,
            30,
            10
          )
        ]
      )
    );

  return {
    id:
      normalizeId(
        actor.getFlag(
          MODULE_ID,
          "sourceId"
        )
      ) ||
      String(
        actor.id
      ),

    minimumLevel:
      level,

    types,
    primaryType,

    abilities: [],

    combat: {
      attributes
    }
  };
}

/**
 * Construye una instancia de Move para un Actor Pokémon ya existente.
 *
 * El compendio conserva Moves como templates independientes del receptor.
 * Esta función adapta únicamente el estado necesario del Actor al contrato
 * canónico que ya consume buildMoveItem().
 */
export function buildMoveItemForActor(
  move,
  actor,
  language = "es"
) {
  if (
    !move?.id
  ) {
    throw new Error(
      "buildMoveItemForActor requiere un Move normalizado válido."
    );
  }

  if (
    actor?.documentName !==
      "Actor" ||
    actor.getFlag(
      MODULE_ID,
      "kind"
    ) !== "pokemon"
  ) {
    throw new Error(
      "buildMoveItemForActor requiere un Actor Pokémon Poke5e."
    );
  }

  const level =
    clampInteger(
      actor.getFlag(
        MODULE_ID,
        "level"
      ),
      1,
      20,
      1
    );

  const pokemon =
    buildMovePokemonSnapshotFromActor(
      actor,
      level
    );

  return buildMoveItem(
    move,
    pokemon,
    level,
    language
  );
}

export function buildMoveCatalogItem(
  move,
  language = "es"
) {
  if (!move?.id) {
    throw new Error(
      "buildMoveCatalogItem requiere un Move normalizado válido."
    );
  }

  const normalizedLanguage =
    language === "en"
      ? "en"
      : "es";

  const name =
    localized(
      move.name,
      normalizedLanguage,
      move.id
    );

  const description =
    buildMoveDescription(
      move,
      normalizedLanguage
    );

  const itemType =
    move.attack
      ? "weapon"
      : "feat";

  return {
    name,
    type: itemType,

    img:
      resolveMoveIcon(
        move.type
      ),

    system:
      itemType === "weapon"
        ? buildWeaponSystem(
            move,
            name,
            description,
            {}
          )
        : buildFeatSystem(
            move,
            name,
            description,
            {}
          ),

    effects: [],

    flags: {
      [MODULE_ID]: {
        kind:
          "move-template",

        sourceId:
          move.id,

        moveType:
          normalizeType(
            move.type
          ),

        pp:
          positiveInteger(
            move.pp,
            0
          ),

        beta:
          Boolean(
            move.beta
          ),

        deprecated:
          Boolean(
            move.deprecated
          ),

        /*
         * El template conserva la definición
         * canónica para poder reconstruirse
         * según el Pokémon receptor.
         */
        moveDefinition:
          foundry.utils.deepClone(
            move
          ),

        builderVersion:
          BUILDER_VERSION
      }
    }
  };
}

export function buildAbilityItem(
  ability,
  language = "es",
  {
    hiddenAbility = false
  } = {}
) {
  if (!ability?.id) {
    throw new Error(
      "buildAbilityItem requiere una Ability normalizada válida."
    );
  }

  return createAbilityItem(
    ability,
    language === "en"
      ? "en"
      : "es",
    {
      hiddenAbility
    }
  );
}

export function buildAbilityCatalogItem(
  ability,
  language = "es"
) {
  const source =
    buildAbilityItem(
      ability,
      language
    );

  source.flags[
    MODULE_ID
  ].kind =
    "ability-template";

  return source;
}

function normalizeBuildArguments(
  arg1,
  arg2,
  arg3,
  arg4
) {

  if (
    isPlainBuildObject(
      arg1
    )
  ) {

    return {
      pokemon:
        arg1.pokemon,

      moves:
        arg1.moves ??
        arg1.movesById ??
        arg1.moveIndex ??
        arg1.moveDb,

      abilities:
        arg1.abilities ??
        arg1.abilitiesById ??
        arg1.abilityIndex ??
        arg1.abilityDb,

      language:
        arg1.language ??
        "es",

      forceLevel:
        arg1.level ??
        arg1.forceLevel ??
        null,

      grantedHiddenAbilities:
        arg1.grantedHiddenAbilities ??
        [],

      activeAbilityId:
        arg1.activeAbilityId ??
        null,

      abilityScoreGains:
        arg1.abilityScoreGains ??
        {},

      abilityScoreBase:
        arg1.abilityScoreBase ??
        {},

      additionalSavingThrows:
        arg1.additionalSavingThrows ??
        [],

      additionalSkillProficiencies:
        arg1.additionalSkillProficiencies ??
        {}
    };
  }


  return {
    pokemon:
      arg1,

    moves:
      arg2,

    abilities:
      arg3,

    language:
      typeof arg4 ===
        "object"
        ? arg4?.language ??
          "es"
        : arg4 ??
          "es",

    forceLevel:
      null,

    grantedHiddenAbilities:
      [],

    activeAbilityId:
      null,

    abilityScoreGains:
      {},

    abilityScoreBase:
      {},

    additionalSavingThrows:
      [],

    additionalSkillProficiencies:
      {}
  };
}

function formatPokemonActorName(
  pokemonName,
  level,
  language
) {
  const levelLabel =
    language === "es"
      ? "Nv."
      : "Lv.";

  return `${pokemonName} (${levelLabel} ${level})`;
}

function isPlainBuildObject(value) {
  return Boolean(
    value &&
    typeof value === "object" &&
    "pokemon" in value
  );
}

function createBuildContext({
  pokemon,
  moves,
  abilities,
  language,
  forceLevel = null,
  grantedHiddenAbilities = [],
  activeAbilityId = null,
  abilityScoreGains = {},
  abilityScoreBase = {},
  additionalSavingThrows = [],
  additionalSkillProficiencies = {}
}) {

  if (!pokemon?.id) {

    throw new Error(
      "buildActorSource requiere un Pokémon normalizado válido."
    );
  }


  const level =
    clampInteger(
      forceLevel ??
      pokemon.minimumLevel,
      1,
      20,
      1
    );


  const moveIndex =
    createIndex(
      moves,
      [
        "moves",
        "items"
      ]
    );


  const abilityIndex =
    createIndex(
      abilities,
      [
        "items",
        "abilities"
      ]
    );


  const types =
    normalizeStringArray(
      pokemon.types
    );


  const primaryType =
    pokemon.primaryType ??
    types[0] ??
    "normal";


  const pb =
    proficiency(
      level
    );


  const defenses =
    calculatePokemonDefenses(
      types
    ) ??
    {};


  const grantedHiddenAbilityIds =
    resolveGrantedHiddenAbilityIds(
      pokemon,
      grantedHiddenAbilities
    );


  return {
    pokemon,
    level,

    language:
      language ===
        "en"
        ? "en"
        : "es",

    moveIndex,
    abilityIndex,
    types,
    primaryType,
    pb,
    defenses,
    grantedHiddenAbilityIds,

    requestedActiveAbilityId:
      normalizeId(
        activeAbilityId
      ),

    abilityScoreGains:
      normalizeAbilityScoreGains(
        abilityScoreGains
      ),

    abilityScoreBase:
      normalizeAbilityScoreBase(
        abilityScoreBase
      ),

    additionalSavingThrows:
      normalizeStringArray(
        additionalSavingThrows
      )
        .filter(
          abilityId =>
            ABILITY_IDS.includes(
              abilityId
            )
        ),

    additionalSkillProficiencies:
      normalizeAdditionalSkillProficiencies(
        additionalSkillProficiencies
      )
  };
}

function createIndex(
  source,
  collectionKeys = []
) {
  if (source instanceof Map) {
    return source;
  }

  let collection = source;

  for (const key of collectionKeys) {
    if (
      Array.isArray(
        source?.[key]
      )
    ) {
      collection =
        source[key];

      break;
    }
  }

  if (
    Array.isArray(
      collection
    )
  ) {
    return new Map(
      collection
        .filter(Boolean)
        .map(
          entry => [
            String(entry.id),
            entry
          ]
        )
    );
  }

  if (
    collection &&
    typeof collection ===
      "object"
  ) {
    return new Map(
      Object.entries(
        collection
      ).map(
        ([key, value]) => [
          String(
            value?.id ??
            key
          ),
          value
        ]
      )
    );
  }

  return new Map();
}

function buildPokemonActor(
  context
) {
  const {
    pokemon,
    level,
    language,
    types,
    primaryType,
    pb,
    defenses,
    grantedHiddenAbilityIds
  } = context;

  const moveItems =
    getSystemMoves(
      context
    ).map(
      move =>
        createMoveItem(
          move,
          context,
          {
            importManaged: true
          }
        )
    );

  const items = [
    ...moveItems
  ];

  const localizedName =
    localized(
      pokemon.name,
      language,
      pokemon.id
    );

  const name =
    formatPokemonActorName(
      localizedName,
      level,
      language
    );

  const abilities =
    buildAbilities(
      pokemon,
      context.abilityScoreGains,
      context.abilityScoreBase,
      context.additionalSavingThrows
    );

  const media =
    buildPokemonMedia(
      pokemon
    );


  const {
    portrait,
    token
  } =
    media;

  const hpData =
    calculatePokemonHp(
      pokemon,
      level,
      abilities
    );

  const traits =
    buildTraits(
      defenses,
      pokemon.size
    );

  validatePokemonDefenseTraits(
    pokemon,
    defenses,
    traits
  );

  return {
    name,
    type: "npc",
    img: portrait,

    prototypeToken: {
      name,

      /*
      * Un Pokémon importado sin Trainer es una
      * plantilla de encuentro. Cada Token colocado
      * en una Scene mantiene su propio Actor sintético.
      *
      * Trainer/Party enlaza el Prototype Token cuando
      * el Pokémon pasa a pertenecer a un Trainer.
      */
      actorLink: false,

      displayName:
        CONST.TOKEN_DISPLAY_MODES.ALWAYS,

      displayBars:
        CONST.TOKEN_DISPLAY_MODES.ALWAYS,

      texture: {
        src: token
      },

      bar1: {
        attribute:
          "attributes.hp"
      },

      vision: true
    },

    system: {
      abilities,

      attributes: {
        ac: {
          calc: "natural",
          flat:
            positiveInteger(
              pokemon.combat?.ac,
              10
            )
        },

        hp: {
          value: hpData.max,
          max: hpData.max,
          temp: 0,
          formula: hpData.formula
        },

        movement:
          buildMovement(
            pokemon.combat
              ?.speed
          ),

        senses:
          buildSenses(
            pokemon.combat
              ?.senses
          )
      },

      details: {
        /*
        * SR Pokémon NO es Challenge Rating.
        *
        * El nivel Pokémon se mantiene en
        * flags.poke5e-local.level.
        */
        cr: 0,

        type: {
          value: "custom",
          subtype: "",
          swarm: "",
          custom: "Pokémon"
        }
      },

      skills:
        buildSkills(
          pokemon.combat
            ?.skills,
          context
            .additionalSkillProficiencies
        ),

      traits,

      source: {
        custom: "Poke5e"
      }
    },

    items,

    effects: [
      buildPokemonProficiencyEffect(level)
    ],

    flags: {
      [MODULE_ID]: {
        kind: "pokemon",
        sourceId:
          pokemon.id,

        dexNumber:
          pokemon.dexNumber ??
          null,

        level,

        proficiencyBonus: pb,

        importKey: `${pokemon.id}@${level}`,

        sr:
          pokemon.sr ??
          null,

        genderRatio:
          pokemon.biology
            ?.genderRatio ??
          null,

        types,
        primaryType,
        proficiency: pb,

        media:
          foundry.utils.deepClone(
            media
          ),

        defenses:
          extractDefenseMetadata(
            defenses
          ),

        abilities:
          normalizeAbilityRefs(
            pokemon.abilities
          ),

        hiddenAbilities:
          normalizeAbilityRefs(
            pokemon.abilities
          ).filter(
            entry =>
              entry.hidden
          ),

        grantedHiddenAbilities:
          [
            ...grantedHiddenAbilityIds
          ],

        activeAbilityId:
          null,

        builderVersion:
          BUILDER_VERSION
      }
    }
  };
}

function getSystemMoves(
  context
) {
  const {
    pokemon,
    moveIndex
  } = context;

  const struggle =
    moveIndex.get(
      STRUGGLE_MOVE_ID
    );

  if (!struggle) {
    console.warn(
      `[${MODULE_ID}] ${pokemon.id}: ` +
      "Struggle no está disponible en la base de Moves."
    );

    return [];
  }

  return [
    struggle
  ];
}

function normalizeAbilityRefs(
  abilities
) {
  if (
    !Array.isArray(
      abilities
    )
  ) {
    return [];
  }

  return abilities
    .map(
      entry =>
        typeof entry ===
        "string"
          ? {
              id: entry,
              hidden: false
            }
          : {
              id: String(
                entry?.id ??
                ""
              ),
              hidden:
                Boolean(
                  entry?.hidden
                )
            }
    )
    .filter(
      entry =>
        entry.id
    );
}

function resolveGrantedHiddenAbilityIds(
  pokemon,
  grantedHiddenAbilities
) {
  const hiddenAbilityIds =
    new Set(
      normalizeAbilityRefs(
        pokemon.abilities
      )
        .filter(
          reference =>
            reference.hidden
        )
        .map(
          reference =>
            reference.id
        )
    );

  let requested = [];
  if (grantedHiddenAbilities instanceof Set) {
    requested = [...grantedHiddenAbilities];
  } else if (Array.isArray(grantedHiddenAbilities)) {
    requested = grantedHiddenAbilities;
  }

  return new Set(
    requested
      .map(
        id =>
          String(
            id ?? ""
          ).trim()
      )
      .filter(
        id =>
          id &&
          hiddenAbilityIds.has(
            id
          )
      )
  );
}

function validateActorSource(
  source
) {
  const problems = [];

  for (
    const item
    of source.items ??
      []
  ) {
    const activities =
      Object.values(
        item.system
          ?.activities ??
        {}
      );

    for (
      const activity
      of activities
    ) {
      const parts =
        activity
          ?.damage
          ?.parts ??
        [];

      for (const part of parts) {
        const formula =
          getDamagePartFormula(
            part
          );

        if (
          formula &&
          !isValidFoundryFormula(
            formula
          )
        ) {
          problems.push({
            item:
              item.name,

            activity:
              activity.name ??
              activity._id,

            formula
          });
        }
      }
    }
  }

  if (
    problems.length
  ) {
    console.error(
      `[${MODULE_ID}] El builder intentó producir fórmulas inválidas.`,
      problems
    );

    throw new Error(
      "Builder inválido: " +
      `${problems.length} fórmula(s) de daño ` +
      "no compatibles con Foundry."
    );
  }
}
