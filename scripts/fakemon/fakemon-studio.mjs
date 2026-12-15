import { escapeHtml } from "../core/html.mjs";
import { importPokemon } from "../import/pokemon-import-service.mjs";
import { loadDatabase } from "../import/pokemon-repository.mjs";
import {
  normalizeFakemonOptions,
  normalizeFakemonSpecies
} from "./fakemon-model.mjs";
import {
  fakemonRepository
} from "./fakemon-repository.mjs";
import {
  FakemonEvolutionEditor
} from "./fakemon-evolution-editor.mjs";
import { bindFakemonMediaEditor } from "./fakemon-media-editor.mjs";
import { bindFakemonIdentityUi } from "./fakemon-identity-ui.mjs";
import {
  bindFakemonReferenceUi
} from "./fakemon-reference-ui.mjs";
import {
  bindFakemonInlineValidationUi
} from "./fakemon-inline-validation-ui.mjs";
import { bindFakemonAbilityDrop } from "./fakemon-moves-abilities-ui.mjs";
import { bindFakemonMoveDrops } from "./fakemon-move-editor-ui.mjs";
import {
  createFakemonDraftFromOfficial,
  getOfficialTemplateSpecies
} from "./fakemon-template-service.mjs";
import {
  runFakemonDesignWizard
} from "./fakemon-wizard.mjs";
import {
  applyFakemonWizardRecommendation
} from "./fakemon-wizard-draft-service.mjs";
import {
  preflightFakemonBackup,
  readFakemonBackupFile,
  saveFakemonBackup
} from "./fakemon-backup-service.mjs";
import {
  validateFakemonEvolutionDefinition
} from "./fakemon-evolution-service.mjs";
import { getLanguage as currentLanguage } from "../core/i18n.mjs";
import { ABILITY_IDS, STUDIO_TABS, catalogNameMap, localizedCatalogName, renderBackupFilePicker, renderBackupRestoreConfirmation, renderEmptyEditor, renderOfficialTemplatePicker, renderSpeciesList } from "./fakemon-studio-markup.mjs";
import { collectionForAction, collectionForRemoveAction, compareSpecies, createDefaultDraft, createEditableDraft, emptyToNull, groupLevelMoves, nextCopyId, normalizeSearch, readCheckedValues, readRows, splitCsv, uniqueStrings, validateSpeciesReferences } from "./fakemon-studio-drafts.mjs";
import { renderEditor } from "./fakemon-studio-editor-markup.mjs";

const MODULE_ID =
  "poke5e-local";

const {
  ApplicationV2,
  DialogV2
} =
  foundry.applications.api;

let studioApp =
  null;

/* ============================================================
 * APPLICATION
 * ============================================================ */

