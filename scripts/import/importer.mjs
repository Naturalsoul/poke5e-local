import { escapeHtml } from "../core/html.mjs";
import { MODULE_ID, POKEMON_TYPES, TYPE_LABELS, compareNumericLike, getWorldLanguage, localized, normalizeLanguage, normalizeSearch, normalizeSr, normalizeType, setWorldLanguage } from "./import-common.mjs";
import { PokemonImportService, clampPokemonLevel, findPokemonActors, getPokemonImportLevel, getPokemonMinimumLevel, importPokemon, notifyImportResults } from "./pokemon-import-service.mjs";
import { loadDatabase, repository } from "./pokemon-repository.mjs";
import { migratePokemonPrototypeTokens } from "./pokemon-data-migrations.mjs";

const IMPORTER_VERSION = "0.18.9";

const { ApplicationV2 } = foundry.applications.api;

function createImporterState(initial = {}) {
  const selected =
    initial.selected instanceof Set
      ? initial.selected
      : new Set(
          Array.isArray(initial.selected)
            ? initial.selected
            : []
        );

  const levels =
    initial.levels instanceof Map
      ? initial.levels
      : new Map(
          Array.isArray(initial.levels)
            ? initial.levels
            : []
        );

  return {
    search:
      typeof initial.search === "string"
        ? initial.search
        : "",

    type:
      typeof initial.type === "string"
        ? initial.type
        : "",

    sr:
      typeof initial.sr === "string"
        ? initial.sr
        : "",

    language:
      normalizeLanguage(
        initial.language ??
        getWorldLanguage()
      ),

    updateExisting:
      Boolean(
        initial.updateExisting
      ),

    createNewInstance:
      Boolean(
        initial.createNewInstance
      ),

    selected,
    levels,

    busy:
      Boolean(initial.busy)
  };
}

function ensureImporterState(app) {
  const current =
    app._poke5eImporterState;

  if (!current) {
    app._poke5eImporterState =
      createImporterState();

    return app._poke5eImporterState;
  }

  /*
   * Reparación defensiva.
   *
   * Esto también protege el importer si en una
   * futura modificación se crea un estado parcial.
   */
  if (
    !(current.selected instanceof Set)
  ) {
    current.selected =
      new Set(
        Array.isArray(
          current.selected
        )
          ? current.selected
          : []
      );
  }

  if (!(current.levels instanceof Map)) {
    current.levels =
      new Map(
        Array.isArray(current.levels)
          ? current.levels
          : []
      );
  }

  current.search ??= "";
  current.type ??= "";
  current.sr ??= "";

  current.language =
    normalizeLanguage(
      current.language ??
      getWorldLanguage()
    );

  current.updateExisting =
    Boolean(
      current.updateExisting
    );

  current.createNewInstance =
    Boolean(
      current.createNewInstance
    );

  current.busy =
    Boolean(
      current.busy
    );

  return current;
}

/* ============================================================
 * APPLICATION
 * ============================================================ */

export class Poke5eImporter extends ApplicationV2 {
  static DEFAULT_OPTIONS = {
    id: "poke5e-importer",

    classes: [
      "poke5e-importer"
    ],

    tagName: "div",

    position: {
      width: 1100,
      height: 720
    },

    window: {
      frame: true,
      positioned: true,
      resizable: true,
      title: "Poke5e Importer",
      icon: "poke5e-icon-pokeball"
    }
  };

  constructor(options = {}) {
    super(options);

    this._poke5eImporterState =
      createImporterState();

    this._poke5eSearchTimer =
      null;

    this._poke5eSearchFocus =
      null;

    this._catalogPokemon =
      [];

    this._catalogPokemonById =
      new Map();

    this._catalogSrValues =
      [];
  }

  get importerState() {
    return ensureImporterState(this);
  }

  async _prepareContext() {

    const database =
      await loadDatabase();


    this.#setCatalogPokemon(
      database.pokemon
    );


    const visible =
      filterPokemon(
        this._catalogPokemon,
        this.importerState
      );


