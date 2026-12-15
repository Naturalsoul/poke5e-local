import {
  clearPokemonMoveModifiers
} from "../moves/move-modifier-runtime.mjs";

import {
  removePokemonPeriodicEffectsForRecovery
} from "../combat/periodic-engine.mjs";

import {
  withPokemonRecoveryContext
} from "./pokemon-recovery-context.mjs";

import {
  pokemonStatus
} from "../combat/status-runtime.mjs";

import {
  clearEndOfNextTurnEffects
} from "../combat/turn-duration-runtime.mjs";

import {
  isPokemonActor
} from "../trainer/trainer-party-service.mjs";

import {
  endPokemonConcentration,
  getPokemonConcentrations
} from "./pokemon-concentration-service.mjs";

import {
  allPokemonActors
} from "../combat/modifier-automation.mjs";


const MODULE_ID =
  "poke5e-local";


const RECOVERABLE_EFFECT_KINDS =
  new Set([
    "pokemon-status",
    "pokemon-modifier",
    "pokemon-periodic",
    "paralysis-turn-lock",
    "confusion-turn-lock"
  ]);


const RECOVERABLE_NATIVE_STATUS_IDS =
  new Set([
    "unconscious"
  ]);


/* ============================================================
 * VALIDATION
 * ============================================================ */

function assertPokemonActor(
  pokemon
) {

  if (
    !isPokemonActor(
      pokemon
    )
  ) {

    throw new TypeError(
      `${pokemon?.name ?? "Actor"} no es un Pokémon Poke5e.`
    );
  }
}


/* ============================================================
 * HP
 * ============================================================ */

async function restorePokemonHp(
  pokemon
) {

  const hp =
    pokemon.system
      ?.attributes
      ?.hp;


  const maximum =
    Number(
      hp?.max ??
      0
    );


  if (
    !Number.isFinite(
      maximum
    ) ||
    maximum <= 0
  ) {

    return false;
  }


  const current =
    Number(
      hp?.value ??
      0
    );

  const temporary =
    Number(
      hp?.temp ??
      0
    );


  if (
    current === maximum &&
    temporary === 0
  ) {

    return false;
  }


  await pokemon.update({
    "system.attributes.hp.value":
      maximum,

    "system.attributes.hp.temp":
      0
  });


  return true;
}


/* ============================================================
 * PP
 * ============================================================ */

function movePpUpdate(
  item
) {

  if (
    item?.documentName !==
      "Item" ||
    item.getFlag?.(
      MODULE_ID,
      "kind"
    ) !== "move"
  ) {

    return null;
  }


  const maximum =
    Number(
      item.system
        ?.uses
        ?.max ??
      item.getFlag?.(
        MODULE_ID,
        "pp"
      ) ??
      0
    );

  const spent =
    Number(
      item.system
        ?.uses
        ?.spent ??
      0
    );


  if (
    !Number.isFinite(
      maximum
    ) ||
    maximum <= 0 ||
    !Number.isFinite(
      spent
    ) ||
    spent <= 0
  ) {

    return null;
  }


  return {
    _id:
      item.id,

    "system.uses.spent":
      0
  };
}


async function restorePokemonPp(
  pokemon
) {

  const updates =
    pokemon.items
      .map(
        movePpUpdate
      )
      .filter(Boolean);


  if (!updates.length) {

    return 0;
  }


  await pokemon.updateEmbeddedDocuments(
    "Item",
    updates
  );


  return updates.length;
}


/* ============================================================
 * EFFECTS
 * ============================================================ */

function hasRecoverableNativeStatus(
  effect
) {

  const statuses =
    effect?.statuses ??
    new Set();


  return Array.from(
    statuses
  ).some(
    statusId =>
      RECOVERABLE_NATIVE_STATUS_IDS.has(
        String(
          statusId
        )
      )
  );
}


function isRecoverableActiveEffect(
  effect
) {

  if (!effect) {

    return false;
  }


  if (
    pokemonStatus(
      effect
    )
  ) {

    return true;
  }


  if (
    hasRecoverableNativeStatus(
      effect
    )
  ) {

    return true;
  }


  const kind =
    effect.getFlag?.(
      MODULE_ID,
      "kind"
    );


  if (
    RECOVERABLE_EFFECT_KINDS.has(
      kind
    )
  ) {

    return true;
  }


  if (
    effect.getFlag?.(
      MODULE_ID,
      "expireAtEndOfNextTurn"
    ) === true
  ) {

    return true;
  }


  return (
    effect.getFlag?.(
      MODULE_ID,
      "outrage"
    )?.kind ===
      "outrage"
  );
}


