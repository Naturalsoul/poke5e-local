import { fakemonRepository } from "./fakemon-repository.mjs";
import { getOfficialTemplateSpecies } from "./fakemon-template-service.mjs";
import { getLanguage as currentLanguage } from "../core/i18n.mjs";
import { ABILITY_IDS, renderBackupFilePicker, renderOfficialTemplatePicker } from "./fakemon-studio-markup.mjs";
import { emptyToNull, groupLevelMoves, readCheckedValues, readRows, splitCsv, uniqueStrings } from "./fakemon-studio-drafts.mjs";

const { DialogV2 } = foundry.applications.api;

export function readStudioDraftForm(element, state) {

  const root =
    element;


  const value =
    role =>
      root
        .querySelector(
          `[data-role="${role}"]`
        )
        ?.value ??
      "";


  const checked =
    role =>
      Boolean(
        root
          .querySelector(
            `[data-role="${role}"]`
          )
          ?.checked
      );


  const primaryType =
    value(
      "primary-type"
    );


  const secondaryType =
    value(
      "secondary-type"
    );


  const types = [
    primaryType,
    secondaryType
  ].filter(
    (
      type,
      index,
      values
    ) =>
      type &&
      values.indexOf(
        type
      ) ===
        index
  );


  const attributes =
    Object.fromEntries(
      ABILITY_IDS.map(
        abilityId => [
          abilityId,

          value(
            `attribute-${abilityId}`
          )
        ]
      )
    );


  const abilities =
    readRows(
      root,
      "ability-row",
      row => ({
        id:
          row
            .querySelector(
              '[data-field="id"]'
            )
            ?.value ??
          "",

        hidden:
          Boolean(
            row
              .querySelector(
                '[data-field="hidden"]'
              )
              ?.checked
          )
      })
    );


  const levelMoves =
    readRows(
      root,
      "level-move-row",
      row => ({
        level:
          row
            .querySelector(
              '[data-field="level"]'
            )
            ?.value ??
          "",

        moveId:
          row
            .querySelector(
              '[data-field="moveId"]'
            )
            ?.value ??
          ""
      })
    );

  const eggMoveIds =
    readRows(
      root,
      "egg-move-row",
      row =>
        row
          .querySelector(
            '[data-field="moveId"]'
          )
          ?.value ??
        ""
    );

  const tms =
    readRows(
      root,
      "tm-row",
      row => ({
        id:
          row
            .querySelector(
              '[data-field="id"]'
            )
            ?.value ??
          "",

        moveId:
          row
            .querySelector(
              '[data-field="moveId"]'
            )
            ?.value ??
          "",

        cost:
          row
            .querySelector(
              '[data-field="cost"]'
            )
            ?.value ??
          "",

        source:
          "moves.json"
      })
    );


  const speeds =
    readRows(
      root,
      "speed-row",
      row => ({
        type:
          row
            .querySelector(
              '[data-field="type"]'
            )
            ?.value ??
          "",

        value:
          row
            .querySelector(
              '[data-field="value"]'
            )
            ?.value ??
          "",

        unit:
          row
            .querySelector(
              '[data-field="unit"]'
            )
            ?.value ??
          "ft"
      })
    );


  const senses =
    readRows(
      root,
      "sense-row",
      row => ({
        type:
          row
            .querySelector(
              '[data-field="type"]'
            )
            ?.value ??
          "",

        value:
          row
            .querySelector(
              '[data-field="value"]'
            )
            ?.value ??
          ""
      })
    );


  return {
    species: {
      id:
        value(
          "species-id"
        ),

      name:
        value(
          "species-name"
        ),

      dexNumber:
        value(
          "dex-number"
        ),

      description: {
        es:
          value(
            "description-es"
          ),

        en:
          value(
            "description-en"
          )
      },

      types,
      primaryType,

      size:
        value(
          "size"
        ),

      sr:
        value(
          "sr"
        ),

      minimumLevel:
        value(
          "minimum-level"
        ),

      biology: {
        eggGroups:
          splitCsv(
            value(
              "egg-groups"
            )
          ),

        genderRatio:
          value(
            "gender-ratio"
          )
      },

      combat: {
        ac:
          value(
            "ac"
          ),

        hp:
          value(
            "hp"
          ),

        hitDie:
          value(
            "hit-die"
          ),

        attributes,

        speed:
          speeds,

        skills:
          uniqueStrings([
            ...readCheckedValues(
              root,
              "skill-choice"
            ),

            ...splitCsv(
              value(
                "skills-extra"
              )
            )
          ]),

        savingThrows:
          readCheckedValues(
            root,
            "saving-throw-choice"
          ),

        senses
      },

      abilities,

      learnset: {
        level:
          groupLevelMoves(
            levelMoves
          ),

        eggMoveIds,

        tms
      },

      media: {
        portrait:
          emptyToNull(
            value(
              "portrait"
            )
          ),

        token:
          emptyToNull(
            value(
              "token"
            )
          ),

        tokenAnimated:
          emptyToNull(
            value(
              "token-animated"
            )
          ),

        portraitShiny:
          emptyToNull(
            value(
              "portrait-shiny"
            )
          ),

        tokenShiny:
          emptyToNull(
            value(
              "token-shiny"
            )
          ),

        tokenShinyAnimated:
          emptyToNull(
            value(
              "token-shiny-animated"
            )
          )
      },

      habitat: {
        nativeRegion:
          value(
            "native-region"
          ),

        regions:
          splitCsv(
            value(
              "regions"
            )
          ),

        biomes:
          splitCsv(
            value(
              "biomes"
            )
          )
      },

      evolutionRefs: {
        incoming:
          [],

        outgoing:
          []
      }
    },

    options: {
      enabled:
        checked(
          "enabled"
        ),

      encounters: {
        manual:
          checked(
            "encounter-manual"
          ),

        /*
        * Los encuentros aleatorios no forman parte
        * de la UI actual del Fakemon Studio.
        *
        * Conservamos su estado persistido para que
        * un cambio visual no modifique datos.
        */
        wildRandom:
          state
            .options
            ?.encounters
            ?.wildRandom ===
              true,

        trainerRandom:
          state
            .options
            ?.encounters
            ?.trainerRandom !==
              false
      }
    }
  };
}

