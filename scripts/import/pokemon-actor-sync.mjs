import { synchronizePokemonShinyArtwork } from "../pokemon/shiny-runtime.mjs";
import { MODULE_ID, finiteNumber, getDocumentFlag } from "./import-common.mjs";

const REIMPORT_MANAGED_ITEM_KINDS =
  new Set([
    "move",
    "ability"
  ]);

const MANAGED_ACTOR_EFFECT_KINDS =
  new Set([
    "pokemon-proficiency"
  ]);

const PRESERVED_POKEMON_STATE_FLAGS = [
  "trainerOwnerUuid",
  "knownMoveIds",
  "extraMoveSlots",
  "pokemonProgression",
  "grantedHiddenAbilities",
  "heldItemId",
  "nickname",
  "nature",
  "shiny",
  "gender"
];

/* ============================================================
 * ACTOR UPDATE
 * ============================================================ */

export async function updateActor(
  actor,
  source
) {
  const hpSnapshot =
    getHpSnapshot(actor);

  const itemState =
    collectManagedItemState(
      actor
    );

  const oldItemIds =
    rawManagedItemIds(
      actor
    );

  if (oldItemIds.length) {
    await deleteManagedItemsSafely(
      actor,
      oldItemIds
    );
  }

  const newItems =
    foundry.utils.deepClone(
      source.items ?? []
    );

  const newEffects =
    foundry.utils.deepClone(
      source.effects ?? []
    );

  restoreManagedItemState(
    newItems,
    itemState
  );

  const sourceFlags =
    foundry.utils.deepClone(
      source.flags ??
      {}
    );

  preservePokemonStateFlags(
    actor,
    sourceFlags
  );

  const displayName =
    resolvePokemonImportDisplayName(
      actor,
      source.name
    );

  const updateData = {
    name:
      displayName,

    type:
      source.type,

    img:
      source.img,

    folder:
      source.folder ??
      actor.folder?.id ??
      null,

    sort:
      Number.isFinite(
        Number(source.sort)
      )
        ? Number(source.sort)
        : actor.sort,

    prototypeToken:
      buildPrototypeTokenForActor(
        actor,
        source.prototypeToken,
        displayName
      ),

    system:
      foundry.utils.deepClone(
        source.system ??
        {}
      ),

    flags:
      sourceFlags
      };

  preserveHp(
    updateData,
    hpSnapshot
  );

  await actor.update(
    updateData
  );

  if (newItems.length) {
    await actor.createEmbeddedDocuments(
      "Item",
      newItems
    );
  }

  await replaceManagedActorEffects(
    actor,
    newEffects
  );

  await synchronizePokemonShinyArtwork(
    actor
  );

  return actor;
}

function resolvePokemonImportDisplayName(
  actor,
  fallbackName
) {

  const nickname =
    String(
      getDocumentFlag(
        actor,
        "nickname"
      ) ??
      ""
    ).trim();


  return nickname ||
    fallbackName;
}

function buildPrototypeTokenForActor(
  actor,
  sourcePrototypeToken,
  displayName
) {

  const prototypeToken =
    foundry.utils.deepClone(
      sourcePrototypeToken ??
      {}
    );


  prototypeToken.actorLink =
    Boolean(
      getDocumentFlag(
        actor,
        "trainerOwnerUuid"
      )
    );


  prototypeToken.name =
    displayName;


  return prototypeToken;
}

function preservePokemonStateFlags(
  actor,
  sourceFlags
) {
  sourceFlags[MODULE_ID] ??= {};

  for (
    const key
    of PRESERVED_POKEMON_STATE_FLAGS
  ) {
    const value =
      getDocumentFlag(
        actor,
        key
      );

    if (
      value == null
    ) {
      continue;
    }

    sourceFlags[
      MODULE_ID
    ][key] =
      foundry.utils.deepClone(
        value
      );
  }

  const activeAbilityId =
    String(
      getDocumentFlag(
        actor,
        "activeAbilityId"
      ) ??
      ""
    )
      .trim()
      .toLowerCase();

  const activeAbilityExists =
    activeAbilityId &&
    rawActorItems(
      actor
    ).some(
      item => {
        const scope =
          getRawModuleFlags(
            item
          );

        return (
          scope.kind ===
            "ability" &&
          scope.importManaged ===
            false &&
          String(
            scope.sourceId ??
            ""
          )
            .trim()
            .toLowerCase() ===
            activeAbilityId
        );
      }
    );

  sourceFlags[
    MODULE_ID
  ].activeAbilityId =
    activeAbilityExists
      ? activeAbilityId
      : null;
}

