import { isStruggleMove, buildStruggleDamageFormula } from "../moves/struggle-rules.mjs";
import { MODULE_ID, abilityModifier, emptyDamagePart, normalizeAbilityId, normalizeType, unique } from "./builder-common.mjs";
import { parseRange } from "./move-target-builder.mjs";

const DYNAMIC_DAMAGE_KINDS = {
  magnitude: "magnitude",
  rollout: "rollout",
  outrage: "outrage"
};

const IMPLEMENTED_DYNAMIC_DAMAGE_KINDS =
  new Set([
    "magnitude",
    "rollout",
    "outrage"
  ]);

const DYNAMIC_DAMAGE_PLACEHOLDER_FORMULA =
  "0";

export function buildDamageActivityData(
  move,
  context,
  mechanics,
  includeDamage
) {
  return {
    damage: {
      critical: {
        allow: false,
        bonus: ""
      },

      parts:
        includeDamage
          ? buildDamageParts(
              move,
              context,
              mechanics
            )
          : []
    }
  };
}

export function buildDamageParts(
  move,
  context,
  mechanics
) {
  const formula =
    buildDamageFormula(
      move,
      context,
      mechanics
    );

  if (!formula) {
    return [];
  }

  return [
    {
      number: null,
      denomination: null,
      bonus: "",

      types:
        isStruggleMove(
          move
        )
          ? []
          : resolveDamageTypes(
              move
            ),

      custom: {
        enabled: true,
        formula
      },

      scaling: {
        mode: "",
        number: 1,
        formula: ""
      }
    }
  ];
}

function buildDamageFormula(
  move,
  context,
  mechanics
) {
  const ability =
    resolveMoveAbility(
      move,
      context.pokemon
    );

  const abilityMod =
    abilityModifier(
      context.pokemon,
      ability
    );

  if (
    isStruggleMove(
      move
    )
  ) {
    return buildStruggleDamageFormula(
      abilityMod
    );
  }

  const dice =
    selectLevelValue(
      move.damage?.dice,
      context.level
    );

  if (!dice) {
    return "";
  }

  const moveModifier =
    resolveDamageModifier(
      move.damage?.modifier,
      {
        MOVE:
          abilityMod,

        LEVEL:
          context.level,

        // "MOVE + STAB" moves always get STAB; avoid adding it twice.
        STAB:
          mechanics.stab.eligible
            ? 0
            : context.pb
      }
    );

  const stabBonus =
    mechanics.stab.eligible
      ? context.pb
      : 0;

  return joinFormulaParts(
    String(dice).trim(),
    moveModifier,
    stabBonus
  );
}

function selectLevelValue(
  value,
  level
) {
  if (value == null) {
    return null;
  }

  if (
    typeof value === "string" ||
    typeof value === "number"
  ) {
    return value;
  }

  if (
    typeof value !==
    "object"
  ) {
    return null;
  }

  const thresholds =
    Object.keys(value)
      .map(Number)
      .filter(
        Number.isFinite
      )
      .sort(
        (a, b) =>
          a - b
      );

  const selected =
    thresholds
      .filter(
        threshold =>
          threshold <=
          level
      )
      .at(-1) ??
    thresholds[0];

  return selected == null
    ? null
    : value[
        String(selected)
      ] ??
      value[selected];
}

function resolveDamageModifier(
  modifier,
  tokens
) {
  if (
    modifier == null ||
    modifier === ""
  ) {
    return 0;
  }

  if (
    typeof modifier ===
    "number"
  ) {
    return modifier;
  }

  /*
   * También admite expresiones como:
   * "2 * MOVE", "LEVEL" o "MOVE + STAB".
   */
  const text =
    String(modifier)
      .trim()
      .replace(
        /\b(MOVE|LEVEL|STAB)\b/gi,
        token =>
          String(
            tokens[
              token.toUpperCase()
            ] ?? 0
          )
      );

  const numeric =
    Number(text);

  return Number.isFinite(
    numeric
  )
    ? numeric
    : text;
}

function joinFormulaParts(
  base,
  ...parts
) {
  let formula = base;

  for (const part of parts) {
    if (
      part == null ||
      part === "" ||
      part === 0 ||
      part === "0"
    ) {
      continue;
    }

    if (
      typeof part ===
      "number"
    ) {
      formula +=
        part < 0
          ? ` - ${Math.abs(part)}`
          : ` + ${part}`;

      continue;
    }

    const text =
      String(part)
        .trim();

    if (!text) {
      continue;
    }

    formula +=
      text.startsWith("-")
        ? ` - ${text.slice(1).trim()}`
        : ` + ${text}`;
  }

  return formula.trim();
}