    return {
      pokemon:
        visible,

      srValues:
        this._catalogSrValues,

      selectedCount:
        this.importerState.selected.size,

      totalCount:
        this._catalogPokemon.length,

      visibleCount:
        visible.length
    };
  }


  #setCatalogPokemon(
    pokemon
  ) {

    this._catalogPokemon =
      Array.isArray(
        pokemon
      )
        ? pokemon
        : [];


    this._catalogPokemonById =
      new Map(
        this._catalogPokemon
          .filter(
            entry =>
              entry?.id
          )
          .map(
            entry => [
              String(
                entry.id
              ),

              entry
            ]
          )
      );


    this._catalogSrValues =
      [
        ...new Set(
          this._catalogPokemon
            .map(
              entry =>
                entry.sr
            )
            .filter(
              value =>
                value != null
            )
        )
      ]
        .sort(
          compareNumericLike
        )
        .map(
          String
        );
  }


  #getCatalogPokemon(
    id
  ) {

    return (
      this._catalogPokemonById
        .get(
          String(
            id
          )
        ) ??
      null
    );
  }

  async _renderHTML(
    context
  ) {
    const state =
      this.importerState;
    const typeOptions =
      POKEMON_TYPES
        .map(type => {
          const selected =
            state.type === type
              ? " selected"
              : "";

          return (
            `<option value="${escapeHtml(type)}"${selected}>` +
            `${escapeHtml(TYPE_LABELS[state.language][type])}` +
            `</option>`
          );
        })
        .join("");

    const srOptions =
      context.srValues
        .map(sr => {
          const selected =
            this.importerState.sr === sr
              ? " selected"
              : "";

          return (
            `<option value="${escapeHtml(sr)}"${selected}>` +
            `SR ${escapeHtml(sr)}` +
            `</option>`
          );
        })
        .join("");

    const rows =
      context.pokemon
        .map(pokemon => {
          const id =
            String(
              pokemon.id
            );

          const checked =
            state.selected.has(id)
              ? " checked"
              : "";

          const minimumLevel =
            getPokemonMinimumLevel(
              pokemon
            );

          const importLevel =
            getPokemonImportLevel(
              state,
              pokemon
            );

          const matchingActors =
            findPokemonActors(
              id,
              importLevel
            );

          const imported =
            matchingActors.length >
            0;

          const name =
            localized(
              pokemon.name,
              state.language,
              id
            );

          const dex =
            pokemon.dexNumber ??
            "—";

          const primaryType =
            normalizeType(
              pokemon.primaryType ??
              pokemon.types?.[0] ??
              "normal"
            );

          const typeLabel =
            TYPE_LABELS[
              this.importerState.language
            ][primaryType] ??
            primaryType;

          const status =
            imported
              ? `
                <i
                  class="fa-solid fa-circle-check"
                  title="${matchingActors.length} instancia(s) de este Pokémon y nivel ya importada(s)"
                ></i>
              `
              : "";

          return `
            <tr data-pokemon-id="${escapeHtml(id)}">
              <td>
                <input
                  type="checkbox"
                  data-role="pokemon-checkbox"
                  value="${escapeHtml(id)}"
                  ${checked}
                >
              </td>

              <td>
                ${escapeHtml(String(dex))}
              </td>

              <td>
                <strong>
                  ${escapeHtml(name)}
                </strong>

                <div class="hint">
                  ${escapeHtml(id)}
                </div>
              </td>

              <td>
                ${escapeHtml(typeLabel)}
              </td>

              <td>
                SR ${escapeHtml(normalizeSr(pokemon.sr))}
              </td>

              <td class="poke5e-importer__level">
                <input
                  type="number"
                  data-role="level-input"
                  data-pokemon-id="${escapeHtml(id)}"
                  min="${minimumLevel}"
                  max="20"
                  step="1"
                  value="${importLevel}"
                  title="Nivel permitido: ${minimumLevel}–20"
                >
              </td>

              <td class="poke5e-importer__status">
                ${status}
              </td>
            </tr>
          `;
        })
        .join("");

    return `
      <section class="poke5e-importer__content">
        <div class="poke5e-importer__filters">
          <input
            type="search"
            data-role="search"
            placeholder="Buscar por nombre, ID o Pokédex"
            value="${escapeHtml(state.search)}"
          >

          <select data-role="type-filter">
            <option value="">
              Todos los tipos
            </option>

            ${typeOptions}
          </select>

          <select data-role="sr-filter">
            <option value="">
              Todos los SR
            </option>

            ${srOptions}
          </select>

          <select data-role="language">
            <option
              value="es"
              ${this.importerState.language === "es" ? " selected" : ""}
            >
              Español
            </option>

            <option
              value="en"
              ${this.importerState.language === "en" ? " selected" : ""}
            >
              English
            </option>
          </select>
        </div>

        <div class="poke5e-importer__actions">
          <button
            type="button"
            data-action="select-visible"
          >
            <i class="fa-solid fa-check-double"></i>
            Seleccionar visibles
          </button>

          <button
            type="button"
            data-action="clear-selection"
          >
            <i class="fa-solid fa-xmark"></i>
            Deseleccionar
          </button>

          <label>
            <input
              type="checkbox"
              data-role="create-new-instance"
              ${this.importerState.createNewInstance ? " checked" : ""}
            >

            Crear nueva instancia aunque ya exista
          </label>

          <label>
            <input
              type="checkbox"
              data-role="update-existing"
              ${this.importerState.updateExisting ? " checked" : ""}
            >

            Actualizar Pokémon que ya existen
          </label>

          <span class="poke5e-importer__counter">
            ${context.visibleCount}/${context.totalCount} visibles ·
            ${context.selectedCount} seleccionados
          </span>
        </div>

        <div class="poke5e-importer__table-wrap">
          <table class="poke5e-importer__table">
            <colgroup>
              <col style="width: 38px;">
              <col style="width: 55px;">
              <col style="width: 230px;">
              <col style="width: 125px;">
              <col style="width: 70px;">
              <col style="width: 75px;">
              <col style="width: 38px;">
            </colgroup>
            <thead>
              <tr>
                <th></th>
                <th>#</th>
                <th>Pokémon</th>
                <th>Tipo principal</th>
                <th>SR</th>
                <th>Nivel</th>
                <th></th>
              </tr>
            </thead>

            <tbody>
              ${
                rows ||
                '<tr><td colspan="7">No hay resultados.</td></tr>'
              }
            </tbody>
          </table>
        </div>

        <footer class="poke5e-importer__footer">
          <button
            type="button"
            data-action="import"
            ${
              this.importerState.busy ||
              !this.importerState.selected.size
                ? " disabled"
                : ""
            }
          >
            <i class="fa-solid fa-file-import"></i>

            ${
              this.importerState.busy
                ? "Procesando…"
                : "Importar seleccionados"
            }
          </button>
        </footer>
      </section>
    `;
  }

  _replaceHTML(
    result,
    content
  ) {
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
    
    const state =
      this.importerState;

    const searchInput =
      root.querySelector(
        '[data-role="search"]'
      );

    searchInput?.addEventListener(
      "input",
      event => {
        const input =
          event.currentTarget;

        state.search =
          input.value;

        this.#scheduleSearchRender(
          input
        );
      }
    );

    root
      .querySelector(
        '[data-role="type-filter"]'
      )
      ?.addEventListener(
        "change",
        event => {
          state.type =
            event.currentTarget.value;

          void this.render({
            force: true
          });
        }
      );

    root
      .querySelector(
        '[data-role="sr-filter"]'
      )
      ?.addEventListener(
        "change",
        event => {
          state.sr =
            event.currentTarget.value;

          void this.render({
            force: true
          });
        }
      );

    root
      .querySelector(
        '[data-role="language"]'
      )
      ?.addEventListener(
        "change",
        async event => {
          state.language =
            normalizeLanguage(
              event.currentTarget.value
            );

          await setWorldLanguage(
            state.language
          );

          await this.render({
            force: true
          });
        }
      );

    root
      .querySelector(
        '[data-role="update-existing"]'
      )
      ?.addEventListener(
        "change",
        event => {
          const checked =
            Boolean(
              event.currentTarget.checked
            );

          state.updateExisting =
            checked;

          if (!checked) {
            return;
          }

          state.createNewInstance =
            false;

          const createNewInput =
            root.querySelector(
              '[data-role="create-new-instance"]'
            );

          if (createNewInput) {
            createNewInput.checked =
              false;
          }
        }
      );

    root
      .querySelector(
        '[data-role="create-new-instance"]'
      )
      ?.addEventListener(
        "change",
        event => {
          const checked =
            Boolean(
              event.currentTarget.checked
            );

          state.createNewInstance =
            checked;

          if (!checked) {
            return;
          }

          state.updateExisting =
            false;

          const updateInput =
            root.querySelector(
              '[data-role="update-existing"]'
            );

          if (updateInput) {
            updateInput.checked =
              false;
          }
        }
      );

    root
      .querySelectorAll(
        '[data-role="pokemon-checkbox"]'
      )
      .forEach(input => {
        input.addEventListener(
          "change",
          event => {
            const id =
              String(
                event.currentTarget.value
              );

            if (
              event.currentTarget.checked
            ) {
              state.selected.add(
                id
              );
            } else {
              state.selected.delete(
                id
              );
            }

            this.#updateSelectionUi();
          }
        );
      });

    root
      .querySelector(
        '[data-action="select-visible"]'
      )
      ?.addEventListener(
        "click",
        async () => {
          const visible =
            filterPokemon(
              this._catalogPokemon,
              this.importerState
            );

          visible.forEach(
            pokemon =>
              this.importerState.selected.add(
                String(
                  pokemon.id
                )
              )
          );

          await this.render({
            force: true
          });
        }
      );

    root
      .querySelectorAll(
        '[data-role="level-input"]'
      )
      .forEach(input => {
        input.addEventListener(
          "input",
          event => {
            const element =
              event.currentTarget;

            const id =
              String(
                element.dataset.pokemonId
              );

            const pokemon =
              this.#getCatalogPokemon(
                id
              );

            if (!pokemon) {
              return;
            }

            state.levels.set(
              id,
              clampPokemonLevel(
                pokemon,
                element.value
              )
            );
          }
        );

        input.addEventListener(
          "change",
          event => {
            const element =
              event.currentTarget;

            const id =
              String(
                element.dataset.pokemonId
              );

            const pokemon =
              this.#getCatalogPokemon(
                id
              );

            if (!pokemon) {
              return;
            }

            const level =
              clampPokemonLevel(
                pokemon,
                element.value
              );

            /*
            * Guardar nivel específico para este Pokémon.
            */
            state.levels.set(
              id,
              level
            );

            /*
            * Reflejar cualquier corrección.
            *
            * Ej:
            * Rampardos min 5
            * usuario escribe 2
            * → vuelve automáticamente a 5.
            */
            element.value =
              String(level);

            const row =
              element.closest("tr");

            const status =
              row?.querySelector(
                ".poke5e-importer__status"
              );

            if (status) {
              const imported =
                findPokemonActors(
                  id,
                  level
                ).length > 0;

              status.innerHTML =
                imported
                  ? `
                    <i
                      class="fa-solid fa-circle-check"
                      title="Este Pokémon y nivel ya están importados"
                    ></i>
                  `
                  : "";
            }
          }
        );
      });

    root
      .querySelector(
        '[data-action="clear-selection"]'
      )
      ?.addEventListener(
        "click",
        async () => {
          this.importerState.selected.clear();

          await this.render({
            force: true
          });
        }
      );

    root
      .querySelector(
        '[data-action="import"]'
      )
      ?.addEventListener(
        "click",
        () => {
          void this.importSelected();
        }
      );

    this.#restoreSearchFocus(
      root
    );

    this.#updateSelectionUi();
  }

  async importSelected() {
    const state =
      this.importerState;

    if (
      state.busy ||
      !state.selected.size
    ) {
      return;
    }

    /*
    * Snapshot inmutable de lo que el usuario
    * ve y seleccionó ANTES de reconstruir la UI.
    *
    * Desde este punto la importación no vuelve
    * a consultar los inputs ni recalcula el nivel.
    */
    const importPlan =
      this.#createImportPlan();

    const updateExisting =
      state.updateExisting;

    const createNewInstance =
      state.createNewInstance;

    state.busy = true;

    await this.render({
      force: true
    });

    const service =
      new PokemonImportService(
        repository,
        state.language
      );

    const results = {
      created: 0,
      updated: 0,
      skipped: 0,
      failed: 0
    };

    try {
      await service.prepare();

      for (
        const request
        of importPlan
      ) {
        const {
          id,
          pokemon,
          level
        } = request;

        if (!pokemon) {
          results.failed += 1;

          console.error(
            `[${MODULE_ID}] Pokémon no encontrado: ${id}`
          );

          continue;
        }

        try {
          const result =
            await service.importPokemon(
              pokemon,
              {
                updateExisting,
                createNewInstance,
                level
              }
            );

          results[
            result.status
          ] += 1;

          if (
            result.status !==
            "skipped"
          ) {
            state.selected.delete(
              id
            );
          }
        } catch (error) {
          results.failed += 1;

          console.error(
            `[${MODULE_ID}] ${pokemon.id}`,
            error
          );
        }
      }

      notifyImportResults(
        results
      );
    } finally {
      state.busy =
        false;

      await this.render({
        force: true
      });
    }
  }

  #createImportPlan() {
    const state =
      this.importerState;

    const visibleLevels =
      new Map();

    this.element
      .querySelectorAll(
        '[data-role="level-input"]'
      )
      .forEach(input => {
        const id =
          String(
            input.dataset.pokemonId ??
            ""
          );

        if (!id) {
          return;
        }

        const pokemon =
          this.#getCatalogPokemon(
            id
          )

        if (!pokemon) {
          return;
        }

        visibleLevels.set(
          id,
          clampPokemonLevel(
            pokemon,
            input.value
          )
        );
      });

    return [
      ...state.selected
    ].map(id => {
      const pokemon =
        this.#getCatalogPokemon(
          id
        )

      if (!pokemon) {
        return {
          id,
          pokemon: null,
          level: null
        };
      }

      const level =
        visibleLevels.has(
          id
        )
          ? visibleLevels.get(
              id
            )
          : getPokemonImportLevel(
              state,
              pokemon
            );

      state.levels.set(
        id,
        level
      );

      return {
        id,
        pokemon,
        level
      };
    });
  }


  #updateSelectionUi() {
    const state =
      this.importerState;

    /*
    * CONTADOR
    */
    const counter =
      this.element.querySelector(
        ".poke5e-importer__counter"
      );

    if (counter) {
      const visibleCount =
        filterPokemon(
          this._catalogPokemon,
          state
        ).length;

      counter.textContent =
        `${visibleCount}/${this._catalogPokemon.length} visibles · ` +
        `${state.selected.size} seleccionados`;
    }


    /*
    * BOTÓN IMPORTAR
    */
    const importButton =
      this.element.querySelector(
        '[data-action="import"]'
      );

    if (importButton) {
      importButton.disabled =
        state.busy ||
        state.selected.size === 0;
    }
  }

  #scheduleSearchRender(input) {
    if (
      this._poke5eSearchTimer
    ) {
      clearTimeout(
        this._poke5eSearchTimer
      );
    }

    const length =
      input.value.length;

    this._poke5eSearchFocus = {
      start:
        input.selectionStart ??
        length,

      end:
        input.selectionEnd ??
        length
    };

    /*
    * No renderizamos en cada tecla.
    *
    * Esperamos una pequeña pausa para:
    * - evitar reconstruir hasta 1151 filas continuamente;
    * - mantener una escritura fluida;
    * - reducir parpadeos.
    */
    this._poke5eSearchTimer =
      window.setTimeout(
        () => {
          this._poke5eSearchTimer =
            null;

          void this.render({
            force: true
          });
        },
        150
      );
  }


  #restoreSearchFocus(root) {
    const focus =
      this._poke5eSearchFocus;

    if (!focus) {
      return;
    }

    const input =
      root.querySelector(
        '[data-role="search"]'
      );

    if (!input) {
      return;
    }

    input.focus({
      preventScroll: true
    });

    const length =
      input.value.length;

    const start =
      Math.min(
        focus.start,
        length
      );

    const end =
      Math.min(
        focus.end,
        length
      );

    try {
      input.setSelectionRange(
        start,
        end
      );
    } catch {
      /*
      * No hacemos nada si el navegador
      * no permite seleccionar el rango.
      */
    }

    this._poke5eSearchFocus =
      null;
  }
}

