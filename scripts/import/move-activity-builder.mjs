import { BINDING_CONTINUATIONS } from "../moves/binding-rules.mjs";
import { isStruggleMove, getStruggleActivityVariants } from "../moves/struggle-rules.mjs";
import { MODULE_ID, abilityModifier, localized, normalizeAbilityId, positiveInteger, stableId, unique } from "./builder-common.mjs";
import { buildDamageActivityData, buildDamageParts, resolveMoveAbility, sanitizeActivityDamage } from "./move-damage-builder.mjs";
import { buildActivityRange, buildTarget, parseRange } from "./move-target-builder.mjs";

export function buildActivities(
  move,
  context,
  mechanics,
  activityEffectRefs
) {
    if (
      isStruggleMove(
        move
      )
    ) {
      return buildStruggleActivities(
        move,
        context,
        mechanics,
        activityEffectRefs
      );
    }

  const activities = {};
  const rejectedFormulas = [];

  const primaryType =
    resolvePrimaryActivityType(
      move,
      mechanics
        .periodicEffects
    );

  const primary =
    createActivity(
      primaryType,
      move,
      context,
      mechanics,
      activityEffectRefs,
      true
    );

  const sanitizedPrimary =
    sanitizeActivityDamage(
      primary,
      move
    );

  activities[
    sanitizedPrimary
      .activity
      ._id
  ] =
    sanitizedPrimary
      .activity;

  rejectedFormulas.push(
    ...sanitizedPrimary
      .rejectedFormulas
  );

  /*
   * Algunos Moves hacen attack roll
   * y luego requieren una save.
   * Se crea una actividad secundaria
   * sin consumir PP ni repetir daño.
   */
  if (
    move.attack &&
    move.save
  ) {
    const secondary =
      createActivity(
        "save",
        move,
        context,
        mechanics,
        activityEffectRefs,
        false,
        {
          includeDamage:
            false,

          nameSuffix:
            context.language ===
            "en"
              ? "Save"
              : "Salvación"
        }
      );

    const sanitizedSecondary =
      sanitizeActivityDamage(
        secondary,
        move
      );

    activities[
      sanitizedSecondary
        .activity
        ._id
    ] =
      sanitizedSecondary
        .activity;

    rejectedFormulas.push(
      ...sanitizedSecondary
        .rejectedFormulas
    );
  }

  const continuation = BINDING_CONTINUATIONS[move.id];
  if (continuation) {
    const recurringMove = foundry.utils.deepClone(move);
    recurringMove.damage.modifier = continuation.modifier;
    recurringMove.duration = "instantaneous";
    recurringMove.activation = { type: continuation.activation, cost: 1 };
    const recurring = createActivity("damage", recurringMove, context, mechanics, [], false, {
      includeDamage: true, nameSuffix: context.language === "en" ? "Continue binding" : "Continuar atrapamiento"
    });
    recurring.flags = { [MODULE_ID]: { bindingContinuation: true } };
    activities[recurring._id] = recurring;
  }

  return {
    activities,

    rejectedFormulas:
      unique(
        rejectedFormulas
      )
  };
}

function buildStruggleActivities(
  move,
  context,
  mechanics,
  activityEffectRefs
) {
  const activities = {};
  const rejectedFormulas = [];

  const variants =
    getStruggleActivityVariants(
      context.language
    );

  for (
    const variant
    of variants
  ) {
    const adaptedMove = {
      ...move,

      attack: {
        ...(
          move.attack ??
          {}
        ),

        scope:
          variant.scope
      },

      range:
        variant.range
    };

    const activity =
      createActivity(
        "attack",
        adaptedMove,
        context,
        mechanics,
        activityEffectRefs,
        true,
        {
          nameSuffix:
            variant.nameSuffix
        }
      );

    activity._id =
      variant.activityId;

    const sanitized =
      sanitizeActivityDamage(
        activity,
        move
      );

    activities[
      sanitized.activity._id
    ] =
      sanitized.activity;

    rejectedFormulas.push(
      ...sanitized
        .rejectedFormulas
    );
  }

  return {
    activities,

    rejectedFormulas:
      unique(
        rejectedFormulas
      )
  };
}