class FakemonStudio
  extends ApplicationV2 {

  static DEFAULT_OPTIONS = {
    id:
      "poke5e-fakemon-studio",

    classes: [
      "poke5e-fakemon-studio"
    ],

    tagName:
      "div",

    position: {
      width:
        1220,

      height:
        760
    },

    window: {
      frame:
        true,

      positioned:
        true,

      resizable:
        true,

      title:
        "Fakemon Studio",

      icon:
        "poke5e-icon-pokedex-window"
    }
  };


  constructor(
    options = {}
  ) {
    super(
      options
    );

    this._studioState = {
      search:
        "",

      activeTab:
        "general",

      selectedId:
        null,

      originalId:
        null,

      draft:
        null,

      options:
        normalizeFakemonOptions(),

      validation:
        null,

      dirty:
        false,

      pendingEvolution:
        null,

      busy:
        false
    };

    this.database =
      null;

    this.evolutionEditor =
      new FakemonEvolutionEditor();

    this._pendingScrollState =
      null;

    this._resetWorkspaceScrollOnNextRender =
      false;
  }

  async close(
    options = {}
  ) {

    if (
      !await this.#confirmDiscardWork()
    ) {
      return this;
    }


    return super.close(
      options
    );
  }

  async _prepareContext() {

    await fakemonRepository.load();

    this.database =
      await loadDatabase();


    const species =
      fakemonRepository.species
        .sort(
          compareSpecies
        );


    return {
      species,

      totalCount:
        species.length,

      visibleCount:
        species.length,

      language:
        currentLanguage(),

      moves:
        this.database.moves ??
        [],

      abilities:
        this.database.abilities ??
        []
    };
  }


  async _renderHTML(
    context
  ) {

    const listMarkup =
      renderSpeciesList(
        context.species,
        this._studioState
          .selectedId,
        context.language
      );

    const evolutionMarkup =
      this._studioState.draft

        ? this.evolutionEditor.render({
            database:
              this.database,

            speciesId:
              this._studioState
                .originalId,

            language:
              context.language
          })

        : "";

    const editorMarkup =
      this._studioState.draft

        ? renderEditor({
            draft:
              this._studioState.draft,

            options:
              this._studioState.options,

            originalId:
              this._studioState.originalId,

            validation:
              this._studioState.validation,

            activeTab:
              this._studioState.activeTab,

            language:
              context.language,

            moves:
              context.moves,

            abilities:
              context.abilities,

            evolutionMarkup,

            dirty:
              this._studioState.dirty,

            busy:
              this._studioState.busy
          })

        : renderEmptyEditor();


    return `
      <section class="fakemon-studio__content">

        <aside class="fakemon-studio__sidebar">

          <header class="fakemon-studio__hero">

            <div>
              <small>
                Custom Species
              </small>

              <h2>
                Fakemon Studio
              </h2>
            </div>


            <div class="fakemon-studio__hero-actions">
              <button
                type="button"
                data-action="new-from-official"
                ${
                  this._studioState.busy
                    ? "disabled"
                    : ""
                }
              >
                <i class="fa-regular fa-clone"></i>
                Desde Pokémon
              </button>


              <button
                type="button"
                data-action="new-species"
                ${
                  this._studioState.busy
                    ? "disabled"
                    : ""
                }
              >
                <i class="fa-solid fa-plus"></i>
                Nuevo
              </button>

              <button
                type="button"
                class="fakemon-studio__wizard-launch"
                data-action="new-from-wizard"
                ${
                  this._studioState.busy
                    ? "disabled"
                    : ""
                }
              >
                <i class="fa-solid fa-wand-magic-sparkles"></i>
                Wizard guiado
              </button>

            </div>

          </header>


          <div class="fakemon-studio__search">

            <i class="fa-solid fa-magnifying-glass"></i>

            <input
              type="search"
              data-role="species-search"
              placeholder="Buscar Fakemon..."
              value="${escapeHtml(
                this._studioState.search
              )}"
            >

          </div>


          <div class="fakemon-studio__counter">
            ${context.visibleCount}/${context.totalCount} especies
          </div>

          <div class="fakemon-studio__backup-actions">
            <button
              type="button"
              data-action="export-backup"
              title="Exportar backup JSON"
              ${
                this._studioState.busy
                  ? "disabled"
                  : ""
              }
            >
              <i class="fa-solid fa-download"></i>
              Exportar
            </button>


            <button
              type="button"
              data-action="restore-backup"
              title="Restaurar backup JSON"
              ${
                this._studioState.busy
                  ? "disabled"
                  : ""
              }
            >
              <i class="fa-solid fa-upload"></i>
              Restaurar
            </button>

          </div>


          <div class="fakemon-studio__species-list">

            ${
              listMarkup ||
              `
                <div class="fakemon-studio__empty-list">

                  <i class="fa-solid fa-dna"></i>

                  <span>
                    No hay Fakemon guardados.
                  </span>

                </div>
              `
            }

          </div>

        </aside>


        <main class="fakemon-studio__workspace">

          ${editorMarkup}

        </main>

      </section>
    `;
  }


  _replaceHTML(
    result,
    content
  ) {

    this._pendingScrollState =
      captureStudioScrollState(
        content
      );


    if (
      this._resetWorkspaceScrollOnNextRender &&
      this._pendingScrollState
    ) {

      this._pendingScrollState.workspaceTop =
        0;
    }


    this._resetWorkspaceScrollOnNextRender =
      false;


    content.innerHTML =
      result;
  }


  async _onRender(
    context,
    options
  ) {

    await super._onRender(
      context,
      options
    );


    const root =
      this.element;


    root
      .querySelector(
        '[data-role="species-search"]'
      )
      ?.addEventListener(
        "input",
        event => {

          this._studioState.search =
            event.currentTarget.value;

          this.#applySearchFilter(
            root
          );
        }
      );

    root
      .querySelectorAll(
        '[data-action="switch-tab"]'
      )
      .forEach(
        button => {

          button.addEventListener(
            "click",
            () => {

              const tab =
                String(
                  button.dataset.tab ??
                  ""
                );


              if (
                !STUDIO_TABS.has(
                  tab
                ) ||
                tab ===
                  this._studioState.activeTab
              ) {
                return;
              }


              this.#activateTab(
                root,
                tab
              );
            }
          );
        }
      );

    root
      .querySelector(
        '[data-action="new-species"]'
      )
      ?.addEventListener(
        "click",
        async () => {

          if (
            !await this.#confirmDiscardWork()
          ) {
            return;
          }


          this.#newSpecies();
        }
      );

    root
      .querySelector(
        '[data-action="new-from-official"]'
      )
      ?.addEventListener(
        "click",
        async () => {

          if (
            !await this.#confirmDiscardWork()
          ) {
            return;
          }


          await this.#newSpeciesFromOfficial();
        }
      );

    root
      .querySelector(
        '[data-action="new-from-wizard"]'
      )
      ?.addEventListener(
        "click",
        () => {

          void this.#newSpeciesFromWizard();
        }
      );

    root
      .querySelector(
        '[data-action="export-backup"]'
      )
      ?.addEventListener(
        "click",
        () => {

          void this.#exportBackup();
        }
      );

    root
      .querySelector(
        '[data-action="restore-backup"]'
      )
      ?.addEventListener(
        "click",
        () => {

          void this.#restoreBackup();
        }
      );

    root
      .querySelectorAll(
        '[data-action="edit-species"]'
      )
      .forEach(
        button => {

          button.addEventListener(
            "click",
            async () => {

              if (
                !await this.#confirmDiscardWork()
              ) {
                return;
              }


              this.#editSpecies(
                button.dataset
                  .speciesId
              );
            }
          );
        }
      );


    root
      .querySelectorAll(
        '[data-action="duplicate-species"]'
      )
      .forEach(
        button => {

          button.addEventListener(
            "click",
            async () => {

              if (
                !await this.#confirmDiscardWork()
              ) {
                return;
              }


              this.#duplicateSpecies(
                button.dataset
                  .speciesId
              );
            }
          );
        }
      );


    root
      .querySelectorAll(
        '[data-action="delete-species"]'
      )
      .forEach(
        button => {

          button.addEventListener(
            "click",
            () => {

              void this.#deleteSpecies(
                button.dataset
                  .speciesId
              );
            }
          );
        }
      );


    root
      .querySelector(
        '[data-action="cancel-edit"]'
      )
      ?.addEventListener(
        "click",
        async () => {

          if (
            !await this.#confirmDiscardWork()
          ) {
            return;
          }


          this.#clearEditor();
        }
      );


    root
      .querySelector(
        '[data-action="validate-species"]'
      )
      ?.addEventListener(
        "click",
        () => {

          this.#validateDraft();
        }
      );


    root
      .querySelector(
        '[data-action="save-species"]'
      )
      ?.addEventListener(
        "click",
        () => {

          void this.#saveDraft();
        }
      );


    root
      .querySelector(
        '[data-action="import-species"]'
      )
      ?.addEventListener(
        "click",
        () => {

          void this.#importSpecies();
        }
      );


    this.#bindCollectionActions(
      root
    );

    bindFakemonMediaEditor(
      root
    );

    bindFakemonIdentityUi(
      root,
      {
        language:
          context.language
      }
    );

    bindFakemonReferenceUi(
      root,
      {
        moveLabels:
          catalogNameMap(
            context.moves,
            context.language
          ),

        abilityLabels:
          catalogNameMap(
            context.abilities,
            context.language
          )
      }
    );

    bindFakemonInlineValidationUi(
      root
    );

    bindFakemonAbilityDrop(
      root,
      {
        onAbilityDrop:
          ({
            sourceId
          }) => {

            this.#addDroppedAbility(
              root,
              sourceId
            );
          }
      }
    );

    bindFakemonMoveDrops(
      root,
      {
        onLevelMoveDrop:
          ({
            sourceId
          }) => {

            this.#addDroppedLevelMove(
              root,
              sourceId
            );
          },

        onEggMoveDrop:
          ({
            sourceId
          }) => {

            this.#addDroppedEggMove(
              root,
              sourceId
            );
          },

        onTmDrop:
          ({
            sourceId
          }) => {

            this.#addDroppedTm(
              root,
              sourceId
            );
          }
      }
    );

    this.#bindSpeciesDirtyTracking(
      root
    );

    this.evolutionEditor.bind(
      root,
      {
        database:
          this.database,

        speciesId:
          this._studioState
            .originalId,

        requestRender:
          () => {

            /*
            * Muy importante:
            * preservamos posibles cambios aún no
            * guardados en el formulario de especie
            * antes de reconstruir la UI por una
            * operación de Evolution.
            */
            this.#captureDraft();


            void this.render({
              force:
                true
            });
          }
      }
    );

    this.#applySearchFilter(
      root
    );

    restoreStudioScrollState(
      root,
      this._pendingScrollState
    );


    this._pendingScrollState =
      null;
  }

  /* ============================================================
  * UNSAVED CHANGES
  * ============================================================ */

  #bindSpeciesDirtyTracking(
    root
  ) {

    const editor =
      root.querySelector(
        ".fakemon-studio__editor"
      );


    if (!editor) {
      return;
    }


    const markDirty =
      event => {

        const target =
          event.target;


        if (
          !(target instanceof HTMLElement) ||
          !target.matches(
            "input, select, textarea"
          ) ||
          target.closest(
            ".fakemon-studio__evolution-editor"
          )
        ) {
          return;
        }


        this.#setSpeciesDirty(
          root,
          true
        );
      };


    editor.addEventListener(
      "input",
      markDirty
    );

    editor.addEventListener(
      "change",
      markDirty
    );


    this.#syncSpeciesDirtyIndicator(
      root
    );
  }


  #setSpeciesDirty(
    root,
    dirty
  ) {

    this._studioState.dirty =
      dirty ===
        true;


    this.#syncSpeciesDirtyIndicator(
      root
    );
  }


  #syncSpeciesDirtyIndicator(
    root
  ) {

    const indicator =
      root.querySelector(
        '[data-role="species-dirty-indicator"]'
      );


    if (!indicator) {
      return;
    }


    indicator.dataset.dirty =
      String(
        this._studioState.dirty ===
          true
      );
  }


  async #confirmDiscardWork() {
    const speciesDirty =
      this._studioState.dirty ===
        true;

    const evolutionDirty =
      this.evolutionEditor
        .hasUnsavedChanges();


    if (
      !speciesDirty &&
      !evolutionDirty
    ) {
      return true;
    }


    const pending =
      [];


    if (speciesDirty) {

      pending.push(
        "la especie"
      );
    }


    if (evolutionDirty) {

      pending.push(
        "la Evolution"
      );
    }


    const confirmed =
      await DialogV2.confirm({
        window: {
          title:
            "Cambios sin guardar"
        },

        content: `
          <p>
            Hay cambios sin guardar en
            <strong>
              ${escapeHtml(
                pending.join(
                  " y "
                )
              )}
            </strong>.
          </p>

          <p>
            Si continúas, esos cambios se perderán.
          </p>
        `,

        yes: {
          label:
            "Descartar cambios"
        },

        no: {
          label:
            "Conservar"
        },

        rejectClose:
          false,

        modal:
          true
      });


    return (
      confirmed ===
        true
    );
  }


  #capturePreservedDrafts() {

    this.#captureDraft();

    this.evolutionEditor
      .captureCurrentDraft(
        this.element
      );
  }

  /* ============================================================
  * TABS
  * ============================================================ */

  #activateTab(
    root,
    tab
  ) {

    if (
      !STUDIO_TABS.has(
        tab
      )
    ) {
      return;
    }


    this._studioState.activeTab =
      tab;


    root
      .querySelectorAll(
        '[data-action="switch-tab"]'
      )
      .forEach(
        button => {

          const active =
            button.dataset.tab ===
              tab;


          button.classList.toggle(
            "is-active",
            active
          );


          button.setAttribute(
            "aria-selected",
            String(
              active
            )
          );
        }
      );


    root
      .querySelectorAll(
        "[data-studio-tab]"
      )
      .forEach(
        panel => {

          panel.hidden =
            panel.dataset
              .studioTab !==
            tab;
        }
      );
  }

  /* ============================================================
   * SEARCH
   * ============================================================ */

  #applySearchFilter(
    root
  ) {

    const query =
      normalizeSearch(
        this._studioState.search
      );


    let visible =
      0;


    root
      .querySelectorAll(
        ".fakemon-studio__species-card"
      )
      .forEach(
        card => {

          const matches =
            !query ||
            String(
              card.dataset.search ??
              ""
            ).includes(
              query
            );


          card.hidden =
            !matches;


          if (matches) {
            visible +=
              1;
          }
        }
      );


    const counter =
      root.querySelector(
        ".fakemon-studio__counter"
      );


    if (counter) {

      counter.textContent =
        `${visible}/${fakemonRepository.species.length} especies`;
    }
  }

  /* ============================================================
  * BACKUP / RESTORE
  * ============================================================ */

  async #exportBackup() {
    if (
      this._studioState.busy
    ) {
      return;
    }


    try {

      const result =
        await saveFakemonBackup(
          fakemonRepository
            .snapshot()
        );


      if (
        result.cancelled
      ) {
        return;
      }


      if (
        this._studioState.dirty ||
        this.evolutionEditor
          .hasUnsavedChanges()
      ) {

        ui.notifications.warn(
          "El backup contiene solo cambios ya guardados."
        );
      }


      if (
        result.mode ===
          "download"
      ) {

        ui.notifications.warn(
          "Este entorno no permite elegir manualmente la ubicación; " +
          "se usó la carpeta de descargas configurada por el navegador."
        );
      }


      ui.notifications.info(
        `Backup exportado: ${result.summary.speciesCount} especies ` +
        `y ${result.summary.evolutionCount} Evolutions. ` +
        `Archivo: ${result.filename}.`
      );

    } catch (
      error
    ) {

      console.error(
        `[${MODULE_ID}] Error exportando backup Fakemon`,
        error
      );


      ui.notifications.error(
        error.message
      );
    }
  }

  async #restoreBackup() {
    if (
      this._studioState.busy
    ) {
      return;
    }


    const file =
      await this.#promptBackupFile();


    if (!file) {
      return;
    }


    let candidateStore;
    let summary;


    try {

      const parsed =
        await readFakemonBackupFile(
          file
        );


      const preflight =
        preflightFakemonBackup({
          candidateStore:
            parsed.store,

          currentStore:
            fakemonRepository
              .snapshot(),

          database:
            this.database
        });


      candidateStore =
        preflight.store;

      summary =
        preflight.summary;

    } catch (
      error
    ) {

      console.error(
        `[${MODULE_ID}] Backup Fakemon rechazado`,
        error
      );


      ui.notifications.error(
        error.message
      );

      return;
    }


    /*
    * El archivo ya pasó el preflight.
    * Recién ahora preguntamos por posibles drafts
    * sin guardar.
    */
    if (
      !await this.#confirmDiscardWork()
    ) {
      return;
    }


    const confirmed =
      await DialogV2.confirm({
        classes: [
          "poke5e-fakemon-backup-dialog"
        ],

        window: {
          title:
            "Restaurar backup Fakemon"
        },

        content:
          renderBackupRestoreConfirmation({
            filename:
              file.name,

            summary
          }),

        yes: {
          label:
            "Reemplazar catálogo"
        },

        no: {
          label:
            "Cancelar"
        },

        rejectClose:
          false,

        modal:
          true
      });


    if (
      confirmed !==
        true
    ) {
      return;
    }


    /*
    * Guardamos un snapshot previo incluso después
    * del preflight.
    *
    * Si ocurre un fallo inesperado después de
    * persistir, podemos revertir automáticamente.
    */
    const previousStore =
      fakemonRepository
        .snapshot();


    this._studioState.busy =
      true;


    let replaced =
      false;


    try {

      await fakemonRepository
        .replaceAll(
          candidateStore
        );


      replaced =
        true;


      await fakemonRepository
        .load();


      this.database =
        await loadDatabase();


      this.#resetEditorState();


      ui.notifications.info(
        `Backup restaurado: ${summary.speciesCount} especies ` +
        `y ${summary.evolutionCount} Evolutions.`
      );

    } catch (
      error
    ) {

      if (replaced) {

        try {

          await fakemonRepository
            .replaceAll(
              previousStore
            );


          await fakemonRepository
            .load();


          this.database =
            await loadDatabase();

        } catch (
          rollbackError
        ) {

          console.error(
            `[${MODULE_ID}] Error revirtiendo restauración de backup`,
            rollbackError
          );


          ui.notifications.error(
            "La restauración falló y no fue posible revertirla automáticamente."
          );
        }
      }


      console.error(
        `[${MODULE_ID}] Error restaurando backup Fakemon`,
        error
      );


      ui.notifications.error(
        `No se pudo restaurar el backup: ${error.message}`
      );

    } finally {

      this._studioState.busy =
        false;


      await this.render({
        force:
          true
      });
    }
  }

  async #promptBackupFile() {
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

  /* ============================================================
   * SPECIES CRUD
   * ============================================================ */

    async #newSpeciesFromWizard() {
      const wizardResult =
        await runFakemonDesignWizard({
          database:
            this.database,

          customSpecies:
            fakemonRepository.species,

          language:
            currentLanguage()
        });


      if (!wizardResult) {
        return;
      }


      /*
      * El Wizard no toca el draft actual.
      *
      * Solo cuando el usuario acepta el resultado
      * preguntamos por cambios sin guardar.
      */
      if (
        !await this.#confirmDiscardWork()
      ) {
        return;
      }


      const defaultAbilityId =
        String(
          this.database
            ?.abilities
            ?.[0]
            ?.id ??
          ""
        ).trim();


      if (!defaultAbilityId) {

        ui.notifications.error(
          "El catálogo Poke5e no contiene Abilities para crear el borrador del Wizard."
        );

        return;
      }


      let draft;


      try {

        draft =
          applyFakemonWizardRecommendation({
            baseDraft:
              createDefaultDraft(
                defaultAbilityId
              ),

            wizardResult
          });

      } catch (
        error
      ) {

        console.error(
          `[${MODULE_ID}] Error aplicando recomendación del Fakemon Wizard`,
          error
        );


        ui.notifications.error(
          error.message
        );

        return;
      }


      const comparables =
        wizardResult
          .recommendation
          .comparables
          .slice(
            0,
            3
          )
          .map(
            entry =>
              entry.name
          )
          .join(
            ", "
          );


      this.evolutionEditor.reset();


      /*
      * v3.0.2 termina en la selección de catálogo.
      * Abrimos Moves & Abilities para que el GM
      * pueda revisar inmediatamente el resultado.
      */
      this._studioState.activeTab =
        "moves";


      this._studioState.selectedId =
        null;


      /*
      * Sigue siendo una especie NUEVA.
      * El ID canónico permanece editable.
      */
      this._studioState.originalId =
        null;


      this._studioState.draft =
        createEditableDraft(
          draft
        );


      this._studioState.options =
        normalizeFakemonOptions();

      this._studioState.pendingEvolution =
        wizardResult.pendingEvolution
          ? foundry.utils.deepClone(
              wizardResult.pendingEvolution
            )
          : null;

      const levelMoveCount =
        (
          draft.learnset
            ?.level ??
          []
        ).reduce(
          (
            total,
            group
          ) =>
            total +
            (
              group?.moveIds
                ?.length ??
              0
            ),
          0
        );

      this._studioState.validation = {
        kind:
          "info",

        message:
          `Borrador generado por Fakemon Wizard. ` +
          `SR ${draft.sr} · Nv. mínimo ${draft.minimumLevel}. ` +
          `${draft.abilities.length} Abilities · ` +
          `${levelMoveCount} Moves · ` +
          `${draft.learnset?.eggMoveIds?.length ?? 0} Egg · ` +
          `${draft.learnset?.tms?.length ?? 0} TMs. ` +
          `Referencias: ${comparables || "sin comparables visibles"}.`
      };


      /*
      * Todavía no existe en Repository.
      */
      this._studioState.dirty =
        true;


      this.#resetWorkspaceScroll();


      void this.render({
        force:
          true
      });
    }

  async #newSpeciesFromOfficial() {
    const sourceSpecies =
      await this.#promptOfficialTemplate();


    if (!sourceSpecies) {
      return;
    }


    /*
    * database.pokemon contiene oficiales +
    * Fakemon habilitados.
    *
    * Repository añade además los Fakemon
    * deshabilitados, que también deben reservar
    * su ID.
    */
    const occupiedIds = [
      ...(
        this.database
          ?.pokemon ??
        []
      ).map(
        species =>
          species?.id
      ),

      ...fakemonRepository.species.map(
        species =>
          species.id
      )
    ];


    let draft;


    try {

      draft =
        createFakemonDraftFromOfficial({
          sourceSpecies,
          occupiedIds
        });


      /*
      * Además del modelo estructural comprobamos
      * que Moves y Abilities siguen existiendo en
      * el catálogo actual.
      */
      validateSpeciesReferences(
        draft,
        this.database
      );

    } catch (
      error
    ) {

      console.error(
        `[${MODULE_ID}] Error creando Fakemon desde ${sourceSpecies.id}`,
        error
      );


      ui.notifications.error(
        error.message
      );

      return;
    }


    this.evolutionEditor.reset();


    this._studioState.activeTab =
      "general";


    this._studioState.selectedId =
      null;


    /*
    * Muy importante:
    *
    * originalId=null significa que estamos
    * creando una especie NUEVA.
    *
    * Por tanto el ID permanece editable.
    */
    this._studioState.originalId =
      null;


    this._studioState.draft =
      createEditableDraft(
        draft
      );


    this._studioState.options =
      normalizeFakemonOptions();

    this._studioState.pendingEvolution =
      null;

    this._studioState.validation = {
      kind:
        "info",

      message:
        `Borrador creado desde ${
          localizedCatalogName(
            sourceSpecies,
            currentLanguage()
          )
        }. El Pokémon Poke5e original no ha sido modificado.`
    };


    /*
    * Este borrador aún no existe en Repository.
    * Cerrarlo debe activar la protección v2.5.
    */
    this._studioState.dirty =
      true;


    void this.render({
      force:
        true
    });
  }

  async #promptOfficialTemplate() {
    const species =
      getOfficialTemplateSpecies(
        this.database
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

  #newSpecies() {
    this.evolutionEditor.reset();
    this._studioState.activeTab =
      "general";
    const defaultAbilityId =
      String(
        this.database
          ?.abilities
          ?.[0]
          ?.id ??
        ""
      );


    this._studioState.selectedId =
      null;

    this._studioState.originalId =
      null;

    this._studioState.draft =
      createDefaultDraft(
        defaultAbilityId
      );

    this._studioState.options =
      normalizeFakemonOptions();

    this._studioState.validation =
      null;

    this._studioState.dirty =
      false;

    this._studioState.pendingEvolution =
      null;

    this.#resetWorkspaceScroll();

    void this.render({
      force:
        true
    });
  }


  #editSpecies(
    speciesId
  ) {
    this.evolutionEditor.reset();
    this._studioState.activeTab =
      "general";
    const species =
      fakemonRepository
        .getSpecies(
          speciesId
        );


    if (!species) {

      ui.notifications.warn(
        `Fakemon no encontrado: ${speciesId}`
      );

      return;
    }


    this._studioState.selectedId =
      species.id;

    this._studioState.originalId =
      species.id;

    this._studioState.draft =
      createEditableDraft(
        species
      );

    this._studioState.options =
      fakemonRepository
        .getOptions(
          species.id
        ) ??
      normalizeFakemonOptions();

    this._studioState.validation =
      null;
    this._studioState.pendingEvolution =
      null;
    this._studioState.dirty =
      false;
    this.#resetWorkspaceScroll();
    void this.render({
      force:
        true
    });
  }


  #duplicateSpecies(
    speciesId
  ) {
    this.evolutionEditor.reset();
    this._studioState.activeTab =
      "general";
    const species =
      fakemonRepository
        .getSpecies(
          speciesId
        );


    if (!species) {

      ui.notifications.warn(
        `Fakemon no encontrado: ${speciesId}`
      );

      return;
    }


    const customIds =
      new Set(
        fakemonRepository.species.map(
          entry =>
            entry.id
        )
      );


    const allIds =
      new Set(
        (
          this.database
            ?.pokemon ??
          []
        ).map(
          entry =>
            String(
              entry.id
            )
        )
      );


    const draft =
      createEditableDraft(
        species
      );


    draft.id =
      nextCopyId(
        species.id,
        customIds,
        allIds
      );


    draft.name =
      `${species.name} Copy`;


    this._studioState.selectedId =
      null;

    this._studioState.originalId =
      null;

    this._studioState.draft =
      draft;

    this._studioState.options =
      fakemonRepository
        .getOptions(
          species.id
        ) ??
      normalizeFakemonOptions();
    this._studioState.pendingEvolution =
      null;
    this._studioState.validation = {
      kind:
        "info",

      message:
        "Copia preparada. Ajusta nombre/ID y guarda para crear la nueva especie."
    };

    this._studioState.dirty =
      true;
    this.#resetWorkspaceScroll();
    void this.render({
      force:
        true
    });
  }


  async #deleteSpecies(
    speciesId
  ) {

    const species =
      fakemonRepository
        .getSpecies(
          speciesId
        );


    if (!species) {
      return;
    }


    const confirmed =
      await DialogV2.confirm({
        window: {
          title:
            "Eliminar Fakemon"
        },

        content: `
          <p>
            ¿Eliminar
            <strong>
              ${escapeHtml(
                species.name
              )}
            </strong>
            (${escapeHtml(
              species.id
            )})?
          </p>

          <p>
            También se eliminarán sus
            Evolutions Fakemon relacionadas.
          </p>
        `,

        yes: {
          label:
            "Eliminar"
        },

        no: {
          label:
            "Cancelar"
        },

        rejectClose:
          false,

        modal:
          true
      });


    if (
      confirmed !==
        true
    ) {
      return;
    }

    this.#capturePreservedDrafts();

    this._studioState.busy =
      true;


    try {

      await fakemonRepository
        .deleteSpecies(
          species.id,
          {
            deleteRelatedEvolutions:
              true
          }
        );


      if (
        this._studioState
          .originalId ===
        species.id
      ) {

        this.#resetEditorState();
      }


      ui.notifications.info(
        `${species.name} eliminado de Fakemon Studio.`
      );

    } catch (
      error
    ) {

      console.error(
        `[${MODULE_ID}] Error eliminando Fakemon ${species.id}`,
        error
      );


      ui.notifications.error(
        error.message
      );

    } finally {

      this._studioState.busy =
        false;


      await this.render({
        force:
          true
      });
    }
  }


  /* ============================================================
   * VALIDATION / SAVE
   * ============================================================ */

  #validateDraft() {
    this.evolutionEditor
      .captureCurrentDraft(
        this.element
      );
    try {

      const {
        species
      } =
        this.#normalizedDraft();


      this.#assertSaveIdentity(
        species.id
      );


      this._studioState.validation = {
        kind:
          "success",

        message:
          `${species.name} es válido y todas sus referencias existen.`
      };

    } catch (
      error
    ) {

      this._studioState.validation = {
        kind:
          "error",

        message:
          error.message
      };
    }


    void this.render({
      force:
        true
    });
  }


  async #saveDraft() {

    if (
      this._studioState.busy
    ) {
      return;
    }

    this.evolutionEditor
      .captureCurrentDraft(
        this.element
      );

    let normalized;


    try {

      normalized =
        this.#normalizedDraft();


      this.#assertSaveIdentity(
        normalized.species.id
      );

    } catch (
      error
    ) {

      this._studioState.validation = {
        kind:
          "error",

        message:
          error.message
      };


      await this.render({
        force:
          true
      });


      return;
    }


    this._studioState.busy =
      true;


    try {

      const saved =
        await fakemonRepository
          .saveSpecies(
            normalized.species,
            {
              options:
                normalized.options
            }
          );


      await fakemonRepository.load();


      this._studioState.selectedId =
        saved.id;

      this._studioState.originalId =
        saved.id;

      this._studioState.draft =
        createEditableDraft(
          saved
        );

      this._studioState.options =
        fakemonRepository
          .getOptions(
            saved.id
          ) ??
        normalizeFakemonOptions();

      this._studioState.dirty =
        false;
      
      const evolutionResult =
        await this.#savePendingWizardEvolution(
          saved
        );


      if (
        evolutionResult.error
      ) {

        this._studioState.validation = {
          kind:
            "info",

          message:
            `${saved.name} fue guardado, pero su Evolution quedó pendiente: ` +
            evolutionResult.error.message
        };


        ui.notifications.warn(
          `${saved.name} fue guardado. Revisa la Evolution pendiente.`
        );

      } else {

        const evolutionMessage =
          evolutionResult.evolution
            ? ` Evolution ${evolutionResult.evolution.from} → ` +
              `${evolutionResult.evolution.to} guardada.`
            : "";


        this._studioState.validation = {
          kind:
            "success",

          message:
            `${saved.name} guardado correctamente.${evolutionMessage}`
        };


        ui.notifications.info(
          evolutionResult.evolution
            ? `${saved.name} y su Evolution fueron guardados en Fakemon Studio.`
            : `${saved.name} guardado en Fakemon Studio.`
        );
      }

    } catch (
      error
    ) {

      console.error(
        `[${MODULE_ID}] Error guardando Fakemon`,
        error
      );


      this._studioState.validation = {
        kind:
          "error",

        message:
          error.message
      };


      ui.notifications.error(
        error.message
      );

    } finally {

      this._studioState.busy =
        false;


      await this.render({
        force:
          true
      });
    }
  }

  async #savePendingWizardEvolution(
    savedSpecies
  ) {
    const pending =
      this._studioState
        .pendingEvolution;


    if (!pending) {

      return {
        evolution:
          null,

        error:
          null
      };
    }


    const definition = {
      ...foundry.utils.deepClone(
        pending
      ),

      to:
        savedSpecies.id
    };


    try {

      const evolution =
        validateFakemonEvolutionDefinition({
          definition,

          database:
            this.database,

          fakemonStore:
            fakemonRepository
              .snapshot()
        });


      const savedEvolution =
        await fakemonRepository
          .saveEvolution(
            evolution
          );


      await fakemonRepository.load();


      this._studioState.pendingEvolution =
        null;


      return {
        evolution:
          savedEvolution,

        error:
          null
      };

    } catch (
      error
    ) {

      console.error(
        `[${MODULE_ID}] Error guardando Evolution pendiente del Wizard`,
        error
      );


      /*
      * La especie NO se revierte.
      *
      * Transferimos la relación fallida al editor visible
      * para que el GM pueda corregirla.
      */
      this._studioState.pendingEvolution =
        null;


      this._studioState.activeTab =
        "evolution";


      this.evolutionEditor.loadDraft(
        definition,
        {
          validation: {
            kind:
              "error",

            message:
              `La especie fue guardada, pero la Evolution pendiente no pudo guardarse: ${error.message}`
          }
        }
      );


      return {
        evolution:
          null,

        error
      };
    }
  }

  async #importSpecies() {

    const speciesId =
      this._studioState
        .originalId;


    if (!speciesId) {

      ui.notifications.warn(
        "Guarda el Fakemon antes de importarlo."
      );

      return;
    }


    const options =
      fakemonRepository
        .getOptions(
          speciesId
        );


    if (
      options?.enabled ===
      false
    ) {

      ui.notifications.warn(
        "Este Fakemon está deshabilitado en el catálogo compuesto."
      );

      return;
    }

    this.#capturePreservedDrafts();

    this._studioState.busy =
      true;


    try {

      const result =
        await importPokemon(
          speciesId
        );


      let statusLabel = "ya existía";
      if (result.status === "created") {statusLabel = "creado";} else if (result.status === "updated") {statusLabel = "actualizado";}


      ui.notifications.info(
        `${result.pokemon.name}: ${statusLabel}.`
      );

    } catch (
      error
    ) {

      console.error(
        `[${MODULE_ID}] Error importando Fakemon ${speciesId}`,
        error
      );


      ui.notifications.error(
        error.message
      );

    } finally {

      this._studioState.busy =
        false;


      await this.render({
        force:
          true
      });
    }
  }


  #normalizedDraft() {

    const raw =
      this.#readDraftFromForm();


    /*
     * Conservamos primero el estado que el
     * usuario está viendo.
     *
     * Así un error de validación no revierte
     * accidentalmente los campos escritos.
     */

    this._studioState.draft =
      createEditableDraft(
        raw.species
      );

    this._studioState.options =
      raw.options;


    const species =
      normalizeFakemonSpecies(
        raw.species
      );


    validateSpeciesReferences(
      species,
      this.database
    );


    return {
      species,

      options:
        normalizeFakemonOptions(
          raw.options
        )
    };
  }


  #assertSaveIdentity(
    speciesId
  ) {

    const customIds =
      new Set(
        fakemonRepository.species.map(
          entry =>
            entry.id
        )
      );


    const officialCollision =
      (
        this.database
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
      this._studioState
        .originalId &&
      speciesId !==
        this._studioState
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
        this._studioState
          .originalId
    ) {

      throw new Error(
        `Ya existe un Fakemon con ID ${speciesId}.`
      );
    }
  }


  /* ============================================================
   * COLLECTIONS
   * ============================================================ */

  #bindCollectionActions(
    root
  ) {

    const addActions = [
      [
        "add-ability",

        () => ({
          id:
            "",

          hidden:
            false
        })
      ],

      [
        "add-level-move",

        () => ({
          level:
            1,

          moveId:
            ""
        })
      ],

      [
        "add-egg-move",

        () =>
          ""
      ],

      [
        "add-tm",

        () => ({
          id:
            0,

          moveId:
            "",

          cost:
            0,

          source:
            "moves.json"
        })
      ],

      [
        "add-speed",

        () => ({
          type:
            "walking",

          value:
            30,

          unit:
            "ft"
        })
      ],

      [
        "add-sense",

        () => ({
          type:
            "darkvision",

          value:
            30
        })
      ]
    ];


    for (
      const [
        action,
        factory
      ]
      of addActions
    ) {

      root
        .querySelector(
          `[data-action="${action}"]`
        )
        ?.addEventListener(
          "click",
          () => {

            this.#capturePreservedDrafts();


            collectionForAction(
              this._studioState.draft,
              action
            ).push(
              factory()
            );

            this.#setSpeciesDirty(
              root,
              true
            );

            this._studioState.validation =
              null;


            void this.render({
              force:
                true
            });
          }
        );
    }


    root
      .querySelectorAll(
        '[data-action^="remove-"]'
      )
      .forEach(
        button => {

          button.addEventListener(
            "click",
            () => {

              this.#capturePreservedDrafts();


              const collection =
                collectionForRemoveAction(
                  this._studioState.draft,
                  button.dataset.action
                );


              const index =
                Number(
                  button.dataset.index
                );


              if (
                !collection ||
                !Number.isInteger(
                  index
                )
              ) {
                return;
              }


              collection.splice(
                index,
                1
              );

              this.#setSpeciesDirty(
                root,
                true
              );

              this._studioState.validation =
                null;


              void this.render({
                force:
                  true
              });
            }
          );
        }
      );
  }
  
  #addDroppedAbility(
    root,
    sourceId
  ) {

    const abilityId =
      String(
        sourceId ??
        ""
      )
        .trim()
        .toLowerCase();


    if (!abilityId) {
      return;
    }


    const abilityExists =
      (
        this.database
          ?.abilities ??
        []
      ).some(
        ability =>
          String(
            ability?.id ??
            ""
          ) ===
            abilityId
      );


    if (!abilityExists) {

      ui.notifications.warn(
        `La Ability ${abilityId} no existe en el catálogo Poke5e cargado.`
      );

      return;
    }


    /*
    * Conservamos cualquier cambio que todavía
    * esté únicamente en el formulario.
    */
    this.#capturePreservedDrafts();


    const abilities =
      this._studioState
        .draft
        ?.abilities;


    if (
      !Array.isArray(
        abilities
      )
    ) {
      return;
    }


    if (
      abilities.some(
        entry =>
          String(
            entry?.id ??
            ""
          ) ===
            abilityId
      )
    ) {

      ui.notifications.warn(
        "Esa Ability ya está configurada para este Fakemon."
      );

      return;
    }


    abilities.push({
      id:
        abilityId,

      hidden:
        false
    });


    this._studioState.validation =
      null;


    this.#setSpeciesDirty(
      root,
      true
    );


    void this.render({
      force:
        true
    });
  }

  #addDroppedLevelMove(
    root,
    sourceId
  ) {

    const move =
      this.#catalogMove(
        sourceId
      );


    if (!move) {
      return;
    }


    this.#capturePreservedDrafts();


    const levelMoves =
      this._studioState
        .draft
        ?.levelMoves;


    if (
      !Array.isArray(
        levelMoves
      )
    ) {
      return;
    }


    if (
      levelMoves.some(
        entry =>
          String(
            entry?.moveId ??
            ""
          ) ===
          move.id
      )
    ) {

      ui.notifications.warn(
        "Ese Move ya está configurado en el Learnset por nivel."
      );

      return;
    }


    levelMoves.push({
      level:
        1,

      moveId:
        move.id
    });


    this.#finishMoveDrop(
      root
    );
  }


  #addDroppedEggMove(
    root,
    sourceId
  ) {

    const move =
      this.#catalogMove(
        sourceId
      );


    if (!move) {
      return;
    }


    this.#capturePreservedDrafts();


    const eggMoveIds =
      this._studioState
        .draft
        ?.learnset
        ?.eggMoveIds;


    if (
      !Array.isArray(
        eggMoveIds
      )
    ) {
      return;
    }


    if (
      eggMoveIds.some(
        moveId =>
          String(
            moveId ??
            ""
          ) ===
          move.id
      )
    ) {

      ui.notifications.warn(
        "Ese Move ya está configurado como Egg Move."
      );

      return;
    }


    eggMoveIds.push(
      move.id
    );


    this.#finishMoveDrop(
      root
    );
  }


  #addDroppedTm(
    root,
    sourceId
  ) {

    const move =
      this.#catalogMove(
        sourceId
      );


    if (!move) {
      return;
    }


    const tmId =
      Number(
        move.tm?.id
      );


    if (
      !Number.isInteger(
        tmId
      ) ||
      tmId < 0
    ) {

      ui.notifications.warn(
        `${localizedCatalogName(
          move,
          currentLanguage()
        )} no tiene metadata TM en el catálogo Poke5e. ` +
        "Puedes usar Agregar manual si necesitas una TM custom."
      );

      return;
    }


    this.#capturePreservedDrafts();


    const tms =
      this._studioState
        .draft
        ?.learnset
        ?.tms;


    if (
      !Array.isArray(
        tms
      )
    ) {
      return;
    }


    if (
      tms.some(
        entry =>
          String(
            entry?.moveId ??
            ""
          ) ===
          move.id
      )
    ) {

      ui.notifications.warn(
        "Ese Move ya está configurado como TM."
      );

      return;
    }


    if (
      tms.some(
        entry =>
          Number(
            entry?.id
          ) ===
          tmId
      )
    ) {

      ui.notifications.warn(
        `La TM ${tmId} ya está configurada para este Fakemon.`
      );

      return;
    }


    const numericCost =
      Number(
        move.tm?.cost
      );


    tms.push({
      id:
        tmId,

      moveId:
        move.id,

      cost:
        Number.isFinite(
          numericCost
        ) &&
        numericCost >= 0
          ? numericCost
          : 0,

      source:
        "moves.json"
    });


    this.#finishMoveDrop(
      root
    );
  }


  #catalogMove(
    sourceId
  ) {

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
        this.database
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


  #finishMoveDrop(
    root
  ) {

    this._studioState.validation =
      null;


    this.#setSpeciesDirty(
      root,
      true
    );


    void this.render({
      force:
        true
    });
  }

  #captureDraft() {

    if (
      !this._studioState.draft
    ) {
      return;
    }


    const raw =
      this.#readDraftFromForm();


    this._studioState.draft =
      createEditableDraft(
        raw.species
      );


    this._studioState.options =
      raw.options;
  }


  /* ============================================================
   * FORM SERIALIZATION
   * ============================================================ */

  #readDraftFromForm() {

    const root =
      this.element;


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
            this._studioState
              .options
              ?.encounters
              ?.wildRandom ===
                true,

          trainerRandom:
            this._studioState
              .options
              ?.encounters
              ?.trainerRandom !==
                false
        }
      }
    };
  }

  #resetWorkspaceScroll() {
    this._resetWorkspaceScrollOnNextRender =
      true;
  }

  #clearEditor() {
    this.#resetEditorState();
    this.#resetWorkspaceScroll();
    void this.render({
      force:
        true
    });
  }


  #resetEditorState() {
    this.#resetWorkspaceScroll();
    this.evolutionEditor.reset();
    this._studioState.activeTab =
      "general";
    this._studioState.selectedId =
      null;

    this._studioState.originalId =
      null;

    this._studioState.draft =
      null;

    this._studioState.options =
      normalizeFakemonOptions();

    this._studioState.validation =
      null;
    this._studioState.pendingEvolution =
      null;
    this._studioState.dirty =
      false;
  }
}

