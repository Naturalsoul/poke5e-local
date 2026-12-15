import { escapeHtml } from "../core/html.mjs";
import { getLanguage } from "../core/i18n.mjs";
import { EncounterGenerationService } from "./encounter-generation-service.mjs";
import { EncounterDeletionService } from "./encounter-deletion-service.mjs";
import { ENCOUNTER_STRATEGY_FLAG, EncounterQueryService } from "./encounter-query-service.mjs";
import { publishEncounterReward } from "./encounter-xp-reward.mjs";
import {
  adaptTrainerMoves,
  climbToNextTier,
  describeClimbChanges,
  withAceBerry,
  withMoves,
  previewSteps,
  TRAINER_STEPS,
  WILD_STEPS
} from "./encounter-difficulty-steps.mjs";
import { selectEncounterItem } from "./encounter-item-selector.mjs";
import {
  aceOf,
  selectEncounterMoves,
  roleOf,
  selectTeamMoves,
  teamTactics
} from "./encounter-move-selector.mjs";
import {
  encounterShare,
  getEncounterXpRules,
  hasCombatResults,
  cappedProgress,
  calculatePokemonEncounterXp
} from "./encounter-xp-service.mjs";
import { EncounterRandomCatalog } from "./encounter-random-catalog.mjs";
import {
  encounterDifficulty,
  fieldedActions,
  getTrainerRank,
  rankLevels
} from "./encounter-difficulty.mjs";
import { generateRandomTrainerEncounter } from "./encounter-trainer-randomizer.mjs";
import {
  getTrainerArchetype,
  getTrainerArchetypeDescription,
  getTrainerArchetypeLabel,
  listTrainerArchetypeGroups,
  listTrainerArchetypes
} from "./encounter-trainer-archetypes.mjs";
import { getDefaultEncounterItemPolicy } from "./encounter-item-policy.mjs";
import { clampInteger } from "../core/numbers.mjs";
import {
  SEARCH_LIMIT,
  MIXED_TRAINER_ARCHETYPE_ID,
  buildEncounterDefinition,
  buildSavedEncounterLocations,
  calculateEncounterTotals,
  diffEncounterChanges,
  localized,
  canGenerateRandomEncounter,
  canGenerateRandomTrainerEncounter,
  clampPokemonLevel,
  countLockedSpecies,
  countRandomCandidates,
  countTrainerRandomCandidates,
  countTrainerRowQuantity,
  detectPartyOrDefault,
  filterPokemon,
  filterSavedEncountersByLocation,
  filterTrainerMixedArchetypeOptions,
  findPokemon,
  getDefaultMixedTrainerArchetypeIds,
  getDefaultWildRandomBiome,
  getLockedPokemonIds,
  getPlannerItemPolicy,
  getPokemonMinimumLevel,
  getTrainerRerollUiState,
  getWildRandomBiomeOptions,
  getWildRandomRegionOptions,
  normalizeEncounterCompositionView,
  normalizeEncounterStudioTab,
  normalizeOptionalCanonicalId,
  normalizeOptionalNumberInput,
  normalizeSavedEncounterLocation,
  findSavedEncounter,
  normalizeTrainerTeamSize,
  optionalNumber,
  prepareEncounterRow,
  resolveTrainerRandomArchetypes,
  validateTrainerState
} from "./encounter-planner-data.mjs";
import {
  buildCompositionSummary,
  countLabel,
  describeParty,
  formatNumber,
  renderRandomSelectOptions,
  renderSavedEncounterOptions,
  renderSearchResultsMarkup,
  renderStepPanel,
  deleteLabel,
  renderPlannerContent
} from "./encounter-planner-markup.mjs";
import {
  capturePlannerUiState,
  restorePlannerUiState
} from "./encounter-planner-ui-state.mjs";
import {
  buildGenerationOptions,
  buildTrainerRoster,
  plannerBoosts,
  rerollTrainerTeamRows,
  rollTrainerEncounter,
  rollWildEncounterRows,
  trainerCandidatePool,
  trainerTeamLevels
} from "./encounter-planner-generation.mjs";

const MODULE_ID =
  "poke5e-local";

const {
  ApplicationV2
} =
  foundry.applications.api;

const rowDelegatedRoots = new WeakSet();

