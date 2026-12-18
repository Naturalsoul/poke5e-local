import { hasEffectiveStatus } from "../combat/status-runtime.mjs";

import { applyMoveLockUntilEndOfNextTurn, isMoveLocked } from "./move-lock-runtime.mjs";
import { getLanguage as language } from "../core/i18n.mjs";
import { activeTerrain, hasWeather } from "../combat/battlefield-service.mjs";
import { isAuthority } from "../core/foundry-runtime.mjs";

const MODULE_ID = "poke5e-local";

/*
 * Move requirements
 *
 * Requisitos de activación que Poke5e expresa actualmente
 * en la descripción del Move, pero que todavía no existen
 * estructurados en el modelo normalizado.
 *
 * No analizamos texto en runtime.
 */

const MOVE_REQUIREMENTS = new Map([
  [
    "dream-eater",
    {
      targetCount: 1,

      targetEffectiveStatus: "asleep",
    },
  ],
]);

// Steel Roller: only while a terrain is active.
const TERRAIN_MOVES = new Set(["steel-roller"]);

// Aurora Veil: only while it hails (snow counts too).
const HAIL_MOVES = new Set(["aurora-veil"]);

// First Impression: only on the first turn since its user entered the combat (a switch-in enters it again).
const FIRST_TURN_MOVES = new Set(["first-impression"]);
// Endeavor: not in the first round of a combat.
const NOT_FIRST_ROUND_MOVES = new Set(["endeavor"]);
const HAD_TURN = "hadTurn";
// An unlinked token's actor shares its id with the others of its species, so the token id comes first.
const turnKey = actor => actor?.token?.id ?? actor?.id;
export const hadTurn = (combat, actor) =>
  Boolean(combat?.started && combat.getFlag?.(MODULE_ID, HAD_TURN)?.[turnKey(actor)]);

// combatTurnChange (active GM): the combatant whose turn just ended has had its turn.
export async function onCombatTurnChange(combat, previous) {
  const actor = combat?.combatants?.get?.(previous?.combatantId)?.actor;
  if (!isAuthority() || !actor || hadTurn(combat, actor)) {
    return;
  }
  await combat.setFlag(MODULE_ID, `${HAD_TURN}.${turnKey(actor)}`, true);
}

// poke5ePokemonSwitched (active GM): the incoming Pokémon enters the combat anew.
export async function onPokemonSwitched({ incoming } = {}) {
  const combat = game.combat;
  if (!isAuthority() || !hadTurn(combat, incoming)) {
    return;
  }
  await combat.unsetFlag(MODULE_ID, `${HAD_TURN}.${turnKey(incoming)}`);
}

// "Cannot be used on consecutive turns" / "may not activate it again until after the end of your next turn".
export const RECHARGE_MOVES = new Set([
  "hyper-beam",
  "giga-impact",
  "blood-moon",
  "gigaton-hammer",
  "meteor-assault",
  "prismatic-laser",
  "frenzy-plant",
  "rock-wrecker",
  "blast-burn",
  "hydro-cannon",
]);

const moveSourceId = activity =>
  activity?.item?.getFlag?.(MODULE_ID, "kind") === "move"
    ? activity.item.getFlag(MODULE_ID, "sourceId")
    : null;

// Mensajes

const FAILURE_MESSAGES = {
  es: {
    "target-count": "requiere exactamente un objetivo",

    "target-missing": "no se pudo resolver el objetivo seleccionado",

    "effective-status": "el objetivo debe estar Dormido o contar como Dormido",

    "move-locked": "no puede usar este movimiento durante este turno",
    recharging: "recargando",
    "no-terrain": "solo se puede usar con un terreno activo",
    "no-hail": "solo se puede usar mientras graniza o nieva",
    "not-first-turn": "solo se puede usar en el primer turno desde que entró al combate",
    "first-round": "no se puede usar en la primera ronda del combate",
  },

  en: {
    "target-count": "requires exactly one target",

    "target-missing": "the selected target could not be resolved",

    "effective-status": "the target must be Asleep or count as Asleep",

    "move-locked": "cannot use this move during this turn",
    recharging: "recharging",
    "no-terrain": "can only be used while a terrain is active",
    "no-hail": "can only be used while it hails or snows",
    "not-first-turn": "can only be used on its first turn since entering the combat",
    "first-round": "can't be used in the first round of combat",
  },
};

// Requirement del Move

function moveRequirement(activity) {
  const item = activity?.item;

  if (item?.documentName !== "Item" || item.getFlag(MODULE_ID, "kind") !== "move") {
    return null;
  }

  const sourceId = String(item.getFlag(MODULE_ID, "sourceId") ?? "")
    .trim()
    .toLowerCase();

  return MOVE_REQUIREMENTS.get(sourceId) ?? null;
}

/*
 * Targets
 *
 * D&D5e ya incorpora los targets seleccionados dentro de:
 *
 * messageConfig.data.flags.dnd5e.targets
 */

function targetDescriptors(messageConfig) {
  const targets = foundry.utils.getProperty(messageConfig, "data.flags.dnd5e.targets");

  return Array.isArray(targets) ? targets : [];
}

// Actor del target

