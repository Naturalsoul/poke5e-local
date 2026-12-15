import { clampInteger } from "../core/numbers.mjs";
import { ABILITY_IDS, MODULE_ID, abilityScoreModifier, isPokemonDamageType, nonNegativeNumber, normalizeStringArray, normalizeType, unique } from "./builder-common.mjs";

const SIZE_MAP = {
  tiny: "tiny",
  small: "sm",
  medium: "med",
  large: "lg",
  huge: "huge",
  gargantuan: "grg"
};

const MOVEMENT_MAP = {
  walk: "walk",
  walking: "walk",
  land: "walk",
  fly: "fly",
  flying: "fly",
  swim: "swim",
  swimming: "swim",
  climb: "climb",
  climbing: "climb",
  burrow: "burrow",
  burrowing: "burrow",
  // dnd5e models hover as a fly speed plus the hover toggle.
  hover: "fly"
};

const SKILL_MAP = {
  acrobatics: "acr",
  acr: "acr",
  "animal-handling": "ani",
  "animal handling": "ani",
  ani: "ani",
  arcana: "arc",
  arc: "arc",
  athletics: "ath",
  ath: "ath",
  deception: "dec",
  dec: "dec",
  history: "his",
  his: "his",
  insight: "ins",
  ins: "ins",
  intimidation: "itm",
  itm: "itm",
  investigation: "inv",
  inv: "inv",
  medicine: "med",
  med: "med",
  nature: "nat",
  nat: "nat",
  perception: "prc",
  prc: "prc",
  performance: "prf",
  prf: "prf",
  persuasion: "per",
  per: "per",
  religion: "rel",
  rel: "rel",
  "sleight-of-hand": "slt",
  "sleight of hand": "slt",
  slt: "slt",
  stealth: "ste",
  ste: "ste",
  survival: "sur",
  sur: "sur"
};

function getPokemonMinimumLevel(pokemon) {
  const value = Number(
    pokemon?.minimumLevel ??
    pokemon?.minLevel ??
    1
  );

  return Math.clamp(
    Number.isFinite(value) ? Math.trunc(value) : 1,
    1,
    20
  );
}

function getPokemonBaseHp(pokemon) {
  const value = Number(
    pokemon?.combat?.hp ??
    pokemon?.hp ??
    1
  );

  return Math.max(
    1,
    Number.isFinite(value)
      ? Math.trunc(value)
      : 1
  );
}

function getPokemonHitDie(
  pokemon
) {
  const value =
    String(
      pokemon
        ?.combat
        ?.hitDie ??
      pokemon
        ?.combat
        ?.hitDice ??
      pokemon
        ?.hitDie ??
      pokemon
        ?.hitDice ??
      "d6"
    )
      .trim()
      .toLowerCase();


  return /^d(4|6|8|10|12|20)$/.test(
    value
  )
    ? value
    : "d6";
}

function getHitDieAverage(hitDie) {
  const match = String(hitDie).match(/^d(\d+)$/i);
  const sides = Number(match?.[1] ?? 6);

  /*
   * Promedio fijo de D&D:
   *
   * d6  -> 4
   * d8  -> 5
   * d10 -> 6
   * d12 -> 7
   */
  return Math.floor(sides / 2) + 1;
}

export function calculatePokemonHp(
  pokemon,
  level,
  abilities
) {
  const minimumLevel =
    getPokemonMinimumLevel(
      pokemon
    );

  const targetLevel =
    clampInteger(
      level,
      minimumLevel,
      20,
      minimumLevel
    );

  const baseHp =
    getPokemonBaseHp(
      pokemon
    );

  const hitDie =
    getPokemonHitDie(
      pokemon
    );

  const dieAverage =
    getHitDieAverage(
      hitDie
    );

  const conScore =
    Number(
      abilities?.con?.value ??
      10
    );

  const conModifier =
    abilityScoreModifier(
      conScore
    );

  /*
   * Para imports deterministas usamos el
   * promedio fijo del dado en lugar de
   * volver a tirar HP cada vez que se
   * reimporta el mismo Pokémon.
   */
  const hpPerExtraLevel =
    Math.max(
      1,
      dieAverage +
      conModifier
    );

  const extraLevels =
    Math.max(
      0,
      targetLevel -
      minimumLevel
    );

  return {
    max:
      baseHp +
      (
        extraLevels *
        hpPerExtraLevel
      ),

    /*
     * D&D5e utiliza esta fórmula también
     * para identificar cantidad y tipo
     * de Hit Dice del NPC.
     */
    formula:
      `${targetLevel}${hitDie}`,

    baseHp,
    minimumLevel,
    targetLevel,
    hitDie,
    dieAverage,
    conModifier,
    hpPerExtraLevel,
    extraLevels
  };
}