export class PokemonEncounterPlanner
  extends ApplicationV2 {

  static DEFAULT_OPTIONS = {
    id:
      "poke5e-encounter-planner",

    classes: [
      "poke5e-encounter-planner"
    ],

    tagName:
      "div",

    position: {
      width:
        1320,

      height:
        780
    },

    window: {
      frame:
        true,

      positioned:
        true,

      resizable:
        true,

      title:
        "Planificador de encuentros",

      icon:
        "poke5e-icon-ultraball"
    }
  };


  constructor(
    database,
    options = {}
  ) {
    super(
      options
    );


    this.database =
      database ?? {
        pokemon: [],
        moves: [],
        abilities: [],
        evolutions: [],
        items: []
      };

    this.randomCatalog =
      new EncounterRandomCatalog(
        this.database.pokemon
      );


    const randomRegion =
      this.randomCatalog
        .regions()[0] ??
      "";


    const randomBiome =
      this.randomCatalog
        .biomes(
          randomRegion
        )[0] ??
      "";


    /*
    * ApplicationV2 ya posee una propiedad
    * "state" de solo lectura.
    *
    * El estado propio del Planificador debe
    * utilizar un nombre independiente para
    * evitar colisiones con Foundry.
    */
    this._encounterState = {
      activeTab:
        "composition",

      compositionView:
        "compact",

      // Preparar shows what matters before playing; Tras el combate adds the results and the reward.
      combatPhase:
        "prepare",

      collapsedTrainerIds:
        new Set(),

      type:
        "wild",

      location:
        "",

      name:
        "",

      encounterKey:
        null,

      selectedEncounterKey:
        "",

      selectedEncounterLocation:
        "",

      search:
        "",

      rows:
        [],

      trainers:
        [],

      // The saved encounter's tactics plan (HTML built by #whisperTactics).
      strategy:
        "",

      selectedTrainerId:
        "",

      randomRegion,

      randomBiome,

      randomMinLevel:
        1,

      randomMaxLevel:
        5,

      randomSize:
        "normal",

      randomMinSr:
        "",

      randomMaxSr:
        "",

      trainerRandomRegion:
        "",

      trainerRandomCount:
        "auto",

      trainerRandomOnField:
        "auto",


      trainerRandomPokemonCount:
        "auto",

      trainerRandomRank:
        "route",

      bossWinChance:
        "auto",

      trainerRandomArchetype:
        "generic",

      trainerRandomMixedArchetypes:
        getDefaultMixedTrainerArchetypeIds(),
      
      rerollMoves:
        false,

      rerollAbilities:
        false,

      rerollItems:
        false,

      itemPolicies: {

        wild:
          getDefaultEncounterItemPolicy(
            "wild"
          ),

        trainer:
          getDefaultEncounterItemPolicy(
            "trainer"
          )
      },

      allowHiddenAbilities:
        true,

      hiddenAbilityChancePercent:
        5,

      busy:
        false
    };

    this.renderUiState =
      null;

    this.rowSequence =
      0;

    this.trainerSequence =
      0;

    this.abilityRepairPromise =
      null;

    this.abilityRepairCompleted =
      false;
  }


  async _prepareContext() {
    // The wild draw's levels start around the party's, once; what the GM sets afterwards stays.
    if (!this._levelsSeeded) {
      this._levelsSeeded = true;
      const partyLevel = clampInteger(this.#party().level, 1, 20, 5);
      this._encounterState.randomMinLevel = Math.max(1, partyLevel - 2);
      this._encounterState.randomMaxLevel = partyLevel;
    }

    const language =
      getLanguage();

    const deletionService =
      new EncounterDeletionService();


    await deletionService.cleanupPending();

    await this.#ensureEncounterAbilityRepair();

    const queryService =
      new EncounterQueryService();

    const existingEncounters =
      queryService.list();

    const savedEncounterLocations =
      buildSavedEncounterLocations(
        existingEncounters
      );


    const savedEncountersForLocation =
      filterSavedEncountersByLocation(
        existingEncounters,
        this._encounterState
          .selectedEncounterLocation
      );

    const searchResults =
      filterPokemon(
        this.database.pokemon,
        this._encounterState.search,
        language
      ).slice(
        0,
        SEARCH_LIMIT
      );


    const xpContext =
      this.#xpContext();

    const rows =
      this._encounterState.rows
        .map(
          row =>
            prepareEncounterRow({
              row,
              database:
                this.database,
              language,
              encounterType:
                this._encounterState.type,
              xpContext
            })
        )
        .filter(Boolean);


    const totals =
      calculateEncounterTotals(
        rows,
        this._encounterState.type
      );

    const randomRegions =
      this.randomCatalog
        .regions();


    const wildRandomRegions =
      getWildRandomRegionOptions(
        randomRegions
      );


    const randomBiomes =
      getWildRandomBiomeOptions(
        this.randomCatalog,
        this._encounterState
          .randomRegion
      );

    const randomSrValues =
      this.randomCatalog
        .srValues();

    const randomCandidateCount =
      countRandomCandidates({
        catalog:
          this.randomCatalog,

        region:
          this._encounterState
            .randomRegion,

        biome:
          this._encounterState
            .randomBiome,

        maxLevel:
          this._encounterState
            .randomMaxLevel,

        minSr:
          this._encounterState
            .randomMinSr,

        maxSr:
          this._encounterState
            .randomMaxSr,

        excludedPokemonIds:
          getLockedPokemonIds(
            this._encounterState
              .rows
          )
      });

    const trainerRandomCandidateCount =
      countTrainerRandomCandidates({
        catalog:
          this.randomCatalog,

        ...this.#trainerPool()
      });

    const trainerArchetypeGroups =
      listTrainerArchetypeGroups();

    const selectedTrainerArchetype =
      getTrainerArchetype(
        this._encounterState
          .trainerRandomArchetype
      );

    return {
      language,
      existingEncounters,
      savedEncounterLocations,
      savedEncountersForLocation,
      searchResults,
      rows,
      totals,
      randomRegions,
      wildRandomRegions,
      randomBiomes,
      randomSrValues,
      randomCandidateCount,

      randomLockedCount:
        this._encounterState.rows
          .filter(
            row =>
              row.locked ===
                true
          )
          .length,

      trainerRandomCandidateCount,
      trainerArchetypeGroups,
      selectedTrainerArchetype,
      trainerRandomMixedArchetypes: [
        ...this._encounterState
          .trainerRandomMixedArchetypes
      ]
    };
  }


  async _renderHTML(
    context
  ) {
    const state =
      this._encounterState;

    const trainerEncounter =
      state.type === "trainer";

    const itemPolicy =
      getPlannerItemPolicy(state);

    state.activeTab =
      normalizeEncounterStudioTab(state.activeTab, trainerEncounter);

    state.compositionView =
      normalizeEncounterCompositionView(state.compositionView);

    return renderPlannerContent(state, context, {
      itemPolicy,
      party: this.#party(),
      boosts: this.#boosts(),
      routeSummary: this.#routeSummary(context.savedEncountersForLocation),
      stepPanel: this.#stepPanel(),
      difficulty: this.#describeDifficulty(context.rows),
      progress: this.#describeProgress(context.rows),
      changes: this.#lastChanges(),
      undoLabel: this._encounterState.stepHistory?.at(-1)?.label ?? "",
      rewardPublishedAt: this._rewardPublishedAt ?? null,
      dirty: this.#isDirty(),
      drawWarning: this.#drawWarning(),
      redoLabel: this.#redoEntry()?.label ?? null,
      inspectedRow: context.rows.find(row => row.id === this._inspectedRowId) ?? null
    });
  }


  _replaceHTML(
    result,
    content
  ) {

    this.renderUiState =
      capturePlannerUiState(
        content
      );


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

    this.#bindStudioViewListeners(root);

    this.#bindSavedEncounterListeners(root, context);

    this.#bindIdentityListeners(root);

    this.#bindWildRandomListeners(root);

    this.#bindPartyListeners(root);

    this.#bindTrainerRandomListeners(root);

    this.#bindTrainerListeners(root);

    this.#bindPokemonRowListeners(root);

    this.#bindGenerationOptionListeners(root);

    this.#bindActionListeners(root);

    restorePlannerUiState(
      this.renderUiState
    );

    this.renderUiState =
      null;

    this.#watchSummaryCards(root);

    // A render can drop the focus (the focused button is gone, a dialog just closed): give it back to the window,
    // after restorePlannerUiState's own frame, so no key falls through to the scene.
    window.requestAnimationFrame(() => {
      const active = document.activeElement;
      if (this._ownsFocus && this.element && !this.element.contains(active) && !active?.closest?.(".application")) {
        this.element.focus({ preventScroll: true });
      }
    });
  }

  async _onFirstRender(context, options) {
    await super._onFirstRender(context, options);
    // The frame outlives every render, so the listeners go on once.
    this.element.tabIndex = -1;
    this.element.addEventListener("keydown", event => this.#onKeyDown(event));
    this.element.addEventListener("focusin", () => {
      this._ownsFocus = true;
    });
    document.addEventListener("pointerdown", this.#trackFocusOwner, true);
    document.addEventListener("keydown", this.#guardStrayKeys, true);
  }

  // With the cards out of view, the header carries the difficulty and the EXP, so an edit far down the list still answers.
  #watchSummaryCards(root) {
    this._cardsObserver?.disconnect();
    const head = root.querySelector(".poke5e-encounter-planner__console-head");
    // The badge, not the whole row of cards: the step chips under it can stay in view after the numbers are gone.
    const cards = root.querySelector('[data-role="difficulty-status"]');
    if (!head || !cards) {return;}
    this._cardsObserver = new IntersectionObserver(
      ([entry]) => head.classList.toggle("is-condensed", !entry.isIntersecting),
      // The content, not the workspace: in one column (narrow) the whole content scrolls, menu included.
      { root: root.querySelector(".poke5e-encounter-planner__content"), rootMargin: `-${head.offsetHeight}px 0px 0px 0px` }
    );
    this._cardsObserver.observe(cards);
  }

  async _onClose(options) {
    this._cardsObserver?.disconnect();
    document.removeEventListener("pointerdown", this.#trackFocusOwner, true);
    document.removeEventListener("keydown", this.#guardStrayKeys, true);
    return super._onClose(options);
  }

  // The GM is working in the planner until they click somewhere else; a click in a dialog it opened doesn't count.
  #trackFocusOwner = event => {
    if (event.target.closest?.(".application.dialog")) {return;}
    this._ownsFocus = Boolean(this.element?.contains(event.target));
  };

  // A key that lands on the page while the GM works in the planner (the focus was lost) is the planner's,
  // never the scene's: Ctrl+Z there would undo a token move.
  #guardStrayKeys = event => {
    if (!this._ownsFocus || !this.rendered || event.target !== document.body) {return;}
    this.element.focus({ preventScroll: true });
    this.#onKeyDown(event);
  };

  #onKeyDown(event) {
    if (event.key === "Escape") {return;}
    // Foundry listens on window: Tab cycles tokens, arrows and W/E pan the canvas. None of it while the planner has focus.
    event.stopPropagation();
    if (event.key === "Tab") {this.#wrapTab(event);}
    // Ctrl+Z undoes and Ctrl+Y (or Ctrl+Shift+Z) redoes; inside a text field the browser keeps its own.
    if (!(event.ctrlKey || event.metaKey) || event.altKey || event.target.closest?.("input, textarea, select")) {return;}
    const key = event.key.toLowerCase();
    if (key === "z" && !event.shiftKey) {
      event.preventDefault();
      void this.#undoStep();
    } else if (key === "y" || (key === "z" && event.shiftKey)) {
      event.preventDefault();
      void this.#redoStep();
    }
  }

  // Tab past either end goes round inside the window, never out to the page behind.
  #wrapTab(event) {
    const stops = [...this.element.querySelectorAll("button, select, input, textarea, [tabindex]")]
      .filter(each => each.tabIndex >= 0 && !each.disabled && each.getClientRects().length);
    const edge = event.shiftKey ? stops[0] : stops.at(-1);
    if (event.target !== edge) {return;}
    event.preventDefault();
    (event.shiftKey ? stops.at(-1) : stops[0])?.focus();
  }

  #bindStudioViewListeners(root) {
    root.querySelectorAll('[data-action="switch-combat-phase"]').forEach(button =>
      button.addEventListener("click", () => {
        if (button.dataset.phase === this._encounterState.combatPhase) {return;}
        this._encounterState.combatPhase = button.dataset.phase;
        void this.render({ force: true });
      }));

    root.querySelectorAll(
      '[data-action="switch-studio-tab"]'
    ).forEach(
      button => {

        button.addEventListener(
          "click",

          () => {

            this.#activateStudioTab(
              root,
              String(
                button.dataset
                  .tab ??
                ""
              )
            );
          }
        );
      }
    );

    root.querySelectorAll(
      '[data-action="switch-composition-view"]'
    ).forEach(
      button => {

        button.addEventListener(
          "click",

          () => {

            const nextView =
              normalizeEncounterCompositionView(
                button.dataset
                  .view
              );


            if (
              nextView ===
                this._encounterState
                  .compositionView
            ) {

              return;
            }


            this._encounterState.compositionView =
              nextView;


            void this.render({
              force:
                true
            });
          }
        );
      }
    );

    root.querySelectorAll(
      '[data-action="toggle-trainer-composition"]'
    ).forEach(
      button => {

        button.addEventListener(
          "click",

          () => {

            this.#toggleTrainerCompositionGroup(
              root,
              String(
                button.dataset
                  .trainerId ??
                ""
              )
            );
          }
        );
      }
    );

    // A team chosen by hand: its Moves by roles, and team Moves from now on (the whisper and the difficulty count them).
    root.querySelectorAll(
      '[data-action="adapt-trainer-moves"]'
    ).forEach(
      button => {
        button.addEventListener(
          "click",

          () => {
            this._encounterState.boostBestMoves =
              true;

            this.#adaptTrainerMoves(
              String(
                button.dataset
                  .trainerId ??
                ""
              ),
              row => row.locked === true
            );

            void this.render();
          }
        );
      }
    );
  }

  #bindSavedEncounterListeners(root, context) {
    root.querySelector('[data-role="encounter-search"]')?.addEventListener("change", event => {
      const encounter = findSavedEncounter(context.existingEncounters, event.currentTarget.value);
      if (!encounter) {return;}
      this._encounterState.selectedEncounterLocation = normalizeSavedEncounterLocation(encounter.location);
      this._encounterState.selectedEncounterKey = String(encounter.key);
      void this.render();
    });

    root.querySelector(
      '[data-role="existing-encounter-location"]'
    )?.addEventListener(
      "change",

      event => {
        this._encounterState.selectedEncounterLocation =
          String(
            event.currentTarget.value ??
            ""
          );


        /*
        * Una ubicación nueva invalida cualquier
        * encuentro previamente seleccionado.
        */
        this._encounterState.selectedEncounterKey =
          "";


        this.#refreshSavedEncounterPickerUi(
          root,
          context.existingEncounters
        );
      }
    );

    root.querySelector(
      '[data-role="existing-encounter"]'
    )?.addEventListener(
      "change",

      event => {
        this._encounterState.selectedEncounterKey =
          String(
            event.currentTarget.value ??
            ""
          );


        const disabled =
          !this._encounterState.selectedEncounterKey;


        const loadButton =
          root.querySelector(
            '[data-action="load-encounter"]'
          );


        const deleteButton =
          root.querySelector(
            '[data-action="delete-encounter"]'
          );


        if (loadButton) {
          loadButton.disabled =
            disabled;
        }


        if (deleteButton) {
          deleteButton.disabled =
            disabled;
          deleteButton.querySelector('[data-role="delete-label"]').textContent =
            deleteLabel(context.existingEncounters, this._encounterState.selectedEncounterKey);
        }
      }
    );

    root.querySelectorAll('[data-action="redraw"]').forEach(button => button.addEventListener("click", () => {
      if (this._encounterState.type === "trainer") {
        this.#generateRandomTrainerEncounter();
      } else {
        this.#generateRandomEncounter();
      }
    }));

    root.querySelectorAll('[data-action="open-group-tab"]').forEach(button =>
      button.addEventListener("click", () => this.#activateStudioTab(root, "group")));

    // The library by place: picking one lists its encounters, without redrawing the window.
    root.querySelectorAll('[data-action="pick-location"]').forEach(button => button.addEventListener("click", () => {
      this._encounterState.selectedEncounterLocation = String(button.dataset.location ?? "");
      this._encounterState.selectedEncounterKey = "";
      root.querySelectorAll('[data-action="pick-location"]').forEach(each => {
        const active = each === button;
        each.classList.toggle("is-active", active);
        each.setAttribute("aria-pressed", String(active));
      });
      this.#refreshSavedEncounterPickerUi(root, context.existingEncounters);
    }));

    root.querySelector(
      '[data-action="load-encounter"]'
    )?.addEventListener(
      "click",

      () => {
        void this
          .#loadEncounter();
      }
    );

    root.querySelector(
      '[data-action="delete-encounter"]'
    )?.addEventListener(
      "click",

      () => {
        void this
          .#deleteEncounter();
      }
    );

    root.querySelector(
      '[data-action="new-encounter"]'
    )?.addEventListener(
      "click",

      () => {
        void this.#newEncounter();
      }
    );
  }

  #bindIdentityListeners(root) {
    root.querySelector(
      '[data-role="encounter-type"]'
    )?.addEventListener(
      "change",

      event => {

        this._encounterState.type =
          event.currentTarget.value;

        // A draw of the other type cannot be undone here.
        this._encounterState.stepHistory = [];


        if (
          this._encounterState.type ===
            "trainer"
        ) {

          this._encounterState.rows.forEach(
            row => {

              row.captured =
                0;
            }
          );
        }


        this.#refreshEncounterTypeUi(
          root
        );


        this.#refreshAllEncounterRowsUi(
          root
        );

        /*
        * El tipo cambia también la estructura
        * visual de Composición (Wild / Trainer).
        */
        void this.render({
          force:
            true
        });
      }
    );

    root.querySelector(
      '[data-role="encounter-location"]'
    )?.addEventListener(
      "input",

      event => {

        this._encounterState.location =
          event.currentTarget.value;


        this.#refreshIdentityUi(
          root
        );
      }
    );

    root.querySelector(
      '[data-action="toggle-optional"]'
    )?.addEventListener(
      "click",

      () => {
        void this
          .#toggleOptional();
      }
    );

    root.querySelector(
      '[data-role="encounter-name"]'
    )?.addEventListener(
      "input",

      event => {

        this._encounterState.name =
          event.currentTarget.value;


        this.#refreshIdentityUi(
          root
        );
      }
    );
  }

  #bindWildRandomListeners(root) {
    root.querySelector(
      '[data-role="random-region"]'
    )?.addEventListener(
      "change",

      event => {
        this._encounterState.randomRegion =
          String(
            event.currentTarget.value ??
            ""
          );


        const biomes =
          getWildRandomBiomeOptions(
            this.randomCatalog,
            this._encounterState
              .randomRegion
          );


        this._encounterState.randomBiome =
          biomes.includes(
            this._encounterState
              .randomBiome
          )
            ? this._encounterState
                .randomBiome
            : getDefaultWildRandomBiome(
                biomes
              );


        this.#refreshRandomizerUi(
          root
        );
      }
    );

    root.querySelector(
      '[data-role="random-biome"]'
    )?.addEventListener(
      "change",

      event => {
        this._encounterState.randomBiome =
          String(
            event.currentTarget.value ??
            ""
          );


        this.#refreshRandomCandidateCountUi(
          root
        );
      }
    );

    root.querySelector(
      '[data-role="random-min-level"]'
    )?.addEventListener(
      "change",

      event => {
        this._encounterState.randomMinLevel =
          clampInteger(
            event.currentTarget.value,
            1,
            20,
            1
          );


        if (
          this._encounterState.randomMinLevel >
          this._encounterState.randomMaxLevel
        ) {
          this._encounterState.randomMaxLevel =
            this._encounterState.randomMinLevel;
        }


        this.#refreshRandomizerLevelInputsUi(
          root
        );


        this.#refreshRandomCandidateCountUi(
          root
        );
      }
    );

    root.querySelector(
      '[data-role="random-max-level"]'
    )?.addEventListener(
      "change",

      event => {
        this._encounterState.randomMaxLevel =
          clampInteger(
            event.currentTarget.value,
            1,
            20,
            5
          );


        if (
          this._encounterState.randomMaxLevel <
          this._encounterState.randomMinLevel
        ) {
          this._encounterState.randomMinLevel =
            this._encounterState.randomMaxLevel;
        }


        this.#refreshRandomizerLevelInputsUi(
          root
        );


        this.#refreshRandomCandidateCountUi(
          root
        );
      }
    );

    root.querySelector(
      '[data-role="random-size"]'
    )?.addEventListener(
      "change",

      event => {
        this._encounterState.randomSize =
          String(
            event.currentTarget.value ??
            "normal"
          );


        this.#refreshRandomCandidateCountUi(
          root
        );
      }
    );

    root.querySelector(
      '[data-role="random-min-sr"]'
    )?.addEventListener(
      "change",

      event => {
        this._encounterState.randomMinSr =
          normalizeOptionalNumberInput(
            event.currentTarget.value
          );


        const minSr =
          optionalNumber(
            this._encounterState
              .randomMinSr
          );


        const maxSr =
          optionalNumber(
            this._encounterState
              .randomMaxSr
          );


        if (
          minSr != null &&
          maxSr != null &&
          minSr >
            maxSr
        ) {
          this._encounterState.randomMaxSr =
            this._encounterState
              .randomMinSr;
        }


        this.#refreshRandomizerSrInputsUi(
          root
        );


        this.#refreshRandomCandidateCountUi(
          root
        );
      }
    );

    root.querySelector(
      '[data-role="random-max-sr"]'
    )?.addEventListener(
      "change",

      event => {
        this._encounterState.randomMaxSr =
          normalizeOptionalNumberInput(
            event.currentTarget.value
          );


        const minSr =
          optionalNumber(
            this._encounterState
              .randomMinSr
          );


        const maxSr =
          optionalNumber(
            this._encounterState
              .randomMaxSr
          );


        if (
          minSr != null &&
          maxSr != null &&
          maxSr <
            minSr
        ) {
          this._encounterState.randomMinSr =
            this._encounterState
              .randomMaxSr;
        }


        this.#refreshRandomizerSrInputsUi(
          root
        );


        this.#refreshRandomCandidateCountUi(
          root
        );
      }
    );

    root.querySelector(
      '[data-action="randomize-encounter"]'
    )?.addEventListener(
      "click",

      () => {
        this.#generateRandomEncounter();
      }
    );

    for (
      const [
        role,
        key
      ]
      of [
        ["random-difficulty", "randomDifficulty"]
      ]
    ) {
      root.querySelector(
        `[data-role="${role}"]`
      )?.addEventListener(
        "change",

        event => {
          this._encounterState[key] =
            String(
              event.currentTarget.value ??
              ""
            );
        }
      );
    }
  }

  // Party size, level and team, the rivals' boosts and the Detect party buttons.
  #bindPartyListeners(root) {
    for (
      const [
        role,
        key,
        max
      ]
      of [
        ["party-size", "partySize", 12],
        ["party-level", "partyLevel", 20],
        ["party-team", "partyTeam", 6],
        ["party-participants", "partyParticipants", 24]
      ]
    ) {
      const inputs =
        root.querySelectorAll(
          `[data-role="${role}"]`
        );

      for (const input of inputs) {
        input.addEventListener(
          "change",

          event => {
            this._encounterState[key] =
              clampInteger(
                event.currentTarget.value,
                1,
                max,
                1
              );

            for (const other of inputs) {
              other.value =
                String(
                  this._encounterState[key]
                );
            }

            this.#refreshTotalsUi(
              root
            );

            this.#refreshTrainerRandomCandidateCountUi(
              root
            );
          }
        );
      }
    }

    for (
      const [
        role,
        key
      ]
      of [
        ["boost-stats", "boostStats"],
        ["boost-coverage", "boostCoverage"],
        ["boost-items", "boostItems"]
      ]
    ) {
      root.querySelector(
        `[data-role="${role}"]`
      )?.addEventListener(
        "change",

        event => {
          this._encounterState[key] =
            event.currentTarget.type ===
              "checkbox"
              ? event.currentTarget.checked
              : Number(
                  event.currentTarget.value
                );

          this.#refreshTotalsUi(
            root
          );
        }
      );
    }

    // On: the team Moves step, with its undo. Off: the Moves are chosen again when the encounter is created.
    root.querySelector(
      '[data-role="boost-best-moves"]'
    )?.addEventListener(
      "change",

      async event => {
        if (
          event.currentTarget.checked &&
          this._encounterState.rows.length
        ) {
          await this.#applyStep(
            "moves"
          );

          return;
        }

        Object.assign(
          this._encounterState,
          {
            boostBestMoves:
              event.currentTarget.checked,
            boostTmMoves:
              false
          }
        );

        if (!event.currentTarget.checked) {
          this._encounterState.rows =
            this._encounterState.rows.map(
              row => (row.locked === true ? row : { ...row, moveIds: [] })
            );
        }

        await this.render();
      }
    );

    for (
      const button
      of root.querySelectorAll(
        '[data-action="detect-party"]'
      )
    ) {
      button.addEventListener(
        "click",

        () => {
          const party =
            detectPartyOrDefault();

          Object.assign(
            this._encounterState,
            {
              partySize:
                party.size,
              partyLevel:
                party.level,
              partyTeam:
                party.team,
              partyWeakTo:
                party.weakTo,
              partyPokemon:
                party.pokemon,
              partyStrongest:
                party.strongest,
              partyRoster:
                party.roster ?? []
            }
          );

          // A detected group shows in the Grupo card; only the miss needs saying.
          if (!party.detected) {
            ui.notifications.info("No hay entrenadores de jugadores con Pokémon; ajusta el grupo a mano.");
          }

          void this.render({
            force:
              true
          });
        }
      );
    }
  }

  #bindTrainerRandomListeners(root) {
    root.querySelector('[data-role="boss-win-chance"]')?.addEventListener("change", event => {
      this._encounterState.bossWinChance = event.currentTarget.value;
    });

    // A rank brings its extras; they can still be changed by hand.
    root.querySelector(
      '[data-role="trainer-random-rank"]'
    )?.addEventListener(
      "change",

      event => {
        const rank =
          getTrainerRank(
            event.currentTarget.value
          );

        Object.assign(
          this._encounterState,
          {
            trainerRandomRank:
              rank.id,
            boostStats:
              rank.extras.statBonus ??
              0,
            boostCoverage:
              rank.extras.coverage ===
                true,
            boostItems:
              rank.extras.items ===
                true,
            boostBestMoves:
              rank.extras.bestMoves ===
                true,
            boostTmMoves:
              false
          }
        );

        void this.render({
          force:
            true
        });
      }
    );

    root.querySelector(
      '[data-role="trainer-random-region"]'
    )?.addEventListener(
      "change",

      event => {
        this._encounterState.trainerRandomRegion =
          String(
            event.currentTarget.value ??
            ""
          );


        this.#refreshTrainerRandomCandidateCountUi(
          root
        );
      }
    );

    for (
      const [
        role,
        key
      ]
      of [
        ["trainer-random-count", "trainerRandomCount"],
        ["trainer-random-on-field", "trainerRandomOnField"]
      ]
    ) {
      root.querySelector(
        `[data-role="${role}"]`
      )?.addEventListener(
        "change",

        event => {
          this._encounterState[key] =
            normalizeTrainerTeamSize(
              event.currentTarget.value
            );
        }
      );
    }

    root.querySelector(
      '[data-role="trainer-random-pokemon-count"]'
    )?.addEventListener(
      "change",

      event => {
        this._encounterState.trainerRandomPokemonCount =
          String(
            event.currentTarget.value ??
            "auto"
          );


        this.#refreshTrainerRandomCandidateCountUi(
          root
        );
      }
    );

    root.querySelector(
      '[data-role="trainer-random-archetype"]'
    )?.addEventListener(
      "change",

      event => {
        this._encounterState.trainerRandomArchetype =
          String(
            event.currentTarget.value ??
            "generic"
          );


        this.#refreshTrainerArchetypeUi(
          root
        );


        this.#refreshTrainerRandomCandidateCountUi(
          root
        );
      }
    );

    root.querySelectorAll(
      '[data-role="trainer-mixed-archetype"]'
    ).forEach(
      input => {
        input.addEventListener(
          "change",

          () => {
            const archetypeId =
              String(
                input.value ??
                ""
              );


            const selected =
              new Set(
                this._encounterState
                  .trainerRandomMixedArchetypes
              );


            if (
              input.checked
            ) {
              selected.add(
                archetypeId
              );

            } else {
              selected.delete(
                archetypeId
              );
            }


            this._encounterState.trainerRandomMixedArchetypes =
              [
                ...selected
              ];


            this.#refreshTrainerArchetypeUi(
              root
            );


            this.#refreshTrainerRandomCandidateCountUi(
              root
            );
          }
        );
      }
    );

    root.querySelector(
      '[data-role="trainer-mixed-search"]'
    )?.addEventListener(
      "input",

      event => {
        filterTrainerMixedArchetypeOptions(
          root,
          event.currentTarget.value
        );
      }
    );

    root.querySelector(
      '[data-action="trainer-mixed-select-all"]'
    )?.addEventListener(
      "click",

      () => {
        this.#setTrainerMixedArchetypes(
          root,
          listTrainerArchetypes()
            .map(
              archetype =>
                archetype.id
            )
        );
      }
    );

    root.querySelector(
      '[data-action="trainer-mixed-select-none"]'
    )?.addEventListener(
      "click",

      () => {
        this.#setTrainerMixedArchetypes(
          root,
          []
        );
      }
    );

    root.querySelector(
      '[data-action="randomize-trainers"]'
    )?.addEventListener(
      "click",

      () => {
        this.#generateRandomTrainerEncounter();
      }
    );
  }

  #bindTrainerListeners(root) {
    root.querySelector(
      '[data-action="add-trainer"]'
    )?.addEventListener(
      "click",

      () => {
        this.#addTrainer();
      }
    );

    root.querySelectorAll(
      '[data-role="trainer-name"]'
    ).forEach(
      input => {
        input.addEventListener(
          "input",

          () => {
            const trainerId =
              String(
                input.dataset
                  .trainerId ??
                ""
              );


            const trainer =
              this._encounterState
                .trainers
                .find(
                  entry =>
                    entry.id ===
                    trainerId
                );


            if (!trainer) {

              return;
            }


            trainer.name =
              input.value;


            const targetSelect =
              root.querySelector(
                '[data-role="trainer-target"]'
              );


            const targetOption =
              targetSelect
                ? [
                    ...targetSelect.options
                  ].find(
                    option =>
                      option.value ===
                      trainer.id
                  )
                : null;


            if (targetOption) {

              targetOption.textContent =
                trainer.name.trim() ||
                "Entrenador sin nombre";
            }

            this.#refreshTrainerNameInRowsUi(
              root,
              trainer.id,
              trainer.name
            );
          }
        );
      }
    );

    root.querySelectorAll(
      '[data-role="trainer-archetype"]'
    ).forEach(
      select => {
        select.addEventListener(
          "change",

          () => {
            const trainer =
              this.#getTrainer(
                select.dataset
                  .trainerId
              );


            if (!trainer) {
              return;
            }


            trainer.archetypeId =
              getTrainerArchetype(
                select.value
              ).id;


            this.#refreshTrainerCardRerollButtonsUi(
              root
            );
          }
        );
      }
    );

    root.querySelectorAll(
      '[data-role="trainer-on-field"]'
    ).forEach(
      select => {
        select.addEventListener(
          "change",

          () => {
            const trainer =
              this.#getTrainer(
                select.dataset
                  .trainerId
              );

            if (!trainer) {
              return;
            }

            trainer.onField =
              clampInteger(
                select.value,
                1,
                6,
                1
              );

            this.#refreshTotalsUi(
              root
            );
          }
        );
      }
    );

    root.querySelectorAll(
      '[data-role="trainer-actions"]'
    ).forEach(
      select => {
        select.addEventListener(
          "change",

          () => {
            const trainer =
              this.#getTrainer(
                select.dataset
                  .trainerId
              );

            if (!trainer) {
              return;
            }

            trainer.actions =
              clampInteger(
                select.value,
                1,
                3,
                1
              );

            this.#refreshTotalsUi(
              root
            );
          }
        );
      }
    );

    root.querySelectorAll(
      '[data-role="trainer-team-size"]'
    ).forEach(
      select => {
        select.addEventListener(
          "change",

          () => {
            const trainer =
              this.#getTrainer(
                select.dataset
                  .trainerId
              );


            if (!trainer) {
              return;
            }


            trainer.teamSize =
              normalizeTrainerTeamSize(
                select.value
              );


            this.#refreshTrainerCardRerollButtonsUi(
              root
            );
          }
        );
      }
    );

    root.querySelectorAll(
      '[data-action="reroll-trainer-team"]'
    ).forEach(
      button => {
        button.addEventListener(
          "click",

          () => {
            this.#rerollTrainerTeam(
              String(
                button.dataset
                  .trainerId ??
                ""
              )
            );
          }
        );
      }
    );

    root.querySelectorAll(
      '[data-action="remove-trainer"]'
    ).forEach(
      button => {
        button.addEventListener(
          "click",

          () => {
            this.#removeTrainer(
              String(
                button.dataset
                  .trainerId ??
                ""
              )
            );
          }
        );
      }
    );

    root.querySelector(
      '[data-role="trainer-target"]'
    )?.addEventListener(
      "change",

      event => {
        this._encounterState.selectedTrainerId =
          String(
            event.currentTarget.value ??
            ""
          );
      }
    );
  }

  // The app element survives re-renders: these delegate on it once, or each render adds another listener.
  #bindRowDelegates(root) {
    root.addEventListener(
      "click",

      event => {

        const button =
          event.target
            ?.closest?.(
              '[data-action="add-pokemon"]'
            );


        if (
          !button ||
          !root.contains(
            button
          )
        ) {

          return;
        }


        const pokemonId =
          String(
            button.dataset
              .pokemonId ??
            ""
          );


        this.#addPokemon(
          pokemonId
        );
      }
    );

    const liveRowInputSelector =
      [
        '[data-role="encounter-level"]',
        '[data-role="encounter-quantity"]',
        '[data-role="encounter-defeated"]',
        '[data-role="encounter-captured"]'
      ].join(
        ","
      );

    root.addEventListener(
      "input",

      event => {

        const input =
          event.target
            ?.closest?.(
              liveRowInputSelector
            );


        if (
          !input ||
          !root.contains(
            input
          ) ||
          input.value ===
            ""
        ) {

          return;
        }


        this.#updateEncounterRowFromInput(
          root,
          input
        );
      }
    );

    root.addEventListener(
      "change",

      event => {

        const input =
          event.target
            ?.closest?.(
              liveRowInputSelector
            );


        if (
          !input ||
          !root.contains(
            input
          )
        ) {

          return;
        }


        /*
         * Si el usuario dejó temporalmente el
         * input vacío, recuperamos el valor real.
         */
        if (
          input.value ===
          ""
        ) {

          const row =
            this.#getRowFromElement(
              input
            );


          if (row) {

            this.#refreshEncounterRowUi(
              root,
              row
            );
          }


          return;
        }


        this.#updateEncounterRowFromInput(
          root,
          input
        );

        if (this._clampNote) {
          ui.notifications.info(this._clampNote);
          this._clampNote = null;
        }

        this._editKey = null;
        // The first undoable step has no button yet: draw it now that the field is done.
        if (!root.querySelector('[data-action="undo-step"]:not([disabled])')) {
          void this.render();
        }
        // A new level changes what it can learn: its Moves again, with its team.
        const row =
          this.#getRowFromElement(
            input
          );

        if (
          input.dataset.role ===
            "encounter-level" &&
          row?.trainerId &&
          this._encounterState.boostBestMoves === true
        ) {
          this.#adaptTrainerMoves(
            row.trainerId,
            each => each.id !== row.id
          );

          void this.render();
        }
      }
    );
  }

  // Search, add, edit, remove and lock rows; row inputs are delegated from root so re-rendered rows keep working.
  #bindPokemonRowListeners(root) {
    const searchInput =
      root.querySelector(
        '[data-role="pokemon-search"]'
      );

    searchInput?.addEventListener("keydown", event => {
      const results = [...root.querySelectorAll('[data-role="pokemon-search-results"] [data-action="add-pokemon"]:not(:disabled)')];
      if (event.key === "Enter" && results.length === 1) {
        event.preventDefault();
        results[0].click();
      } else if (event.key === "ArrowDown" && results.length) {
        event.preventDefault();
        results[0].focus();
      }
    });

    root.querySelector('[data-role="pokemon-search-results"]')?.addEventListener("keydown", event => {
      if (event.key !== "ArrowDown" && event.key !== "ArrowUp") {return;}
      const results = [...root.querySelectorAll('[data-role="pokemon-search-results"] [data-action="add-pokemon"]:not(:disabled)')];
      const index = results.indexOf(event.target.closest?.('[data-action="add-pokemon"]'));
      if (index < 0) {return;}
      event.preventDefault();
      const next = index + (event.key === "ArrowDown" ? 1 : -1);
      (next < 0 ? root.querySelector('[data-role="pokemon-search"]') : results[Math.min(next, results.length - 1)])?.focus();
    });

    searchInput?.addEventListener(
      "input",

      event => {

        this._encounterState.search =
          event.currentTarget.value;


        this.#refreshSearchResultsUi(
          root
        );
      }
    );

    if (!rowDelegatedRoots.has(root)) {
      rowDelegatedRoots.add(root);
      this.#bindRowDelegates(root);
    }

    root.querySelectorAll(
      '[data-action="remove-pokemon"]'
    ).forEach(
      button => {

        button.addEventListener(
          "click",

          () => {
            const rowId =
              String(
                button.dataset
                  .rowId ??
                ""
              );


            this.#pushHistory(`quitar ${this.#rowName(rowId)}`, { manual: true });
            this._encounterState.rows =
              this._encounterState.rows.filter(
                row =>
                  row.id !==
                  rowId
              );


            void this.render({
              force:
                true
            });
          }
        );
      }
    );

    root.querySelectorAll(
      '[data-action="toggle-random-lock"]'
    ).forEach(
      button => {
        button.addEventListener(
          "click",

          () => {
            this.#toggleRandomLock(
              String(
                button.dataset
                  .rowId ??
                ""
              )
            );
          }
        );
      }
    );
  }

  #bindGenerationOptionListeners(root) {
    root.querySelector(
      '[data-role="reroll-moves"]'
    )?.addEventListener(
      "change",

      event => {
        this._encounterState.rerollMoves =
          Boolean(
            event.currentTarget
              .checked
          );
      }
    );

    root.querySelector(
      '[data-role="reroll-abilities"]'
    )?.addEventListener(
      "change",

      event => {
        this._encounterState.rerollAbilities =
          Boolean(
            event.currentTarget
              .checked
          );
      }
    );

    root.querySelector(
      '[data-role="reroll-items"]'
    )?.addEventListener(
      "change",

      event => {

        this._encounterState.rerollItems =
          Boolean(
            event.currentTarget
              .checked
          );
      }
    );

    root.querySelector(
      '[data-role="allow-encounter-items"]'
    )?.addEventListener(
      "change",

      event => {

        const policy =
          getPlannerItemPolicy(
            this._encounterState
          );


        policy.enabled =
          Boolean(
            event.currentTarget
              .checked
          );


        this.#refreshEncounterItemPolicyUi(
          root
        );
      }
    );

    root.querySelector(
      '[data-role="encounter-item-chance"]'
    )?.addEventListener(
      "change",

      event => {

        const policy =
          getPlannerItemPolicy(
            this._encounterState
          );


        policy.chancePercent =
          clampInteger(
            event.currentTarget.value,
            0,
            100,
            policy.chancePercent
          );


        event.currentTarget.value =
          String(
            policy.chancePercent
          );
      }
    );

    const itemWeightRoles = {

      "encounter-item-weight-berry":
        "berry",

      "encounter-item-weight-medicine":
        "medicine",

      "encounter-item-weight-pokeball":
        "pokeball",

      "encounter-item-weight-held-item":
        "held-item"
    };

    for (
      const [
        role,
        category
      ]
      of Object.entries(
        itemWeightRoles
      )
    ) {

      root.querySelector(
        `[data-role="${role}"]`
      )?.addEventListener(
        "change",

        event => {

          const policy =
            getPlannerItemPolicy(
              this._encounterState
            );


          policy.categoryWeights[
            category
          ] =
            clampInteger(
              event.currentTarget.value,
              0,
              100,

              policy.categoryWeights[
                category
              ]
            );


          event.currentTarget.value =
            String(
              policy.categoryWeights[
                category
              ]
            );
        }
      );
    }

    root.querySelector(
      '[data-role="allow-hidden-abilities"]'
    )?.addEventListener(
      "change",

      event => {
        this._encounterState.allowHiddenAbilities =
          Boolean(
            event.currentTarget
              .checked
          );


        const chanceInput =
          root.querySelector(
            '[data-role="hidden-ability-chance"]'
          );


        if (chanceInput) {
          chanceInput.disabled =
            !this._encounterState
              .allowHiddenAbilities;
        }
      }
    );

    root.querySelector(
      '[data-role="hidden-ability-chance"]'
    )?.addEventListener(
      "change",

      event => {
        const value =
          clampInteger(
            event.currentTarget.value,
            0,
            100,
            5
          );


        this._encounterState.hiddenAbilityChancePercent =
          value;


        event.currentTarget.value =
          String(
            value
          );
      }
    );
  }

  // Difficulty steps, the XP reward and creating the encounter.
  // The step chips, bound again whenever the panel is swapped after a hand edit.
  #bindStepListeners(root) {
    root.querySelectorAll('[data-action="apply-step"]').forEach(button =>
      button.addEventListener("click", () => void this.#applyStep(button.dataset.step)));
    root.querySelector('[data-role="more-steps"]')?.addEventListener("toggle", event => {
      this._moreSteps = event.currentTarget.open;
    });
  }

  #bindActionListeners(root) {
    this.#bindStepListeners(root);

    // One in the wild draw, one in the trainer steps.
    root.querySelectorAll('[data-action="undo-step"]').forEach(button =>
      button.addEventListener("click", () => void this.#undoStep()));
    root.querySelector('[data-action="redo-step"]')?.addEventListener("click", () => void this.#redoStep());
    root.querySelectorAll('[data-action="inspect-row"]').forEach(button =>
      button.addEventListener("click", () => {
        this._inspectedRowId = this._inspectedRowId === button.dataset.rowId ? null : button.dataset.rowId;
        // The sheet narrows the centre and the strip reflows: keep the clicked row on screen.
        void this.render().then(() =>
          this.element?.querySelector(`[data-encounter-row-id="${CSS.escape(button.dataset.rowId)}"]`)?.scrollIntoView({ block: "nearest" }));
      }));
    root.querySelector('[data-action="close-inspector"]')?.addEventListener("click", () => {
      const rowId = this._inspectedRowId;
      this._inspectedRowId = null;
      // Focus goes back to the row the inspector was showing.
      void this.render().then(() =>
        this.element?.querySelector(`[data-action="inspect-row"][data-row-id="${CSS.escape(rowId ?? "")}"]`)?.focus());
    });

    root.querySelector(
      '[data-action="publish-reward"]'
    )?.addEventListener(
      "click",

      () => {
        void this
          .#publishReward();
      }
    );

    root.querySelector(
      '[data-action="generate"]'
    )?.addEventListener(
      "click",

      () => {
        void this
          .#generateEncounter();
      }
    );
  }

  #activateStudioTab(
    root,
    tab
  ) {

    const normalizedTab =
      normalizeEncounterStudioTab(
        tab,
        this._encounterState.type ===
          "trainer"
      );


    this._encounterState.activeTab =
      normalizedTab;


    root.querySelectorAll(
      '[data-action="switch-studio-tab"]'
    ).forEach(
      button => {

        const active =
          button.dataset.tab ===
            normalizedTab;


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


        button.tabIndex =
          active
            ? 0
            : -1;
      }
    );


    root.querySelectorAll(
      "[data-studio-tab]"
    ).forEach(
      panel => {

        panel.hidden =
          panel.dataset
            .studioTab !==
          normalizedTab;
      }
    );
  }

  #toggleTrainerCompositionGroup(
    root,
    trainerId
  ) {

    const normalizedTrainerId =
      String(
        trainerId ??
        ""
      );


    if (!normalizedTrainerId) {

      return;
    }


    const collapsedIds =
      this._encounterState
        .collapsedTrainerIds instanceof
        Set

        ? this._encounterState
            .collapsedTrainerIds

        : new Set();


    this._encounterState.collapsedTrainerIds =
      collapsedIds;


    const collapsed =
      !collapsedIds.has(
        normalizedTrainerId
      );


    if (collapsed) {

      collapsedIds.add(
        normalizedTrainerId
      );

    } else {

      collapsedIds.delete(
        normalizedTrainerId
      );
    }


    const group =
      [
        ...root.querySelectorAll(
          "[data-trainer-group-id]"
        )
      ].find(
        element =>
          String(
            element.dataset
              .trainerGroupId ??
            ""
          ) ===
          normalizedTrainerId
      );


    if (!group) {

      return;
    }


    group.classList.toggle(
      "is-collapsed",
      collapsed
    );


    const body =
      group.querySelector(
        '[data-role="trainer-composition-body"]'
      );


    if (body) {

      body.hidden =
        collapsed;
    }


    const button =
      group.querySelector(
        '[data-action="toggle-trainer-composition"]'
      );


    if (!button) {

      return;
    }


    button.setAttribute(
      "aria-expanded",
      String(
        !collapsed
      )
    );


    button.title =
      collapsed
        ? "Expandir Entrenador"
        : "Minimizar Entrenador";


    button.setAttribute(
      "aria-label",
      button.title
    );


    const icon =
      button.querySelector(
        "i"
      );


    if (icon) {

      icon.className =
        collapsed
          ? "fa-solid fa-chevron-right"
          : "fa-solid fa-chevron-down";
    }
  }

  #refreshSavedEncounterPickerUi(
    root,
    existingEncounters
  ) {
    const encounterSelect =
      root.querySelector(
        '[data-role="existing-encounter"]'
      );


    const encounters =
      filterSavedEncountersByLocation(
        existingEncounters,
        this._encounterState
          .selectedEncounterLocation
      );


    if (encounterSelect) {
      encounterSelect.innerHTML =
        `
          <option value="">
            Elegir…
          </option>
        ` +
        renderSavedEncounterOptions(
          encounters,
          ""
        );


      encounterSelect.disabled =
        !this._encounterState
          .selectedEncounterLocation ||
        !encounters.length;


      encounterSelect.value =
        "";
    }

    const routeSummary =
      root.querySelector(
        '[data-role="route-summary"]'
      );

    if (routeSummary) {
      routeSummary.innerHTML =
        this.#routeSummary(
          encounters
        );
    }


    const loadButton =
      root.querySelector(
        '[data-action="load-encounter"]'
      );


    const deleteButton =
      root.querySelector(
        '[data-action="delete-encounter"]'
      );


    if (loadButton) {
      loadButton.disabled =
        true;
    }


    if (deleteButton) {
      deleteButton.disabled =
        true;
    }
  }

  async #ensureEncounterAbilityRepair() {
    if (
      this.abilityRepairCompleted ||
      !game.user.isGM
    ) {
      return;
    }


    if (
      !this.abilityRepairPromise
    ) {
      this.abilityRepairPromise =
        this.#runEncounterAbilityRepair();
    }


    await this.abilityRepairPromise;
  }


  async #runEncounterAbilityRepair() {
    try {
      const service =
        new EncounterGenerationService(
          this.database,
          getLanguage()
        );


      const result =
        await service
          .repairMissingAbilities({
            allowHiddenAbilities:
              this._encounterState
                .allowHiddenAbilities,

            hiddenAbilityChancePercent:
              this._encounterState
                .hiddenAbilityChancePercent
          });


      if (
        result.affected > 0
      ) {
        ui.notifications.info(
          `Habilidades de encuentros: ${countLabel(result.repaired, "agregada", "agregadas")}` +
          (
            result.adopted
              ? ` · ${countLabel(result.adopted, "existente adoptada", "existentes adoptadas")}`
              : ""
          ) +
          "."
        );
      }


      if (
        result.failed > 0
      ) {
        ui.notifications.warn(
          `Habilidades de encuentros: ${result.failed} Pokémon no pudieron repararse. Revisa la consola.`
        );
      }

    } catch (
      error
    ) {
      console.error(
        `[${MODULE_ID}] Error reparando Habilidades de encuentros`,
        error
      );


      ui.notifications.warn(
        "No se pudo completar la reparación automática de Habilidades de encuentros."
      );

    } finally {
      this.abilityRepairCompleted =
        true;

      this.abilityRepairPromise =
        null;
    }
  }

  #addPokemon(
    pokemonId
  ) {
    this.#pushHistory("añadir Pokémon", { manual: true });

    const pokemon =
      findPokemon(
        this.database.pokemon,
        pokemonId
      );


    if (!pokemon) {
      return;
    }


    let trainerId =
      null;


    if (
      this._encounterState.type ===
        "trainer"
    ) {
      const trainer =
        this.#ensureTrainerExists();


      trainerId =
        this._encounterState
          .selectedTrainerId ||
        trainer.id;
    }


    this._encounterState.rows.push({
      id:
        this.#nextRowId(),

      pokemonId:
        String(
          pokemon.id
        ),

      trainerId,

      level:
        clampPokemonLevel(
          pokemon,
          Math.max(getPokemonMinimumLevel(pokemon), this.#party().level || 1)
        ),

      quantity:
        1,

      defeated:
        0,

      captured:
        0,

      moveIds:
        [],

      abilityId:
        null,

      itemId:
        null,

      itemResolved:
        false,

      locked:
        false
    });

    // A Pokémon added to a team takes the role its teammates lack.
    const added =
      this._encounterState.rows.at(-1);

    if (
      trainerId &&
      this._encounterState.boostBestMoves === true
    ) {
      this.#adaptTrainerMoves(
        trainerId,
        row => row.id !== added.id
      );
    }

    void this.render({
      force:
        true
    });
  }

  // `keep` picks the rows whose Moves stay; the rest of the trainer's team chooses team Moves around them.
  #adaptTrainerMoves(
    trainerId,
    keep
  ) {
    this._encounterState.rows =
      adaptTrainerMoves(
        { rows: this._encounterState.rows },
        trainerId,
        { ...this.#boosts(), bestMoves: true },
        this.#stepTools(),
        keep
      ).rows;
  }

  #ensureTrainerExists() {
    const existing =
      this._encounterState
        .trainers[0];


    if (existing) {
      if (
        !this._encounterState
          .selectedTrainerId
      ) {
        this._encounterState.selectedTrainerId =
          existing.id;
      }


      return existing;
    }


    return this.#createTrainer();
  }


  #allocateTrainerId(
    reservedIds = new Set()
  ) {
    let id =
      "";


    do {
      this.trainerSequence +=
        1;

      id =
        `trainer-${this.trainerSequence}`;

    } while (
      reservedIds.has(
        id
      ) ||
      this._encounterState
        .trainers
        .some(
          trainer =>
            trainer.id ===
            id
        )
    );


    return id;
  }

  #getTrainer(
    trainerId
  ) {
    const id =
      String(
        trainerId ??
        ""
      );


    return (
      this._encounterState
        .trainers
        .find(
          trainer =>
            trainer.id ===
              id
        ) ??
      null
    );
  }

  #createTrainer() {
    const id =
      this.#allocateTrainerId();


    const trainer = {
      id,

      name:
        `Entrenador ${this.trainerSequence}`,

      archetypeId:
        "generic",

      teamSize:
        "auto",

      onField:
        1,

      actions:
        1
    };

    this._encounterState.trainers.push(
      trainer
    );


    this._encounterState.selectedTrainerId =
      trainer.id;


    return trainer;
  }


  #addTrainer() {
    this.#createTrainer();


    void this.render({
      force:
        true
    });
  }


  #removeTrainer(
    trainerId
  ) {
    const exists =
      this._encounterState
        .trainers
        .some(
          trainer =>
            trainer.id ===
            trainerId
        );


    if (!exists) {
      return;
    }

    this.#pushHistory(`quitar a ${this._encounterState.trainers.find(trainer => trainer.id === trainerId)?.name ?? "un Entrenador"}`, { manual: true });
    this._encounterState
      .collapsedTrainerIds
      ?.delete(
        trainerId
      );

    this._encounterState.trainers =
      this._encounterState
        .trainers
        .filter(
          trainer =>
            trainer.id !==
            trainerId
        );


    this._encounterState.rows =
      this._encounterState
        .rows
        .filter(
          row =>
            row.trainerId !==
            trainerId
        );


    if (
      this._encounterState
        .selectedTrainerId ===
        trainerId
    ) {
      this._encounterState.selectedTrainerId =
        this._encounterState
          .trainers[0]
          ?.id ??
        "";
    }


    void this.render({
      force:
        true
    });
  }

  async #loadEncounter() {
    const encounterKey =
      this._encounterState
        .selectedEncounterKey;


    if (!encounterKey) {
      ui.notifications.warn(
        "Selecciona un encuentro guardado."
      );

      return;
    }
    if (!(await this.#confirmDiscard("load"))) {
      return;
    }


    const queryService =
      new EncounterQueryService();


    const encounter =
      queryService.get(
        encounterKey
      );


    if (!encounter) {
      ui.notifications.warn(
        "El encuentro seleccionado ya no existe o no contiene Pokémon activos."
      );


      this._encounterState.selectedEncounterKey =
        "";


      await this.render({
        force:
          true
      });

      return;
    }


    this.#applyEncounter(
      encounter
    );
    this._rewardPublishedAt = null;

    this._encounterState.collapsedTrainerIds =
      new Set();

    await this.render({
      force:
        true
    });
  }


  async #newEncounter() {
    if (!(await this.#confirmDiscard("new"))) {
      return;
    }
    this.#resetEncounterState();


    void this.render({
      force:
        true
    });
  }


  #resetEncounterState() {
    this._rewardPublishedAt = null;

    this._encounterState.activeTab =
      "composition";

    this._encounterState.strategy = "";

    this._encounterState.collapsedTrainerIds =
      new Set();

    this._encounterState.type =
      "wild";

    this._encounterState.location =
      "";

    this._encounterState.name =
      "";

    this._encounterState.optional =
      false;

    this._encounterState.stepHistory =
      [];

    this._encounterState.encounterKey =
      null;

    this._encounterState.selectedEncounterKey =
      "";

    this._encounterState.selectedEncounterLocation =
      "";

    this._encounterState.search =
      "";

    this._encounterState.rows =
      [];

    this._encounterState.rerollMoves =
      false;

    this._encounterState.trainers =
      [];

    this._encounterState.selectedTrainerId =
      "";

    this._encounterState.rerollAbilities =
      false;

    this._encounterState.rerollItems =
      false;
    this.#markSaved();
  }


  #applyEncounter(
    encounter,
    {
      preserveTransientTrainerPreferences =
        false
    } = {}
  ) {
    // Another encounter: undo must not bring back the previous draft under its key.
    this._encounterState.stepHistory = [];

    const existingTrainerPreferences =
      preserveTransientTrainerPreferences
        ? new Map(
            this._encounterState
              .trainers
              .map(
                trainer => [
                  trainer.id,
                  {
                    archetypeId:
                      trainer.archetypeId,

                    teamSize:
                      normalizeTrainerTeamSize(
                        trainer.teamSize
                      ),

                    onField:
                      trainer.onField,

                    actions:
                      trainer.actions
                  }
                ]
              )
          )
        : new Map();


    this._encounterState.type =
      encounter.type ===
        "trainer"
        ? "trainer"
        : "wild";

    this._encounterState.strategy = encounter.strategy ?? "";

    if (encounter.boosts) {
      Object.assign(this._encounterState, {
        boostStats: encounter.boosts.statBonus,
        boostCoverage: encounter.boosts.coverage,
        boostItems: encounter.boosts.items,
        boostBestMoves: encounter.boosts.bestMoves,
        boostTmMoves: encounter.boosts.tmMoves
      });
    }

    this._encounterState.activeTab =
      normalizeEncounterStudioTab(
        this._encounterState
          .activeTab,
        this._encounterState.type ===
          "trainer"
      );

    this._encounterState.location =
      encounter.location;

    this._encounterState.name =
      encounter.name;

    this._encounterState.optional =
      encounter.optional ===
        true;

    this._encounterState.encounterKey =
      encounter.key;

    this._encounterState.selectedEncounterKey =
      encounter.key;

    this._encounterState.selectedEncounterLocation =
      normalizeSavedEncounterLocation(
        encounter.location
      );

    this._encounterState.search =
      "";

    this._encounterState.rerollMoves =
      false;

    this._encounterState.rerollAbilities =
      false;

    this._encounterState.rerollItems = false;


    if (
      this._encounterState.type ===
        "trainer"
    ) {
      this._encounterState.trainers =
        (
          encounter.trainers ??
          []
        ).map(
          trainer => {
            const existingPreference =
              existingTrainerPreferences.get(
                trainer.id
              );


            return {
              id:
                trainer.id,

              name:
                trainer.name,

              archetypeId:
                getTrainerArchetype(
                  trainer.archetypeId ??
                  existingPreference
                    ?.archetypeId ??
                  "generic"
                ).id,

              teamSize:
                normalizeTrainerTeamSize(
                  existingPreference
                    ?.teamSize ??
                  "auto"
                ),

              onField:
                clampInteger(
                  trainer.onField ??
                  existingPreference
                    ?.onField,
                  1,
                  6,
                  1
                ),

              actions:
                clampInteger(
                  trainer.actions ??
                  existingPreference
                    ?.actions,
                  1,
                  3,
                  1
                )
            };
          }
        );

      this._encounterState.selectedTrainerId =
        this._encounterState
          .trainers[0]
          ?.id ??
        "";


      this._encounterState.rows =
        (
          encounter.trainers ??
          []
        ).flatMap(
          trainer => {
            const pokemon =
              trainer.pokemon ??
              [];


            const archetype =
              getTrainerArchetype(
                trainer.archetypeId
              );


            const aceIndex =
              archetype.ace &&
              pokemon.length
                ? pokemon.length - 1
                : -1;


            return pokemon.map(
              (
                entry,
                index
              ) => {
                return {
                  id:
                    this.#nextRowId(),

                  pokemonId:
                    entry.pokemonId,

                  trainerId:
                    trainer.id,

                  level:
                    entry.level,

                  quantity:
                    entry.quantity,

                  defeated:
                    entry.defeated,

                  captured:
                    0,

                  moveIds:
                    Array.isArray(
                      entry.moveIds
                    )
                      ? [
                          ...entry.moveIds
                        ]
                      : [],

                  abilityId:
                    normalizeOptionalCanonicalId(
                      entry.abilityId
                    ),

                  itemId:
                    normalizeOptionalCanonicalId(
                      entry.itemId
                    ),

                  itemResolved:
                    entry.itemResolved ===
                      true ||
                    Boolean(
                      entry.itemId
                    ),

                  locked:
                    false,

                  ace:
                    index ===
                      aceIndex
                };
              }
            );
          }
        );

      this.#markSaved();
      return;
    }


    this._encounterState.trainers =
      [];

    this._encounterState.selectedTrainerId =
      "";


    this._encounterState.rows =
      encounter.pokemon.map(
        entry => {
          return {
            id:
              this.#nextRowId(),

            pokemonId:
              entry.pokemonId,

            trainerId:
              null,

            level:
              entry.level,

            quantity:
              entry.quantity,

            defeated:
              entry.defeated,

            captured:
              entry.captured,

            moveIds:
              Array.isArray(
                entry.moveIds
              )
                ? [
                    ...entry.moveIds
                  ]
                : [],

            abilityId:
              normalizeOptionalCanonicalId(
                entry.abilityId
              ),

            itemId:
              normalizeOptionalCanonicalId(
                entry.itemId
              ),

            itemResolved:
              entry.itemResolved ===
                true ||
              Boolean(
                entry.itemId
              ),

            locked:
              false
          };
        }
      );
    this.#markSaved();
  }

  #getRowFromElement(
    element
  ) {
    const rowId =
      String(
        element.dataset
          .rowId ??
        ""
      );


    return (
      this._encounterState.rows.find(
        row =>
          row.id ===
          rowId
      ) ??
      null
    );
  }

  #prepareRow(
    row
  ) {

    return prepareEncounterRow({
      row,
      database:
        this.database,
      language:
        getLanguage(),
      encounterType:
        this._encounterState.type,
      xpContext:
        this.#xpContext()
    });
  }

  #refreshSearchResultsUi(
  root
) {

  const container =
    root.querySelector(
      '[data-role="pokemon-search-results"]'
    );


  if (!container) {

    return;
  }


  const language =
    getLanguage();


  const search =
    this._encounterState.search;


  const searchResults =
    filterPokemon(
      this.database.pokemon,
      search,
      language
    ).slice(
      0,
      SEARCH_LIMIT
    );


  container.hidden =
    !String(
      search ??
      ""
    ).trim();


  container.innerHTML =
    renderSearchResultsMarkup({
      search,
      searchResults,
      language
    });
}

  #refreshEncounterRowUi(
    root,
    row,
    refreshTotals = true
  ) {

    const prepared =
      this.#prepareRow(
        row
      );


    if (!prepared) {

      return;
    }


    row.level =
      prepared.level;

    row.quantity =
      prepared.quantity;

    row.defeated =
      prepared.defeated;

    row.captured =
      prepared.captured;


    const rowElement =
      [
        ...root.querySelectorAll(
          "[data-encounter-row-id]"
        )
      ].find(
        element =>
          element.dataset
            .encounterRowId ===
          row.id
      );


    if (!rowElement) {

      return;
    }


    const levelInput =
      rowElement.querySelector(
        '[data-role="encounter-level"]'
      );


    const quantityInput =
      rowElement.querySelector(
        '[data-role="encounter-quantity"]'
      );


    const defeatedInput =
      rowElement.querySelector(
        '[data-role="encounter-defeated"]'
      );


    const capturedInput =
      rowElement.querySelector(
        '[data-role="encounter-captured"]'
      );


    if (levelInput) {

      levelInput.value =
        String(
          prepared.level
        );
    }


    if (quantityInput) {

      quantityInput.value =
        String(
          prepared.quantity
        );
    }


    if (defeatedInput) {

      defeatedInput.value =
        String(
          prepared.defeated
        );


      defeatedInput.max =
        String(
          prepared.quantity
        );
    }


    if (capturedInput) {

      capturedInput.value =
        String(
          prepared.captured
        );


      capturedInput.max =
        String(
          Math.max(
            0,
            prepared.quantity -
              prepared.defeated
          )
        );


      capturedInput.disabled =
        this._encounterState.type ===
        "trainer";
    }


    const defeatedXp =
      rowElement.querySelector(
        '[data-role="row-xp-defeated"]'
      );


    if (defeatedXp) {

      defeatedXp.textContent =
        formatNumber(
          prepared.xp.defeated
        );
    }


    const capturedXp =
      rowElement.querySelector(
        '[data-role="row-xp-captured"]'
      );


    if (capturedXp) {

      capturedXp.textContent =
        formatNumber(
          this._encounterState.type ===
            "trainer"
            ? 0
            : prepared.xp.captured
        );
    }


    const earnedXp =
      rowElement.querySelector(
        '[data-role="row-earned-xp"]'
      );


    if (earnedXp) {

      earnedXp.textContent =
        formatNumber(
          prepared.earnedXp
        );
    }


    if (refreshTotals) {

      this.#refreshTotalsUi(
        root
      );
    }
    const publish = root.querySelector('[data-action="publish-reward"]');
    if (publish) {
      publish.disabled = !hasCombatResults(this._encounterState.rows);
      const hint = root.querySelector('[data-role="publish-hint"]');
      if (hint) {hint.hidden = !publish.disabled;}
    }
    this.#syncSaveState();
  }


  #refreshAllEncounterRowsUi(
    root
  ) {

    for (
      const row
      of this._encounterState.rows
    ) {

      this.#refreshEncounterRowUi(
        root,
        row,
        false
      );
    }


    this.#refreshTotalsUi(
      root
    );
  }


  // The party random encounters are measured against: detected when first needed, then editable.


  // The species a rival can bring up to a level: their region's, within poke5e's SR cap for a trainer of that level.
  #trainerPool(
    maxLevel = rankLevels(
      this.#party().level,
      getTrainerRank(
        this._encounterState
          .trainerRandomRank
      )
    ).max
  ) {
    return trainerCandidatePool(this._encounterState, maxLevel);
  }

  #boosts() {
    return plannerBoosts(this._encounterState);
  }

  #pokemonTypes(
    pokemonId
  ) {
    this._typesById ??=
      new Map(
        this.database
          .pokemon
          .map(
            pokemon => [
              String(
                pokemon.id
              ),
              pokemon.types ??
                []
            ]
          )
      );

    return this._typesById.get(
      String(
        pokemonId
      )
    ) ?? [];
  }

  #pokemonSr(pokemonId) {
    this._srById ??= new Map(this.database.pokemon.map(pokemon => [String(pokemon.id), Number(pokemon.sr) || 0]));
    return this._srById.get(String(pokemonId)) ?? 0;
  }

  #party() {
    if (!this._encounterState.partySize) {
      const party =
        detectPartyOrDefault();

      this._encounterState.partySize =
        party.size;

      this._encounterState.partyLevel =
        party.level;

      this._encounterState.partyTeam =
        party.team;

      this._encounterState.partyWeakTo =
        party.weakTo;

      this._encounterState.partyPokemon =
        party.pokemon;

      this._encounterState.partyStrongest =
        party.strongest;

      this._encounterState.partyRoster =
        party.roster ?? [];
    }

    return {
      size:
        this._encounterState
          .partySize,

      level:
        this._encounterState
          .partyLevel,

      team:
        this._encounterState
          .partyTeam,

      pokemon:
        this._encounterState
          .partyPokemon ??
        [],

      strongest:
        this._encounterState
          .partyStrongest ??
        null,

      roster:
        this._encounterState
          .partyRoster ??
        [],

      // One per player unless changed: those that take part and stay standing share the XP.
      participants:
        this._encounterState
          .partyParticipants ??
        this._encounterState
          .partySize
    };
  }

  // The rows' difficulty against the party: trainer rivals with their types, Pokémon on the field and extras.
  #difficulty(
    rows,
    encounter = null
  ) {
    const party =
      this.#party();

    const trainerBattle =
      encounter
        ? encounter.trainerBattle
        : this._encounterState.type ===
          "trainer";

    return encounterDifficulty(
        party,
        trainerBattle
          ? rows.map(
              row => ({
                ...row,
                types:
                  this.#pokemonTypes(
                    row.pokemonId
                  ),
                sr: this.#pokemonSr(row.pokemonId)
              })
            )
          : rows,
        {
          boosts:
            encounter
              ? encounter.boosts ??
                {}
              : this.#boosts(),

          onField:
            encounter?.onField ??
            (
              trainerBattle
              ? fieldedActions(
                  this._encounterState.trainers,
                  trainer => countTrainerRowQuantity(
                    rows.filter(
                      row =>
                        row.trainerId ===
                          trainer.id
                    )
                  )
                )
              : 0
            )
        }
      );
  }

  /*
   * What each Pokémon's XP needs from the whole encounter: null for poke5e's rule as written, the party's level with
   * level scaling.
   */
  #xpContext() {
    const rules =
      getEncounterXpRules();

    if (!rules.scaling) {
      return null;
    }

    return {
      ...rules,
      partyLevel:
        this.#party().level
    };
  }

  /*
   * The selected location's saved encounters, as a route: how many are mandatory and optional, and what each kind
   * gives the players' strongest Pokémon (if it fights all of them, with the party's participants).
   */
  #routeSummary(
    encounters
  ) {
    const party =
      this.#party();

    if (
      !encounters.length ||
      !party.strongest
    ) {
      return "";
    }

    const query =
      new EncounterQueryService();

    const totals = {
      mandatory: {
        count: 0,
        xp: 0
      },
      optional: {
        count: 0,
        xp: 0
      }
    };

    for (const summary of encounters) {
      const encounter =
        query.get(
          summary.key
        );

      if (!encounter) {
        continue;
      }

      const trainerBattle =
        encounter.type ===
          "trainer";

      const rows =
        (
          trainerBattle
            ? encounter.trainers.flatMap(
                trainer =>
                  trainer.pokemon.map(
                    entry => ({
                      ...entry,
                      trainerId:
                        trainer.id
                    })
                  )
              )
            : encounter.pokemon
        )
          .map(
            row =>
              prepareEncounterRow({
                row,
                database:
                  this.database,
                language:
                  getLanguage(),
                encounterType:
                  encounter.type
              })
          )
          .filter(Boolean);

      const kind =
        encounter.optional
          ? totals.optional
          : totals.mandatory;

      kind.count += 1;

      kind.xp +=
        encounterShare(
          this.#xpRows(
            rows
          ),
          party.strongest.level,
          party.participants,
          {
            context:
              this.#xpContext()
          }
        );
    }

    const progress = xp => cappedProgress(party.strongest.xp, xp, party.strongest.cap);
    const percent = xp =>
      `${Math.round(progress(xp).share * 100)} %`;

    const end =
      progress(
        totals.mandatory.xp +
          totals.optional.xp
      ).after;

    return `
      <p
        class="poke5e-encounter-planner__route-summary"
        title="Lo que gana ${escapeHtml(party.strongest.name)} (Nv. ${party.strongest.level}) si combate en todos, con ${party.participants} Pokémon que participan."
      >
        <strong><i class="fa-solid fa-route" aria-hidden="true"></i> Este lugar, para ${escapeHtml(party.strongest.name.replace(/\s*\((?:lv|nv)\.?\s*\d+\)/i, ""))}</strong>
        <span>${countLabel(totals.mandatory.count, "obligatorio", "obligatorios")} +${percent(totals.mandatory.xp)} · ${countLabel(totals.optional.count, "opcional", "opcionales")} +${percent(totals.optional.xp)}</span>
        <span>Con todos: Nv. ${end.level} y ${Math.round(end.progress * 100)} %</span>
      </p>`;
  }

  // One trainer of an archetype, with this many Pokémon between these levels (null if none fits).
  #generateTrainer(
    archetypeId,
    pokemonPerTrainer,
    minLevel,
    maxLevel
  ) {
    try {
      return generateRandomTrainerEncounter({
        candidates:
          this.randomCatalog
            .trainerCandidates(
              this.#trainerPool(
                maxLevel
              )
            ),
        trainerCount:
          1,
        pokemonPerTrainer:
          String(
            pokemonPerTrainer
          ),
        minLevel,
        maxLevel,
        archetypeId:
          archetypeId ??
          "generic"
      })[0] ??
      null;
    } catch {
      return null;
    }
  }

  #newTrainerRow(
    trainerId,
    pokemon
  ) {
    return {
      id:
        this.#nextRowId(),
      trainerId,
      ...pokemon,
      abilityId:
        null,
      itemId:
        null,
      itemResolved:
        false
    };
  }

  // A row's Moves with these extras: a role in its trainer's team (TMs if allowed), or the usual pick; coverage either way.
  #pickMoves(
    row,
    boosts,
    teammates = []
  ) {
    const pokemonOf = each =>
      this.database.pokemon.find(
        candidate =>
          candidate.id ===
            each.pokemonId
      );

    const pokemon =
      pokemonOf(row);

    if (!pokemon) {
      return row.moveIds;
    }

    const coverageTypes =
      boosts.coverage
        ? this._encounterState
            .partyWeakTo ??
          []
        : [];

    const options = {
      pokemon,
      moves:
        this.database.moves,
      level:
        row.level,
      coverageTypes,
      sources: {
        tm:
          boosts.tmMoves
      }
    };

    const moveById =
      new Map(
        this.database.moves.map(
          move => [move.id, move]
        )
      );

    return (
      boosts.bestMoves
        ? selectTeamMoves({
            ...options,
            teammates:
              teammates.map(
                each => ({
                  pokemon:
                    pokemonOf(each),
                  level:
                    each.level,
                  moves:
                    (each.moveIds ?? [])
                      .map(id => moveById.get(id))
                      .filter(Boolean)
                })
              )
          }).moves
        : selectEncounterMoves(
            options
          )
    ).map(
      move =>
        move.id
    );
  }

  // The DM's game plan, whispered to the GMs: each trainer's roles in the order to play them, with the key Move.
  // Kept on the encounter's Actors, for the "Estrategia de encuentro" tab.
  async #saveStrategy(entries, content) {
    this._encounterState.strategy = content;
    const actorIds = [...new Set(entries.map(entry => entry.actor?.id).filter(Boolean))];
    try {
      await Actor.implementation.updateDocuments(
        actorIds.map(_id => ({ _id, [`flags.poke5e-local.${ENCOUNTER_STRATEGY_FLAG}`]: content }))
      );
    } catch (error) {
      console.warn("poke5e-local | No se pudo guardar la estrategia del encuentro.", error);
    }
  }

  async #whisperTactics(
    result
  ) {
    // Only with team Moves: their roles are what the plan reads.
    if (
      result.encounter?.type !==
        "trainer" ||
      this._encounterState.boostBestMoves !==
        true
    ) {
      return;
    }

    const language =
      getLanguage();

    const localName = (list, id) => {
      const found = list?.find(each => each.id === id);
      return found?.name?.[language] ?? found?.name?.en ?? (typeof found?.name === "string" ? found.name : null);
    };

    const moveById =
      new Map(
        this.database.moves.map(
          move => [move.id, move]
        )
      );

    const teams =
      new Map();

    for (
      const entry
      of result.entries
    ) {
      if (!entry.trainer) {
        continue;
      }

      const moves =
        (entry.moveIds ?? [])
          .map(id => moveById.get(id))
          .filter(Boolean);

      const team =
        teams.get(entry.trainer.id) ??
        { name: entry.trainer.name, members: [] };

      team.members.push({
        name:
          entry.actor?.name ??
          entry.pokemon.id,
        pokemon:
          entry.pokemon,
        level:
          entry.level,
        moves,
        abilityId:
          entry.abilityId,
        abilityName:
          localName(this.database.abilities, entry.abilityId) ?? undefined,
        itemName:
          entry.itemId
            ? localName(this.database.items, entry.itemId) ?? undefined
            : undefined,
        role:
          roleOf(
            moves,
            entry.pokemon,
            entry.level
          )
      });

      teams.set(
        entry.trainer.id,
        team
      );
    }

    if (!teams.size) {
      return;
    }

    // The ace from the planner's rows (the same one that got the berry), and how many go out at once.
    for (const [trainerId, team] of teams) {
      const aceRow = aceOf(this._encounterState.rows.filter(row => row.trainerId === trainerId));
      const ace = aceRow && team.members.find(member => member.pokemon?.id === aceRow.pokemonId && member.level === aceRow.level);
      if (ace) {ace.ace = true;}
      const trainer = this._encounterState.trainers.find(each => each.id === trainerId);
      team.onField = trainer?.onField ?? 1;
      team.actions = Number(trainer?.actions) || 1;
    }

    const weakTo =
      this._encounterState.partyWeakTo ??
      [];

    const content = [
      "<h3>Plan táctico</h3>",
      weakTo.length
        ? `<p>Lo que más daña al grupo: ${escapeHtml(weakTo.slice(0, 3).join(", "))}.</p>`
        : "",
      "<p>Objetivos: los Atacantes, el Barredor y el As rematan al Pokémon más herido; Control duerme o paraliza al más sano o al más peligroso.</p>",
      this._encounterState.trainers.some(trainer => Number(trainer.onField) > 1)
        ? "<p>Con varios en campo, no gasten dos ataques en un Pokémon que uno solo ya deja KO.</p>"
        : "",
      ...[...teams.values()].map(
        team =>
          `<p><strong>${escapeHtml(team.name ?? "Entrenador")}</strong></p>${
            team.actions > 1
              ? `<p>Cada Pokémon hace ${team.actions} acciones en su turno: elige cada una después de ver la anterior. La acción adicional y la reacción siguen siendo una.</p>`
              : ""
          }<ul>${
            teamTactics(team.members, language, { weakTo, onField: team.onField })
              .map(line => `<li>${escapeHtml(line)}</li>`)
              .join("")
          }</ul>`
      )
    ].join("");

    // The encounter is already created: a failed message or save mustn't look like a failed generation.
    await this.#saveStrategy(result.entries, content);
    try {
      await ChatMessage.implementation.create({
        content,
        whisper:
          game.users
            .filter(user => user.isGM)
            .map(user => user.id)
      });
    } catch (error) {
      console.warn("poke5e-local | No se pudo enviar el plan táctico.", error);
    }
  }

  // What the steps need: new Pokémon and trainers of an archetype, and how high levels may go.
  #stepTools() {
    const party =
      this.#party();

    return {
      maxAceLevel:
        Math.min(
          20,
          party.level +
            3
        ),

      pickMoves: (
        row,
        boosts,
        teammates
      ) =>
        this.#pickMoves(
          row,
          boosts,
          teammates
        ),

      rollItem: row =>
        selectEncounterItem({
          items:
            this.database.items,
          pokemonTypes:
            this.database.pokemon.find(each => each.id === row?.pokemonId)?.types,
          chancePercent:
            100,
          categoryWeights: {
            berry:
              1,
            "held-item":
              1,
            medicine:
              0,
            pokeball:
              0
          }
        })?.id ??
        null,

      maxLevel:
        Math.min(
          20,
          party.level +
            2
        ),

      // shortcut: a Gym Leader's new Pokémon follows its archetype, not its single type; pick by type if it matters.
      addPokemon: (
        trainer,
        team
      ) => {
        const lowest =
          Math.min(
            ...team.map(
              row =>
                row.level
            )
          );

        const generated =
          this.#generateTrainer(
            trainer.archetypeId,
            1,
            lowest,
            lowest + 1
          );

        return generated?.pokemon[0]
          ? this.#newTrainerRow(
              trainer.id,
              generated.pokemon[0]
            )
          : null;
      },

      addTrainer: main => {
        const levels =
          rankLevels(
            party.level,
            getTrainerRank(
              "route"
            )
          );

        const generated =
          this.#generateTrainer(
            main.archetypeId,
            2,
            levels.min,
            levels.max
          );

        if (!generated?.pokemon.length) {
          return null;
        }

        const id =
          this.#allocateTrainerId();

        const archetype =
          getTrainerArchetype(
            main.archetypeId
          );

        return {
          trainer: {
            id,
            name:
              `${getTrainerArchetypeLabel(archetype, getLanguage())} (apoyo)`,
            archetypeId:
              archetype.id,
            teamSize:
              "auto",
            onField:
              1
          },
          rows:
            generated.pokemon.map(
              pokemon =>
                this.#newTrainerRow(
                  id,
                  pokemon
                )
            )
        };
      }
    };
  }

  #measureStep(
    state
  ) {
    return this.#difficulty(
      state.rows.map(
        row => ({
          ...row,
          level:
            clampInteger(
              row.level,
              1,
              20,
              1
            ),
          quantity:
            clampInteger(
              row.quantity,
              1,
              999,
              1
            )
        })
      ),
      {
        trainerBattle:
          this._encounterState.type === "trainer",
        boosts:
          state.boosts,
        // Wild Pokémon come out all at once: no trainer sends them, and any onField makes it a trainer battle.
        onField:
          this._encounterState.type !== "trainer" ? 0 : fieldedActions(
            state.trainers,
            trainer => countTrainerRowQuantity(
              state.rows.filter(
                row =>
                  row.trainerId ===
                    trainer.id
              )
            )
          )
      }
    );
  }

  // The current encounter and each step's outcome; kept, so a step applies exactly what it previewed.
  #stepPanel() {
    const wild = this._encounterState.type !== "trainer";
    if (
      (!wild && !this._encounterState.trainers.length) ||
      !this._encounterState.rows.length
    ) {
      this._stepPreviews =
        [];

      return renderStepPanel({
        current:
          null
      });
    }

    const state = {
      trainers:
        this._encounterState.trainers,
      rows:
        this._encounterState.rows,
      boosts:
        this.#boosts()
    };

    const current =
      this.#measureStep(
        state
      );

    const measure = next =>
      this.#measureStep(
        next
      );

    // The previews draw moves and Pokémon at random: recompute them only when the encounter or the group changes,
    // so the chips don't shift between renders.
    const steps = wild ? WILD_STEPS : TRAINER_STEPS;
    const stepKey = JSON.stringify({ wild, state, party: this.#party() });
    // Kept per encounter state, so Deshacer brings back the same suggestions it showed.
    this._stepCache ??= new Map();
    let cached = this._stepCache.get(stepKey);
    if (!cached) {
      cached = {
        previews: previewSteps(state, this.#stepTools(), measure, steps),
        climb: climbToNextTier(state, this.#stepTools(), measure, { steps })
      };
      this._stepCache.set(stepKey, cached);
      // shortcut: keeps the last 20 states, about what one session's undo history reaches; raise it if older ones reshuffle.
      if (this._stepCache.size > 20) {
        this._stepCache.delete(this._stepCache.keys().next().value);
      }
    }
    this._stepPreviews = cached.previews;
    this._stepClimb = cached.climb;

    return renderStepPanel({
      current,
      previews:
        this._stepPreviews,
      climb:
        this._stepClimb,
      expanded:
        Boolean(this._moreSteps)
    });
  }

  #setStepState(
    state
  ) {
    this._encounterState.trainers =
      state.trainers;

    this._encounterState.rows =
      state.rows;

    this._encounterState.boostStats =
      state.boosts.statBonus;

    this._encounterState.boostCoverage =
      state.boosts.coverage;

    this._encounterState.boostItems =
      state.boosts.items;

    this._encounterState.boostBestMoves =
      state.boosts.bestMoves;

    this._encounterState.boostTmMoves =
      state.boosts.tmMoves;
  }

  async #applyStep(
    stepId
  ) {
    const preview =
      stepId ===
        "next"
        ? this._stepClimb
        : (
            this._stepPreviews ??
            []
          ).find(
            each =>
              each.step.id ===
                stepId
          );

    if (!preview?.state) {
      return;
    }

    // A second click while the list is open would apply the climb twice.
    if (stepId === "next" && (this._confirmingClimb || !(await this.#confirmClimb(preview)))) {
      return;
    }

    this.#pushHistory(stepId === "next" ? `Subir a ${preview.tier?.label ?? "la siguiente dificultad"}` : preview.step.label);

    // A copy: the cached preview stays as it was, whatever is edited by hand afterwards.
    this.#setStepState(structuredClone(preview.state));

    await this.render();
  }

  // «Subir a…» chains several steps: list them before applying.
  async #confirmClimb(climb) {
    // The same step can repeat (+1 nivel three times): one line each, with how many times.
    const counts = new Map();
    for (const step of climb.steps) {counts.set(step.id, { step, times: (counts.get(step.id)?.times ?? 0) + 1 });}
    const steps = [...counts.values()].map(({ step, times }) =>
      `<span title="${escapeHtml(step.hint)}">${escapeHtml(step.label)}${times > 1 ? ` (${times} veces)` : ""}</span>`).join(", ");
    const changes = describeClimbChanges(this._encounterState.rows, climb.state.rows).map(change => {
      const pokemon = findPokemon(this.database.pokemon, change.pokemonId);
      const name = escapeHtml(pokemon ? localized(pokemon.name, getLanguage()) : "Pokémon");
      if (change.added) {return `<li><strong>${name}</strong>: nuevo, Nv. ${change.to.level} ×${change.to.quantity}</li>`;}
      const parts = [];
      if (change.from.level !== change.to.level) {parts.push(`Nv. ${change.from.level} → ${change.to.level}`);}
      if (change.from.quantity !== change.to.quantity) {parts.push(`cantidad ${change.from.quantity} → ${change.to.quantity}`);}
      return `<li><strong>${name}</strong>: ${parts.join(", ")}</li>`;
    }).join("");
    const after = climb.state.rows.map(row => this.#prepareRow(row)).filter(Boolean);
    const xp = formatNumber(calculateEncounterTotals(after, this._encounterState.type).defeated);
    this._confirmingClimb = true;
    try {
      return await foundry.applications.api.DialogV2.confirm({
        window: { title: `Subir a ${climb.tier.label}` },
        classes: ["poke5e-encounter-climb"],
        content: `<p>Pasos: ${steps}.</p>` + (changes ? `<ul>${changes}</ul>` : "") +
          `<p>Queda en <strong>${escapeHtml(climb.tier.label)}</strong>, ${xp} EXP de derrota. Se deshace de una vez con «Deshacer».</p>`,
        yes: { label: "Aplicar", icon: "fa-solid fa-arrow-up", default: true },
        no: { label: "Cancelar", icon: "fa-solid fa-xmark", default: false },
        rejectClose: false
      });
    } finally {
      this._confirmingClimb = false;
    }
  }

  // Deshacer goes back through the steps and the draws alike.
  // label: what Deshacer says it undoes («+1 nivel a todos», «sorteo de Pokémon»).
  // manual: an edit by hand (level, quantity, removing a row); it can be undone but marks no «Nuevo»/«Cambió».
  #pushHistory(label = "", { manual = false } = {}) {
    const state = this._encounterState;
    const entry = { ...this.#snapshot(), label };
    if (!manual) {
      this._changeBase = entry;
    }
    state.stepHistory = [...(state.stepHistory ?? []), entry];
    this._redo = [];
  }

  // Edits by hand don't re-render the window: keep the Deshacer label in step and drop Rehacer, which they invalidate.
  #syncUndoButton(root) {
    const label = this._encounterState.stepHistory?.at(-1)?.label ?? "";
    const undo = root.querySelector('[data-action="undo-step"]');
    if (undo) {
      undo.querySelector("span").textContent = label ? `Deshacer: ${label}` : "Deshacer";
      undo.title = `Deshace ${label ? `«${label}»` : "el último cambio"}.`;
      undo.disabled = !this._encounterState.stepHistory?.length;
    }
    const redo = root.querySelector('[data-action="redo-step"]');
    if (redo) {
      redo.disabled = true;
      redo.title = "Vuelve a aplicar lo deshecho.";
    }
  }

  #rowName(rowId) {
    const row = this._encounterState.rows.find(entry => entry.id === rowId);
    const pokemon = row && findPokemon(this.database.pokemon, row.pokemonId);
    return pokemon ? localized(pokemon.name, getLanguage()) : "un Pokémon";
  }

  #snapshot() {
    const state = this._encounterState;
    return structuredClone({ trainers: state.trainers, rows: state.rows, boosts: this.#boosts() });
  }

  // What would be lost, against the last time the encounter was loaded, saved or started.
  #workSignature() {
    const state = this._encounterState;
    return JSON.stringify({ rows: state.rows, trainers: state.trainers, boosts: this.#boosts(), name: state.name, location: state.location });
  }

  #markSaved() {
    this._savedSignature = this.#workSignature();
  }

  // The draw's warning holds while the encounter is the one it drew.
  #drawSignature() {
    return JSON.stringify({ rows: this._encounterState.rows, trainers: this._encounterState.trainers });
  }

  #setDrawWarning(text) {
    this._drawWarning = text ? { text, signature: this.#drawSignature() } : null;
  }

  #drawWarning() {
    return this._drawWarning?.signature === this.#drawSignature() ? this._drawWarning.text : null;
  }

  #isDirty() {
    return this._encounterState.rows.length > 0 && this.#workSignature() !== this._savedSignature;
  }

  // Edits by hand don't re-render: the first one after a save (or the undo back to it) re-renders once,
  // so «Sin guardar» and «Guardar cambios» follow.
  #syncSaveState() {
    if (!this.#drawWarning()) {this.element?.querySelector('[data-role="draw-warning"]')?.remove();}
    const dirty = this.#isDirty();
    if (dirty !== Boolean(this.element?.querySelector('[data-role="unsaved"]:not([hidden])'))) {
      void this.render();
    }
  }

  // true when nothing is unsaved or the GM agrees to drop it.
  async #confirmDiscard(action) {
    if (!this._encounterState.rows.length || this.#workSignature() === this._savedSignature) {
      return true;
    }
    return foundry.applications.api.DialogV2.confirm({
      window: { title: "Cambios sin guardar" },
      content: "<p>Este encuentro tiene cambios que no se han guardado con «Crear encuentro».</p>" +
        `<p>Si ${{ load: "cargas otro", new: "empiezas uno nuevo", close: "cierras el planificador" }[action]}, se pierden y no se pueden deshacer.</p>`,
      yes: { label: { load: "Descartar y cargar", new: "Descartar y empezar", close: "Descartar y cerrar" }[action], icon: "fa-solid fa-trash" },
      no: { label: "Cancelar", icon: "fa-solid fa-xmark" },
      rejectClose: false
    });
  }

  // The draft lives only in this window: closing it (X, Esc or the scene button) asks first. discard: true skips that.
  async close(options = {}) {
    if (!options.discard && this.rendered) {
      if (this._confirmingClose) {
        return this;
      }
      this._confirmingClose = true;
      try {
        if (!(await this.#confirmDiscard("close"))) {
          return this;
        }
      } finally {
        this._confirmingClose = false;
      }
    }
    return super.close(options);
  }

  // Rehacer is offered only while nothing changed since the undo.
  #redoEntry() {
    const entry = this._redo?.at(-1);
    return entry && entry.after === this.#workSignature() ? entry : null;
  }

  async #redoStep() {
    const entry = this.#redoEntry();
    if (!entry) {
      return;
    }
    const remaining = this._redo.slice(0, -1);
    this.#pushHistory(entry.label);
    this._redo = remaining;
    this.#setStepState(entry.state);
    await this.render();
  }

  // Marks only while the snapshot on top of the history is the one this window took: undo, Nuevo or a load drop it.
  #lastChanges() {
    const state = this._encounterState;
    const base = state.stepHistory?.at(-1);
    // A draw over an empty encounter would mark every row: no news there.
    if (!base || base !== this._changeBase || !base.rows.length) {
      return null;
    }
    return diffEncounterChanges(base, { trainers: state.trainers, rows: state.rows, boosts: this.#boosts() });
  }

  async #undoStep() {
    const history = this._encounterState.stepHistory ?? [];
    if (!history.length) {
      return;
    }
    const top = history.at(-1);
    // Defeated/captured marked after that draw or step go back with it: ask first.
    const before = new Map(top.rows.map(row => [row.id, row]));
    const marked = this._encounterState.rows.filter(row => {
      const old = before.get(row.id);
      return (row.defeated ?? 0) > (old?.defeated ?? 0) || (row.captured ?? 0) > (old?.captured ?? 0);
    });
    if (marked.length) {
      const confirmed = await foundry.applications.api.DialogV2.confirm({
        window: { title: "Deshacer" },
        content: `<p>Deshacer «${escapeHtml(top.label || "el último cambio")}» también quita los derrotados y capturados que marcaste después en ${marked.length} Pokémon.</p>`,
        yes: { label: "Deshacer", icon: "fa-solid fa-rotate-left" },
        no: { label: "Cancelar", icon: "fa-solid fa-xmark" },
        rejectClose: false
      });
      if (!confirmed) {
        return;
      }
    }
    const undone = { label: top.label, state: this.#snapshot() };
    this.#setStepState(top);
    this._encounterState.stepHistory = history.slice(0, -1);
    // The draw being undone may have picked a trainer that is gone again.
    const state = this._encounterState;
    if (!state.trainers.some(trainer => trainer.id === state.selectedTrainerId)) {
      state.selectedTrainerId = state.trainers[0]?.id ?? "";
    }
    this._redo = [...(this._redo ?? []), { ...undone, after: this.#workSignature() }];
    await this.render();
  }


  async #toggleOptional() {
    const optional =
      !this._encounterState.optional;

    this._encounterState.optional =
      optional;

    const key =
      this._encounterState
        .encounterKey;

    if (key) {
      const updates =
        game.actors
          .filter(
            actor =>
              actor.getFlag(
                MODULE_ID,
                "encounter"
              )?.key ===
                key
          )
          .map(
            actor => ({
              _id:
                actor.id,
              [`flags.${MODULE_ID}.encounter.optional`]:
                optional
            })
          );

      if (updates.length) {
        await Actor.updateDocuments(
          updates
        );
      }
    }

    await this.render();
  }

  #xpRows(
    rows
  ) {
    return rows.map(
      row => ({
        level:
          row.level,
        sr:
          row.pokemon.sr,
        quantity:
          row.quantity
      })
    );
  }


  async #publishReward() {
    const rows =
      this._encounterState.rows
        .map(
          row =>
            this.#prepareRow(
              row
            )
        )
        .filter(Boolean);

    // The reward pays what was beaten: defeated and captured, as marked after the combat.
    if (!hasCombatResults(rows)) {
      ui.notifications.warn("Marca en «Tras el combate» los Pokémon derrotados o capturados antes de publicar la recompensa.");
      return;
    }
    // Each card can be claimed: a second one pays the same fight twice.
    if (this._rewardPublishedAt) {
      const again = await foundry.applications.api.DialogV2.confirm({
        window: { title: "Recompensa ya publicada" },
        content: `<p>La recompensa de este encuentro ya se publicó a las ${escapeHtml(this._rewardPublishedAt)}. ` +
          "Si publicas otra, los jugadores pueden cobrar la XP dos veces.</p>",
        yes: { label: "Publicar otra", icon: "fa-solid fa-star" },
        no: { label: "Cancelar", icon: "fa-solid fa-xmark" },
        rejectClose: false
      });
      if (!again) {
        return;
      }
    }
    const published = await publishEncounterReward({
      rows:
        this.#xpRows(
          rows
        ).map((row, index) => ({ ...row, quantity: rows[index].defeated ?? 0, captured: rows[index].captured ?? 0 })),
      context:
        this.#xpContext(),
      name:
        this._encounterState.name.trim() ||
        "Encuentro sin nombre"
    });
    if (published) {
      this._rewardPublishedAt = new Date().toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
      await this.render();
    }
  }

  /*
   * What the encounter is worth to the players' strongest Pokémon, if they defeat every rival: its total XP divided
   * among the Pokémon that take part (and stay standing), as a share of a level, and how many like it make a level.
   */
  #describeProgress(
    rows
  ) {
    const party =
      this.#party();

    if (!rows.length) {
      return {
        label:
          "—",
        title:
          "Añade Pokémon para ver cuánto avanza el Pokémon más fuerte de los jugadores."
      };
    }

    if (!party.strongest) {
      return {
        label:
          "—",
        title:
          "Detecta el grupo para conocer al Pokémon más fuerte de los jugadores."
      };
    }

    const context =
      this.#xpContext();

    const total =
      rows.reduce(
        (
          sum,
          row
        ) =>
          sum +
          calculatePokemonEncounterXp({
            level:
              row.level,
            sr:
              row.pokemon.sr,
            context
          }).defeated *
          row.quantity,
        0
      );

    // Its own share: an even split.
    const gained =
      encounterShare(
        this.#xpRows(
          rows
        ),
        party.strongest.level,
        party.participants,
        {
          context
        }
      );

    const {
      before,
      after,
      share,
      toLevel,
      lost,
      atCap
    } =
      cappedProgress(
        party.strongest.xp,
        gained,
        party.strongest.cap
      );
    const cap = party.strongest.cap;

    const percent = value =>
      `${Math.round(value * 100)} %`;

    // A whole level from one fight is more than any tier should hand out.
    const warning = share >= 1;

    return {
      warning,
      label:
        atCap ? `Tope Nv. ${cap}` : `+${percent(share)}`,
      title:
        (warning ? "Mucha XP: este encuentro le da un nivel entero o más. " : "") +
        (lost > 0
          ? `Tope Nv. ${cap}, el de su Entrenador: ${atCap ? "ya está en él y " : ""}pierde ${formatNumber(lost)} XP. `
          : "") +
        `${party.strongest.name} (Nv. ${before.level}, ${percent(before.progress)}): ` +
        `${formatNumber(total)} XP si se derrota a todos ÷ ${party.participants} Pokémon que participan = ` +
        `${formatNumber(gained)} XP` +
        ` → Nv. ${after.level}, ${percent(after.progress)}.` +
        (
          toLevel
            ? ` Con ${countLabel(toLevel, "encuentro así sube de nivel", "encuentros así sube de nivel")}.`
            : ""
        )
    };
  }

  // The encounter's difficulty against the party, and how it was reached (as the tooltip).
  #describeDifficulty(
    rows
  ) {
    if (!rows.length) {
      return {
        tier:
          "",

        label:
          "—",

        title:
          "Añade Pokémon para ver la dificultad."
      };
    }

    const party =
      this.#party();

    const trainerBattle =
      this._encounterState.type ===
        "trainer";

    const {
      tier,
      power,
      partyPower,
      matchup,
      win
    } =
      this.#difficulty(
        rows
      );

    const group =
      trainerBattle
        ? `${countLabel(party.size, "jugador", "jugadores")}, nivel ${party.level}, ${party.team} Pokémon cada uno` +
          (
            party.pokemon.length
              ? `; tipos ×${matchup.toFixed(2)}`
              : "; detecta el grupo para contar los tipos"
          )
        : `${countLabel(party.size, "jugador", "jugadores")}, nivel ${party.level}`;

    return {
      tier:
        tier.id,

      // The tier is the only headline; in trainer battles the rival's simulated chance to win stays in the tooltip.
      label:
        tier.label,

      title:
        (trainerBattle ? `${tier.label}. ` : "") +
        `Fuerza ${formatNumber(power)} contra ${formatNumber(partyPower)} del grupo (${group}). ` +
        (
          trainerBattle
            ? "Un combate parejo, con tantos Pokémon en campo como los jugadores, es Difícil."
            : "Una pelea pareja es Media."
        ) +
        (
          typeof win === "number"
            ? ` Aparte, en combates simulados el rival gana ≈ ${Math.round(win * 100)} %.`
            : ""
        )
    };
  }

  #refreshTotalsUi(
    root
  ) {

    const party =
      describeParty(this.#party(), this._encounterState.type);

    for (const [role, text] of [["party-summary", party.summary], ["party-caption", party.caption], ["party-count", String(this.#party().size)]]) {
      const element = root.querySelector(`[data-role="${role}"]`);
      if (element) {element.textContent = text;}
    }

    const rows =
      this._encounterState.rows
        .map(
          row =>
            this.#prepareRow(
              row
            )
        )
        .filter(Boolean);


    const totals =
      calculateEncounterTotals(
        rows,
        this._encounterState.type
      );


    const values = {
      tokens:
        totals.tokens,

      defeated:
        totals.defeated,

      captured:
        totals.captured,

      earned:
        totals.earned
    };


    for (
      const [
        key,
        value
      ]
      of Object.entries(
        values
      )
    ) {

      const element =
        root.querySelector(
          `[data-total="${key}"]`
        );


      if (element) {

        element.textContent =
          formatNumber(
            value
          );
      }
    }

    const difficulty =
      this.#describeDifficulty(
        rows
      );

    const progress =
      this.#describeProgress(
        rows
      );

    const progressStatus =
      root.querySelector(
        '[data-role="progress-status"]'
      );

    if (progressStatus) {
      progressStatus.title =
        progress.title;

      progressStatus.classList.toggle("is-warning", Boolean(progress.warning));

      progressStatus.querySelector(
        '[data-total="progress"]'
      ).textContent =
        progress.label;
    }

    const difficultyStatus =
      root.querySelector(
        '[data-role="difficulty-status"]'
      );

    if (difficultyStatus) {
      difficultyStatus.title =
        difficulty.title;

      difficultyStatus.dataset.tier =
        difficulty.tier;

      difficultyStatus.querySelector(
        '[data-total="difficulty"]'
      ).textContent =
        difficulty.label;
    }

    const headDifficulty = root.querySelector('[data-role="head-difficulty"]');
    if (headDifficulty) {
      headDifficulty.dataset.tier = difficulty.tier;
      headDifficulty.querySelector("strong").textContent = difficulty.label;
    }
    const headXp = root.querySelector('[data-role="head-xp"]');
    if (headXp) {headXp.textContent = formatNumber(totals.defeated);}

    const compositionSummary =
      root.querySelector(
        '[data-role="composition-summary"]'
      );


    if (compositionSummary) {

      compositionSummary.textContent =
        buildCompositionSummary({
          encounterType:
            this._encounterState.type,

          rowCount:
            rows.length,

          trainerCount:
            this._encounterState
              .trainers
              .length,

          tokens:
            totals.tokens
        });
    }

    this.#scheduleStepPanelRefresh(root);
  }

  /*
   * Hand edits don't re-render: the step chips are swapped on their own, a moment after the last edit (trainer
   * previews choose Moves, too slow for every keystroke), so the field being typed in stays as it is.
   */
  #scheduleStepPanelRefresh(root) {
    clearTimeout(this._stepRefreshTimer);
    this._stepRefreshTimer = setTimeout(() => {
      const card = root.querySelector(".poke5e-encounter-planner__card--difficulty");
      if (!this.rendered || !card?.isConnected) {return;}
      const holder = document.createElement("div");
      holder.innerHTML = this.#stepPanel();
      const fresh = holder.firstElementChild;
      const old = card.querySelector(".poke5e-encounter-planner__steps");
      if (old && fresh) {old.replaceWith(fresh);} else if (old) {old.remove();} else if (fresh) {card.append(fresh);}
      if (fresh) {this.#bindStepListeners(fresh);}
    }, 400);
  }

  #refreshTrainerNameInRowsUi(
    root,
    trainerId,
    trainerName
  ) {
    const normalizedTrainerId =
      String(
        trainerId ??
        ""
      );


    const displayName =
      String(
        trainerName ??
        ""
      ).trim() ||
      "Entrenador sin nombre";


    root.querySelectorAll(
      "[data-encounter-row-id]"
    ).forEach(
      rowElement => {

        if (
          String(
            rowElement.dataset
              .trainerId ??
            ""
          ) !==
          normalizedTrainerId
        ) {
          return;
        }


        const nameElement =
          rowElement.querySelector(
            '[data-role="row-trainer-name"]'
          );


        if (nameElement) {
          nameElement.textContent =
            displayName;
        }
      }
    );

    root.querySelectorAll(
      '[data-role="composition-trainer-name"]'
    ).forEach(
      nameElement => {

        if (
          String(
            nameElement.dataset
              .trainerId ??
            ""
          ) !==
          normalizedTrainerId
        ) {

          return;
        }


        nameElement.textContent =
          displayName;
      }
    );
  }

  #refreshIdentityUi(
    root
  ) {

    const name =
      this._encounterState.name
        .trim() ||
      "Nuevo encuentro";


    const location =
      this._encounterState.location
        .trim() ||
      "Sin ubicación";


    const nameElement =
      root.querySelector(
        '[data-role="header-name"]'
      );


    if (nameElement) {

      nameElement.textContent =
        name;
    }


    const locationElement =
      root.querySelector(
        '[data-role="header-location"]'
      );


    if (locationElement) {

      locationElement.textContent =
        location;
    }


    const editingElement =
      root.querySelector(
        '[data-role="editing-label"]'
      );


    if (editingElement) {

      editingElement.textContent =
        this._encounterState
          .encounterKey

          ? (
              `Abierto: ` +
              `${this._encounterState.location} — ` +
              `${this._encounterState.name}`
            )

          : "Abierto: un encuentro nuevo";
    }

    this.#syncSaveState();
  }


  #refreshEncounterTypeUi(
    root
  ) {

    const trainerEncounter =
      this._encounterState.type ===
      "trainer";

    const trainerSection =
      root.querySelector(
        '[data-role="trainer-section"]'
      );


    if (trainerSection) {

      trainerSection.hidden =
        !trainerEncounter;
    }

    const randomSection =
      root.querySelector(
        '[data-role="random-section"]'
      );


    if (randomSection) {
      randomSection.hidden =
        trainerEncounter;
    }

    const trainerRandomSection =
      root.querySelector(
        '[data-role="trainer-random-section"]'
      );


    if (trainerRandomSection) {
      trainerRandomSection.hidden =
        !trainerEncounter;
    }

    const content =
      root.querySelector(
        ".poke5e-encounter-planner__content"
      );


    if (content) {

      content.dataset
        .encounterType =
        this._encounterState.type;
    }

    this.#refreshEncounterItemPolicyUi(
      root
    );

    const badge =
      root.querySelector(
        '[data-role="encounter-type-badge"]'
      );


    if (!badge) {

      return;
    }


    badge.dataset.encounterType =
      this._encounterState.type;


    const icon =
      badge.querySelector(
        "i"
      );


    if (icon) {

      icon.className =
        trainerEncounter
          ? "fa-solid fa-user"
          : "fa-solid fa-leaf";
    }


    const label =
      badge.querySelector(
        "span"
      );


    if (label) {

      label.textContent =
        trainerEncounter
          ? "Entrenador"
          : "Salvaje";
    }
  }

  #refreshEncounterItemPolicyUi(
    root
  ) {

    const policy =
      getPlannerItemPolicy(
        this._encounterState
      );


    const enabledInput =
      root.querySelector(
        '[data-role="allow-encounter-items"]'
      );


    if (enabledInput) {

      enabledInput.checked =
        policy.enabled;
    }


    const chanceInput =
      root.querySelector(
        '[data-role="encounter-item-chance"]'
      );


    if (chanceInput) {

      chanceInput.value =
        String(
          policy.chancePercent
        );


      chanceInput.disabled =
        !policy.enabled;
    }


    const weightInputs = {

      berry:
        root.querySelector(
          '[data-role="encounter-item-weight-berry"]'
        ),

      medicine:
        root.querySelector(
          '[data-role="encounter-item-weight-medicine"]'
        ),

      pokeball:
        root.querySelector(
          '[data-role="encounter-item-weight-pokeball"]'
        ),

      "held-item":
        root.querySelector(
          '[data-role="encounter-item-weight-held-item"]'
        )
    };


    for (
      const [
        category,
        input
      ]
      of Object.entries(
        weightInputs
      )
    ) {

      if (!input) {

        continue;
      }


      input.value =
        String(
          policy.categoryWeights[
            category
          ]
        );


      input.disabled =
        !policy.enabled;
    }
  }

  #updateEncounterRowFromInput(
    root,
    input
  ) {

    // Only the field's last value speaks: 5 typed and corrected to 1 before leaving it says nothing.
    this._clampNote = null;

    const row =
      this.#getRowFromElement(
        input
      );


    if (!row) {

      return;
    }


    const role =
      input.dataset.role;
    // One undo step per edit of a field: the first keystroke takes the snapshot, the change event closes it.
    if (role === "encounter-level" || role === "encounter-quantity") {
      const key = `${row.id}:${role}`;
      if (this._editKey !== key) {
        this._editKey = key;
        this.#pushHistory(`${role === "encounter-level" ? "nivel" : "cantidad"} de ${this.#rowName(row.id)}`, { manual: true });
        this.#syncUndoButton(root);
      }
    }


    const handlers = {

      "encounter-level":
        () => {

          const pokemon =
            findPokemon(
              this.database.pokemon,
              row.pokemonId
            );


          if (!pokemon) {

            return;
          }


          row.level =
            clampPokemonLevel(
              pokemon,
              input.value
            );
        },


      "encounter-quantity":
        () => {

          row.quantity =
            clampInteger(
              input.value,
              1,
              999,
              1
            );


          row.defeated =
            clampInteger(
              row.defeated,
              0,
              row.quantity,
              0
            );


          row.captured =
            this._encounterState.type ===
              "trainer"

              ? 0

              : clampInteger(
                  row.captured,
                  0,
                  row.quantity -
                    row.defeated,
                  0
                );
        },


      "encounter-defeated":
        () => {

          const quantity =
            clampInteger(
              row.quantity,
              1,
              999,
              1
            );


          row.defeated =
            clampInteger(
              input.value,
              0,
              quantity,
              0
            );

          if (Number(input.value) > row.defeated) {
            this._clampNote = `Derrotados se queda en ${row.defeated}: no puede pasar de la cantidad.`;
          }


          row.captured =
            this._encounterState.type ===
              "trainer"

              ? 0

              : clampInteger(
                  row.captured,
                  0,
                  quantity -
                    row.defeated,
                  0
                );
        },


      "encounter-captured":
        () => {

          const quantity =
            clampInteger(
              row.quantity,
              1,
              999,
              1
            );


          const defeated =
            clampInteger(
              row.defeated,
              0,
              quantity,
              0
            );


          row.captured =
            this._encounterState.type ===
              "trainer"

              ? 0

              : clampInteger(
                  input.value,
                  0,
                  quantity -
                    defeated,
                  0
                );

          if (this._encounterState.type !== "trainer" && Number(input.value) > row.captured) {
            this._clampNote = `Capturados se queda en ${row.captured}: con los derrotados no puede pasar de la cantidad (${quantity}).`;
          }
        }
    };


    const handler =
      handlers[
        role
      ];


    if (!handler) {

      return;
    }


    handler();


    this.#refreshEncounterRowUi(
      root,
      row
    );
  }

  async #deleteEncounter() {
    if (
      this._encounterState.busy
    ) {
      return;
    }


    const encounterKey =
      this._encounterState
        .selectedEncounterKey;


    if (!encounterKey) {
      ui.notifications.warn(
        "Selecciona un encuentro guardado para eliminarlo."
      );

      return;
    }


    const queryService =
      new EncounterQueryService();


    const encounter =
      queryService.get(
        encounterKey
      );


    const encounterName =
      encounter?.name ??
      "este encuentro";


    const confirmed =
      await foundry.applications.api
        .DialogV2.confirm({
          window: {
            title:
              "Eliminar encuentro"
          },

          content:
            `<p>¿Eliminar <strong>${escapeHtml(encounterName)}</strong>?</p>` +
            "<p>Los Pokémon que no estén desplegados se eliminarán. " +
            "Los que todavía estén en alguna Scene se conservarán temporalmente hasta que dejen de estar en uso.</p>",

          yes: {
            label:
              "Eliminar",

            icon:
              "fa-solid fa-trash"
          },

          no: {
            label:
              "Cancelar",

            icon:
              "fa-solid fa-xmark"
          },

          rejectClose:
            false,

          modal:
            true
        });


    if (!confirmed) {
      return;
    }


    this._encounterState.busy =
      true;


    try {
      const service =
        new EncounterDeletionService();


      const result =
        await service.deleteEncounter(
          encounterKey
        );


      this.#resetEncounterState();


      const details = [
        `${countLabel(result.deleted, "Actor eliminado", "Actores eliminados")}`
      ];


      if (
        result.retained
      ) {
        details.push(
          `${countLabel(result.retained, "conservado por estar desplegado", "conservados por estar desplegados")}`
        );
      }


      ui.notifications.info(
        `Encuentro "${encounterName}" eliminado: ` +
        `${details.join(" · ")}.`
      );

    } catch (
      error
    ) {
      console.error(
        `[${MODULE_ID}] Error eliminando encuentro Pokémon`,
        error
      );


      ui.notifications.error(
        error instanceof Error
          ? error.message
          : "No se pudo eliminar el encuentro Pokémon."
      );

    } finally {
      this._encounterState.busy =
        false;


      await this.render({
        force:
          true
      });
    }
  }

  #refreshRandomizerUi(
    root
  ) {
    const biomeSelect =
      root.querySelector(
        '[data-role="random-biome"]'
      );


    const biomes =
      getWildRandomBiomeOptions(
        this.randomCatalog,
        this._encounterState
          .randomRegion
      );


    if (biomeSelect) {
      biomeSelect.innerHTML =
        renderRandomSelectOptions(
          biomes,
          this._encounterState
            .randomBiome
        );


      biomeSelect.value =
        this._encounterState
          .randomBiome;
    }


    this.#refreshRandomCandidateCountUi(
      root
    );
  }


  #refreshRandomizerLevelInputsUi(
    root
  ) {
    const minInput =
      root.querySelector(
        '[data-role="random-min-level"]'
      );


    const maxInput =
      root.querySelector(
        '[data-role="random-max-level"]'
      );


    if (minInput) {
      minInput.value =
        String(
          this._encounterState
            .randomMinLevel
        );
    }


    if (maxInput) {
      maxInput.value =
        String(
          this._encounterState
            .randomMaxLevel
        );
    }
  }

  #refreshRandomizerSrInputsUi(
    root
  ) {
    const minSelect =
      root.querySelector(
        '[data-role="random-min-sr"]'
      );


    const maxSelect =
      root.querySelector(
        '[data-role="random-max-sr"]'
      );


    if (minSelect) {
      minSelect.value =
        this._encounterState
          .randomMinSr;
    }


    if (maxSelect) {
      maxSelect.value =
        this._encounterState
          .randomMaxSr;
    }
  }

  #refreshRandomCandidateCountUi(
    root
  ) {
    const count =
      countRandomCandidates({
        catalog:
          this.randomCatalog,

        region:
          this._encounterState
            .randomRegion,

        biome:
          this._encounterState
            .randomBiome,

        maxLevel:
          this._encounterState
            .randomMaxLevel,

        minSr:
          this._encounterState
            .randomMinSr,

        maxSr:
          this._encounterState
            .randomMaxSr,

        excludedPokemonIds:
          getLockedPokemonIds(
            this._encounterState
              .rows
          )
      });


    const countElement =
      root.querySelector(
        '[data-role="random-candidate-count"]'
      );


    if (countElement) {
      countElement.textContent =
        `${count} especies compatibles`;
    }


    const button =
      root.querySelector(
        '[data-action="randomize-encounter"]'
      );


    if (button) {
      button.disabled =
        !canGenerateRandomEncounter(
          count,
          this._encounterState
            .randomSize,

          countLockedSpecies(
            this._encounterState
              .rows
          )
        );
    }
  }

  #toggleRandomLock(
    rowId
  ) {
    const row =
      this._encounterState.rows
        .find(
          entry =>
            entry.id ===
              rowId
        );


    if (!row) {
      return;
    }


    row.locked =
      row.locked !==
        true;


    void this.render({
      force:
        true
    });
  }

  #setTrainerMixedArchetypes(
    root,
    archetypeIds
  ) {
    const knownIds =
      new Set(
        listTrainerArchetypes()
          .map(
            archetype =>
              archetype.id
          )
      );


    const selectedIds =
      [
        ...new Set(
          (
            archetypeIds ??
            []
          )
            .map(
              archetypeId =>
                String(
                  archetypeId ??
                  ""
                )
            )
            .filter(
              archetypeId =>
                knownIds.has(
                  archetypeId
                )
            )
        )
      ];


    const selected =
      new Set(
        selectedIds
      );


    this._encounterState.trainerRandomMixedArchetypes =
      selectedIds;


    root.querySelectorAll(
      '[data-role="trainer-mixed-archetype"]'
    ).forEach(
      input => {
        input.checked =
          selected.has(
            String(
              input.value ??
              ""
            )
          );
      }
    );


    this.#refreshTrainerArchetypeUi(
      root
    );


    this.#refreshTrainerRandomCandidateCountUi(
      root
    );
  }

  #refreshTrainerArchetypeUi(
    root
  ) {
    const archetypeId =
      this._encounterState
        .trainerRandomArchetype;


    const isMixed =
      archetypeId ===
        MIXED_TRAINER_ARCHETYPE_ID;


    const mixedContainer =
      root.querySelector(
        '[data-role="trainer-mixed-archetypes"]'
      );


    if (mixedContainer) {
      mixedContainer.hidden =
        !isMixed;
    }


    const descriptionElement =
      root.querySelector(
        '[data-role="trainer-archetype-description-text"]'
      );


    const metaElement =
      root.querySelector(
        '[data-role="trainer-archetype-description-meta"]'
      );


    if (
      isMixed
    ) {
      const selectedArchetypes =
        resolveTrainerRandomArchetypes(
          archetypeId,
          this._encounterState
            .trainerRandomMixedArchetypes
        );


      if (descriptionElement) {
        descriptionElement.textContent =
          selectedArchetypes.length
            ? "Cada Entrenador recibe uno de los arquetipos permitidos."
            : "Selecciona al menos un arquetipo permitido.";
      }


      if (metaElement) {
        metaElement.textContent =
          selectedArchetypes.length
            ? `${countLabel(selectedArchetypes.length, "arquetipo permitido", "arquetipos permitidos")}.`
            : "";
      }


      return;
    }


    const archetype =
      getTrainerArchetype(
        archetypeId
      );


    if (descriptionElement) {
      descriptionElement.textContent =
        getTrainerArchetypeDescription(
          archetype,
          "es"
        );
    }


    if (metaElement) {
      metaElement.textContent =
        "";
    }
  }


  #refreshTrainerRandomCandidateCountUi(
    root
  ) {
    const count =
      countTrainerRandomCandidates({
        catalog:
          this.randomCatalog,

        ...this.#trainerPool()
      });


    const countElement =
      root.querySelector(
        '[data-role="trainer-random-candidate-count"]'
      );


    if (countElement) {
      countElement.textContent =
        `${count} especies compatibles`;
    }


    const button =
      root.querySelector(
        '[data-action="randomize-trainers"]'
      );


    if (button) {
      button.disabled =
        !canGenerateRandomTrainerEncounter(
          count,
          this._encounterState
            .trainerRandomPokemonCount,

          this._encounterState
            .trainerRandomArchetype,

          this._encounterState
            .trainerRandomMixedArchetypes
        );
    }

    this.#refreshTrainerCardRerollButtonsUi(
      root,
      count
    );
  }

  #refreshTrainerCardRerollButtonsUi(
    root,
    candidateCount = null
  ) {
    const count =
      candidateCount ??
      countTrainerRandomCandidates({
        catalog:
          this.randomCatalog,

        ...this.#trainerPool()
      });


    root.querySelectorAll(
      '[data-action="reroll-trainer-team"]'
    ).forEach(
      button => {
        const trainer =
          this.#getTrainer(
            button.dataset
              .trainerId
          );


        if (!trainer) {
          button.disabled =
            true;

          return;
        }


        const rows =
          this._encounterState
            .rows
            .filter(
              row =>
                row.trainerId ===
                  trainer.id
            );


        const pokemonCount =
          countTrainerRowQuantity(
            rows
          );


        const lockedCount =
          countTrainerRowQuantity(
            rows.filter(
              row =>
                row.locked ===
                  true
            )
          );


        const rerollState =
          getTrainerRerollUiState({
            candidateCount:
              count,

            pokemonCount,
            lockedCount,

            teamSize:
              normalizeTrainerTeamSize(
                trainer.teamSize
              ),

            archetype:
              getTrainerArchetype(
                trainer.archetypeId
              )
          });


        button.disabled =
          !rerollState.canReroll;


        button.title =
          rerollState.title;


        const label =
          button.querySelector(
            '[data-role="trainer-reroll-label"]'
          );


        if (label) {
          label.textContent =
            rerollState.label;
        }
      }
    );
  }

  #nextRowId() {
    this.rowSequence += 1;
    return `row-${this.rowSequence}`;
  }

  #rerollTrainerTeam(
    trainerId
  ) {
    if (this._encounterState.type !== "trainer") {
      return;
    }

    const trainer = this.#getTrainer(trainerId);
    if (!trainer) {
      ui.notifications.warn("El Entrenador seleccionado ya no existe.");
      return;
    }

    const state = this._encounterState;
    const hasTeam = state.rows.some(row => row.trainerId === trainer.id);
    const { minLevel, maxLevel } = trainerTeamLevels(state.rows, trainer.id, hasTeam ? null : this.#party().level);

    try {
      const { generatedRows, rows } = rerollTrainerTeamRows({
        trainer,
        rows: state.rows,
        candidates: this.randomCatalog.trainerCandidates(this.#trainerPool(maxLevel)),
        minLevel,
        maxLevel,
        nextRowId: () => this.#nextRowId(),
        evolutions: this.database.evolutions ?? []
      });

      if (!generatedRows.length) {
        ui.notifications.info(`El equipo de "${trainer.name}" no tiene cupos sin bloquear para regenerar.`);
        return;
      }

      this.#pushHistory(`sorteo del equipo de ${trainer.name}`);
      state.rows = rows;
      state.activeTab = "composition";
      // The new Pokémon take the roles around the locked ones.
      if (state.boostBestMoves === true) {
        this.#adaptTrainerMoves(trainer.id, row => row.locked === true);
      }
      void this.render({ force: true });
    } catch (error) {
      console.error(`[${MODULE_ID}] Error regenerando equipo de Entrenador`, error);
      ui.notifications.warn(
        error instanceof Error ? error.message : "No se pudo regenerar el equipo del Entrenador."
      );
    }
  }

  #generateRandomTrainerEncounter() {
    if (this._encounterState.type !== "trainer") {
      ui.notifications.warn(
        "La generación aleatoria de Entrenadores solo está disponible en encuentros de Entrenador."
      );
      return;
    }

    const state = this._encounterState;
    const party = this.#party();
    const rank = getTrainerRank(state.trainerRandomRank);
    const levels = rankLevels(party.level, rank);

    try {
      const { generatedTrainers, missedTarget } = rollTrainerEncounter({
        state,
        party,
        rank,
        levels,
        boosts: this.#boosts(),
        candidates: this.randomCatalog.trainerCandidates(this.#trainerPool(levels.max)),
        pokemonTypes: pokemonId => this.#pokemonTypes(pokemonId),
        pokemonSr: pokemonId => this.#pokemonSr(pokemonId),
        evolutions: this.database.evolutions ?? []
      });


      // Current ids stay reserved so a full reroll never reuses an earlier Trainer's identity.
      const reservedIds = new Set(state.trainers.map(trainer => trainer.id));
      const { trainers, rows } = buildTrainerRoster({
        generatedTrainers,
        teamSize: state.trainerRandomPokemonCount,
        language: getLanguage(),
        nextTrainerId: () => {
          const id = this.#allocateTrainerId(reservedIds);
          reservedIds.add(id);
          return id;
        },
        nextRowId: () => this.#nextRowId()
      });

      this.#pushHistory("sorteo de entrenadores");
      state.trainers = trainers;
      state.rows = rows;
      // Team Moves chosen now, so the composition shows each Pokémon's role and the plan.
      if (state.boostBestMoves === true) {
        state.rows = withMoves({ trainers, rows, boosts: this.#boosts() }, this.#boosts(), this.#stepTools()).rows;
      }
      this.#setDrawWarning(missedTarget &&
        `${rank.label} apunta a ${missedTarget.wanted} y con este grupo queda ${missedTarget.reached}. ` +
        "Prueba fijar más o menos Pokémon por Entrenador o en campo.");
      state.selectedTrainerId = trainers[0]?.id ?? "";
      state.search = "";
      state.activeTab = "composition";
      // The whispered plan spoke of the trainers just replaced.
      state.strategy = "";
      void this.render({ force: true });
    } catch (error) {
      console.error(`[${MODULE_ID}] Error generando Entrenadores aleatorios`, error);
      ui.notifications.warn(
        error instanceof Error ? error.message : "No se pudo generar el encuentro aleatorio de Entrenadores."
      );
    }
  }

  #generateRandomEncounter() {
    if (this._encounterState.type !== "wild") {
      ui.notifications.warn("La generación aleatoria está disponible solo para encuentros salvajes.");
      return;
    }

    const state = this._encounterState;
    const minLevel = clampInteger(state.randomMinLevel, 1, 20, 1);
    const maxLevel = clampInteger(state.randomMaxLevel, 1, 20, 5);
    if (minLevel > maxLevel) {
      ui.notifications.warn("El nivel mínimo no puede ser mayor que el nivel máximo.");
      return;
    }

    let missed = null;
    try {
      const rows = rollWildEncounterRows({
        state,
        candidates: this.randomCatalog.candidates({
          region: state.randomRegion,
          biome: state.randomBiome,
          maxLevel,
          minSr: state.randomMinSr,
          maxSr: state.randomMaxSr
        }),
        party: this.#party(),
        minLevel,
        maxLevel,
        nextRowId: () => this.#nextRowId(),
        warn: message => { missed = message; }
      });

      this.#pushHistory("sorteo de Pokémon");
      state.rows = rows;
      this.#setDrawWarning(missed);
      state.search = "";
      state.activeTab = "composition";
      void this.render({ force: true });
    } catch (error) {
      console.error(`[${MODULE_ID}] Error generando encuentro aleatorio`, error);
      ui.notifications.warn(
        error instanceof Error ? error.message : "No se pudo generar el encuentro aleatorio."
      );
    }
  }

  async #generateEncounter() {
    if (
      this._encounterState.busy
    ) {
      return;
    }


    const location =
      this._encounterState.location
        .trim();


    const name =
      this._encounterState.name
        .trim();


    if (!location) {
      ui.notifications.warn(
        "Debes indicar la ubicación del encuentro."
      );

      return;
    }


    if (!name) {
      ui.notifications.warn(
        "Debes indicar el nombre del encuentro."
      );

      return;
    }


    if (
      !this._encounterState.rows.length
    ) {
      ui.notifications.warn(
        "Debes agregar al menos un Pokémon."
      );

      return;
    }

    const trainerValidation =
      validateTrainerState(
        this._encounterState
      );


    if (
      trainerValidation
    ) {
      ui.notifications.warn(
        trainerValidation
      );

      return;
    }

    // Guaranteed items (from the rank or the step): each trainer's ace also gets its healing berry.
    if (
      this._encounterState.type === "trainer" &&
      this._encounterState.boostItems === true
    ) {
      this._encounterState.rows =
        withAceBerry(this._encounterState.rows);
    }

    const definition = {
      ...buildEncounterDefinition(this._encounterState, location, name),
      boosts: this.#boosts()
    };


    this._encounterState.busy =
      true;


    await this.render({
      force:
        true
    });


    try {
      const service =
        new EncounterGenerationService(
          this.database,
          getLanguage()
        );


      const result =
        await service.generate(
          definition,
          buildGenerationOptions(this._encounterState)
        );

      await this.#whisperTactics(
        result
      );


      const details = [
        `${countLabel(result.created, "creado", "creados")}`,
        `${countLabel(result.updated, "actualizado", "actualizados")}`
      ];


      if (
        result.deleted
      ) {
        details.push(
          `${countLabel(result.deleted, "eliminado", "eliminados")}`
        );
      }


      if (
        result.retained
      ) {
        details.push(
          `${countLabel(result.retained, "conservado por estar desplegado", "conservados por estar desplegados")}`
        );
      }

      this._encounterState.rerollAbilities =
        false;

      const queryService =
        new EncounterQueryService();


      const persistedEncounter =
        queryService.get(
          result.encounter.key
        );


      if (
        persistedEncounter
      ) {
        this.#applyEncounter(
          persistedEncounter,
          {
            preserveTransientTrainerPreferences:
              true
          }
        );

      } else {
        this._encounterState.encounterKey =
          result.encounter.key;

        this._encounterState.selectedEncounterKey =
          result.encounter.key;

        this._encounterState.selectedEncounterLocation =
          normalizeSavedEncounterLocation(
            result.encounter.location
          );

        this.#markSaved();
      }


      ui.notifications.info(
        `Encuentro "${result.encounter.name}": ` +
        `${details.join(" · ")}.`
      );


      this._encounterState.rerollMoves =
        false;

      this._encounterState.rerollItems =
        false;

    } catch (
      error
    ) {
      console.error(
        `[${MODULE_ID}] Error generando encuentro Pokémon`,
        error
      );


      ui.notifications.error(
        error instanceof Error
          ? error.message
          : "No se pudo generar el encuentro Pokémon."
      );

    } finally {
      this._encounterState.busy =
        false;


      await this.render({
        force:
          true
      });
    }
  }
}
