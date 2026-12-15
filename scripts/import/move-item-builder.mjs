import { hasStab } from "../pokemon/types.mjs";
import { buildMoveStatusEffects } from "../combat/status-effects.mjs";
import { buildMoveModifierEffects } from "../combat/modifier-effects.mjs";
import { buildMovePeriodicEffects } from "../combat/periodic-effects.mjs";
import { buildMoveDrainData } from "../moves/drain-effects.mjs";
import { buildMoveRecoilData } from "../moves/recoil-effects.mjs";
import { buildMoveForcedRecoilData } from "../moves/forced-recoil-effects.mjs";
import { buildMoveSelfDamageData } from "../combat/self-damage-effects.mjs";
import { buildMoveMultiTargetData } from "../moves/multi-target-effects.mjs";
import { buildMoveSaveResultData } from "../combat/save-result-effects.mjs";
import { isStruggleMove, buildStruggleDamageFormula, STRUGGLE_ACTIVITY_IDS, STRUGGLE_RULE } from "../moves/struggle-rules.mjs";
import { escapeHtml } from "../core/html.mjs";
import { BUILDER_VERSION, MODULE_ID, POKEMON_DAMAGE_TYPES, abilityModifier, emptyDamagePart, localized, localizedContent, normalizeType, positiveInteger, toHtml } from "./builder-common.mjs";
import { buildActivities, mergeEffectSources } from "./move-activity-builder.mjs";
import { buildDynamicDamageMetadata, resolveMoveAbility } from "./move-damage-builder.mjs";
import { parseRange } from "./move-target-builder.mjs";

const DEFAULT_MOVE_ICON = "icons/svg/sword.svg";

const MOVE_ICON_ROOT =
  `modules/${MODULE_ID}/assets/attacks`;