export function proficiency(level) {
  const normalizedLevel = Math.clamp(
    Math.trunc(Number(level) || 1),
    1,
    20
  );

  return Math.min(
    6,
    2 + Math.floor(
      (normalizedLevel - 1) / 4
    )
  );
}

export function buildPokemonProficiencyEffect(level) {
  const pb = proficiency(level);

  return {
    name: "Pokémon Proficiency",
    img: "icons/svg/upgrade.svg",
    disabled: false,
    transfer: false,

    changes: [
      {
        key: "system.attributes.prof",
        mode: CONST.ACTIVE_EFFECT_MODES.OVERRIDE,
        value: String(pb),
        priority: 20
      }
    ],

    flags: {
      [MODULE_ID]: {
        managed: true,
        kind: "pokemon-proficiency",
        level,
        proficiencyBonus: pb
      }
    }
  };
}

export function validatePokemonDefenseTraits(
  pokemon,
  defenses,
  traits
) {
  const multipliers =
    extractDefenseMultipliers(
      defenses
    );

  if (!Object.keys(multipliers).length) {
    console.warn(
      `[${MODULE_ID}] ${pokemon.id}: ` +
      "calculatePokemonDefenses() no entregó multiplicadores reconocibles.",
      defenses
    );

    return;
  }

  const expectedSpecial =
    Object.values(
      multipliers
    ).some(
      multiplier =>
        Number(multiplier) !== 1
    );

  const actualSpecial =
    (
      traits.di.value.length +
      traits.dr.value.length +
      traits.dv.value.length
    ) > 0;

  if (
    expectedSpecial &&
    !actualSpecial
  ) {
    console.error(
      `[${MODULE_ID}] ${pokemon.id}: ` +
      "existen multiplicadores Pokémon especiales, " +
      "pero no se generaron traits D&D5e.",
      {
        multipliers,
        traits
      }
    );
  }
}

export function normalizeAbilityScoreGains(
  value
) {

  const source =
    value &&
    typeof value ===
      "object"
      ? value
      : {};


  return Object.fromEntries(
    ABILITY_IDS.map(
      abilityId => {

        const numeric =
          Number(
            source[
              abilityId
            ]
          );


        return [
          abilityId,

          Number.isFinite(
            numeric
          )
            ? Math.max(
                0,
                Math.trunc(
                  numeric
                )
              )
            : 0
        ];
      }
    )
  );
}

export function normalizeAbilityScoreBase(
  value
) {

  const source =
    value &&
    typeof value ===
      "object" &&
    !Array.isArray(
      value
    )
      ? value
      : {};


  const result =
    {};


  for (
    const abilityId
    of ABILITY_IDS
  ) {

    const numeric =
      Number(
        source[
          abilityId
        ]
      );


    if (
      !Number.isFinite(
        numeric
      )
    ) {

      continue;
    }


    result[
      abilityId
    ] =
      Math.clamp(
        Math.trunc(
          numeric
        ),
        1,
        30
      );
  }


  return result;
}

export function normalizeAdditionalSkillProficiencies(
  value
) {

  if (
    !value ||
    typeof value !==
      "object" ||
    Array.isArray(
      value
    )
  ) {

    return {};
  }


  const result =
    {};


  for (
    const [
      rawId,
      rawEntry
    ]
    of Object.entries(
      value
    )
  ) {

    const skillId =
      normalizeSkillId(
        rawId
      );


    if (!skillId) {

      continue;
    }


    const entry =
      rawEntry &&
      typeof rawEntry ===
        "object"
        ? rawEntry
        : {};


    result[
      skillId
    ] = {

      value:
        clampInteger(
          entry.value ??
          entry.proficient,
          0,
          2,
          1
        ),

      ability:
        String(
          entry.ability ??
          ""
        )
    };
  }


  return result;
}

export function buildAbilities(
  pokemon,
  abilityScoreGains = {},
  abilityScoreBase = {},
  additionalSavingThrows = []
) {

  const speciesScores =
    pokemon.combat
      ?.attributes ??
    {};


  const proficientSaves =
    new Set([
      ...normalizeStringArray(
        pokemon.combat
          ?.savingThrows
      ),

      ...normalizeStringArray(
        additionalSavingThrows
      )
    ]);


  return Object.fromEntries(
    ABILITY_IDS.map(
      id => {

        const hasIndividualBase =
          Object.prototype
            .hasOwnProperty
            .call(
              abilityScoreBase,
              id
            );


        const baseScore =
          clampInteger(
            hasIndividualBase
              ? abilityScoreBase[
                  id
                ]
              : speciesScores[
                  id
                ],
            1,
            30,
            10
          );


        const bonus =
          Math.max(
            0,
            Math.trunc(
              Number(
                abilityScoreGains[
                  id
                ] ??
                0
              )
            )
          );


        return [
          id,

          {
            value:
              Math.min(
                30,
                baseScore +
                bonus
              ),

            proficient:
              proficientSaves.has(
                id
              )
                ? 1
                : 0,

            bonuses: {
              check:
                "",

              save:
                ""
            }
          }
        ];
      }
    )
  );
}

