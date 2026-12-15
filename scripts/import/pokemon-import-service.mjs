import { buildActorSource } from "./builder.mjs";
import { MODULE_ID, POKEMON_TYPES, TYPE_COLORS, TYPE_LABELS, getDocumentFlag, getWorldLanguage, isPoke5eActor, localized, normalizeLanguage, normalizeSr, normalizeType } from "./import-common.mjs";
import { updateActor } from "./pokemon-actor-sync.mjs";
import { repository, resolvePokemonDefinition } from "./pokemon-repository.mjs";

const ROOT_FOLDER_COLOR = "#D32F2F";

/* ============================================================
 * FOLDERS
 * ============================================================ */

class PokemonFolderService {
  constructor(language) {
    this.language = normalizeLanguage(language);
  }

  async prepareAllTypes() {
    const root = await this.#ensureRootFolder();

    for (const type of POKEMON_TYPES) {
      await this.#ensureTypeFolder(
        root,
        type
      );
    }

    return root;
  }

  async folderFor(pokemon) {
    const root = await this.#ensureRootFolder();

    const primaryType = normalizeType(
      pokemon.primaryType ??
      pokemon.types?.[0] ??
      "normal"
    );

    const typeFolder = await this.#ensureTypeFolder(
      root,
      primaryType
    );

    const srFolder = await this.#ensureSrFolder(
      typeFolder,
      pokemon.sr
    );

    return this.#ensureSpeciesFolder(
      srFolder,
      pokemon
    );
  }

  async #ensureRootFolder() {
    const existing = findFolder({
      kind: "pokemon-root",
      parentId: null
    });

    const name = "Pokemon";

    if (existing) {
      await updateFolderIfNeeded(
        existing,
        {
          name,
          color: ROOT_FOLDER_COLOR
        }
      );

      return existing;
    }

    return Folder.create({
      name,
      type: "Actor",
      folder: null,
      color: ROOT_FOLDER_COLOR,

      flags: {
        [MODULE_ID]: {
          kind: "pokemon-root"
        }
      }
    });
  }

  async #ensureTypeFolder(
    root,
    type
  ) {
    const normalizedType =
      POKEMON_TYPES.includes(type)
        ? type
        : "normal";

    const existing = findFolder({
      kind: "pokemon-type",
      parentId: root.id,

      predicate: folder =>
        folder.getFlag(
          MODULE_ID,
          "type"
        ) === normalizedType
    });

    const name =
      TYPE_LABELS[this.language][normalizedType] ??
      normalizedType;

    const color =
      TYPE_COLORS[normalizedType] ??
      null;

    if (existing) {
      await updateFolderIfNeeded(
        existing,
        {
          name,
          color
        }
      );

      return existing;
    }

    return Folder.create({
      name,
      type: "Actor",
      folder: root.id,
      color,

      flags: {
        [MODULE_ID]: {
          kind: "pokemon-type",
          type: normalizedType
        }
      }
    });
  }

  async #ensureSrFolder(
    typeFolder,
    sr
  ) {
    const srKey = normalizeSr(sr);

    const existing = findFolder({
      kind: "pokemon-sr",
      parentId: typeFolder.id,

      predicate: folder =>
        normalizeSr(
          folder.getFlag(
            MODULE_ID,
            "sr"
          )
        ) === srKey
    });

    const name = `SR ${srKey}`;

    if (existing) {
      await updateFolderIfNeeded(
        existing,
        {
          name,
          color: null
        }
      );

      return existing;
    }

    return Folder.create({
      name,
      type: "Actor",
      folder: typeFolder.id,
      color: null,

      flags: {
        [MODULE_ID]: {
          kind: "pokemon-sr",
          sr: srKey
        }
      }
    });
  }

  async #ensureSpeciesFolder(srFolder, pokemon) {
    const sourceId = String(pokemon.id);

    const existing = findFolder({
      kind: "pokemon-species",
      parentId: srFolder.id,
      predicate: folder =>
        String(
          folder.getFlag(
            MODULE_ID,
            "sourceId"
          ) ?? ""
        ) === sourceId
    });

    const name = localized(
      pokemon.name,
      this.language,
      sourceId
    );

    if (existing) {
      const changes = {};

      if (existing.name !== name) {
        changes.name = name;
      }

      if (existing.sorting !== "m") {
        changes.sorting = "m";
      }

      if (Object.keys(changes).length) {
        await existing.update(changes);
      }

      return existing;
    }

    return Folder.create({
      name,
      type: "Actor",
      folder: srFolder.id,
      color: null,
      sorting: "m",

      flags: {
        [MODULE_ID]: {
          kind: "pokemon-species",
          sourceId
        }
      }
    });
  }
}