/* ============================================================
 * SCROLL STATE
 * ============================================================ */

function captureStudioScrollState(
  root
) {

  const workspace =
    root.querySelector(
      ".fakemon-studio__workspace"
    );


  const speciesList =
    root.querySelector(
      ".fakemon-studio__species-list"
    );


  const tabs =
    root.querySelector(
      ".fakemon-studio__tabs"
    );


  if (
    !workspace &&
    !speciesList &&
    !tabs
  ) {
    return null;
  }


  return {
    workspaceTop:
      workspace?.scrollTop ??
      0,

    speciesListTop:
      speciesList?.scrollTop ??
      0,

    tabsLeft:
      tabs?.scrollLeft ??
      0
  };
}

function restoreStudioScrollState(
  root,
  state
) {

  if (!state) {
    return;
  }


  const workspace =
    root.querySelector(
      ".fakemon-studio__workspace"
    );


  if (workspace) {

    workspace.scrollTop =
      state.workspaceTop;
  }


  const speciesList =
    root.querySelector(
      ".fakemon-studio__species-list"
    );


  if (speciesList) {

    speciesList.scrollTop =
      state.speciesListTop;
  }


  const tabs =
    root.querySelector(
      ".fakemon-studio__tabs"
    );


  if (tabs) {

    tabs.scrollLeft =
      state.tabsLeft;
  }
}

/* ============================================================
 * OPEN
 * ============================================================ */

export function openFakemonStudio() {

  if (
    !game.user.isGM
  ) {

    ui.notifications.warn(
      "Solo el GM puede abrir Fakemon Studio."
    );

    return null;
  }


  if (
    studioApp?.rendered
  ) {

    studioApp.bringToFront();

    return studioApp;
  }


  studioApp =
    new FakemonStudio();


  void studioApp.render({
    force:
      true
  });


  return studioApp;
}