export function buildSkills(
  rawSkills,
  additionalSkills = {}
) {

  const skills =
    {};


  for (
    const entry
    of Array.isArray(
      rawSkills
    )
      ? rawSkills
      : []
  ) {

    const rawId =
      typeof entry ===
        "string"
        ? entry
        : entry?.id ??
          entry?.name;


    const skillId =
      normalizeSkillId(
        rawId
      );


    if (!skillId) {

      continue;
    }


    skills[
      skillId
    ] = {

      value:
        clampInteger(
          typeof entry ===
            "object"
            ? entry.value ??
              entry.proficient
            : 1,
          0,
          2,
          1
        ),

      ability:
        typeof entry ===
          "object"
          ? entry.ability ??
            ""
          : "",

      bonuses: {
        check:
          "",

        passive:
          ""
      }
    };
  }


  for (
    const [
      skillId,
      entry
    ]
    of Object.entries(
      additionalSkills
    )
  ) {

    const normalizedSkillId =
      normalizeSkillId(
        skillId
      );


    if (!normalizedSkillId) {

      continue;
    }


    const retainedValue =
      clampInteger(
        entry?.value ??
        entry?.proficient,
        0,
        2,
        1
      );


    const current =
      skills[
        normalizedSkillId
      ];


    if (!current) {

      skills[
        normalizedSkillId
      ] = {

        value:
          retainedValue,

        ability:
          String(
            entry?.ability ??
            ""
          ),

        bonuses: {
          check:
            "",

          passive:
            ""
        }
      };


      continue;
    }


    current.value =
      Math.max(
        current.value,
        retainedValue
      );


    if (
      !current.ability
    ) {

      current.ability =
        String(
          entry?.ability ??
          ""
        );
    }
  }


  return skills;
}

function normalizeSkillId(
  value
) {
  const key =
    String(
      value ?? ""
    )
      .trim()
      .toLowerCase()
      .replace(
        /_/g,
        "-"
      );

  return (
    SKILL_MAP[key] ??
    null
  );
}

export function buildMovement(
  rawSpeed
) {
  const movement = {
    walk: 0,
    burrow: 0,
    climb: 0,
    fly: 0,
    swim: 0,
    units: "ft",
    hover: false
  };

  for (
    const entry
    of Array.isArray(rawSpeed)
      ? rawSpeed
      : []
  ) {
    const key =
      MOVEMENT_MAP[
        String(
          entry?.type ??
          ""
        )
          .trim()
          .toLowerCase()
      ];

    if (!key) {
      continue;
    }

    movement[key] =
      Math.max(
        movement[key],

        nonNegativeNumber(
          entry?.value,
          0
        )
      );
    if (key === "fly" && String(entry?.type).trim().toLowerCase() === "hover") {
      movement.hover = true;
    }
  }

  return movement;
}

// Builders before 0.18.23 dropped "hover" speeds (Gastly, Magnemite...): the update that adds fly + hover back.
// Only movement with no fly speed at all is touched, so hand-edited speeds stay.
export function missingHoverMovementUpdate(current = {}, rawSpeed = []) {
  const expected = buildMovement(rawSpeed);
  if (!expected.hover || current?.hover || Number(current?.fly) > 0) {return null;}
  return { "system.attributes.movement.fly": expected.fly, "system.attributes.movement.hover": true };
}

export function buildSenses(
  rawSenses
) {
  const senses = {
    darkvision: 0,
    blindsight: 0,
    tremorsense: 0,
    truesight: 0,
    units: "ft",
    special: ""
  };

  const special = [];

  for (
    const entry
    of Array.isArray(rawSenses)
      ? rawSenses
      : []
  ) {
    const raw =
      typeof entry ===
      "string"
        ? entry
        : entry?.name ??
          entry?.type ??
          "";

    const value =
      typeof entry ===
      "object"
        ? entry?.value
        : null;

    const text =
      String(raw).trim();

    const match =
      text.match(
        /(darkvision|blindsight|tremorsense|truesight)\s*(\d+)?/i
      );

    if (!match) {
      if (text) {
        special.push(text);
      }

      continue;
    }

    const key =
      match[1]
        .toLowerCase();

    const distance =
      nonNegativeNumber(
        value ??
        match[2],
        0
      );

    senses[key] =
      Math.max(
        senses[key],
        distance
      );
  }

  senses.special =
    special.join("; ");

  return senses;
}