/* ============================================================
 * IMPORT SERVICE
 * ============================================================ */

export class PokemonImportService {
  constructor(
    pokemonRepository,
    language
  ) {
    this.repository = pokemonRepository;
    this.language = normalizeLanguage(language);
    this.folders = new PokemonFolderService(
      this.language
    );
  }

  async prepare() {
    await this.repository.load();
    await this.folders.prepareAllTypes();
  }

  async importPokemon(
    pokemon,
    {
      updateExisting = false,
      createNewInstance = false,
      targetActor = null,
      level = null,
      abilityScoreGains = null,
      abilityScoreBase = null,
      additionalSavingThrows = null,
      additionalSkillProficiencies = null,
      allowSpeciesChange = false
    } = {}
  ) {
    if (!pokemon?.id) {
      throw new Error(
        "Pokémon inválido."
      );
    }

    const importLevel =
      clampPokemonLevel(
        pokemon,
        level ??
        pokemon.minimumLevel
      );

    const explicitTarget =
      targetActor ??
      null;


    if (
      explicitTarget &&
      createNewInstance
    ) {

      throw new Error(
        "targetActor y createNewInstance no pueden utilizarse simultáneamente."
      );
    }


    if (
      explicitTarget
    ) {

      const targetSourceId =
        String(
          getDocumentFlag(
            explicitTarget,
            "sourceId"
          ) ??
          ""
        );


      const speciesMatches =
        targetSourceId ===
          String(
            pokemon.id
          );


      if (
        explicitTarget.documentName !==
          "Actor" ||
        (
          !speciesMatches &&
          !allowSpeciesChange
        )
      ) {

        throw new Error(
          "targetActor no corresponde al Pokémon solicitado."
        );
      }
    }


    const existing =
      explicitTarget ??
      (
        createNewInstance
          ? null
          : resolvePokemonImportTarget(
              pokemon.id,
              importLevel,
              {
                updateExisting
              }
            )
      );


    if (
      existing &&
      !updateExisting &&
      !explicitTarget
    ) {

      return {
        status:
          "skipped",

        actor:
          existing,

        pokemon,

        level:
          importLevel
      };
    }

    if (
      existing &&
      !updateExisting
    ) {
      return {
        status: "skipped",
        actor: existing,
        pokemon,
        level: importLevel
      };
    }

    const folder =
      await this.folders.folderFor(
        pokemon
      );

    const existingProgression =
      existing
        ? getDocumentFlag(
            existing,
            "pokemonProgression"
          ) ??
          {}
        : {};


    const retainedProficiencies =
      existingProgression
        .retainedProficiencies &&
      typeof existingProgression
        .retainedProficiencies ===
          "object"
        ? existingProgression
            .retainedProficiencies
        : {};


    const resolvedAbilityScoreGains =
      abilityScoreGains == null
        ? foundry.utils.deepClone(
            existingProgression
              .abilityScoreGains ??
            {}
          )
        : foundry.utils.deepClone(
            abilityScoreGains
          );


    const resolvedAbilityScoreBase =
      abilityScoreBase == null
        ? foundry.utils.deepClone(
            existingProgression
              .abilityScoreBase ??
            {}
          )
        : foundry.utils.deepClone(
            abilityScoreBase
          );


    const resolvedAdditionalSavingThrows =
      additionalSavingThrows == null
        ? foundry.utils.deepClone(
            retainedProficiencies
              .savingThrows ??
            []
          )
        : foundry.utils.deepClone(
            additionalSavingThrows
          );


    const resolvedAdditionalSkillProficiencies =
      additionalSkillProficiencies == null
        ? foundry.utils.deepClone(
            retainedProficiencies
              .skills ??
            {}
          )
        : foundry.utils.deepClone(
            additionalSkillProficiencies
          );

    /*
    * Primero construimos el source.
    *
    * Solo después de esto podemos consultar
    * source.flags para validar el nivel que
    * produjo el Builder.
    */
    const source =
      buildActorSource({
        pokemon,

        moves:
          this.repository.moves,

        abilities:
          this.repository.abilities,

        language:
          this.language,

        level:
          importLevel,

        abilityScoreGains:
          resolvedAbilityScoreGains,

        abilityScoreBase:
          resolvedAbilityScoreBase,

        additionalSavingThrows:
          resolvedAdditionalSavingThrows,

        additionalSkillProficiencies:
          resolvedAdditionalSkillProficiencies,
      });

    /*
    * Contrato Importer -> Builder.
    *
    * Si el Importer pidió un nivel concreto,
    * el Builder debe producir exactamente
    * ese mismo nivel.
    */
    const builtLevel =
      Number(
        source?.flags
          ?.[MODULE_ID]
          ?.level
      );

    if (
      !Number.isFinite(
        builtLevel
      ) ||
      builtLevel !==
        importLevel
    ) {
      throw new Error(
        `[${MODULE_ID}] Nivel inconsistente para ${pokemon.id}: ` +
        `Importer=${importLevel}, Builder=${String(builtLevel)}.`
      );
    }

    const placement =
      resolvePokemonImportPlacement(
        existing,
        folder,
        importLevel
      );

    source.folder =
      placement.folderId;

    source.sort =
      placement.sort;

    if (existing) {
      const actor =
        await updateActor(
          existing,
          source
        );

      return {
        status: "updated",
        actor,
        pokemon,
        level: importLevel
      };
    }

    const actor =
      await Actor.create(
        source,
        {
          renderSheet: false
        }
      );

    return {
      status: "created",
      actor,
      pokemon,
      level: importLevel
    };
  }
}