function actorFromTarget(descriptor) {
  const uuid = descriptor?.uuid;

  if (!uuid) {
    return null;
  }

  try {
    const document = fromUuidSync(uuid, {
      strict: false,
    });

    if (document?.documentName === "Actor") {
      return document;
    }

    return document?.actor ?? null;
  } catch {
    return null;
  }
}

/*
 * Validar requirement
 *
 * Retorna:
 *
 * null
 * → válido
 *
 * string
 * → motivo del bloqueo
 */

function validationFailure(requirement, messageConfig) {
  const targets = targetDescriptors(messageConfig);

  if (targets.length !== Number(requirement.targetCount ?? 1)) {
    return "target-count";
  }

  const target = actorFromTarget(targets[0]);

  if (!target) {
    return "target-missing";
  }

  const status = String(requirement.targetEffectiveStatus ?? "")
    .trim()
    .toLowerCase();

  if (status && !hasEffectiveStatus(target, status)) {
    return "effective-status";
  }

  return null;
}

// Notificación

function notifyFailure(item, reason) {
  const detail = FAILURE_MESSAGES[language()]?.[reason] ?? reason;

  ui.notifications.warn(`${item.name}: ${detail}.`);
}

/*
 * Move lock
 *
 * Cursed Body bloquea el Move solo durante el siguiente turno.
 *
 * No se aplica a preRollDamage porque un botón Damage puede
 * pertenecer a una activación iniciada anteriormente.
 */

function validateMoveLock(activity) {
  const item = activity?.item;

  if (item?.documentName !== "Item" || item.getFlag?.(MODULE_ID, "kind") !== "move") {
    return true;
  }

  const actor = item.actor;

  if (!actor || !isMoveLocked(actor, item)) {
    return true;
  }

  notifyFailure(item, "move-locked");

  return false;
}

// Validar actividad

function validateActivityRequirement(activity, messageConfig) {
  const requirement = moveRequirement(activity);

  /*
   * Move sin requirement especial.
   */

  if (!requirement) {
    return true;
  }

  const failure = validationFailure(requirement, messageConfig);

  if (!failure) {
    return true;
  }

  notifyFailure(activity.item, failure);

  return false;
}

/*
 * Pre use activity
 *
 * hookArgs:
 *
 * 0 = usageConfig
 * 1 = dialogConfig
 * 2 = messageConfig
 *
 * Este punto ocurre ANTES de consumir PP.
 */

function onPreUseActivity(activity, ...hookArgs) {
  if (!validateMoveLock(activity)) {
    return false;
  }

  if (TERRAIN_MOVES.has(moveSourceId(activity)) && !activeTerrain()) {
    notifyFailure(activity.item, "no-terrain");
    return false;
  }

  if (HAIL_MOVES.has(moveSourceId(activity)) && !hasWeather("hail") && !hasWeather("snow")) {
    notifyFailure(activity.item, "no-hail");
    return false;
  }

  if (FIRST_TURN_MOVES.has(moveSourceId(activity)) && hadTurn(game.combat, activity.item?.actor)) {
    notifyFailure(activity.item, "not-first-turn");
    return false;
  }

  if (
    NOT_FIRST_ROUND_MOVES.has(moveSourceId(activity)) &&
    game.combat?.started &&
    game.combat.round <= 1
  ) {
    notifyFailure(activity.item, "first-round");
    return false;
  }

  const messageConfig = hookArgs[2] ?? null;

  return validateActivityRequirement(activity, messageConfig);
}

/*
 * Pre roll damage
 *
 * Segunda barrera.
 *
 * Impide reutilizar posteriormente el botón Damage de
 * Dream Eater contra un target que ya no sea válido.
 *
 * hookArgs:
 *
 * 0 = dialogConfig
 * 1 = messageConfig
 */

function onPreRollDamage(config, ...hookArgs) {
  const activity = config?.subject ?? null;

  const messageConfig = hookArgs[1] ?? null;

  return validateActivityRequirement(activity, messageConfig);
}

// A recharge Move locks itself on its user's next turn; out of combat there are no turns to lock.
export async function onPostUseActivity(activity) {
  const id = moveSourceId(activity);
  const actor = activity?.item?.actor;
  if (!RECHARGE_MOVES.has(id) || !game.combat?.started || !actor?.isOwner) {
    return;
  }
  const { item } = activity;
  await applyMoveLockUntilEndOfNextTurn(actor, {
    name: `${item.name} — ${FAILURE_MESSAGES[language()].recharging}`,
    img: item.img,
    itemUuid: item.uuid,
    moveId: id,
    itemName: item.name,
  });
}

// Register

let registered = false;

export function registerMoveRequirementEngine() {
  if (registered) {
    return;
  }

  registered = true;

  Hooks.on("dnd5e.preUseActivity", onPreUseActivity);

  Hooks.on("dnd5e.preRollDamage", onPreRollDamage);

  Hooks.on("combatTurnChange", (combat, previous) => {
    void onCombatTurnChange(combat, previous).catch(error =>
      console.error(`[${MODULE_ID}] first turn`, error),
    );
  });

  Hooks.on("poke5ePokemonSwitched", event => {
    void onPokemonSwitched(event).catch(error => console.error(`[${MODULE_ID}] first turn`, error));
  });

  Hooks.on("dnd5e.postUseActivity", activity => {
    void onPostUseActivity(activity).catch(error =>
      console.error(`[${MODULE_ID}] recharge lock`, error),
    );
  });
}