export function buildTraits(defenses, size) {
  const categorized = categorizeDefenses(defenses);

  return {
    size: normalizeSize(size),

    di: {
      value: categorized.immunities,
      custom: ""
    },

    dr: {
      value: categorized.resistances,
      custom: ""
    },

    dv: {
      value: categorized.vulnerabilities,
      custom: ""
    },

    ci: {
      value: [],
      custom: ""
    }
  };
}

function categorizeDefenses(defenses) {
  const explicitImmunities = extractExplicitDefenseList(
    defenses,
    ["immunities", "immune", "di"]
  );

  const explicitResistances = extractExplicitDefenseList(
    defenses,
    ["resistances", "resistant", "dr"]
  );

  const explicitVulnerabilities = extractExplicitDefenseList(
    defenses,
    ["vulnerabilities", "vulnerable", "dv"]
  );

  const multipliers = extractDefenseMultipliers(defenses);

  const immunities = new Set(explicitImmunities);
  const resistances = new Set(explicitResistances);
  const vulnerabilities = new Set(explicitVulnerabilities);

  for (const [type, multiplier] of Object.entries(multipliers)) {
    const normalizedType = normalizeType(type);
    const value = Number(multiplier);

    if (
      !normalizedType ||
      !Number.isFinite(value)
    ) {
      continue;
    }

    /*
     * Reiniciamos cualquier clasificación previa
     * para que el multiplicador sea la autoridad.
     */
    immunities.delete(normalizedType);
    resistances.delete(normalizedType);
    vulnerabilities.delete(normalizedType);

    if (value <= 0) {
      immunities.add(normalizedType);
      continue;
    }

    if (value < 1) {
      resistances.add(normalizedType);
      continue;
    }

    if (value > 1) {
      vulnerabilities.add(normalizedType);
    }
  }

  return {
    immunities: [...immunities],
    resistances: [...resistances],
    vulnerabilities: [...vulnerabilities]
  };
}

function extractExplicitDefenseList(defenses, keys) {
  for (const key of keys) {
    const candidates = [
      defenses?.[key],
      defenses?.traits?.[key],
      defenses?.dnd?.[key]
    ];

    for (const value of candidates) {
      if (Array.isArray(value)) {
        return unique(
          value
            .map(normalizeType)
            .filter(Boolean)
        );
      }

      if (value instanceof Set) {
        return unique(
          [...value]
            .map(normalizeType)
            .filter(Boolean)
        );
      }

      if (Array.isArray(value?.value)) {
        return unique(
          value.value
            .map(normalizeType)
            .filter(Boolean)
        );
      }

      if (value?.value instanceof Set) {
        return unique(
          [...value.value]
            .map(normalizeType)
            .filter(Boolean)
        );
      }
    }
  }

  return [];
}

function extractDefenseMultipliers(defenses) {
  if (!defenses) {
    return {};
  }

  const candidates = [
    defenses.multipliers,
    defenses.rawMultipliers,
    defenses.typeMultipliers,
    defenses.raw,
    defenses.chart
  ];

  for (const candidate of candidates) {
    const normalized = normalizeMultiplierCollection(candidate);

    if (Object.keys(normalized).length) {
      return normalized;
    }
  }

  /*
   * Compatibilidad por si calculatePokemonDefenses()
   * devuelve directamente:
   *
   * {
   *   fire: 0.5,
   *   water: 2,
   *   ...
   * }
   */
  return normalizeMultiplierCollection(defenses);
}

function normalizeMultiplierCollection(value) {
  if (!value) {
    return {};
  }

  if (value instanceof Map) {
    return Object.fromEntries(
      [...value.entries()]
        .filter(
          ([type, multiplier]) =>
            isPokemonDamageType(type) &&
            Number.isFinite(Number(multiplier))
        )
        .map(
          ([type, multiplier]) => [
            normalizeType(type),
            Number(multiplier)
          ]
        )
    );
  }

  if (
    typeof value !== "object" ||
    Array.isArray(value)
  ) {
    return {};
  }

  return Object.fromEntries(
    Object.entries(value)
      .filter(
        ([type, multiplier]) =>
          isPokemonDamageType(type) &&
          Number.isFinite(Number(multiplier))
      )
      .map(
        ([type, multiplier]) => [
          normalizeType(type),
          Number(multiplier)
        ]
      )
  );
}

export function extractDefenseMetadata(defenses) {
  return extractDefenseMultipliers(defenses);
}

function normalizeSize(
  value
) {
  const key =
    String(
      value ??
      "medium"
    )
      .trim()
      .toLowerCase();

  return (
    SIZE_MAP[key] ??
    "med"
  );
}