export async function importPokemon(
  idOrPokemon,
  options = {}
) {
  await repository.load();

  const pokemon =
    await resolvePokemonDefinition(
      idOrPokemon
    );

  if (!pokemon) {
    throw new Error(
      `Pokémon no encontrado: ${idOrPokemon}`
    );
  }

  const language =
    normalizeLanguage(
      options.language ??
      getWorldLanguage()
    );

  const service =
    new PokemonImportService(
      repository,
      language
    );

  await service.prepare();

  return service.importPokemon(
    pokemon,
    {
      updateExisting:
        Boolean(
          options.updateExisting
        ),

      createNewInstance:
        Boolean(
          options.createNewInstance
        ),

      targetActor:
        options.targetActor ??
        null,

      level:
        options.level ??
        pokemon.minimumLevel,

      abilityScoreGains:
        options.abilityScoreGains ??
        null,

      abilityScoreBase:
        options.abilityScoreBase ??
        null,

      additionalSavingThrows:
        options.additionalSavingThrows ??
        null,

      additionalSkillProficiencies:
        options.additionalSkillProficiencies ??
        null,
    }
  );
}

export async function rebuildPokemonAsSpecies(
  targetActor,
  idOrPokemon,
  options = {}
) {

  if (
    targetActor?.documentName !==
      "Actor" ||
    !isPoke5eActor(
      targetActor
    )
  ) {

    throw new Error(
      "rebuildPokemonAsSpecies requiere un Actor Pokémon Poke5e."
    );
  }


  await repository.load();


  const pokemon =
    await resolvePokemonDefinition(
      idOrPokemon
    );


  if (!pokemon?.id) {

    throw new Error(
      `Pokémon no encontrado: ${String(idOrPokemon)}`
    );
  }


  const currentLevel =
    getActorPokemonLevel(
      targetActor
    );


  const requestedLevel =
    Number(
      options.level ??
      currentLevel
    );


  if (
    !Number.isInteger(
      requestedLevel
    ) ||
    requestedLevel < 1 ||
    requestedLevel > 20
  ) {

    throw new Error(
      `${targetActor.name} no posee un nivel válido para reconstrucción de especie.`
    );
  }


  const minimumLevel =
    getPokemonMinimumLevel(
      pokemon
    );


  if (
    requestedLevel <
      minimumLevel
  ) {

    throw new Error(
      `${pokemon.id} requiere como mínimo Nv. ${minimumLevel}.`
    );
  }


  const language =
    normalizeLanguage(
      options.language ??
      getWorldLanguage()
    );


  const service =
    new PokemonImportService(
      repository,
      language
    );


  await service.prepare();


  const result =
    await service.importPokemon(
      pokemon,
      {
        updateExisting:
          true,

        targetActor,

        level:
          requestedLevel,

        abilityScoreGains:
          options
            .abilityScoreGains ??
          null,

        abilityScoreBase:
          options
            .abilityScoreBase ??
          null,

        additionalSavingThrows:
          options
            .additionalSavingThrows ??
          null,

        additionalSkillProficiencies:
          options
            .additionalSkillProficiencies ??
          null,

        allowSpeciesChange:
          true
      }
    );


  const updatedActor =
    result?.actor ??
    targetActor;


  if (
    updatedActor.uuid !==
      targetActor.uuid ||
    String(
      getDocumentFlag(
        updatedActor,
        "sourceId"
      ) ??
      ""
    ) !==
      String(
        pokemon.id
      )
  ) {

    throw new Error(
      "La reconstrucción de especie no conservó la instancia esperada."
    );
  }


  return result;
}