async function clearRecoverableActiveEffects(
  pokemon
) {

  const ids =
    pokemon.effects
      .filter(
        isRecoverableActiveEffect
      )
      .map(
        effect =>
          effect.id
      )
      .filter(Boolean);


  if (!ids.length) {

    return 0;
  }


  await pokemon.deleteEmbeddedDocuments(
    "ActiveEffect",
    ids
  );


  return ids.length;
}


/* ============================================================
 * FLAGS
 * ============================================================ */

async function clearStatusGrace(
  pokemon
) {

  const grace =
    pokemon.getFlag?.(
      MODULE_ID,
      "statusGrace"
    );


  if (!grace) {

    return false;
  }


  await pokemon.unsetFlag(
    MODULE_ID,
    "statusGrace"
  );


  return true;
}


/* ============================================================
 * PUBLIC
 * ============================================================ */

export async function recoverPokemonAtCenter(
  pokemon
) {

  assertPokemonActor(
    pokemon
  );


  return withPokemonRecoveryContext(
    pokemon,
    async () => {

      await endAllConcentrations(
        pokemon
      );

      await clearCombatEffects(
        pokemon
      );

      const periodicEffects =
        await removePokemonPeriodicEffectsForRecovery(
          pokemon
        );


      const pendingMoveModifiers =
        await clearPokemonMoveModifiers(
          pokemon
        );


      await clearEndOfNextTurnEffects(
        pokemon
      );


      const activeEffects =
        await clearRecoverableActiveEffects(
          pokemon
        );


      const graceCleared =
        await clearStatusGrace(
          pokemon
        );


      const hpRestored =
        await restorePokemonHp(
          pokemon
        );


      const ppRestored =
        await restorePokemonPp(
          pokemon
        );


      return {
        pokemonUuid:
          pokemon.uuid,

        hpRestored,
        ppRestored,
        activeEffects,
        periodicEffects,

        pendingMoveModifiers:
          pendingMoveModifiers.length,

        graceCleared
      };
    }
  );
}


/* ============================================================
 * COMBAT END
 *
 * When a combat is deleted every Pokémon, wild ones on unlinked tokens included, loses what only lasts in
 * battle: concentrations, volatile statuses (Confused, Flinched), Move modifiers, Move conditions (prone,
 * frightened, Mean Look...), turn locks and anything timed by turns. Non-volatile statuses, fainting and
 * exhaustion stay until the Pokémon Center. Held items, forms, natures and passive Abilities are not touched.
 * shortcut: a second combat running at the same time is swept too, like the cleanups this replaced.
 * ============================================================ */

const COMBAT_EFFECT_KINDS =
  new Set([
    "pokemon-modifier",
    "move-condition",
    "pokemon-safeguard",
    "pokemon-take-heart",
    "paralysis-turn-lock",
    "confusion-turn-lock"
  ]);

// D&D conditions some Moves and trainer features toggle without a kind of ours.
const COMBAT_NATIVE_STATUS_IDS =
  new Set([
    "blinded",
    "charmed",
    "deafened",
    "frightened",
    "grappled",
    "incapacitated",
    "prone",
    "restrained",
    "stunned",
    "surprised"
  ]);

export function isCombatEffect(
  effect
) {

  const flags =
    effect?.flags?.[MODULE_ID] ??
    {};

  if (flags.kind === "pokemon-status") {
    return Boolean(flags.volatile);
  }

  if (flags.kind === "pokemon-periodic") {
    return Boolean(flags.periodic?.removeOnCombatEnd);
  }

  if (
    COMBAT_EFFECT_KINDS.has(flags.kind) ||
    flags.expireAtEndOfNextTurn === true ||
    flags.untilRound !== undefined ||
    flags.removeOnCombatEnd === true
  ) {
    return true;
  }

  const statuses =
    Array.from(effect?.statuses ?? []);

  return (
    !flags.kind &&
    statuses.length > 0 &&
    statuses.every(id => COMBAT_NATIVE_STATUS_IDS.has(String(id)))
  );
}

async function endAllConcentrations(
  pokemon
) {

  for (const { effectId } of getPokemonConcentrations(pokemon)) {
    await endPokemonConcentration(pokemon, effectId);
  }
}

const combatEffectIds =
  (pokemon, ends = isCombatEffect) => Array.from(pokemon.effects ?? []).filter(ends).map(effect => effect.id).filter(Boolean);