export function createMoveItem(
  move,
  context,
  {
    importManaged = false
  } = {}
) {
  const mechanics =
    buildMoveMechanics(
      move,
      context
    );

  const effects =
    mergeEffectSources(
      mechanics
        .statusEffects
        .effects,

      mechanics
        .modifierEffects
        .effects,

      mechanics
        .periodicEffects
        .effects
    );

  const activityEffectRefs =
    mergeEffectSources(
      mechanics
        .statusEffects
        .activityEffects,

      mechanics
        .modifierEffects
        .activityEffects,

      mechanics
        .periodicEffects
        .activityEffects
    );

  const activitiesResult =
    buildActivities(
      move,
      context,
      mechanics,
      activityEffectRefs
    );

  const itemType =
    move.attack
      ? "weapon"
      : "feat";

  const name =
    localized(
      move.name,
      context.language,
      move.id
    );

  const description =
    buildMoveDescription(
      move,
      context.language
    );

  return {
    name,
    type: itemType,
    img:
      resolveMoveIcon(
        move.type
      ),

    system:
      itemType ===
      "weapon"
        ? buildWeaponSystem(
            move,
            name,
            description,
            activitiesResult
              .activities
          )
        : buildFeatSystem(
            move,
            name,
            description,
            activitiesResult
              .activities
          ),

    effects,

    flags: {
      [MODULE_ID]: {
        kind: "move",

        sourceId:
          move.id,

        moveType:
          normalizeType(
            move.type
          ),

        level:
          context.level,

        pp:
          positiveInteger(
            move.pp,
            0
          ),

        stab:
          mechanics.stab,

        instantDrain:
          mechanics.drainData,

        instantRecoil:
          mechanics.recoilData,

        selfDamage:
          mechanics.selfDamageData,

        forcedRecoil:
          mechanics.forcedRecoilData,

        multiTarget:
          mechanics.multiTargetData,

        saveResult:
          mechanics.saveResultData,

        struggle:
          buildStruggleMetadata(
            move,
            context
          ),

        dynamicDamage:
          buildDynamicDamageMetadata(
            move,
            context,
            activitiesResult
              .rejectedFormulas
          ),

        rejectedDamageFormulas:
          activitiesResult
            .rejectedFormulas,

        importManaged:
          Boolean(
            importManaged
          ),

        catalog:
          importManaged
            ? "system"
            : "moves",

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

function buildMoveMechanics(
  move,
  context
) {
  const moveType =
    normalizeType(
      move.type
    );

  const stabEligible =
    !isStruggleMove(
      move
    ) &&
    hasStab(
      context.types,
      moveType
    );

  const commonContext = {
    level:
      context.level,

    sourceProficiency:
      context.pb
  };

  return {
    stab: {
      eligible:
        stabEligible,

      bonus:
        stabEligible
          ? context.pb
          : 0
    },

    statusEffects:
      buildMoveStatusEffects(
        move,
        context.language,
        commonContext
      ),

    modifierEffects:
      buildMoveModifierEffects(
        move,
        context.language,
        commonContext
      ),

    periodicEffects:
      buildMovePeriodicEffects(
        move,
        context.language,
        commonContext
      ),

    drainData:
      buildMoveDrainData(
        move
      ),

    recoilData:
      buildMoveRecoilData(
        move
      ),

    selfDamageData:
      buildMoveSelfDamageData(
        move
      ),

    forcedRecoilData:
      buildMoveForcedRecoilData(
        move
      ),

    multiTargetData:
      buildMoveMultiTargetData(
        move
      ),

    saveResultData:
      buildMoveSaveResultData(
        move
      )
  };
}

export function buildWeaponSystem(
  move,
  name,
  description,
  activities
) {
  return {
    description: {
      value:
        description,
      chat: ""
    },

    identifier:
      move.id,

    source: {
      custom: "Poke5e"
    },

    type: {
      value: "natural",
      baseItem: ""
    },

    proficient: 1,
    equipped: true,
    properties: [],

    activities,

    uses:
      buildItemUses(
        move.pp
      ),

    range:
      buildItemRange(
        move.range
      ),

    damage: {
      base:
        emptyDamagePart(),

      versatile:
        emptyDamagePart()
    }
  };
}

export function buildFeatSystem(
  move,
  name,
  description,
  activities
) {
  return {
    description: {
      value:
        description,
      chat: ""
    },

    identifier:
      move.id,

    source: {
      custom: "Poke5e"
    },

    type: {
      value: "monster",
      subtype: ""
    },

    requirements: null,
    properties: [],

    activities,

    uses:
      buildItemUses(
        move.pp
      )
  };
}

function buildItemUses(
  pp
) {
  const max =
    positiveInteger(
      pp,
      0
    );

  return {
    spent: 0,

    max:
      max > 0
        ? String(max)
        : "",

    recovery: []
  };
}

function buildItemRange(
  range
) {
  const parsed =
    parseRange(
      range
    );

  return {
    value:
      parsed.value,

    long: null,

    reach:
      parsed.isMelee
        ? 5
        : null,

    units:
      parsed.units === "self"
        ? "ft"
        : parsed.units
  };
}

function buildStruggleMetadata(
  move,
  context
) {
  if (
    !isStruggleMove(
      move
    )
  ) {
    return null;
  }

  const ability =
    resolveMoveAbility(
      move,
      context.pokemon
    );

  const moveModifier =
    abilityModifier(
      context.pokemon,
      ability
    );

  return {
    kind:
      "struggle",

    ability,

    damageFormula:
      buildStruggleDamageFormula(
        moveModifier
      ),

    damageType:
      STRUGGLE_RULE.damageType,

    noAmplification:
      STRUGGLE_RULE.noAmplification,

    meleeActivityId:
      STRUGGLE_ACTIVITY_IDS.melee,

    rangedActivityId:
      STRUGGLE_ACTIVITY_IDS.ranged,

    meleeRange:
      STRUGGLE_RULE.meleeRange,

    rangedRange:
      STRUGGLE_RULE.rangedRange
  };
}

export function buildMoveDescription(
  move,
  language
) {
  const description =
    localizedContent(
      move.description,
      language,
      ""
    );

  const higher =
    localized(
      move.higherLevels,
      language,
      ""
    );

  const sections = [];

  if (description) {
    sections.push(
      toHtml(
        description
      )
    );
  }

  if (higher) {
    const label =
      language === "en"
        ? "Higher Levels"
        : "Niveles superiores";

    sections.push(
      `<p><strong>${label}:</strong> ` +
      `${escapeHtml(higher)}</p>`
    );
  }

  return sections.join("");
}

export function resolveMoveIcon(
  moveType
) {
  const normalizedType =
    normalizeType(
      moveType
    );

  if (
    !POKEMON_DAMAGE_TYPES.has(
      normalizedType
    )
  ) {
    return DEFAULT_MOVE_ICON;
  }

  return (
    `${MOVE_ICON_ROOT}/${normalizedType}.png`
  );
}