/* ============================================================
 * INVALID FORMULA DETECTION
 * ============================================================ */





/* ============================================================
 * ACTOR LOOKUP
 * ============================================================ */

function pokemonImportKey(
  sourceId,
  level
) {
  return `${sourceId}@${level}`;
}

export function findPokemonActors(
  sourceId,
  level
) {
  const id =
    String(
      sourceId
    );


  const normalizedLevel =
    Math.trunc(
      Number(
        level
      )
    );


  if (
    !Number.isFinite(
      normalizedLevel
    )
  ) {
    return [];
  }


  const importKey =
    pokemonImportKey(
      id,
      normalizedLevel
    );


  return game.actors.filter(
    actor => {

      /*
       * Un Actor creado específicamente para
       * Encounter Planner no es una instancia
       * libre del Importador general.
       */
      if (
        isEncounterPokemonActor(
          actor
        )
      ) {
        return false;
      }


      const actorImportKey =
        getDocumentFlag(
          actor,
          "importKey"
        );


      if (
        actorImportKey ===
        importKey
      ) {
        return true;
      }


      /*
       * Compatibilidad con Actors anteriores
       * a importKey.
       */
      const actorSourceId =
        String(
          getDocumentFlag(
            actor,
            "sourceId"
          ) ??
          ""
        );


      const actorLevel =
        Number(
          getDocumentFlag(
            actor,
            "level"
          )
        );


      return (
        actorSourceId ===
          id &&

        actorLevel ===
          normalizedLevel
      );
    }
  );
}

function isEncounterPokemonActor(
  actor
) {
  return Boolean(
    getDocumentFlag(
      actor,
      "encounter"
    )?.key
  );
}

function selectPreferredPokemonActor(
  actors
) {
  const unowned =
    actors.filter(
      actor =>
        !getDocumentFlag(
          actor,
          "trainerOwnerUuid"
        )
    );

  return unowned.length === 1
    ? unowned[0]
    : null;
}

function resolvePokemonImportTarget(
  sourceId,
  level,
  {
    updateExisting = false
  } = {}
) {
  const matches =
    findPokemonActors(
      sourceId,
      level
    );

  if (!matches.length) {
    return null;
  }

  /*
   * Comportamiento histórico:
   * si ya existe y no se pidió actualizar,
   * importPokemon() lo marcará como skipped.
   */
  if (!updateExisting) {
    return matches[0];
  }

  /*
   * Nunca elegimos automáticamente un Pokémon
   * perteneciente a un Trainer.
   *
   * Solo se permite actualización automática
   * cuando existe exactamente UNA instancia libre.
   */
  const preferred =
    selectPreferredPokemonActor(
      matches
    );

  if (preferred) {
    return preferred;
  }

  const unownedCount =
    matches.filter(
      actor =>
        !getDocumentFlag(
          actor,
          "trainerOwnerUuid"
        )
    ).length;

  if (!unownedCount) {
    throw new Error(
      `[${MODULE_ID}] ${sourceId} Nv. ${level} ya existe, ` +
      "pero todas sus instancias pertenecen a Trainers. " +
      'Usa "Crear nueva instancia aunque ya exista".'
    );
  }

  throw new Error(
    `[${MODULE_ID}] Existen ${unownedCount} instancias libres de ` +
    `${sourceId} al nivel ${level}. ` +
    "No se puede elegir automáticamente cuál actualizar."
  );
}