function resolvePrimaryActivityType(
  move,
  periodicEffects
) {
  if (move.attack) {
    return "attack";
  }

  if (move.save) {
    return "save";
  }

  if (
    move.damage &&
    !periodicEffects
      .delayedDamage
  ) {
    return "damage";
  }

  return "utility";
}

function createActivity(
  type,
  move,
  context,
  mechanics,
  effectRefs,
  consumesPp,
  options = {}
) {
  const name =
    localized(
      move.name,
      context.language,
      move.id
    );

  const suffix =
    options.nameSuffix
      ? ` — ${options.nameSuffix}`
      : "";

  const activity = {
    _id:
      stableId(
        type === "save" &&
        move.attack
          ? "P5s"
          : "P5e",
        `${move.id}-${type}`
      ),

    type,

    name:
      `${name}${suffix}`,

    activation:
      buildActivation(
        move.activation
      ),

    consumption:
      buildConsumption(
        consumesPp &&
        positiveInteger(
          move.pp,
          0
        ) > 0
      ),

    description: {
      chatFlavor: ""
    },

    duration:
      buildDuration(
        move.duration
      ),

    effects:
      normalizeActivityEffectRefs(
        effectRefs,
        type
      ),

    range:
      buildActivityRange(
        move.range
      ),

    target:
      buildTarget(
        move
      ),

    uses: {
      spent: 0,
      max: "",
      recovery: []
    }
  };

  const includeDamage =
    options.includeDamage ??
    !mechanics
      .periodicEffects
      .delayedDamage;

  if (type === "attack") {
    Object.assign(
      activity,

      buildAttackActivityData(
        move,
        context,
        mechanics,
        includeDamage
      )
    );
  } else if (
    type === "save"
  ) {
    Object.assign(
      activity,

      buildSaveActivityData(
        move,
        context,
        mechanics,
        includeDamage
      )
    );
  } else if (
    type === "damage"
  ) {
    Object.assign(
      activity,

      buildDamageActivityData(
        move,
        context,
        mechanics,
        includeDamage
      )
    );
  } else {
    activity.roll = {
      formula: "",
      name: "",
      prompt: false,
      visible: false
    };
  }

  return activity;
}

function buildActivation(
  activation
) {
  const type =
    activation?.type ??
    inferActivationType(
      activation?.raw
    );

  const value =
    Number.isFinite(
      Number(
        activation?.cost
      )
    )
      ? Number(
          activation.cost
        )
      : 1;

  return {
    type:
      type ??
      "action",

    value,
    condition: "",
    override: true
  };
}

function inferActivationType(
  raw
) {
  const text =
    String(
      raw ?? ""
    ).toLowerCase();

  if (
    text.includes(
      "reaction"
    )
  ) {
    return "reaction";
  }

  if (
    text.includes(
      "bonus"
    )
  ) {
    return "bonus";
  }

  return "action";
}

function buildConsumption(
  consumesPp
) {
  return {
    scaling: {
      allowed: false,
      max: ""
    },

    spellSlot: false,

    targets:
      consumesPp
        ? [
            {
              type:
                "itemUses",

              target: "",
              value: "1",

              scaling: {
                mode: "",
                formula: ""
              }
            }
          ]
        : []
  };
}

function buildDuration(
  rawDuration
) {
  const text =
    String(
      rawDuration ?? ""
    )
      .trim()
      .toLowerCase();

  const concentration =
    text.includes(
      "concentration"
    );

  const minute =
    text.match(
      /(\d+)\s*minute/
    );

  const round =
    text.match(
      /(\d+)\s*round/
    );

  const hour =
    text.match(
      /(\d+)\s*hour/
    );

  if (minute) {
    return {
      value:
        Number(
          minute[1]
        ),

      units: "minute",
      special: "",
      concentration,
      override: true
    };
  }

  if (round) {
    return {
      value:
        Number(
          round[1]
        ),

      units: "round",
      special: "",
      concentration,
      override: true
    };
  }

  if (hour) {
    return {
      value:
        Number(
          hour[1]
        ),

      units: "hour",
      special: "",
      concentration,
      override: true
    };
  }

  return {
    value: null,
    units: "inst",
    special: "",
    concentration,
    override: true
  };
}