async function replaceManagedActorEffects(
  actor,
  effectSources
) {
  const newManagedEffects =
    effectSources.filter(
      effect => {
        const scope =
          effect?.flags
            ?.[MODULE_ID] ??
          {};

        return (
          scope.managed === true &&
          MANAGED_ACTOR_EFFECT_KINDS
            .has(scope.kind)
        );
      }
    );

  /*
   * Si el builder no produjo efectos gestionados,
   * no eliminamos nada por seguridad.
   */
  if (!newManagedEffects.length) {
    return;
  }

  const oldManagedIds =
    actor.effects
      .filter(effect => {
        const managed =
          getDocumentFlag(
            effect,
            "managed"
          );

        const kind =
          getDocumentFlag(
            effect,
            "kind"
          );

        return (
          managed === true &&
          MANAGED_ACTOR_EFFECT_KINDS
            .has(kind)
        );
      })
      .map(
        effect =>
          effect.id
      )
      .filter(Boolean);

  if (oldManagedIds.length) {
    await actor.deleteEmbeddedDocuments(
      "ActiveEffect",
      oldManagedIds
    );
  }

  await actor.createEmbeddedDocuments(
    "ActiveEffect",
    newManagedEffects
  );
}

/* ============================================================
 * ACTOR STATE
 * ============================================================ */

function getHpSnapshot(actor) {
  const hp =
    actor.system
      ?.attributes
      ?.hp ??
    actor._source
      ?.system
      ?.attributes
      ?.hp ??
    {};

  const progression =
    getDocumentFlag(
      actor,
      "pokemonProgression"
    );

  return {
    value:
      finiteNumber(
        hp.value,
        0
      ),

    max:
      finiteNumber(
        hp.max,
        0
      ),

    temp:
      finiteNumber(
        hp.temp,
        0
      ),

    preserveMaximum:
      Boolean(
        progression
          ?.hpGains &&
        Object.keys(
          progression.hpGains
        ).length
      )
  };
}

function preserveHp(
  updateData,
  snapshot
) {
  const hp =
    updateData.system
      ?.attributes
      ?.hp;

  if (!hp) {
    return;
  }

  const builtMaximum =
    Math.max(
      0,
      finiteNumber(
        hp.max,
        snapshot.max
      )
    );

  /*
   * Si este Pokémon ya tiene Progression
   * real, su máximo de HP proviene de las
   * tiradas de Level Up y no del promedio
   * determinista del Builder.
   */
  const newMax =
    snapshot.preserveMaximum &&
    snapshot.max > 0
      ? snapshot.max
      : builtMaximum;

  if (newMax <= 0) {
    return;
  }

  if (snapshot.value <= 0) {
    hp.value = 0;
  } else if (
    snapshot.max > 0 &&
    snapshot.value >=
      snapshot.max
  ) {
    hp.value =
      newMax;
  } else {
    const missingHp =
      Math.max(
        0,
        snapshot.max -
        snapshot.value
      );

    hp.value =
      Math.min(
        newMax,
        Math.max(
          0,
          newMax -
          missingHp
        )
      );
  }

  hp.max =
    newMax;

  hp.temp =
    Math.max(
      0,
      snapshot.temp
    );
}

/* ============================================================
 * MOVE / ABILITY STATE
 * ============================================================ */

function collectManagedItemState(
  actor
) {
  const state =
    new Map();

  for (
    const item
    of rawActorItems(actor)
  ) {
    if (
      !isManagedRawItem(
        item
      )
    ) {
      continue;
    }

    const scope =
      getRawModuleFlags(
        item
      );

    const sourceId =
      scope.sourceId;

    if (!sourceId) {
      continue;
    }

    state.set(
      `${scope.kind ?? "item"}:${sourceId}`,
      {
        spent:
          finiteNumber(
            item.system
              ?.uses
              ?.spent,
            0
          )
      }
    );
  }

  return state;
}

function restoreManagedItemState(
  items,
  state
) {
  for (
    const item
    of items
  ) {
    const scope =
      getRawModuleFlags(
        item
      );

    const sourceId =
      scope.sourceId;

    if (!sourceId) {
      continue;
    }

    const saved =
      state.get(
        `${scope.kind ?? "item"}:${sourceId}`
      );

    if (
      !saved ||
      !item.system?.uses
    ) {
      continue;
    }

    const max =
      finiteNumber(
        item.system.uses.max,
        Number.POSITIVE_INFINITY
      );

    item.system.uses.spent =
      Math.min(
        Math.max(
          0,
          saved.spent
        ),
        max
      );
  }
}

/* ============================================================
 * RAW EMBEDDED ITEM ACCESS
 * ============================================================ */

function rawActorItems(
  actor
) {
  return Array.isArray(
    actor?._source?.items
  )
    ? actor._source.items
    : [];
}

function rawManagedItemIds(
  actor
) {
  return rawActorItems(
    actor
  )
    .filter(
      isManagedRawItem
    )
    .map(
      item =>
        item._id
    )
    .filter(Boolean);
}