// dnd5e removes a concentration's dependents without waiting, so one may vanish under the batch: retry once with what is left.
async function clearCombatEffects(
  pokemon,
  ends = isCombatEffect
) {

  const ids =
    combatEffectIds(pokemon, ends);

  if (!ids.length) {
    return 0;
  }

  try {
    await pokemon.deleteEmbeddedDocuments("ActiveEffect", ids);
  } catch {
    const left = combatEffectIds(pokemon, ends);
    if (left.length) {await pokemon.deleteEmbeddedDocuments("ActiveEffect", left);}
  }

  return ids.length;
}

const logFailure =
  (pokemon, error) => console.error(`[${MODULE_ID}] Error limpiando ${pokemon.name} al terminar el combate`, error);

// Concentrations end first for everyone, since ending one can remove effects on other Pokémon (a bind).
// The recovery context stops Outrage from leaving Confused when its concentration ends.
export async function clearPokemonAfterCombat(
  pokemonActors = allPokemonActors()
) {

  for (const pokemon of pokemonActors) {
    try {
      await withPokemonRecoveryContext(pokemon, () => endAllConcentrations(pokemon));
    } catch (error) {
      logFailure(pokemon, error);
    }
  }

  for (const pokemon of pokemonActors) {
    try {
      await withPokemonRecoveryContext(pokemon, () => clearCombatEffects(pokemon));
    } catch (error) {
      logFailure(pokemon, error);
    }
  }
}

// Leaving the field ends the same as the combat end: Baton Pass exists to keep these. Periodic effects keep their own removeOnSwitch rule.
const endsOnSwitch =
  effect => isCombatEffect(effect) && effect?.flags?.[MODULE_ID]?.kind !== "pokemon-periodic";

export async function clearPokemonOnSwitch(
  pokemon
) {

  await withPokemonRecoveryContext(pokemon, async () => {
    await endAllConcentrations(pokemon);
    await clearCombatEffects(pokemon, endsOnSwitch);
  });
}

/* ============================================================
 * FAINTING
 *
 * At 0 HP a Pokémon loses everything temporary: what the combat end clears, plus non-volatile statuses, every
 * periodic effect, Ability buffs (Anger Shell), move locks, temporary modifiers and trainer team bonuses.
 * Its concentrations end too. Nature, proficiencies, held items, Abilities, unconscious, dead and exhaustion stay,
 * and so does any effect flagged persistsOnFaint. Kindless effects follow the combat-end rule (D&D conditions only).
 * ============================================================ */

const FAINT_EFFECT_KINDS =
  new Set([
    "pokemon-status",
    "pokemon-periodic",
    "pokemon-ability-state",
    "pokemon-move-lock",
    "pokemon-temporary-modifier",
    "trainer-cheerleader",
    "trainer-spirit"
  ]);

export function endsOnFaint(
  effect
) {

  const flags =
    effect?.flags?.[MODULE_ID] ??
    {};

  if (flags.persistsOnFaint === true) {
    return false;
  }

  return FAINT_EFFECT_KINDS.has(flags.kind) || isCombatEffect(effect);
}

const faintSweeps =
  new Set();

// Two HP updates to 0 in a row (temp HP, then HP) would end the same concentration twice.
export async function clearPokemonOnFaint(
  pokemon
) {

  if (faintSweeps.has(pokemon.uuid)) {
    return;
  }

  faintSweeps.add(pokemon.uuid);
  try {
    await withPokemonRecoveryContext(pokemon, async () => {
      await endAllConcentrations(pokemon);
      await clearCombatEffects(pokemon, endsOnFaint);
    });
  } finally {
    faintSweeps.delete(pokemon.uuid);
  }
}

const isAuthority =
  () => game.user.isGM && (!game.users?.activeGM || game.users.activeGM.id === game.user.id);

// Any route to 0 HP (a Move, a periodic tick, recoil, a hand edit) counts; the sweep is idempotent.
function onUpdateActor(
  actor,
  changes
) {

  const hp =
    foundry.utils.getProperty(changes, "system.attributes.hp.value");

  if (hp === undefined || Number(hp) > 0 || !isAuthority() || !isPokemonActor(actor)) {
    return;
  }

  void clearPokemonOnFaint(actor).catch(error => console.error(`[${MODULE_ID}] Error limpiando ${actor.name} al debilitarse`, error));
}

let combatEndRegistered =
  false;

export function registerCombatEndRecovery() {

  if (combatEndRegistered) {
    return;
  }

  combatEndRegistered =
    true;

  Hooks.on("deleteCombat", () => {
    if (isAuthority()) {
      void clearPokemonAfterCombat();
    }
  });

  Hooks.on("updateActor", onUpdateActor);
}