let importerApp = null;

let importerRegistered = false;

export function registerPokemonImporter() {
  if (importerRegistered) {
    return;
  }

  importerRegistered = true;

  Hooks.on(
    "getSceneControlButtons",
    controls => {
      if (
        !controls.tokens
          ?.tools
      ) {
        return;
      }

      controls.tokens.tools
        .poke5eImporter = {
          name:
            "poke5eImporter",

          title:
            "Importar Pokémon Poke5e",

          icon:
            "poke5e-icon-pokeball",

          order:
            Object.keys(
              controls.tokens.tools
            ).length,

          button: true,

          visible:
            game.user.isGM,

          onChange:
            () =>
              openPokemonImporter()
        };
    }
  );

  const migrateTokens = () => {
  if (!game.user.isGM) {
    return;
  }

  void migratePokemonPrototypeTokens({
    notify: true
  }).catch(error => {
    console.error(
      `[${MODULE_ID}] Error migrando Prototype Tokens Pokémon:`,
      error
    );
  });
};

  if (game.ready) {
    migrateTokens();
  } else {
    Hooks.once(
      "ready",
      migrateTokens
    );
  }

  const module =
    game.modules.get(
      MODULE_ID
    );

  if (module) {
    module.api = {
      ...(module.api ?? {}),
      loadDatabase,
      openImporter:
        openPokemonImporter,

      migratePokemonPrototypeTokens,

      importPokemon,
      repository
    };
  }

  console.log(
    `[${MODULE_ID}] Importer ${IMPORTER_VERSION} registrado.`
  );
}