function isManagedRawItem(
  item
) {
  const scope =
    getRawModuleFlags(
      item
    );

  if (
    !scope ||
    !Object.keys(scope).length
  ) {
    return false;
  }

  /*
   * Moves y Abilities de versiones antiguas
   * eran gestionados por el Importer.
   *
   * Los documentos arrastrados desde los
   * Compendiums actuales llevan
   * importManaged=false y forman parte del
   * estado individual del Pokémon.
   *
   * Struggle mantiene importManaged=true,
   * por lo que sigue reconstruyéndose.
   */
  if (
    REIMPORT_MANAGED_ITEM_KINDS.has(
      scope.kind
    )
  ) {
    return (
      scope.importManaged !==
      false
    );
  }

  /*
   * Compatibilidad con Items Poke5e muy antiguos
   * que todavía no tenían "kind".
   */
  return (
    !scope.kind &&
    Boolean(
      scope.sourceId
    )
  );
}

function getRawModuleFlags(
  item
) {
  return (
    item?.flags?.[MODULE_ID] ??
    {}
  );
}

/* ============================================================
 * SAFE ITEM DELETION
 * ============================================================ */

async function deleteManagedItemsSafely(actor, ids) {
  const requestedIds = [...new Set(ids.filter(Boolean))];

  if (!requestedIds.length) {
    return;
  }

  console.debug(
    `[${MODULE_ID}] ${actor.name}: eliminando Items Poke5e`,
    requestedIds
  );

  /*
   * Primera estrategia:
   * API normal para Embedded Documents válidos.
   */
  try {
    await actor.deleteEmbeddedDocuments(
      "Item",
      requestedIds
    );
  } catch (error) {
    console.warn(
      `[${MODULE_ID}] ${actor.name}: ` +
      "deleteEmbeddedDocuments produjo un error.",
      error
    );
  }

  /*
   * MUY IMPORTANTE:
   *
   * No asumimos que la operación anterior haya eliminado
   * realmente todos los Items.
   *
   * Un Item inválido puede continuar existiendo en _source
   * aunque no aparezca normalmente en actor.items.
   */
  let remainingIds = findRawItemIds(
    actor,
    requestedIds
  );

  if (!remainingIds.length) {
    console.debug(
      `[${MODULE_ID}] ${actor.name}: ` +
      "Items eliminados mediante deleteEmbeddedDocuments."
    );

    return;
  }

  console.warn(
    `[${MODULE_ID}] ${actor.name}: ` +
    "quedan Items persistidos tras la eliminación normal.",
    remainingIds
  );

  /*
   * Segunda estrategia:
   *
   * Foundry permite recuperar explícitamente
   * Embedded Documents inválidos mediante:
   *
   * { invalid: true }
   */
  for (const id of remainingIds) {
    let item = null;

    try {
      item = actor.getEmbeddedDocument(
        "Item",
        id,
        {
          invalid: true,
          strict: false
        }
      );
    } catch (error) {
      console.warn(
        `[${MODULE_ID}] ${actor.name}: ` +
        `no se pudo recuperar el Item inválido ${id}.`,
        error
      );
    }

    if (!item) {
      continue;
    }

    try {
      console.warn(
        `[${MODULE_ID}] Eliminando Item inválido:`,
        {
          actor: actor.name,
          item: item.name,
          id: item.id,
          invalid: item.invalid
        }
      );

      await item.delete();
    } catch (error) {
      console.warn(
        `[${MODULE_ID}] ${actor.name}: ` +
        `item.delete() falló para ${id}.`,
        error
      );
    }
  }

  /*
   * Volvemos a comprobar la FUENTE REAL.
   */
  remainingIds = findRawItemIds(
    actor,
    requestedIds
  );

  if (!remainingIds.length) {
    console.debug(
      `[${MODULE_ID}] ${actor.name}: ` +
      "Items inválidos eliminados correctamente."
    );

    return;
  }

  /*
   * Tercera y última estrategia:
   *
   * Eliminación estática explícita con parent.
   */
  console.warn(
    `[${MODULE_ID}] ${actor.name}: ` +
    "intentando eliminación estática.",
    remainingIds
  );

  try {
    await Item.implementation.deleteDocuments(
      remainingIds,
      {
        parent: actor
      }
    );
  } catch (error) {
    console.error(
      `[${MODULE_ID}] ${actor.name}: ` +
      "falló la eliminación estática.",
      error
    );
  }

  /*
   * Comprobación definitiva.
   */
  remainingIds = findRawItemIds(
    actor,
    requestedIds
  );

  if (remainingIds.length) {
    throw new Error(
      `[${MODULE_ID}] No fue posible eliminar ` +
      `${remainingIds.length} Item(s) persistidos de ${actor.name}: ` +
      remainingIds.join(", ")
    );
  }

  console.log(
    `[${MODULE_ID}] ${actor.name}: ` +
    "limpieza de Items completada."
  );
}

function findRawItemIds(actor, ids) {
  const requested =
    new Set(ids);

  return rawActorItems(actor)
    .filter(
      item =>
        requested.has(
          item._id
        )
    )
    .map(
      item =>
        item._id
    )
    .filter(Boolean);
}