function buildAttackActivityData(
  move,
  context,
  mechanics,
  includeDamage
) {
  const ability =
    resolveMoveAbility(
      move,
      context.pokemon
    );

  const scope =
    String(
      move.attack?.scope ??
      (
        parseRange(
          move.range
        ).isMelee
          ? "melee"
          : "ranged"
      )
    )
      .toLowerCase();

  return {
    attack: {
      ability,

      /*
       * D&D5e ya suma:
       * ability mod + proficiency.
       */
      bonus: "",

      critical: {
        threshold: null
      },

      flat: false,

      type: {
        value:
          scope === "melee"
            ? "melee"
            : "ranged",

        classification:
          "weapon"
      }
    },

    damage: {
      critical: {
        bonus: ""
      },

      includeBase: false,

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

function buildSaveActivityData(
  move,
  context,
  mechanics,
  includeDamage
) {
  const ability =
    normalizeAbilityId(
      Array.isArray(
        move.save?.attribute
      )
        ? move.save
            .attribute[0]
        : move.save
            ?.attribute
    );

  return {
    save: {
      ability:
        ability
          ? [ability]
          : [],

      dc: {
        calculation: "",

        formula:
          String(
            resolveMoveDc(
              move,
              context
            )
          )
      }
    },

    damage: {
      onSave:
        resolveOnSaveMode(
          move
        ),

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

function resolveMoveDc(
  move,
  context
) {
  const raw =
    move.save?.dc;

  if (
    String(
      raw ?? ""
    )
      .trim()
      .toUpperCase() ===
    "MOVE"
  ) {
    const ability =
      resolveMoveAbility(
        move,
        context.pokemon
      );

    return (
      8 +
      context.pb +
      abilityModifier(
        context.pokemon,
        ability
      )
    );
  }

  const numeric =
    Number(raw);

  if (
    Number.isFinite(
      numeric
    )
  ) {
    return numeric;
  }

  const ability =
    resolveMoveAbility(
      move,
      context.pokemon
    );

  return (
    8 +
    context.pb +
    abilityModifier(
      context.pokemon,
      ability
    )
  );
}

// Table rulings: damage halved on a successful save although the text doesn't say so.
const HALF_ON_SAVE_MOVES =
  new Set([
    "poison-gas"
  ]);

export function resolveOnSaveMode(
  move
) {
  if (!move.damage) {
    return "none";
  }

  if (
    HALF_ON_SAVE_MOVES.has(
      move.id
    )
  ) {
    return "half";
  }

  const english =
    localized(
      move.description,
      "en",
      ""
    )
      .toLowerCase();

  const halfPatterns = [
    /half(?:\s+as\s+much|\s+damage)?\s+on\s+(?:a\s+)?success/,
    /half(?:\s+as\s+much|\s+damage)?\s+on\s+(?:a\s+)?save\b/,
    /half\s+on\s+(?:a\s+)?success/,
    /or\s+half(?:\s+as\s+much|\s+damage)?\s+on\s+(?:a\s+)?successful/,
    /on\s+(?:a\s+)?successful\s+save[^.]*half/
  ];

  return halfPatterns.some(
    pattern =>
      pattern.test(
        english
      )
  )
    ? "half"
    : "none";
}

function normalizeActivityEffectRefs(
  refs,
  activityType
) {
  return mergeEffectSources(
    refs
  ).map(
    ref =>
      activityType ===
      "save"
        ? {
            _id:
              ref._id,

            onSave:
              Boolean(
                ref.onSave
              )
          }
        : {
            _id:
              ref._id
          }
  );
}

export function mergeEffectSources(
  ...collections
) {
  const byId =
    new Map();

  for (
    const entry
    of collections
      .flat()
      .filter(Boolean)
  ) {
    const id =
      entry._id ??
      stableId(
        "P5x",
        JSON.stringify(
          entry
        )
      );

    if (
      !byId.has(id)
    ) {
      byId.set(
        id,
        entry
      );
    }
  }

  return [
    ...byId.values()
  ];
}