export async function promptBackupFile() {
  return DialogV2.prompt({
    classes: [
      "poke5e-fakemon-backup-dialog"
    ],

    window: {
      title:
        "Seleccionar backup Fakemon"
    },

    position: {
      width:
        560
    },

    content:
      renderBackupFilePicker(),

    ok: {
      label:
        "Analizar backup",

      callback:
        (...callbackArgs) => {

          const button =
            callbackArgs[1];

          const input =
            button.form
              ?.elements
              ?.backupFile;


          return (
            input?.files?.[0] ??
            null
          );
        }
    },

    rejectClose:
      false,

    modal:
      true
  });
}

export async function promptOfficialTemplate(database) {
  const species =
    getOfficialTemplateSpecies(
      database
    );


  if (!species.length) {

    ui.notifications.warn(
      "No hay Pokémon Poke5e disponibles para usar como base."
    );

    return null;
  }


  const speciesId =
    await DialogV2.prompt({
      classes: [
        "poke5e-fakemon-template-dialog"
      ],

      window: {
        title:
          "Crear Fakemon desde Pokémon"
      },

      position: {
        width:
          560
      },

      content:
        renderOfficialTemplatePicker(
          species,
          currentLanguage()
        ),

      ok: {
        label:
          "Crear borrador",

        callback:
          (...callbackArgs) => {

            const button =
              callbackArgs[1];


            return String(
              button.form
                ?.elements
                ?.sourceId
                ?.value ??
              ""
            ).trim();
          }
      },

      rejectClose:
        false,

      modal:
        true
    });


  if (!speciesId) {
    return null;
  }


  const selected =
    species.find(
      entry =>
        String(
          entry.id
        ) ===
          speciesId
    );


  if (!selected) {

    ui.notifications.warn(
      "Selecciona un Pokémon Poke5e válido del catálogo."
    );

    return null;
  }


  return selected;
}

export function assertSaveIdentity(database, state, speciesId) {

  const customIds =
    new Set(
      fakemonRepository.species.map(
        entry =>
          entry.id
      )
    );


  const officialCollision =
    (
      database
        ?.pokemon ??
      []
    ).some(
      entry =>
        String(
          entry.id
        ) ===
          speciesId &&
        !customIds.has(
          speciesId
        )
    );


  if (
    officialCollision
  ) {

    throw new Error(
      `El ID ${speciesId} pertenece al catálogo Poke5e y no puede sobrescribirse.`
    );
  }


  if (
    state
      .originalId &&
    speciesId !==
      state
        .originalId
  ) {

    throw new Error(
      "El ID canónico queda bloqueado al editar. Usa Duplicar para crear otro ID."
    );
  }


  if (
    customIds.has(
      speciesId
    ) &&
    speciesId !==
      state
        .originalId
  ) {

    throw new Error(
      `Ya existe un Fakemon con ID ${speciesId}.`
    );
  }
}

export function catalogMove(database, sourceId) {

  const moveId =
    String(
      sourceId ??
      ""
    )
      .trim()
      .toLowerCase();


  if (!moveId) {
    return null;
  }


  const move =
    (
      database
        ?.moves ??
      []
    ).find(
      entry =>
        String(
          entry?.id ??
          ""
        ) ===
        moveId
    );


  if (!move) {

    ui.notifications.warn(
      `El Move ${moveId} no existe en el catálogo Poke5e cargado.`
    );

    return null;
  }


  return move;
}