export function getPokemonMinimumLevel(pokemon) {
  const minimum =
    Number(pokemon?.minimumLevel);

  if (!Number.isFinite(minimum)) {
    return 1;
  }

  return Math.min(
    20,
    Math.max(
      1,
      Math.trunc(minimum)
    )
  );
}

export function clampPokemonLevel(pokemon, value) {
  const minimum =
    getPokemonMinimumLevel(pokemon);

  const numeric =
    Number(value);

  if (!Number.isFinite(numeric)) {
    return minimum;
  }

  return Math.min(
    20,
    Math.max(
      minimum,
      Math.trunc(numeric)
    )
  );
}

function getActorPokemonLevel(actor) {
  if (!actor) {
    return null;
  }

  const flagLevel =
    Number(
      getDocumentFlag(
        actor,
        "level"
      )
    );

  if (Number.isFinite(flagLevel)) {
    return Math.trunc(flagLevel);
  }

  return null;
}

export function getPokemonImportLevel(
  state,
  pokemon
) {
  const id =
    String(
      pokemon.id
    );

  if (
    state.levels.has(id)
  ) {
    return clampPokemonLevel(
      pokemon,
      state.levels.get(id)
    );
  }

  return getPokemonMinimumLevel(
    pokemon
  );
}

/* ============================================================
 * FOLDER HELPERS
 * ============================================================ */

function resolvePokemonImportPlacement(
  existingActor,
  defaultFolder,
  importLevel
) {
  const trainerOwnerUuid =
    existingActor
      ? getDocumentFlag(
          existingActor,
          "trainerOwnerUuid"
        )
      : null;

  if (
    existingActor &&
    trainerOwnerUuid
  ) {
    return {
      folderId:
        existingActor.folder?.id ??
        null,

      sort:
        existingActor.sort
    };
  }

  return {
    folderId:
      defaultFolder.id,

    sort:
      importLevel * 100000
  };
}

function findFolder({
  kind,
  parentId,
  predicate = () => true
}) {
  return (
    game.folders.find(
      folder => {
        if (
          folder.type !==
          "Actor"
        ) {
          return false;
        }

        if (
          folder.getFlag(
            MODULE_ID,
            "kind"
          ) !== kind
        ) {
          return false;
        }

        if (
          folderParentId(
            folder
          ) !== parentId
        ) {
          return false;
        }

        return predicate(
          folder
        );
      }
    ) ??
    null
  );
}

function folderParentId(
  folder
) {
  const parent =
    folder?.folder;

  if (!parent) {
    return null;
  }

  return typeof parent ===
    "string"
    ? parent
    : parent.id ??
      null;
}

async function updateFolderIfNeeded(
  folder,
  {
    name,
    color
  }
) {
  const changes = {};

  if (
    folder.name !== name
  ) {
    changes.name =
      name;
  }

  if (
    (folder.color ?? null) !==
    (color ?? null)
  ) {
    changes.color =
      color ??
      null;
  }

  if (
    Object.keys(changes).length
  ) {
    await folder.update(
      changes
    );
  }
}

/* ============================================================
 * NOTIFICATIONS
 * ============================================================ */

export function notifyImportResults(
  results
) {
  const message = [
    `${results.created} creado(s)`,
    `${results.updated} actualizado(s)`,
    `${results.skipped} omitido(s)`,
    `${results.failed} error(es)`
  ].join(" · ");

  if (
    results.failed
  ) {
    ui.notifications.warn(
      `Poke5e: ${message}`
    );
  } else {
    ui.notifications.info(
      `Poke5e: ${message}`
    );
  }
}