function resolveDamageTypes(
  move
) {
  const explicit =
    move.damage?.type;

  if (
    Array.isArray(
      explicit
    ) &&
    explicit.length
  ) {
    return unique(
      explicit.map(
        normalizeType
      )
    );
  }

  if (
    typeof explicit ===
      "string" &&
    explicit
  ) {
    return [
      normalizeType(
        explicit
      )
    ];
  }

  return move.type
    ? [
        normalizeType(
          move.type
        )
      ]
    : [];
}

export function resolveMoveAbility(
  move,
  pokemon
) {
  const candidates =
    [move.powerAbilities, move.power].find(Array.isArray) ?? [move.powerAbilities ?? move.power];

  const valid =
    candidates
      .map(
        normalizeAbilityId
      )
      .filter(Boolean);

  if (!valid.length) {
    return parseRange(
      move.range
    ).isMelee
      ? "str"
      : "dex";
  }

  return valid.reduce(
    (
      best,
      current
    ) =>
      abilityModifier(
        pokemon,
        current
      ) >
      abilityModifier(
        pokemon,
        best
      )
        ? current
        : best
  );
}

function isImplementedDynamicDamage(
  move
) {

  const kind =
    DYNAMIC_DAMAGE_KINDS[
      move?.id
    ];


  return Boolean(
    kind &&
    IMPLEMENTED_DYNAMIC_DAMAGE_KINDS.has(
      kind
    )
  );
}

function buildDynamicDamagePlaceholder(
  move
) {

  const part =
    emptyDamagePart();


  part.types =
    resolveDamageTypes(
      move
    );


  part.custom = {
    enabled: true,
    formula:
      DYNAMIC_DAMAGE_PLACEHOLDER_FORMULA
  };


  return part;
}

export function sanitizeActivityDamage(
  activity,
  move
) {

  const parts =
    activity
      ?.damage
      ?.parts;


  if (
    !Array.isArray(parts) ||
    !parts.length
  ) {

    return {
      activity,
      rejectedFormulas: []
    };
  }


  const validParts = [];
  const rejectedFormulas = [];


  for (
    const part
    of parts
  ) {

    const formula =
      getDamagePartFormula(
        part
      );


    if (
      !formula ||
      isValidFoundryFormula(
        formula
      )
    ) {

      validParts.push(
        part
      );

      continue;
    }


    rejectedFormulas.push(
      formula
    );
  }


  if (
    rejectedFormulas.length
  ) {

    const dynamicImplemented =
      isImplementedDynamicDamage(
        move
      );


    activity.damage.parts =
      dynamicImplemented

        ? [
            ...validParts,
            buildDynamicDamagePlaceholder(
              move
            )
          ]

        : validParts;


    console.warn(

      `[${MODULE_ID}] ${move.id}: ` +

      (
        dynamicImplemented

          ? "fórmula dinámica delegada al Core Engine:"

          : "se omitieron fórmulas de daño incompatibles con Foundry:"
      ),

      rejectedFormulas
    );
  }


  return {
    activity,
    rejectedFormulas
  };
}

export function getDamagePartFormula(
  part
) {
  if (
    part?.custom
      ?.enabled
  ) {
    return String(
      part.custom
        .formula ??
      ""
    ).trim();
  }

  const number =
    Number(
      part?.number ??
      0
    );

  const denomination =
    Number(
      part?.denomination ??
      0
    );

  const bonus =
    String(
      part?.bonus ??
      ""
    ).trim();

  const dice =
    number > 0 &&
    denomination > 0
      ? `${number}d${denomination}`
      : "";

  return joinFormulaParts(
    dice,
    bonus
  );
}

export function isValidFoundryFormula(
  formula
) {
  const text =
    String(
      formula ?? ""
    ).trim();

  if (!text) {
    return true;
  }

  try {
    /*
     * Primera barrera: parser de Foundry.
     */
    if (
      !Roll.validate(
        text
      )
    ) {
      return false;
    }

    /*
     * Segunda barrera:
     * no permitimos StringTerms sin resolver
     * como Rd10, 3×dice, etc.
     */
    const roll =
      Roll.create(
        text
      );

    roll.evaluateSync({
      strict: true,
      allowStrings: false,
      maximize: true
    });

    return Number.isFinite(
      roll.total
    );
  } catch {
    return false;
  }
}

export function buildDynamicDamageMetadata(
  move,
  context,
  rejectedFormulas
) {

  if (
    !rejectedFormulas.length
  ) {

    return null;
  }


  return {

    kind:
      DYNAMIC_DAMAGE_KINDS[
        move.id
      ] ??
      "unsupported-formula",


    implemented:
      isImplementedDynamicDamage(
        move
      ),


    level:
      context.level,


    type:
      normalizeType(
        move.type
      ),


    rejectedFormulas,


    sourceDamage:
      foundry.utils.deepClone(
        move.damage ??
        null
      )
  };
}