export function openPokemonImporter() {
  if (!game.user.isGM) {
    ui.notifications.warn(
      "Solo el GM puede abrir el importador Pokémon."
    );

    return null;
  }

  if (
    importerApp?.rendered
  ) {
    importerApp.bringToFront();

    return importerApp;
  }

  importerApp =
    new Poke5eImporter();

  void importerApp.render({
    force: true
  });

  return importerApp;
}

/* ============================================================
 * FILTERING
 * ============================================================ */

function filterPokemon(
  pokemon,
  state
) {
  const query =
    normalizeSearch(
      state.search
    );

  return pokemon.filter(
    entry => {
      const primaryType =
        normalizeType(
          entry.primaryType ??
          entry.types?.[0] ??
          "normal"
        );

      if (
        state.type &&
        primaryType !==
        state.type
      ) {
        return false;
      }

      if (
        state.sr &&
        normalizeSr(
          entry.sr
        ) !== state.sr
      ) {
        return false;
      }

      if (!query) {
        return true;
      }

      const names = [
        entry.id,
        entry.dexNumber,

        localized(
          entry.name,
          "es",
          ""
        ),

        localized(
          entry.name,
          "en",
          ""
        )
      ].map(
        normalizeSearch
      );

      return names.some(
        value =>
          value.includes(
            query
          )
      );
    }
  );
}

/* ============================================================
 * COMPATIBILITY EXPORTS
 * ============================================================ */

export const registerImporter =
  registerPokemonImporter;

export const registerPoke5eImporter =
  registerPokemonImporter;

export const openImporter =
  openPokemonImporter;