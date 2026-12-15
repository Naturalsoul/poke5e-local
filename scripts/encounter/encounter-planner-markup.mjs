import { escapeHtml } from "../core/html.mjs";
import { MOVE_ROLES, aceOf } from "./encounter-move-selector.mjs";
import {
  RANDOM_BIOME_ROUTE,
  RANDOM_REGION_ALL
} from "./encounter-random-catalog.mjs";
import {
  DIFFICULTIES,
  MAX_TRAINER_TEAM,
  TRAINER_RANKS,
  BOSS_WIN_CHANCES
} from "./encounter-difficulty.mjs";
import {
  getTrainerArchetype,
  getTrainerArchetypeDescription,
  getTrainerArchetypeGroupLabel,
  getTrainerArchetypeLabel
} from "./encounter-trainer-archetypes.mjs";
import { clampInteger } from "../core/numbers.mjs";
import { hasCombatResults } from "./encounter-xp-service.mjs";
import { getLanguage } from "../core/i18n.mjs";
import { pokemonTypeLabel } from "../pokemon/types.mjs";
import {
  SEARCH_LIMIT,
  MIXED_TRAINER_ARCHETYPE_ID,
  canGenerateRandomEncounter,
  canGenerateRandomTrainerEncounter,
  catalogLabel,
  countTrainerRowQuantity,
  getPokemonMinimumLevel,
  getTrainerRerollUiState,
  localized,
  normalizeEncounterCompositionView,
  normalizeSavedEncounterLocation,
  normalizeSearch,
  normalizeTrainerTeamSize,
  savedEncounterLabel
} from "./encounter-planner-data.mjs";

export function renderSearchResultsMarkup({
  search,
  searchResults,
  language
}) {

  if (
    !String(
      search ??
      ""
    ).trim()
  ) {
    return "";
  }


  if (
    !searchResults.length
  ) {
    return `
      <div class="poke5e-encounter-planner__search-empty">

        <i
          class="fa-solid fa-magnifying-glass"
          aria-hidden="true"
        ></i>

        <span>
          No se encontraron Pokémon que coincidan con la búsqueda.
        </span>

      </div>
    `;
  }


  return searchResults
    .map(
      pokemon =>
        renderSearchResultCard(
          pokemon,
          language
        )
    )
    .join("");
}

export function renderSavedEncounterLocationOptions(
  locations,
  selectedValue
) {
  const selectedKey =
    normalizeSavedEncounterLocation(
      selectedValue
    );


  return (
    locations ??
    []
  )
    .map(
      location => {
        const selected =
          location.key ===
            selectedKey
            ? " selected"
            : "";


        return (
          `<option ` +
          `value="${escapeHtml(location.key)}"` +
          `${selected}>` +
          `${escapeHtml(location.label)} (${location.count})` +
          `</option>`
        );
      }
    )
    .join(
      ""
    );
}

export function renderSavedEncounterOptions(
  encounters,
  selectedEncounterKey
) {
  const selectedKey =
    String(
      selectedEncounterKey ??
      ""
    );


  return (
    encounters ??
    []
  )
    .map(
      encounter => {
        const selected =
          String(
            encounter.key
          ) ===
            selectedKey
            ? " selected"
            : "";


        return (
          `<option ` +
          `value="${escapeHtml(encounter.key)}"` +
          `${selected}>` +
          `${escapeHtml(encounter.name)}` +
          `${encounter.optional ? " (opcional)" : ""}` +
          `</option>`
        );
      }
    )
    .join(
      ""
    );
}

export function renderRandomEncounterControls({
  regions,
  biomes,
  region,
  biome,
  minLevel,
  maxLevel,
  size,
  srValues,
  minSr,
  maxSr,
  difficulty,
  party,
  candidateCount,
  lockedCount,
  visible
}) {
  const regionOptions =
    renderRandomSelectOptions(
      regions,
      region
    );


  const biomeOptions =
    renderRandomSelectOptions(
      biomes,
      biome
    );

  const minSrOptions =
    renderRandomSrOptions(
      srValues,
      minSr,
      "Sin mínimo"
    );


  const maxSrOptions =
    renderRandomSrOptions(
      srValues,
      maxSr,
      "Sin máximo"
    );

  return `
    <section
      class="
        poke5e-encounter-planner__panel
        poke5e-encounter-planner__random-panel
      "
      data-role="random-section"
      ${visible ? "" : "hidden"}
    >

      <header class="poke5e-encounter-planner__panel-header">

        <i
          class="fa-solid fa-dice"
          aria-hidden="true"
        ></i>

        <h2>
          Encuentro aleatorio
        </h2>

        <small data-role="random-candidate-count">
          ${candidateCount} especies compatibles
        </small>

      </header>


      <div class="poke5e-encounter-planner__random-grid">

        <label>
          Región

          <select data-role="random-region">
            ${regionOptions}
          </select>
        </label>


        <label>
          Bioma

          <select data-role="random-biome">
            ${biomeOptions}
          </select>
        </label>


        <label>
          Nivel mínimo

          <input
            type="number"
            data-role="random-min-level"
            min="1"
            max="20"
            step="1"
            value="${minLevel}"
          >
        </label>


        <label>
          Nivel máximo

          <input
            type="number"
            data-role="random-max-level"
            min="1"
            max="20"
            step="1"
            value="${maxLevel}"
          >
        </label>

        <label>
          SR mínimo

          <select data-role="random-min-sr">
            ${minSrOptions}
          </select>
        </label>


        <label>
          SR máximo

          <select data-role="random-max-sr">
            ${maxSrOptions}
          </select>
        </label>

        <label>
          Tamaño

          <select data-role="random-size">
            <option
              value="small"
              ${size === "small" ? " selected" : ""}
            >
              Pequeño
            </option>

            <option
              value="normal"
              ${size === "normal" ? " selected" : ""}
            >
              Normal
            </option>

            <option
              value="large"
              ${size === "large" ? " selected" : ""}
            >
              Grande
            </option>
          </select>
        </label>



        <button
          type="button"
          class="poke5e-encounter-planner__random-button"
          data-action="randomize-encounter"
          ${
            canGenerateRandomEncounter(
              candidateCount,
              size,
              lockedCount
            )
              ? ""
              : " disabled"
          }
        >
          <i
            class="fa-solid fa-dice-d20"
            aria-hidden="true"
          ></i>

          ${
            lockedCount > 0
              ? "Sortear los no bloqueados"
              : "Sortear encuentro"
          }
        </button>

      </div>


      ${renderDifficultyControls({
        role:
          "random-difficulty",
        difficulty,
        party,
        trainerBattle:
          false
      })}

      <div class="poke5e-encounter-planner__random-hint">
        ${
          lockedCount > 0
            ? `${countLabel(lockedCount, "fila bloqueada", "filas bloqueadas")}. Solo se reemplazarán las demás.`
            : "El resultado reemplaza la selección actual de Pokémon."
        }
        No se crea ningún actor hasta guardar el encuentro.
      </div>

    </section>
  `;
}

export function renderRandomSelectOptions(
  values,
  selectedValue
) {
  if (
    !Array.isArray(
      values
    ) ||
    !values.length
  ) {
    return `
      <option value="">
        Sin opciones
      </option>
    `;
  }


  return values
    .map(
      value => {
        const selected =
          value ===
            selectedValue
            ? " selected"
            : "";


        return `
          <option
            value="${escapeHtml(value)}"
            ${selected}
          >
            ${escapeHtml(
              formatRandomCatalogLabel(
                value
              )
            )}
          </option>
        `;
      }
    )
    .join("");
}

function renderRandomSrOptions(
  values,
  selectedValue,
  emptyLabel
) {
  const normalizedSelected =
    String(
      selectedValue ??
      ""
    );


  const options = [
    `
      <option
        value=""
        ${normalizedSelected === "" ? " selected" : ""}
      >
        ${escapeHtml(emptyLabel)}
      </option>
    `
  ];


  for (
    const value
    of values ??
    []
  ) {
    const normalizedValue =
      String(
        value
      );


    const selected =
      normalizedValue ===
        normalizedSelected
        ? " selected"
        : "";


    options.push(
      `
        <option
          value="${escapeHtml(normalizedValue)}"
          ${selected}
        >
          ${escapeHtml(
            formatRandomSrValue(
              value
            )
          )}
        </option>
      `
    );
  }


  return options.join("");
}

function formatRandomSrValue(
  value
) {
  const numeric =
    Number(
      value
    );


  const fractions =
    new Map([
      [
        0.125,
        "1/8"
      ],
      [
        0.25,
        "1/4"
      ],
      [
        0.5,
        "1/2"
      ]
    ]);


  return (
    fractions.get(
      numeric
    ) ??
    String(
      numeric
    )
  );
}

function formatRandomCatalogLabel(
  value
) {
  if (
    value ===
      RANDOM_REGION_ALL
  ) {
    return "Todas las regiones";
  }


  if (
    value ===
      RANDOM_BIOME_ROUTE
  ) {
    return "Ruta (mixto)";
  }


  return catalogLabel(value, getLanguage());
}

// The "Difficulty and party" strip of both random generators.
function renderDifficultyControls({
  role,
  difficulty,
  party,
  trainerBattle,
  boosts = {},
  weakTo = [],
  bossWinChance = "auto"
}) {
  // Trainer battles pick the rival's rank (and show the difficulty it aims at); wild ones a difficulty.
  const targetLabel = entry => {
    if (entry.winChance) {return ` · el rival gana el ${entry.winChance} %`;}
    if (entry.id === "boss") {return " · el rival gana lo que elijas";}
    return entry.target ? ` · ${DIFFICULTIES.find(tier => tier.id === entry.target)?.label}` : "";
  };

  const options =
    (
      trainerBattle
        ? TRAINER_RANKS
        : DIFFICULTIES.filter(
            entry =>
              !["trivial", "extreme"].includes(entry.id)
          )
    )
      .map(
        entry =>
          `<option value="${entry.id}"${entry.id === difficulty ? " selected" : ""}>${entry.label}${targetLabel(entry)}</option>`
      )
      .join("");

  return `
    <div
      class="
        poke5e-encounter-planner__difficulty-bar
        ${trainerBattle ? "poke5e-encounter-planner__difficulty-bar--trainer" : ""}
      "
    >

      <label class="poke5e-encounter-planner__difficulty-select">
        <span>
          <i
            class="fa-solid ${trainerBattle ? "fa-ranking-star" : "fa-skull"}"
            aria-hidden="true"
          ></i>
          ${trainerBattle ? "Rango del rival" : "Dificultad"}
        </span>

        <select data-role="${role}">
          ${
            trainerBattle
              ? ""
              : `<option value=""${difficulty ? "" : " selected"}>Cualquiera</option>`
          }
          ${options}
        </select>
      </label>

      ${trainerBattle && difficulty === "boss" ? renderBossWinChance(bossWinChance) : ""}

      <p class="poke5e-encounter-planner__party-line">
        <i class="fa-solid fa-users" aria-hidden="true"></i>
        Para ${escapeHtml(describeParty(party, trainerBattle ? "trainer" : "wild").summary)}
        <button type="button" data-action="open-group-tab">Cambiar en Grupo</button>
      </p>

      ${trainerBattle ? renderTrainerExtras({ boosts, weakTo }) : ""}

    </div>`;
}

// The tactics plan whispered at generation, kept with the encounter. It is HTML the planner built with escaped text.
// The plan whispered to the GMs when the encounter was created, folded above the teams it talks about.
function renderStrategyDetails(strategy) {
  if (!strategy) {return "";}
  return `
    <details class="poke5e-encounter-planner__strategy">
      <summary>
        <i class="fa-solid fa-chess-knight" aria-hidden="true"></i>
        Estrategia susurrada
      </summary>
      <div class="poke5e-encounter-planner__strategy-body">${strategy}</div>
    </details>`;
}

// The boss aims at its chance to win, read from simulated fights against the group.
function renderBossWinChance(chance) {
  const option = (value, label) => `<option value="${value}"${String(chance) === String(value) ? " selected" : ""}>${label}</option>`;
  return `
      <label
        class="poke5e-encounter-planner__difficulty-select"
        title="Probabilidad aproximada de que el boss gane, según combates simulados contra el grupo. 50 % es Mortal; cuanto más alta, más fuerte sale el boss."
      >
        <span>Gana el boss</span>
        <select data-role="boss-win-chance">
          ${option("auto", "50 %")}
          ${BOSS_WIN_CHANCES.map(each => option(each, `${each} %`)).join("")}
        </select>
      </label>`;
}

// The trainer strip's second row: a special encounter and the rivals' extras.
function renderTrainerExtras({
  boosts,
  weakTo
}) {
  const toggle = (
    toggleRole,
    checked,
    label,
    hint
  ) => `
        <label class="poke5e-encounter-planner__toggle">
          <input
            type="checkbox"
            data-role="${toggleRole}"
            ${checked ? " checked" : ""}
          >

          <span>
            <strong>${label}</strong>
            <small>${hint}</small>
          </span>
        </label>`;

  return `
      <div class="poke5e-encounter-planner__difficulty-extras">


        <label class="poke5e-encounter-planner__difficulty-stats">
          Características

          <select data-role="boost-stats">
            ${[0, 1, 2].map(bonus => `<option value="${bonus}"${bonus === boosts.statBonus ? " selected" : ""}>+${bonus}</option>`).join("")}
          </select>
        </label>

        ${toggle(
          "boost-coverage",
          boosts.coverage,
          "Cobertura súper eficaz",
          weakTo.length
            ? "Un Move súper eficaz contra el equipo de los jugadores, si lo aprende."
            : "Detecta el grupo para conocer los tipos de sus Pokémon."
        )}

        ${toggle(
          "boost-items",
          boosts.items,
          "Objetos garantizados",
          "Cada Pokémon lleva un objeto equipado o una baya."
        )}

        ${toggle(
          "boost-best-moves",
          boosts.bestMoves,
          "Moves de equipo",
          "Cada Pokémon toma un rol en su equipo: Atacante, Preparador, Control o Presión."
        )}
      </div>`;
}

// The difficulty steps, as small chips in the Dificultad card: "Subir a …" first, then the three gentlest steps
// that apply; the rest wait under "Más pasos".
const VISIBLE_STEPS = 3;

export function renderStepPanel({
  current,
  previews = [],
  climb = null,
  expanded = false
}) {
  if (!current) {
    return "";
  }

  const chips =
    previews
      .filter(({ state }) => state)
      .sort((left, right) => left.ratio - right.ratio)
      .map(({ step, tier, ratio }) => `
          <button
            type="button"
            class="poke5e-encounter-planner__step${step.creep ? " is-creep" : ""}"
            data-action="apply-step"
            data-step="${step.id}"
            data-tier="${tier?.id ?? ""}"
            title="${escapeHtml(`${step.hint} → ${tier.label}.`)}"
          >
            ${escapeHtml(step.label)}
            <small>+${Math.max(0, Math.round((ratio / current.ratio - 1) * 100))} % fuerza</small>
          </button>`);
  const more = chips.slice(VISIBLE_STEPS);

  return `
    <div class="poke5e-encounter-planner__steps" role="group" aria-label="Ajustar la dificultad paso a paso">
      ${climb ? `
        <button
          type="button"
          class="poke5e-encounter-planner__step is-primary"
          data-action="apply-step"
          data-step="next"
          title="Muestra los cambios antes de aplicarlos."
        >
          <i class="fa-solid fa-arrow-up" aria-hidden="true"></i>
          Subir a ${escapeHtml(climb.tier.label)}
          <small>${climb.steps.length} cambio${climb.steps.length === 1 ? "" : "s"}</small>
        </button>` : ""}
      ${chips.slice(0, VISIBLE_STEPS).join("")}
      ${more.length ? `
        <details class="poke5e-encounter-planner__more-steps" data-role="more-steps"${expanded ? " open" : ""}>
          <summary>Más pasos (${more.length})</summary>
          <div class="poke5e-encounter-planner__steps">${more.join("")}</div>
        </details>` : ""}
    </div>`;
}

export function renderTrainerRandomControls({
  regions,
  region,
  trainerCount,
  onField,
  pokemonCount,
  candidateCount,
  archetypeGroups,
  archetype,
  archetypeId,
  mixedArchetypeIds,
  language,
  rank,
  party,
  boosts,
  weakTo,
  bossWinChance,
  visible,
  currentTrainers = 0
}) {
  const regionOptions =
    renderTrainerRegionOptions(
      regions,
      region
    );


  const archetypeOptions =
    renderTrainerArchetypeOptions(
      archetypeGroups,
      archetypeId,
      language
    );


  const pokemonCountOptions =
    renderTrainerPokemonCountOptions(
      pokemonCount
    );


  const isMixed =
    archetypeId ===
      MIXED_TRAINER_ARCHETYPE_ID;


  const mixedOptions =
    renderTrainerMixedArchetypeOptions(
      archetypeGroups,
      mixedArchetypeIds,
      language
    );


  const mixedDescription =
    mixedArchetypeIds.length
      ? "Cada Entrenador recibe uno de los arquetipos permitidos."
      : "Selecciona al menos un arquetipo permitido.";

  const description =
    isMixed ? mixedDescription : getTrainerArchetypeDescription(
          archetype,
          "es"
        );





  return `
    <section
      class="
        poke5e-encounter-planner__panel
        poke5e-encounter-planner__trainer-random-panel
      "
      data-role="trainer-random-section"
      ${visible ? "" : "hidden"}
    >

      <header class="poke5e-encounter-planner__panel-header">

        <i
          class="fa-solid fa-dice-d20"
          aria-hidden="true"
        ></i>

        <h2>
          Generador de Entrenadores
        </h2>

        <small data-role="trainer-random-candidate-count">
          ${candidateCount} especies compatibles
        </small>

      </header>


      <div class="poke5e-encounter-planner__trainer-random-grid">

        <label>
          Arquetipo

          <select data-role="trainer-random-archetype">
            ${archetypeOptions}
          </select>
        </label>


        <label>
          Región de los Pokémon

          <select data-role="trainer-random-region">
            ${regionOptions}
          </select>
        </label>


        <label>
          Entrenadores

          <select data-role="trainer-random-count">
            ${renderTrainerPokemonCountOptions(trainerCount)}
          </select>
        </label>


        <label title="Pokémon que cada Entrenador tiene a la vez en el campo. Automático: 1 o 2, o de 2 a 6 en un encuentro especial.">
          En campo / Entrenador

          <select data-role="trainer-random-on-field">
            ${renderTrainerPokemonCountOptions(onField)}
          </select>
        </label>


        <label>
          Pokémon / Entrenador

          <select data-role="trainer-random-pokemon-count">
            ${pokemonCountOptions}
          </select>
        </label>


        <button
          type="button"
          class="poke5e-encounter-planner__random-button poke5e-encounter-planner__trainer-random-button"
          data-action="randomize-trainers"
          ${
            canGenerateRandomTrainerEncounter(
              candidateCount,
              pokemonCount,
              archetypeId,
              mixedArchetypeIds
            )
              ? ""
              : " disabled"
          }
        >

          <i
            class="fa-solid fa-users-rays"
            aria-hidden="true"
          ></i>

          Sortear entrenadores

        </button>

      </div>

      ${renderDifficultyControls({
        role:
          "trainer-random-rank",
        difficulty:
          rank,
        party,
        trainerBattle:
          true,
        boosts,
        weakTo,
        bossWinChance
      })}

      <div
        class="poke5e-encounter-planner__trainer-mixed-archetypes"
        data-role="trainer-mixed-archetypes"
        ${isMixed ? "" : "hidden"}
      >

        <div class="poke5e-encounter-planner__trainer-mixed-toolbar">

          <div class="poke5e-encounter-planner__trainer-mixed-search">

            <i
              class="fa-solid fa-magnifying-glass"
              aria-hidden="true"
            ></i>

            <input
              type="search"
              data-role="trainer-mixed-search"
              placeholder="Buscar arquetipo…"
              aria-label="Buscar arquetipo permitido"
            >

          </div>


          <div class="poke5e-encounter-planner__trainer-mixed-actions">

            <button
              type="button"
              data-action="trainer-mixed-select-all"
            >
              <i
                class="fa-solid fa-check-double"
                aria-hidden="true"
              ></i>

              Todos
            </button>


            <button
              type="button"
              data-action="trainer-mixed-select-none"
            >
              <i
                class="fa-solid fa-xmark"
                aria-hidden="true"
              ></i>

              Ninguno
            </button>

          </div>

        </div>


        <div class="poke5e-encounter-planner__trainer-mixed-groups">
          ${mixedOptions}
        </div>

      </div>

      <div
        class="poke5e-encounter-planner__trainer-archetype-hint"
        data-role="trainer-archetype-description"
      >
        <span data-role="trainer-archetype-description-text">
          ${escapeHtml(description)}
        </span>

        <span data-role="trainer-archetype-description-meta">
          ${
            isMixed && mixedArchetypeIds.length
              ? `${countLabel(mixedArchetypeIds.length, "arquetipo permitido", "arquetipos permitidos")}.`
              : ""
          }
        </span>
      </div>

      ${currentTrainers > 0 ? `
        <div class="poke5e-encounter-planner__random-hint">
          El resultado reemplaza ${currentTrainers === 1 ? "al entrenador actual y su equipo" : `a los ${currentTrainers} entrenadores actuales y sus equipos`}. Se puede deshacer.
        </div>` : ""}

    </section>
  `;
}

function renderTrainerRegionOptions(
  regions,
  selectedValue
) {
  const selectedRegion =
    String(
      selectedValue ??
      ""
    );


  const options = [
    `
      <option
        value=""
        ${selectedRegion ? "" : " selected"}
      >
        Todas las regiones
      </option>
    `
  ];


  for (
    const region
    of regions ??
    []
  ) {
    const value =
      String(
        region ??
        ""
      );


    if (!value) {
      continue;
    }


    const selected =
      value ===
        selectedRegion
        ? " selected"
        : "";


    options.push(
      `
        <option
          value="${escapeHtml(value)}"
          ${selected}
        >
          ${escapeHtml(
            formatRandomCatalogLabel(
              value
            )
          )}
        </option>
      `
    );
  }


  return options.join(
    ""
  );
}

function renderTrainerArchetypeOptions(
  archetypeGroups,
  selectedValue,
  language
) {
  const groupedOptions =
    renderTrainerArchetypeGroupOptions(
      archetypeGroups,
      selectedValue,
      language
    );


  const specialLabel =
    language ===
      "en"
      ? "Special"
      : "Especial";


  const mixedLabel =
    language ===
      "en"
      ? "Mixed"
      : "Mixto";


  return (
    groupedOptions +
    `
      <optgroup
        label="${escapeHtml(
          specialLabel
        )}"
      >
        <option
          value="${MIXED_TRAINER_ARCHETYPE_ID}"
          ${
            selectedValue ===
              MIXED_TRAINER_ARCHETYPE_ID
              ? " selected"
              : ""
          }
        >
          ${escapeHtml(mixedLabel)}
        </option>
      </optgroup>
    `
  );
}

function renderTrainerArchetypeGroupOptions(
  archetypeGroups,
  selectedValue,
  language
) {
  return (
    archetypeGroups ??
    []
  )
    .map(
      group => {
        const options =
          (
            group.archetypes ??
            []
          )
            .map(
              archetype => {
                const selected =
                  archetype.id ===
                    selectedValue
                    ? " selected"
                    : "";


                return `
                  <option
                    value="${escapeHtml(
                      archetype.id
                    )}"
                    ${selected}
                  >
                    ${escapeHtml(
                      getTrainerArchetypeLabel(
                        archetype,
                        language
                      )
                    )}
                  </option>
                `;
              }
            )
            .join("");


        if (!options) {
          return "";
        }


        return `
          <optgroup
            label="${escapeHtml(
              getTrainerArchetypeGroupLabel(
                group,
                language
              )
            )}"
          >
            ${options}
          </optgroup>
        `;
      }
    )
    .join("");
}

function renderTrainerMixedArchetypeOptions(
  archetypeGroups,
  selectedIds,
  language
) {
  const selected =
    new Set(
      selectedIds ??
      []
    );


  return (
    archetypeGroups ??
    []
  )
    .map(
      group => {
        const groupLabel =
          getTrainerArchetypeGroupLabel(
            group,
            language
          );


        const options =
          (
            group.archetypes ??
            []
          )
            .map(
              archetype => {
                const label =
                  getTrainerArchetypeLabel(
                    archetype,
                    language
                  );


                const searchText =
                  normalizeSearch(
                    `${label} ${archetype.id} ${groupLabel}`
                  );


                return `
                  <label
                    class="poke5e-encounter-planner__trainer-mixed-option"
                    data-role="trainer-mixed-option"
                    data-search="${escapeHtml(
                      searchText
                    )}"
                  >

                    <input
                      type="checkbox"
                      data-role="trainer-mixed-archetype"
                      value="${escapeHtml(
                        archetype.id
                      )}"
                      ${selected.has(archetype.id) ? " checked" : ""}
                    >

                    <span>
                      ${escapeHtml(label)}
                    </span>

                  </label>
                `;
              }
            )
            .join("");


        if (!options) {
          return "";
        }


        return `
          <section
            class="poke5e-encounter-planner__trainer-mixed-group"
            data-role="trainer-mixed-group"
          >

            <header class="poke5e-encounter-planner__trainer-mixed-group-header">

              <strong>
                ${escapeHtml(groupLabel)}
              </strong>

              <small>
                ${(group.archetypes ?? []).length}
              </small>

            </header>


            <div class="poke5e-encounter-planner__trainer-mixed-options">
              ${options}
            </div>

          </section>
        `;
      }
    )
    .join("");
}

function renderTrainerPokemonCountOptions(
  selectedValue
) {
  const value =
    String(
      selectedValue ??
      "auto"
    );


  const options = [
    `
      <option
        value="auto"
        ${value === "auto" ? " selected" : ""}
      >
        Automático
      </option>
    `
  ];


  for (
    let count =
      1;
    count <=
      MAX_TRAINER_TEAM;
    count += 1
  ) {
    const normalized =
      String(
        count
      );


    options.push(
      `
        <option
          value="${normalized}"
          ${value === normalized ? " selected" : ""}
        >
          ${normalized}
        </option>
      `
    );
  }


  return options.join("");
}

export function renderTrainerControls({
  trainers,
  selectedTrainerId,
  rows,
  archetypeGroups,
  candidateCount,
  language,
  visible
}) {

  const cards =
    trainers.length

      ? trainers
          .map(
            trainer => {

              const pokemonCount =
                rows
                  .filter(
                    row =>
                      row.trainerId ===
                      trainer.id
                  )
                  .reduce(
                    (
                      total,
                      row
                    ) =>
                      total +
                      clampInteger(
                        row.quantity,
                        1,
                        999,
                        1
                      ),
                    0
                  );

              const lockedCount =
                countTrainerRowQuantity(
                  rows.filter(
                    row =>
                      row.trainerId ===
                        trainer.id &&
                      row.locked ===
                        true
                  )
                );

              const trainerArchetype =
                getTrainerArchetype(
                  trainer.archetypeId
                );


              const teamSize =
                normalizeTrainerTeamSize(
                  trainer.teamSize
                );


              const archetypeOptions =
                renderTrainerCardArchetypeOptions(
                  archetypeGroups,
                  trainerArchetype.id,
                  language
                );

              const teamSizeOptions =
                renderTrainerPokemonCountOptions(
                  teamSize
                );


              const rerollState =
                getTrainerRerollUiState({
                  candidateCount,
                  pokemonCount,
                  lockedCount,
                  teamSize,

                  archetype:
                    trainerArchetype
                });


              return `
                <article
                  class="poke5e-encounter-planner__trainer-card"
                  data-trainer-id="${escapeHtml(
                    trainer.id
                  )}"
                >

                  <div class="poke5e-encounter-planner__trainer-icon">

                    <i
                      class="fa-solid fa-user"
                      aria-hidden="true"
                    ></i>

                  </div>


                  <div class="poke5e-encounter-planner__trainer-body">

                    <label>
                      Nombre del entrenador

                      <input
                        type="text"
                        data-role="trainer-name"
                        data-trainer-id="${escapeHtml(
                          trainer.id
                        )}"
                        value="${escapeHtml(
                          trainer.name
                        )}"
                      >
                    </label>


                    <div class="poke5e-encounter-planner__trainer-settings">

                      <label>
                        Arquetipo

                        <select
                          data-role="trainer-archetype"
                          data-trainer-id="${escapeHtml(
                            trainer.id
                          )}"
                        >
                          ${archetypeOptions}
                        </select>
                      </label>


                      <label>
                        Equipo

                        <select
                          data-role="trainer-team-size"
                          data-trainer-id="${escapeHtml(
                            trainer.id
                          )}"
                        >
                          ${teamSizeOptions}
                        </select>
                      </label>


                      <label title="Pokémon que este Entrenador tiene a la vez en el campo.">
                        En campo

                        <select
                          data-role="trainer-on-field"
                          data-trainer-id="${escapeHtml(
                            trainer.id
                          )}"
                        >
                          ${
                            [1, 2, 3, 4, 5, 6]
                              .map(
                                count =>
                                  `<option value="${count}"${count === (trainer.onField ?? 1) ? " selected" : ""}>${count}</option>`
                              )
                              .join("")
                          }
                        </select>
                      </label>

                      <label title="Acciones de cada Pokémon de este Entrenador en su turno, como un jefe de D&D. Cada acción de más pesa algo más que otro Pokémon en campo.">
                        Acciones

                        <select
                          data-role="trainer-actions"
                          data-trainer-id="${escapeHtml(
                            trainer.id
                          )}"
                        >
                          ${
                            [1, 2, 3]
                              .map(
                                count =>
                                  `<option value="${count}"${count === (trainer.actions ?? 1) ? " selected" : ""}>${count}</option>`
                              )
                              .join("")
                          }
                        </select>
                      </label>



                      <button
                        type="button"
                        class="poke5e-encounter-planner__trainer-reroll"
                        data-action="reroll-trainer-team"
                        data-trainer-id="${escapeHtml(
                          trainer.id
                        )}"
                        title="${escapeHtml(
                          rerollState.title
                        )}"
                        ${rerollState.canReroll ? "" : " disabled"}
                      >

                        <i
                          class="fa-solid fa-dice"
                          aria-hidden="true"
                        ></i>

                        <span data-role="trainer-reroll-label">
                          ${escapeHtml(
                            rerollState.label
                          )}
                        </span>

                      </button>

                    </div>


                    <span class="poke5e-encounter-planner__trainer-meta">

                      <i
                        class="fa-solid fa-paw"
                        aria-hidden="true"
                      ></i>

                      ${pokemonCount}
                      Pokémon

                      ${
                        lockedCount > 0
                          ? ` · ${countLabel(lockedCount, "bloqueado", "bloqueados")}`
                          : ""
                      }

                    </span>

                  </div>


                  <button
                    type="button"
                    class="poke5e-encounter-planner__trainer-remove"
                    data-action="remove-trainer"
                    data-trainer-id="${escapeHtml(
                      trainer.id
                    )}"
                    title="Eliminar entrenador"
                    aria-label="Eliminar entrenador"
                  >

                    <i
                      class="fa-solid fa-trash"
                      aria-hidden="true"
                    ></i>

                  </button>

                </article>
              `;
            }
          )
          .join("")

      : `
        <div class="poke5e-encounter-planner__trainer-empty">

          <i
            class="fa-solid fa-users"
            aria-hidden="true"
          ></i>

          <span>
            Aún no hay entrenadores en este encuentro.
          </span>

        </div>
      `;


  const options =
    trainers
      .map(
        trainer => {

          const selected =
            trainer.id ===
              selectedTrainerId
              ? " selected"
              : "";


          return `
            <option
              value="${escapeHtml(
                trainer.id
              )}"
              ${selected}
            >
              ${escapeHtml(
                trainer.name
              )}
            </option>
          `;
        }
      )
      .join("");


  return `
    <section
      class="
        poke5e-encounter-planner__panel
        poke5e-encounter-planner__trainer-panel
      "
      data-role="trainer-section"
      ${visible ? "" : "hidden"}
    >

      <header class="poke5e-encounter-planner__panel-header">

        <i
          class="fa-solid fa-users"
          aria-hidden="true"
        ></i>

        <h2>
          Entrenadores rivales
        </h2>

        <small>
          Organización del encuentro
        </small>

      </header>


      <div class="poke5e-encounter-planner__trainer-list">
        ${cards}
      </div>


      <div class="poke5e-encounter-planner__trainer-actions">

        <button
          type="button"
          data-action="add-trainer"
        >

          <i
            class="fa-solid fa-user-plus"
            aria-hidden="true"
          ></i>

          Agregar entrenador

        </button>


        <label>
          Asignar nuevos Pokémon a

          <select
            data-role="trainer-target"
            ${
              trainers.length
                ? ""
                : " disabled"
            }
          >

            ${
              trainers.length
                ? options
                : `
                  <option
                    value=""
                    selected
                  >
                    Agrega primero un entrenador
                  </option>
                `
            }

          </select>

        </label>

      </div>

    </section>
  `;
}

function renderTrainerCardArchetypeOptions(
  archetypeGroups,
  selectedValue,
  language
) {
  return renderTrainerArchetypeGroupOptions(
    archetypeGroups,
    selectedValue,
    language
  );
}

function renderSearchResultCard(
  pokemon,
  language
) {

  const name =
    localized(
      pokemon.name,
      language,
      pokemon.id
    );


  return `
    <article class="poke5e-encounter-planner__search-result">

      <span class="poke5e-encounter-planner__search-dex">
        #${escapeHtml(
          String(
            pokemon.dexNumber ??
            "—"
          )
        )}
      </span>


      <div class="poke5e-encounter-planner__search-identity">

        <strong>
          ${escapeHtml(name)}
        </strong>

        <span>
          ${escapeHtml(
            String(
              pokemon.id
            )
          )}
        </span>

      </div>

      ${renderTypeChips(
        pokemon.types
      )}

      <span class="poke5e-encounter-planner__sr">
        ${escapeHtml(
          formatSr(
            pokemon.sr
          )
        )}
      </span>


      <button
        type="button"
        data-action="add-pokemon"
        data-pokemon-id="${escapeHtml(
          pokemon.id
        )}"
      >

        <i
          class="fa-solid fa-plus"
          aria-hidden="true"
        ></i>

        Añadir

      </button>

    </article>
  `;
}

export function buildCompositionSummary({
  encounterType,
  rowCount,
  trainerCount,
  tokens
}) {

  if (
    encounterType ===
      "trainer"
  ) {
    return (
      `${countLabel(trainerCount, "Entrenador", "Entrenadores")} · ` +
      `${formatNumber(tokens)} Pokémon`
    );
  }


  return (
    `${countLabel(rowCount, "entrada", "entradas")} · ` +
    `${formatNumber(tokens)} Pokémon`
  );
}

// Compacta reads as a table: the column names go once on top instead of on every row.
// Cells carry the same phase/type classes as the row cells, so both hide together.
function renderCompactTableHead(view) {
  if (view !== "compact") {
    return "";
  }
  const cell = (label, extra = "") => `<span class="poke5e-encounter-planner__table-cell${extra}">${label}</span>`;
  return `
    <div class="poke5e-encounter-planner__table-head" aria-hidden="true">
      <span>Pokémon</span>
      <div class="poke5e-encounter-planner__table-cells">
        ${cell("Nivel")}
        ${cell("Cantidad")}
        ${cell("EXP derrota c/u")}
        ${cell("EXP captura c/u", " poke5e-encounter-planner__capture-only")}
        ${cell("Derrotados", " poke5e-encounter-planner__after-combat")}
        ${cell("Capturados", " poke5e-encounter-planner__after-combat poke5e-encounter-planner__capture-only")}
        ${cell("EXP obtenida", " poke5e-encounter-planner__after-combat")}
      </div>
    </div>`;
}

export function renderEncounterComposition({
  rows,
  encounterType,
  trainers,
  compositionView,
  collapsedTrainerIds,
  boosts = {},
  changedBoosts = []
}) {

  const view =
    normalizeEncounterCompositionView(
      compositionView
    );


  if (
    encounterType ===
      "trainer"
  ) {
    return renderTrainerBoosts(
      boosts,
      changedBoosts
    ) +
    renderTrainerEncounterComposition({
      rows,
      trainers,
      compositionView:
        view,
      collapsedTrainerIds
    });
  }


  if (
    !rows.length
  ) {
    return renderCompositionEmptyState();
  }


  return `
    <div
      class="
        poke5e-encounter-planner__encounter-list
        poke5e-encounter-planner__encounter-list--${view}
      "
    >
      ${renderCompactTableHead(view)}
      ${
        rows
          .map(
            row =>
              renderEncounterCard(
                row,
                encounterType,
                view
              )
          )
          .join("")
      }
    </div>
  `;
}

// The rivals' extras that only show on the sheets (applied when they're created), as tags over the composition.
function renderTrainerBoosts(
  boosts,
  changedBoosts = []
) {
  const mark = (...keys) => (keys.some(key => changedBoosts.includes(key)) ? renderChangeTag("changed") : "");
  const tags = [
    boosts.statBonus
      ? `<span><i class="fa-solid fa-dumbbell" aria-hidden="true"></i> Características +${boosts.statBonus}${mark("statBonus")}</span>`
      : "",
    boosts.coverage
      ? `<span><i class="fa-solid fa-bullseye" aria-hidden="true"></i> Cobertura súper eficaz${mark("coverage")}</span>`
      : "",
    boosts.items
      ? `<span><i class="fa-solid fa-box-archive" aria-hidden="true"></i> Objetos garantizados${mark("items")}</span>`
      : "",
    boosts.bestMoves
      ? `<span><i class="fa-solid fa-hand-fist" aria-hidden="true"></i> ${boosts.tmMoves ? "Moves de equipo con MT" : "Moves de equipo"}${mark("bestMoves", "tmMoves")}</span>`
      : ""
  ].filter(Boolean);

  return tags.length
    ? `
      <div
        class="poke5e-encounter-planner__trainer-boosts"
        title="Las características se aplican al crear las hojas. Los Moves y los objetos ya elegidos se ven en cada Pokémon."
      >
        <small>Mejoras del rival</small>
        ${tags.join("")}
      </div>`
    : "";
}

function renderTrainerEncounterComposition({
  rows,
  trainers,
  compositionView,
  collapsedTrainerIds
}) {
  const trainerList =
    Array.isArray(
      trainers
    )
      ? trainers
      : [];

  const rowsByTrainer =
    new Map();


  for (
    const row
    of rows
  ) {
    const trainerId =
      String(
        row.trainerId ??
        ""
      );


    const trainerRows =
      rowsByTrainer.get(
        trainerId
      ) ??
      [];


    trainerRows.push(row);


    rowsByTrainer.set(
      trainerId,
      trainerRows
    );
  }


  const knownTrainerIds =
    new Set(
      trainerList.map(
        trainer =>
          String(
            trainer.id
          )
      )
    );

  const collapsedIds =
  collapsedTrainerIds instanceof
    Set

    ? collapsedTrainerIds

    : new Set();

  const groups =
    trainerList.map(
      trainer => {
        const trainerId =
          String(
            trainer.id
          );


        return renderTrainerCompositionGroup({
          trainerId,

          trainerName:
            String(
              trainer.name ??
              ""
            ).trim() ||
            "Entrenador sin nombre",

          rows:
            rowsByTrainer.get(
              trainerId
            ) ??
            [],
          onField: trainer.onField ?? 1,
          change: trainer.change,
          compositionView,

          collapsed:
            collapsedIds.has(
              trainerId
            )
        });
      }
    );

  const unassignedRows =
    rows.filter(
      row =>
        !knownTrainerIds.has(
          String(
            row.trainerId ??
            ""
          )
        )
    );


  if (
    unassignedRows.length
  ) {
    groups.push(
      renderTrainerCompositionGroup({
        trainerId:
          "",

        trainerName:
          "Sin entrenador asignado",

        rows:
          unassignedRows,

        compositionView,

        unassigned:
          true
      })
    );
  }


  if (
    !groups.length
  ) {
    return renderCompositionEmptyState();
  }


  return `
    <div class="poke5e-encounter-planner__trainer-composition-groups">
      ${groups.join("")}
    </div>
  `;
}

// The team's plan from its Moves' roles, in the order to play them: who opens, controls, presses and finishes.
function renderTrainerPlan(
  rows,
  trainerId
) {
  const chips = ["setter", "control", "sweeper", "pressure", "attacker"]
    .map(id => MOVE_ROLES[id])
    .map(role => [role, rows.filter(row => row.moveRole === role.es).map(row => row.localizedName)])
    .filter(([, names]) => names.length)
    .map(([role, names]) => `<span title="${escapeHtml(role.hint)}">${escapeHtml(role.es)}: ${escapeHtml(names.join(", "))}</span>`);
  // The ace goes out last: the one the archetype marked, or the highest level.
  const ace = aceOf(rows);
  if (chips.length && ace) {
    chips.push(`<span title="Sale al final del combate.">As: ${escapeHtml(ace.localizedName)}</span>`);
  }

  return `
    <div class="poke5e-encounter-planner__trainer-boosts poke5e-encounter-planner__trainer-plan">
      <small>Plan</small>
      ${chips.length ? chips.join("") : "<em>Sin roles: los Moves se eligen al crear el encuentro.</em>"}
      <button
        type="button"
        data-action="adapt-trainer-moves"
        data-trainer-id="${escapeHtml(trainerId)}"
        title="Elige de nuevo los Moves de este equipo por roles. Las filas bloqueadas conservan los suyos."
      >
        <i class="fa-solid fa-chess" aria-hidden="true"></i>
        Adaptar estrategia
      </button>
    </div>`;
}

// "3 entradas · 2 en campo": how many it brings and sends out at once.
function trainerCompositionCount(
  count,
  onField
) {
  return onField
    ? `${countLabel(count, "entrada", "entradas")} · ${Math.min(onField, count)} en campo`
    : `${countLabel(count, "entrada", "entradas")}`;
}

function renderTrainerCompositionGroup({
  trainerId,
  trainerName,
  rows,
  onField,
  compositionView,
  unassigned = false,
  collapsed = false,
  change
}) {

  const groupBody =
    rows.length
      ? `
        <div
          class="
            poke5e-encounter-planner__encounter-list
            poke5e-encounter-planner__encounter-list--${compositionView}
          "
        >
          ${renderCompactTableHead(compositionView)}
          ${
            rows
              .map(
                row =>
                  renderEncounterCard(
                    row,
                    "trainer",
                    compositionView
                  )
              )
              .join("")
          }
        </div>
      `
      : `
        <div class="poke5e-encounter-planner__trainer-composition-empty">
          Este Entrenador aún no tiene Pokémon.
        </div>
      `;


  return `
    <section
      class="poke5e-encounter-planner__trainer-composition-group${
        unassigned
          ? " is-unassigned"
          : ""
      }${
        collapsed
          ? " is-collapsed"
          : ""
      }"
      data-trainer-group-id="${escapeHtml(
        trainerId
      )}"
    >

      <header class="poke5e-encounter-planner__trainer-composition-header">

        <div>

          <span class="poke5e-encounter-planner__trainer-composition-icon">
            <i
              class="${
                unassigned
                  ? "fa-solid fa-triangle-exclamation"
                  : "fa-solid fa-user"
              }"
              aria-hidden="true"
            ></i>
          </span>


          <div>

            <small>
              ${
                unassigned
                  ? "Asignación pendiente"
                  : "Entrenador"
              }
            </small>

            <strong
              data-role="composition-trainer-name"
              data-trainer-id="${escapeHtml(
                trainerId
              )}"
            >
              ${escapeHtml(trainerName)}
            </strong>

          </div>

        </div>


        <div class="poke5e-encounter-planner__trainer-composition-actions">

          ${renderChangeTag(change)}
          <span class="poke5e-encounter-planner__trainer-composition-count">
            ${trainerCompositionCount(rows.length, unassigned ? null : onField)}
          </span>

          ${
            unassigned
              ? ""
              : `
                <button
                  type="button"
                  class="poke5e-encounter-planner__trainer-collapse"
                  data-action="toggle-trainer-composition"
                  data-trainer-id="${escapeHtml(
                    trainerId
                  )}"
                  aria-expanded="${
                    collapsed
                      ? "false"
                      : "true"
                  }"
                  title="${
                    collapsed
                      ? "Expandir Entrenador"
                      : "Minimizar Entrenador"
                  }"
                  aria-label="${
                    collapsed
                      ? "Expandir Entrenador"
                      : "Minimizar Entrenador"
                  }"
                >
                  <i
                    class="${
                      collapsed
                        ? "fa-solid fa-chevron-right"
                        : "fa-solid fa-chevron-down"
                    }"
                    aria-hidden="true"
                  ></i>
                </button>
              `
          }

        </div>

      </header>


      <div
        class="poke5e-encounter-planner__trainer-composition-body"
        data-role="trainer-composition-body"
        ${collapsed ? "hidden" : ""}
      >
        ${unassigned || !rows.length ? "" : renderTrainerPlan(rows, trainerId)}
        ${groupBody}
      </div>

    </section>
  `;
}

function renderCompositionEmptyState() {
  return `
    <div class="poke5e-encounter-planner__composition-empty">

      <i
        class="poke5e-icon-pokeball"
        aria-hidden="true"
      ></i>

      <strong>
        Aún no hay Pokémon en el encuentro
      </strong>

      <span>
        «Sortear» usa los filtros de la pestaña Sortear. También puedes buscar un Pokémon arriba y añadirlo.
      </span>

      <button type="button" class="poke5e-encounter-planner__random-button" data-action="redraw">
        <i class="fa-solid fa-dice" aria-hidden="true"></i>
        Sortear
      </button>

    </div>
  `;
}

// Grupo: who the difficulty and the XP are measured against, by hand or read from the players' trainers.
function renderPartyPanel(party, trainerBattle) {
  const number = (inputRole, label, value, max, hint) => `
    <label title="${escapeHtml(hint)}">
      ${label}
      <input type="number" data-role="${inputRole}" min="1" max="${max}" step="1" value="${value}">
    </label>`;
  const roster = party.roster ?? [];
  return `
    <section class="poke5e-encounter-planner__panel poke5e-encounter-planner__party">
      <header class="poke5e-encounter-planner__panel-header">
        <i class="fa-solid fa-users" aria-hidden="true"></i>
        <h2>Grupo</h2>
        <small>La dificultad, la XP y el sorteo se miden contra este grupo.</small>
      </header>
      <div class="poke5e-encounter-planner__party-fields">
        ${number("party-size", "Jugadores", party.size, 12, "Uno por jugador.")}
        ${number("party-level", "Nivel del grupo", party.level, 20, "El de su Pokémon más fuerte.")}
        ${trainerBattle ? number("party-team", "Pokémon / jugador", party.team, 6, "Los que lleva cada jugador en su equipo.") : ""}
        ${number("party-participants", "Pokémon que participan", party.participants, 24, "Los que se reparten la XP del encuentro.")}
        <button
          type="button"
          class="poke5e-encounter-planner__difficulty-detect"
          data-action="detect-party"
          title="Lee los entrenadores de los jugadores: uno por jugador, al nivel de su Pokémon más fuerte y con su equipo."
        >
          <i class="fa-solid fa-users" aria-hidden="true"></i>
          Detectar grupo
        </button>
      </div>
      ${roster.length ? `
        <h3>Leído de los entrenadores de los jugadores</h3>
        <ul class="poke5e-encounter-planner__roster">
          ${roster.map(player => `
            <li>
              <strong>${escapeHtml(player.name)}</strong>
              <span>${player.pokemon.map(each => escapeHtml(/\b(lv|nv)\.?\s*\d/i.test(each.name) ? each.name : `${each.name} · Nv. ${each.level}`)).join(", ") || "Sin Pokémon"}</span>
            </li>`).join("")}
        </ul>` : `
        <p class="poke5e-encounter-planner__party-empty">
          No hay entrenadores de jugadores con Pokémon. Ajusta los números a mano, o pulsa «Detectar grupo» cuando los tengan.
        </p>`}
    </section>`;
}

// Eliminar says which saved encounter goes: the one picked in the list, which may not be the one loaded.
export function deleteLabel(encounters, key) {
  const name = (encounters ?? []).find(encounter => String(encounter.key) === String(key ?? ""))?.name;
  return name ? `Eliminar «${name}»` : "Eliminar";
}

// "Nuevo" / "Cambió": what the last draw or difficulty step touched. Text, so it reads without colour.
function renderChangeTag(change) {
  if (!change) {
    return "";
  }
  return `<span class="poke5e-encounter-planner__change-tag">${change === "new" ? "Nuevo" : "Cambió"}</span>`;
}

const ABILITY_SCORE_LABELS = [["str", "FUE"], ["dex", "DES"], ["con", "CON"], ["int", "INT"], ["wis", "SAB"], ["cha", "CAR"]];
const SPEED_LABELS = { walking: "andar", swimming: "nadar", flying: "volar", climbing: "trepar", burrowing: "excavar" };

// The Compacta inspector: the species' base sheet plus the row's Habilidad, Objeto and Moves.
// Read-only: no data-role or data-row-id that the row refreshers could match.
export function renderRowInspector(row) {
  if (!row) {
    return "";
  }
  const species = row.pokemon ?? {};
  const combat = species.combat ?? {};
  const portrait = String(species.media?.portrait ?? "");
  const speeds = (combat.speed ?? [])
    .map(each => `${escapeHtml(SPEED_LABELS[each.type] ?? each.type)} ${formatNumber(each.value)}`)
    .join(" · ");
  return `
    <aside class="poke5e-encounter-planner__inspector" aria-label="Ficha de ${escapeHtml(row.localizedName)}">
      <header class="poke5e-encounter-planner__inspector-head">
        ${portrait.startsWith("assets/") ? `<img src="modules/poke5e-local/${escapeHtml(portrait)}" alt="" loading="lazy" decoding="async">` : ""}
        <div>
          <strong>${escapeHtml(row.localizedName)}</strong>
          <small>${species.dexNumber ? `Nº ${formatNumber(species.dexNumber)} · ` : ""}Nv ${formatNumber(row.level)}</small>
          <div class="poke5e-encounter-planner__encounter-badges">
            ${renderTypeChips(species.types)}
            <span class="poke5e-encounter-planner__sr">${escapeHtml(formatSr(species.sr))}</span>
          </div>
        </div>
        <button type="button" data-action="close-inspector" title="Cerrar la ficha" aria-label="Cerrar la ficha">
          <i class="fa-solid fa-xmark" aria-hidden="true"></i>
        </button>
      </header>
      ${combat.ac || combat.hp ? `
        <dl class="poke5e-encounter-planner__inspector-stats" title="Valores base de la especie; la hoja los ajusta al nivel al crearla.">
          <div><dt>CA</dt><dd>${formatNumber(combat.ac ?? 0)}</dd></div>
          <div><dt>PG base</dt><dd>${formatNumber(combat.hp ?? 0)}</dd></div>
          ${ABILITY_SCORE_LABELS.map(([key, label]) => `<div><dt>${label}</dt><dd>${formatNumber(combat.attributes?.[key] ?? 0)}</dd></div>`).join("")}
        </dl>` : ""}
      ${speeds ? `<p class="poke5e-encounter-planner__inspector-speed">Velocidad: ${speeds} pies</p>` : ""}
      ${renderRowDetails(row, { full: true })}
    </aside>`;
}

// Habilidad, Objeto and Moves of a row: on each Detallada card and in the inspector.
// full (the inspector): the ability's text and one line per Move with what it does.
function renderRowDetails(row, { full = false } = {}) {
  return `
      <div class="poke5e-encounter-planner__encounter-details">

        <div class="poke5e-encounter-planner__encounter-detail">

          <span>
            <i
              class="fa-solid fa-wand-magic-sparkles"
              aria-hidden="true"
            ></i>

            Habilidad
          </span>

          <strong>
            ${
              row.abilityName
                ? escapeHtml(
                    row.abilityName
                  )
                : "Se genera al crear"
            }
          </strong>

          ${
            row.abilityHidden
              ? `
                <small>
                  Habilidad oculta
                </small>
              `
              : ""
          }
          ${full && row.abilityDescription ? `<p class="poke5e-encounter-planner__inspector-text">${escapeHtml(row.abilityDescription)}</p>` : ""}

        </div>


        <div class="poke5e-encounter-planner__encounter-detail">

          <span>
            <i
              class="fa-solid fa-box-archive"
              aria-hidden="true"
            ></i>

            Objeto
          </span>

          <strong>
            ${
              row.itemResolved ===
                true
                ? (
                    escapeHtml(row.itemName) ||
                    "Sin objeto"
                  )
                : "Se genera al crear"
            }
          </strong>

          ${
            row.itemResolved ===
              true &&
            row.itemName &&
            row.itemTypeLabel
              ? `
                <small>
                  ${escapeHtml(
                    row.itemTypeLabel
                  )}
                </small>
              `
              : ""
          }

        </div>


        <div
          class="
            poke5e-encounter-planner__encounter-detail
            poke5e-encounter-planner__encounter-detail--moves
          "
        >

          <span>
            <i
              class="fa-solid fa-bolt"
              aria-hidden="true"
            ></i>

            Moves${row.moveRole ? ` · ${escapeHtml(row.moveRole)}` : ""}
          </span>

          ${
            full && row.moveDetails?.length
              ? `<ul class="poke5e-encounter-planner__inspector-moves">${row.moveDetails.map(move => `
                  <li title="${escapeHtml(move.description)}">
                    <strong>${escapeHtml(move.name)}</strong>
                    <small>${escapeHtml(move.line)}</small>
                  </li>`).join("")}
                </ul>`
              : `<strong>${row.moveNames.length ? escapeHtml(row.moveNames.join(" · ")) : "Se generan al crear"}</strong>`
          }

        </div>

      </div>
  `;
}

function renderEncounterCard(
  row,
  encounterType,
  compositionView = "cards"
) {
  const compact =
    normalizeEncounterCompositionView(
      compositionView
    ) ===
      "compact";


  const minimumLevel =
    getPokemonMinimumLevel(
      row.pokemon
    );


  const lockScope = encounterType === "trainer" ? " de este entrenador" : "";
  const lockTitle =
    row.locked === true
      ? `Desbloquear para el próximo sorteo${lockScope}`
      : `Conservar en el próximo sorteo${lockScope}`;


  return `
    <article
      class="poke5e-encounter-planner__encounter-card${
        row.locked ===
          true
          ? " is-locked"
          : ""
      }${
        compact
          ? " is-compact"
          : ""
      }${row.change ? " is-changed" : ""}${row.inspected ? " is-inspected" : ""}"
      data-encounter-row-id="${escapeHtml(
        row.id
      )}"
      data-trainer-id="${escapeHtml(
        row.trainerId ??
        ""
      )}"
    >

      <header class="poke5e-encounter-planner__encounter-card-header">

        <div class="poke5e-encounter-planner__encounter-identity">

          <div>
            <button
              type="button"
              class="poke5e-encounter-planner__inspect"
              data-action="inspect-row"
              data-row-id="${escapeHtml(row.id)}"
              aria-pressed="${row.inspected ? "true" : "false"}"
              title="Ver la ficha de la especie, la habilidad, el objeto y los Moves"
            ><span class="poke5e-encounter-planner__encounter-ball" aria-hidden="true"><i class="fa-solid fa-circle-dot"></i></span><strong>${escapeHtml(row.localizedName)}</strong></button>
            ${renderChangeTag(row.change)}

            ${row.pokemon.dexNumber ? `<span>Nº ${formatNumber(row.pokemon.dexNumber)}</span>` : ""}


          </div>

        </div>


        <div class="poke5e-encounter-planner__encounter-badges">
          ${renderTypeChips(
            row.pokemon.types
          )}

          <span class="poke5e-encounter-planner__sr">
            ${escapeHtml(
              formatSr(
                row.pokemon.sr
              )
            )}
          </span>

        </div>


        <div class="poke5e-encounter-planner__encounter-actions">

          <button
            type="button"
            class="poke5e-encounter-planner__random-lock${
              row.locked ===
                true
                ? " is-locked"
                : ""
            }"
            data-action="toggle-random-lock"
            data-row-id="${escapeHtml(row.id)}"
            data-trainer-id="${escapeHtml(
              row.trainerId ??
              ""
            )}"
            title="${escapeHtml(lockTitle)}"
            aria-label="${escapeHtml(lockTitle)}"
            aria-pressed="${
              row.locked ===
                true
                ? "true"
                : "false"
            }"
          >

            <i
              class="${
                row.locked ===
                  true
                  ? "fa-solid fa-lock"
                  : "fa-solid fa-lock-open"
              }"
              aria-hidden="true"
            ></i>

          </button>


          <button
            type="button"
            data-action="remove-pokemon"
            data-row-id="${escapeHtml(row.id)}"
            title="Quitar del encuentro"
            aria-label="Quitar del encuentro"
          >

            <i
              class="fa-solid fa-trash"
              aria-hidden="true"
            ></i>

          </button>

        </div>

      </header>


      <div class="poke5e-encounter-planner__encounter-stats">

        <label class="poke5e-encounter-planner__encounter-field">
          <span>Nivel</span>

          <input
            type="number"
            data-role="encounter-level"
            data-row-id="${escapeHtml(row.id)}"
            min="${minimumLevel}"
            max="20"
            step="1"
            value="${row.level}"
          >
        </label>


        <label class="poke5e-encounter-planner__encounter-field">
          <span>Cantidad</span>

          <input
            type="number"
            data-role="encounter-quantity"
            data-row-id="${escapeHtml(row.id)}"
            min="1"
            max="999"
            step="1"
            value="${row.quantity}"
          >
        </label>


        <div class="poke5e-encounter-planner__encounter-metric">
          <span>EXP derrota c/u</span>

          <strong
            class="poke5e-encounter-planner__xp"
            data-role="row-xp-defeated"
          >
            ${formatNumber(row.xp.defeated)}
          </strong>
        </div>


        <div class="poke5e-encounter-planner__encounter-metric poke5e-encounter-planner__capture-only">
          <span>EXP captura c/u</span>

          <strong
            class="poke5e-encounter-planner__xp"
            data-role="row-xp-captured"
          >
            ${formatNumber(
              encounterType ===
                "trainer"
                ? 0
                : row.xp.captured
            )}
          </strong>
        </div>


        <label class="poke5e-encounter-planner__encounter-field poke5e-encounter-planner__after-combat">
          <span>Derrotados</span>

          <input
            type="number"
            data-role="encounter-defeated"
            data-row-id="${escapeHtml(row.id)}"
            min="0"
            max="${row.quantity}"
            step="1"
            value="${row.defeated}"
          >
        </label>


        <label class="poke5e-encounter-planner__encounter-field poke5e-encounter-planner__after-combat poke5e-encounter-planner__capture-only">
          <span>Capturados</span>

          <input
            type="number"
            data-role="encounter-captured"
            data-row-id="${escapeHtml(row.id)}"
            min="0"
            max="${Math.max(
              0,
              row.quantity -
                row.defeated
            )}"
            step="1"
            value="${row.captured}"
            ${
              encounterType ===
                "trainer"
                ? " disabled"
                : ""
            }
          >
        </label>


        <div
          class="
            poke5e-encounter-planner__encounter-metric
            poke5e-encounter-planner__encounter-metric--earned
            poke5e-encounter-planner__after-combat
          "
        >
          <span>EXP obtenida</span>

          <strong
            class="poke5e-encounter-planner__earned"
            data-role="row-earned-xp"
          >
            ${formatNumber(row.earnedXp)}
          </strong>
        </div>

      </div>


      ${renderRowDetails(row)}
    </article>
  `;
}

function renderTypeChips(
  types
) {
  const normalizedTypes =
    (
      Array.isArray(
        types
      )
        ? types
        : []
    )
      .map(
        type =>
          String(
            type ??
            ""
          )
            .trim()
            .toLowerCase()
      )
      .filter(Boolean);


  if (
    !normalizedTypes.length
  ) {
    return `
      <span class="poke5e-encounter-planner__type-chips">
        <span
          class="poke5e-encounter-planner__type-chip"
          data-type="unknown"
        >
          —
        </span>
      </span>
    `;
  }


  return `
    <span class="poke5e-encounter-planner__type-chips">
      ${
        normalizedTypes
          .map(
            type => `
              <span
                class="poke5e-encounter-planner__type-chip"
                data-type="${escapeHtml(type)}"
              >
                ${escapeHtml(pokemonTypeLabel(type, getLanguage()))}
              </span>
            `
          )
          .join("")
      }
    </span>
  `;
}

function formatSr(
  sr
) {
  return (
    `SR ${String(
      sr ??
      "—"
    )}`
  );
}

// "1 entrada" / "3 entradas": the count with the word in the right number.
export function countLabel(count, one, many) {
  return `${formatNumber(count)} ${Number(count) === 1 ? one : many}`;
}

export function formatNumber(
  value
) {
  return new Intl
    .NumberFormat(
      "es-CL"
    )
    .format(
      Number(
        value
      ) ||
      0
    );
}

// The planner window's whole body. `view` carries what only the window can compute (party, boosts, panels).
// The Grupo card: who the encounter is measured against. A trainer battle counts Pokémon per player; a wild one, how many fight.
export function describeParty(party, encounterType) {
  if (!party?.size) {
    return { summary: "—", caption: "Sin grupo: detéctalo en Sortear" };
  }
  return {
    summary: `${formatNumber(party.size)} × Nv ${formatNumber(party.level ?? 0)}`,
    caption: encounterType === "trainer"
      ? `${formatNumber(party.team ?? 0)} Pokémon por jugador`
      : `${formatNumber(party.participants ?? 0)} Pokémon participan`
  };
}

/* ============================================================
 * PLANNER CONTENT SECTIONS
 *
 * Each returns its block of the planner body verbatim; renderPlannerContent
 * stitches them in place, so the markup is unchanged.
 * ============================================================ */

function renderPlannerStudioTabs({ view, activeStudioTab }) {
  return `<span class="poke5e-encounter-planner__menu-label">Encuentro</span>
            <nav
              class="poke5e-encounter-planner__studio-tabs"
              role="tablist"
              aria-label="Secciones del planificador"
              aria-orientation="vertical"
            >

              <button
                type="button"
                class="poke5e-encounter-planner__studio-tab${
                  activeStudioTab ===
                    "composition"
                    ? " is-active"
                    : ""
                }"
                data-action="switch-studio-tab"
                data-tab="composition"
                role="tab"
                aria-selected="${
                  activeStudioTab ===
                    "composition"
                    ? "true"
                    : "false"
                }"
              >
                <i
                  class="fa-solid fa-paw"
                  aria-hidden="true"
                ></i>

                Composición
              </button>


              <button
                type="button"
                class="poke5e-encounter-planner__studio-tab${
                  activeStudioTab ===
                    "generator"
                    ? " is-active"
                    : ""
                }"
                data-action="switch-studio-tab"
                data-tab="generator"
                role="tab"
                aria-selected="${
                  activeStudioTab ===
                    "generator"
                    ? "true"
                    : "false"
                }"
              >
                <i
                  class="fa-solid fa-dice-d20"
                  aria-hidden="true"
                ></i>

                Sortear
              </button>

              <button
                type="button"
                class="poke5e-encounter-planner__studio-tab${activeStudioTab === "group" ? " is-active" : ""}"
                data-action="switch-studio-tab"
                data-tab="group"
                role="tab"
                aria-selected="${activeStudioTab === "group" ? "true" : "false"}"
              >
                <i class="fa-solid fa-users" aria-hidden="true"></i>
                Grupo
                <small class="poke5e-encounter-planner__tab-count" data-role="party-count">${view.party?.size ?? ""}</small>
              </button>


              <button
                type="button"
                class="poke5e-encounter-planner__studio-tab${
                  activeStudioTab ===
                    "options"
                    ? " is-active"
                    : ""
                }"
                data-action="switch-studio-tab"
                data-tab="options"
                role="tab"
                aria-selected="${
                  activeStudioTab ===
                    "options"
                    ? "true"
                    : "false"
                }"
              >
                <i
                  class="fa-solid fa-sliders"
                  aria-hidden="true"
                ></i>

                Opciones
              </button>

            </nav>`;
}

function renderPlannerLibrary({ state, context, view, existingOptions, editingLabel }) {
  return `<span class="poke5e-encounter-planner__menu-label">Biblioteca</span>
          <section class="poke5e-encounter-planner__library">
            <label class="poke5e-encounter-planner__library-search">
              <span class="visually-hidden">Buscar encuentro guardado</span>
              <input
                type="search"
                data-role="encounter-search"
                list="poke5e-encounter-planner-saved"
                placeholder="Buscar…"
              >
              <datalist id="poke5e-encounter-planner-saved">
                ${(context.existingEncounters ?? []).map(encounter => `<option value="${escapeHtml(savedEncounterLabel(encounter))}"></option>`).join("")}
              </datalist>
            </label>
            <div class="poke5e-encounter-planner__saved-grid">

              <div>

                <span class="poke5e-encounter-planner__places-label">Lugares</span>
                ${context.savedEncounterLocations?.length ? `
                  <ul class="poke5e-encounter-planner__places">
                    ${context.savedEncounterLocations.map(location => {
                      const active = location.key === normalizeSavedEncounterLocation(state.selectedEncounterLocation);
                      return `
                        <li>
                          <button
                            type="button"
                            class="poke5e-encounter-planner__place${active ? " is-active" : ""}"
                            data-action="pick-location"
                            data-location="${escapeHtml(location.key)}"
                            aria-pressed="${active ? "true" : "false"}"
                          >
                            <span>${escapeHtml(location.label)}</span>
                            <small>${location.count}</small>
                          </button>
                        </li>`;
                    }).join("")}
                  </ul>` : `
                  <p class="poke5e-encounter-planner__library-empty">Aún no hay encuentros guardados. Al crear uno, aparece aquí bajo su lugar.</p>`}


                <label>
                  Encuentro

                  <select
                    data-role="existing-encounter"
                    ${
                      state.selectedEncounterLocation
                        ? ""
                        : " disabled"
                    }
                  >

                    <option value="">
                      Elegir…
                    </option>

                    ${existingOptions}

                  </select>

                </label>

              </div>


              <button
                type="button"
                data-action="load-encounter"
                ${
                  state.selectedEncounterKey
                    ? ""
                    : " disabled"
                }
              >

                <i
                  class="fa-solid fa-folder-open"
                  aria-hidden="true"
                ></i>

                Cargar

              </button>

              <button
                type="button"
                data-action="new-encounter"
              >

                <i
                  class="fa-solid fa-plus"
                  aria-hidden="true"
                ></i>

                Nuevo

              </button>

              <button
                type="button"
                class="poke5e-encounter-planner__delete-encounter"
                data-action="delete-encounter"
                title="Borra el encuentro elegido en la lista, aunque no sea el que tienes cargado."
                ${
                  state.selectedEncounterKey
                    ? ""
                    : " disabled"
                }
              >

                <i
                  class="fa-solid fa-trash"
                  aria-hidden="true"
                ></i>

                <span data-role="delete-label">${escapeHtml(deleteLabel(context.savedEncountersForLocation, state.selectedEncounterKey))}</span>

              </button>

            </div>

            <small class="poke5e-encounter-planner__editing" data-role="editing-label">${escapeHtml(editingLabel)}</small>

            <div data-role="route-summary">
              ${view.routeSummary}
            </div>
          </section>`;
}

function renderPlannerConsoleHead({ state, context, view, trainerEncounter, generateBlocked, publishHint, actionHint }) {
  const submitLabel = state.encounterKey ? "Guardar cambios" : "Crear encuentro";
  return `<header class="poke5e-encounter-planner__console-head">
            <div class="poke5e-encounter-planner__crumbs">
              <span>Biblioteca</span>
              <span aria-hidden="true">/</span>
              <label class="poke5e-encounter-planner__crumb-field">
                <span class="visually-hidden">Ubicación</span>
                <input
                  type="text"
                  data-role="encounter-location"
                  placeholder="Ej. Ruta 3"
                  value="${escapeHtml(
                    state.location
                  )}"
                >
              </label>
              <span class="poke5e-encounter-planner__crumb-actions">
              <span class="poke5e-encounter-planner__head-summary" aria-hidden="true">
                <span
                  class="poke5e-encounter-planner__status-item poke5e-encounter-planner__status-item--difficulty"
                  data-role="head-difficulty"
                  data-tier="${view.difficulty.tier}"
                >
                  <i class="fa-solid fa-skull" aria-hidden="true"></i>
                  <strong>${view.difficulty.label}</strong>
                </span>
                <span class="poke5e-encounter-planner__head-xp">
                  <i class="fa-solid fa-burst" aria-hidden="true"></i>
                  <strong data-role="head-xp">${formatNumber(context.totals.defeated)}</strong>
                  EXP
                </span>
              </span>
              <label class="poke5e-encounter-planner__type-field">
                <span class="visually-hidden">Tipo</span>
                <select data-role="encounter-type">

                  <option
                    value="wild"
                    ${
                      state.type ===
                        "wild"
                        ? " selected"
                        : ""
                    }
                  >
                    Pokémon salvajes
                  </option>

                  <option
                    value="trainer"
                    ${
                      trainerEncounter
                        ? " selected"
                        : ""
                    }
                  >
                    Entrenador
                  </option>

                </select>
              </label>
                <button
                  type="button"
                  class="poke5e-encounter-planner__optional-toggle${state.optional ? "" : " is-on"}"
                  data-action="toggle-optional"
                  role="switch"
                  aria-checked="${state.optional ? "false" : "true"}"
                  title="Apagado, el encuentro es opcional: no hace falta para avanzar y el resumen de la ruta lo cuenta aparte. En un encuentro guardado, se guarda al momento."
                >
                  <span class="poke5e-encounter-planner__switch" aria-hidden="true"></span>
                  Obligatorio
                </button>
              </span>
            </div>

            <div class="poke5e-encounter-planner__title-row">
              <label class="poke5e-encounter-planner__title-field">
                <span class="visually-hidden">Nombre del encuentro</span>
                <input
                  type="text"
                  data-role="encounter-name"
                  placeholder="Ej. Emboscada al atardecer"
                  value="${escapeHtml(
                    state.name
                  )}"
                >
              </label>


              <span class="poke5e-encounter-planner__head-actions">
                  <span class="poke5e-encounter-planner__unsaved" data-role="unsaved"${view.dirty ? "" : " hidden"}>Sin guardar</span>
                  ${state.stepHistory?.length || (view.redoLabel !== null && view.redoLabel !== undefined) ? `
                    <button
                      type="button"
                      class="poke5e-encounter-planner__composition-view-button poke5e-encounter-planner__history-button"
                      data-action="undo-step"
                      ${state.stepHistory?.length ? "" : " disabled"}
                      title="${escapeHtml(`Deshace ${view.undoLabel ? `«${view.undoLabel}»` : "el último cambio"}.`)}"
                    >
                      <i class="fa-solid fa-rotate-left" aria-hidden="true"></i>
                      <span>Deshacer${view.undoLabel ? `: ${escapeHtml(view.undoLabel)}` : ""}</span>
                    </button>
                    <button
                      type="button"
                      class="poke5e-encounter-planner__composition-view-button poke5e-encounter-planner__history-button"
                      data-action="redo-step"
                      ${view.redoLabel === null || view.redoLabel === undefined ? " disabled" : ""}
                      title="${escapeHtml(view.redoLabel ? `Vuelve a aplicar «${view.redoLabel}».` : "Vuelve a aplicar lo deshecho.")}"
                    >
                      <i class="fa-solid fa-rotate-right" aria-hidden="true"></i>
                      <span>Rehacer</span>
                    </button>` : ""}
            <button
              type="button"
              class="poke5e-encounter-planner__after-combat"
              data-action="publish-reward"
              title="${view.rewardPublishedAt
                ? `Ya publicada a las ${escapeHtml(view.rewardPublishedAt)}; otra paga el combate dos veces.`
                : "Publica en el chat la XP de los Pokémon derrotados y capturados; antes eliges qué Pokémon de los jugadores participaron."}"
              ${hasCombatResults(context.rows) ? "" : " disabled"}
            >
              <i
                class="fa-solid ${view.rewardPublishedAt ? "fa-check" : "fa-star"}"
                aria-hidden="true"
              ></i>
              ${view.rewardPublishedAt ? `Publicada · ${escapeHtml(view.rewardPublishedAt)}` : "Publicar recompensa"}
            </button>
            <button
              type="button"
              data-action="generate"
              ${
                state.busy ||
                generateBlocked
                  ? " disabled"
                  : ""
              }
            >

              <i
                class="fa-solid fa-wand-magic-sparkles"
                aria-hidden="true"
              ></i>

              ${
                state.busy ? "Guardando…" : submitLabel
              }

            </button>
              </span>
              ${publishHint ? `<small class="poke5e-encounter-planner__action-hint" data-role="publish-hint"${hasCombatResults(context.rows) ? " hidden" : ""}>Marca derrotados o capturados para publicar la recompensa.</small>` : ""}
              ${actionHint ? `<small class="poke5e-encounter-planner__action-hint">${escapeHtml(actionHint)}</small>` : ""}
            </div>
          </header>`;
}

function renderPlannerCards({ state, context, view, compositionSummary }) {
  return `<div class="poke5e-encounter-planner__cards">
            <div class="poke5e-encounter-planner__card">
              <span class="poke5e-encounter-planner__card-label">Grupo</span>
              <strong data-role="party-summary">${escapeHtml(describeParty(view.party, state.type).summary)}</strong>
              <small data-role="party-caption">${escapeHtml(describeParty(view.party, state.type).caption)}</small>
            </div>

            <div class="poke5e-encounter-planner__card poke5e-encounter-planner__card--difficulty">
              <span class="poke5e-encounter-planner__card-label">Dificultad</span>
              <div
                class="
                  poke5e-encounter-planner__status-item
                  poke5e-encounter-planner__status-item--difficulty
                "
                data-role="difficulty-status"
                data-tier="${view.difficulty.tier}"
                title="${view.difficulty.title}"
              >

                <i
                  class="fa-solid fa-skull"
                  aria-hidden="true"
                ></i>

                <span>
                  Dificultad
                </span>

                <strong data-total="difficulty">
                  ${view.difficulty.label}
                </strong>

              </div>
              ${view.drawWarning ? `<p class="poke5e-encounter-planner__draw-warning" data-role="draw-warning"><i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i> ${escapeHtml(view.drawWarning)}</p>` : ""}
              ${view.stepPanel ?? ""}
            </div>

            <div class="poke5e-encounter-planner__card poke5e-encounter-planner__card--xp">
              <span class="poke5e-encounter-planner__card-label">Experiencia</span>
              <div
                class="
                  poke5e-encounter-planner__status-item
                  poke5e-encounter-planner__status-item--defeat
                "
              >

                <i
                  class="fa-solid fa-burst"
                  aria-hidden="true"
                ></i>

                <span>
                  EXP derrota
                </span>

                <strong data-total="defeated">
                  ${formatNumber(context.totals.defeated)}
                </strong>

              </div>
              <div
                class="
                  poke5e-encounter-planner__status-item
                  poke5e-encounter-planner__status-item--capture
                  poke5e-encounter-planner__capture-only
                "
              >

                <i
                  class="fa-solid fa-circle-dot"
                  aria-hidden="true"
                ></i>

                <span>
                  EXP captura
                </span>

                <strong data-total="captured">
                  ${formatNumber(context.totals.captured)}
                </strong>

              </div>
              <div
                class="
                  poke5e-encounter-planner__status-item
                  poke5e-encounter-planner__status-item--earned
                  poke5e-encounter-planner__after-combat
                "
              >

                <i
                  class="fa-solid fa-star"
                  aria-hidden="true"
                ></i>

                <span>
                  EXP obtenida
                </span>

                <strong data-total="earned">
                  ${formatNumber(context.totals.earned)}
                </strong>

              </div>
              <div
                class="
                  poke5e-encounter-planner__status-item
                  poke5e-encounter-planner__status-item--progress
                  ${view.progress.warning ? "is-warning" : ""}
                "
                data-role="progress-status"
                title="${escapeHtml(view.progress.title)}"
              >

                <i
                  class="fa-solid fa-arrow-trend-up"
                  aria-hidden="true"
                ></i>

                <span>
                  Avance
                </span>

                <strong data-total="progress">
                  ${view.progress.label}
                </strong>

              </div>
            </div>

            <div class="poke5e-encounter-planner__card">
              <span class="poke5e-encounter-planner__card-label" title="Lo que se coloca en la escena al crear el encuentro.">Al crear</span>
              <div
                class="
                  poke5e-encounter-planner__status-item
                  poke5e-encounter-planner__status-item--tokens
                "
              >

                <i
                  class="fa-solid fa-cubes"
                  aria-hidden="true"
                ></i>

                <span>
                  Tokens
                </span>

                <strong data-total="tokens">
                  ${formatNumber(context.totals.tokens)}
                </strong>

              </div>
                  <span
                    class="poke5e-encounter-planner__composition-count"
                    data-role="composition-summary"
                  >
                    ${escapeHtml(compositionSummary)}
                  </span>
            </div>
          </div>`;
}

function renderGeneratorPanel({ state, context, view, trainerEncounter, activeStudioTab }) {
  return `<section
            class="poke5e-encounter-planner__studio-panel"
            data-studio-tab="generator"
            role="tabpanel"
            ${activeStudioTab === "generator" ? "" : "hidden"}
          >
            ${renderRandomEncounterControls({
              regions:
                context.wildRandomRegions,

              biomes:
                context.randomBiomes,

              region:
                state
                  .randomRegion,

              biome:
                state
                  .randomBiome,

              minLevel:
                state
                  .randomMinLevel,

              maxLevel:
                state
                  .randomMaxLevel,

              size:
                state
                  .randomSize,

              srValues:
                context.randomSrValues,

              minSr:
                state
                  .randomMinSr,

              maxSr:
                state
                  .randomMaxSr,

              difficulty:
                state
                  .randomDifficulty,

              party:
                view.party,

              candidateCount:
                context.randomCandidateCount,

              lockedCount:
                context.randomLockedCount,

              visible:
                !trainerEncounter
            })}

            ${renderTrainerRandomControls({
              currentTrainers:
                state.trainers?.length ?? 0,

              regions:
                context.randomRegions,

              region:
                state
                  .trainerRandomRegion,

              trainerCount:
                state
                  .trainerRandomCount,

              onField:
                state
                  .trainerRandomOnField,

              bossWinChance:
                state
                  .bossWinChance,

              pokemonCount:
                state
                  .trainerRandomPokemonCount,

              candidateCount:
                context.trainerRandomCandidateCount,

              visible:
                trainerEncounter,

              archetypeGroups:
                context.trainerArchetypeGroups,

              archetype:
                context.selectedTrainerArchetype,

              archetypeId:
                state
                  .trainerRandomArchetype,

              mixedArchetypeIds:
                context.trainerRandomMixedArchetypes,

              language:
                context.language,
              rank:
                state
                  .trainerRandomRank,
              party:
                view.party,
              boosts:
                view.boosts,
              weakTo:
                state
                  .partyWeakTo ??
                []
            })}

            ${renderTrainerControls({
              trainers:
                state.trainers,

              selectedTrainerId:
                state
                  .selectedTrainerId,

              rows:
                state.rows,

              archetypes:
                context.trainerArchetypes,

              candidateCount:
                context.trainerRandomCandidateCount,

              language:
                context.language,

              visible:
                trainerEncounter
            })}

          </section>`;
}

function renderCompositionPanel({ state, context, trainerEncounter, activeStudioTab, compositionView, searchResultsMarkup, encounterCompositionMarkup }) {
  return `<section
            class="
              poke5e-encounter-planner__studio-panel
              poke5e-encounter-planner__composition
            "
            data-studio-tab="composition"
            role="tabpanel"
            ${activeStudioTab === "composition" ? "" : "hidden"}
          >

            <section class="poke5e-encounter-planner__composition-shell">

              <header class="poke5e-encounter-planner__composition-header">

                <h2>
                  Pokémon del encuentro
                </h2>


                <div class="poke5e-encounter-planner__composition-tools">
                  ${state.combatPhase === "after" || !context.rows.length ? "" : `
                    <button
                      type="button"
                      class="poke5e-encounter-planner__random-button"
                      data-action="redraw"
                      title="Sortea de nuevo con los filtros de la pestaña Sortear; los Pokémon bloqueados se quedan. Se puede deshacer."
                    >
                      <i class="fa-solid fa-dice" aria-hidden="true"></i>
                      Sortear otra vez
                    </button>`}
                  <div
                    class="poke5e-encounter-planner__composition-view-switch"
                    role="group"
                    aria-label="Vista de composición"
                  >

                    <button
                      type="button"
                      class="poke5e-encounter-planner__composition-view-button${
                        compositionView ===
                          "cards"
                          ? " is-active"
                          : ""
                      }"
                      data-action="switch-composition-view"
                      data-role="composition-view-cards"
                      data-view="cards"
                      aria-pressed="${
                        compositionView ===
                          "cards"
                          ? "true"
                          : "false"
                      }"
                      title="Vista detallada"
                    >
                      <i
                        class="fa-solid fa-table-cells-large"
                        aria-hidden="true"
                      ></i>

                      Detallada
                    </button>


                    <button
                      type="button"
                      class="poke5e-encounter-planner__composition-view-button${
                        compositionView ===
                          "compact"
                          ? " is-active"
                          : ""
                      }"
                      data-action="switch-composition-view"
                      data-role="composition-view-compact"
                      data-view="compact"
                      aria-pressed="${
                        compositionView ===
                          "compact"
                          ? "true"
                          : "false"
                      }"
                      title="Vista compacta"
                    >
                      <i
                        class="fa-solid fa-bars"
                        aria-hidden="true"
                      ></i>

                      Compacta
                    </button>

                  </div>

                  <div
                    class="poke5e-encounter-planner__composition-view-switch"
                    role="group"
                    aria-label="Momento del encuentro"
                  >
                    ${[["prepare", "Preparar", "fa-pen-ruler", "Nivel y cantidad, antes de jugarlo."], ["after", "Tras el combate", "fa-flag-checkered", "Derrotados, capturados, XP obtenida y la recompensa."]].map(([phase, label, icon, title]) => {
                      const active = (state.combatPhase === "after" ? "after" : "prepare") === phase;
                      return `
                        <button
                          type="button"
                          class="poke5e-encounter-planner__composition-view-button${active ? " is-active" : ""}"
                          data-action="switch-combat-phase"
                          data-phase="${phase}"
                          aria-pressed="${active ? "true" : "false"}"
                          title="${title}"
                        >
                          <i class="fa-solid ${icon}" aria-hidden="true"></i>
                          ${label}
                        </button>
                      `;
                    }).join("")}
                  </div>

                </div>

              </header>


              <div class="poke5e-encounter-planner__composition-search">

                <div class="poke5e-encounter-planner__search">

                  <i
                    class="fa-solid fa-magnifying-glass"
                    aria-hidden="true"
                  ></i>

                  <input
                    type="search"
                    data-role="pokemon-search"
                    placeholder="Buscar Pokémon para agregar por nombre, ID o Pokédex"
                    value="${escapeHtml(
                      state.search
                    )}"
                  >

                  <span class="poke5e-encounter-planner__search-limit">
                    Máx. ${SEARCH_LIMIT}
                  </span>

                </div>


                <div
                  class="poke5e-encounter-planner__search-results"
                  data-role="pokemon-search-results"
                  ${
                    state.search.trim()
                      ? ""
                      : "hidden"
                  }
                >
                  ${searchResultsMarkup}
                </div>

              </div>
              ${trainerEncounter ? renderStrategyDetails(state.strategy) : ""}

              ${encounterCompositionMarkup}
            </section>

          </section>`;
}

function renderRerollOptions({ state }) {
  return `<fieldset
                  class="
                    poke5e-encounter-planner__option-group
                    poke5e-encounter-planner__option-group--reroll
                  "
                >

                  <legend>
                    <i
                      class="fa-solid fa-dice"
                      aria-hidden="true"
                    ></i>

                    Regeneración
                  </legend>


                  <div class="poke5e-encounter-planner__toggle-list">

                    <label class="poke5e-encounter-planner__toggle">

                      <input
                        type="checkbox"
                        data-role="reroll-moves"
                        ${
                          state.rerollMoves
                            ? " checked"
                            : ""
                        }
                      >

                      <span>
                        <strong>Moves</strong>
                        <small>Elegir los Moves de nuevo.</small>
                      </span>

                    </label>


                    <label class="poke5e-encounter-planner__toggle">

                      <input
                        type="checkbox"
                        data-role="reroll-abilities"
                        ${
                          state.rerollAbilities
                            ? " checked"
                            : ""
                        }
                      >

                      <span>
                        <strong>Habilidades</strong>
                        <small>Volver a elegir la habilidad activa.</small>
                      </span>

                    </label>


                    <label class="poke5e-encounter-planner__toggle">

                      <input
                        type="checkbox"
                        data-role="reroll-items"
                        ${
                          state.rerollItems
                            ? " checked"
                            : ""
                        }
                      >

                      <span>
                        <strong>Objetos</strong>
                        <small>Volver a sortear el objeto transportado.</small>
                      </span>

                    </label>

                  </div>

                </fieldset>`;
}


function renderItemOptions({ itemPolicy }) {
  return `<fieldset
                  class="
                    poke5e-encounter-planner__option-group
                    poke5e-encounter-planner__option-group--items
                  "
                >

                  <legend>
                    <i
                      class="fa-solid fa-box-archive"
                      aria-hidden="true"
                    ></i>

                    Objetos
                  </legend>


                  <div class="poke5e-encounter-planner__option-group-header">

                    <label class="poke5e-encounter-planner__toggle">

                      <input
                        type="checkbox"
                        data-role="allow-encounter-items"
                        ${
                          itemPolicy.enabled
                            ? " checked"
                            : ""
                        }
                      >

                      <span>
                        <strong>Permitir objetos</strong>
                        <small>Máximo un objeto por Actor Pokémon.</small>
                      </span>

                    </label>


                    <label class="poke5e-encounter-planner__compact-field">

                      <span>Probabilidad</span>

                      <span class="poke5e-encounter-planner__input-suffix">

                        <input
                          type="number"
                          data-role="encounter-item-chance"
                          min="0"
                          max="100"
                          step="1"
                          value="${itemPolicy.chancePercent}"
                          ${
                            itemPolicy.enabled
                              ? ""
                              : " disabled"
                          }
                        >

                        <span>%</span>

                      </span>

                    </label>

                  </div>


                  <p class="poke5e-encounter-planner__weight-hint">Peso de cada categoría, relativo a las demás: con 2 y 1 salen el doble de bayas que de medicinas.</p>

                  <div class="poke5e-encounter-planner__weight-grid">

                    <label class="poke5e-encounter-planner__weight-field">
                      <span>Bayas</span>

                      <input
                        type="number"
                        data-role="encounter-item-weight-berry"
                        min="0"
                        max="100"
                        step="1"
                        value="${itemPolicy.categoryWeights.berry}"
                        ${
                          itemPolicy.enabled
                            ? ""
                            : " disabled"
                        }
                      >
                    </label>


                    <label class="poke5e-encounter-planner__weight-field">
                      <span>Medicina</span>

                      <input
                        type="number"
                        data-role="encounter-item-weight-medicine"
                        min="0"
                        max="100"
                        step="1"
                        value="${itemPolicy.categoryWeights.medicine}"
                        ${
                          itemPolicy.enabled
                            ? ""
                            : " disabled"
                        }
                      >
                    </label>


                    <label class="poke5e-encounter-planner__weight-field">
                      <span>Poké Ball</span>

                      <input
                        type="number"
                        data-role="encounter-item-weight-pokeball"
                        min="0"
                        max="100"
                        step="1"
                        value="${itemPolicy.categoryWeights.pokeball}"
                        ${
                          itemPolicy.enabled
                            ? ""
                            : " disabled"
                        }
                      >
                    </label>


                    <label class="poke5e-encounter-planner__weight-field">
                      <span>Objeto equipado</span>

                      <input
                        type="number"
                        data-role="encounter-item-weight-held-item"
                        min="0"
                        max="100"
                        step="1"
                        value="${itemPolicy.categoryWeights["held-item"]}"
                        ${
                          itemPolicy.enabled
                            ? ""
                            : " disabled"
                        }
                      >
                    </label>

                  </div>

                </fieldset>`;
}


function renderAbilityOptions({ state }) {
  return `<fieldset
                  class="
                    poke5e-encounter-planner__option-group
                    poke5e-encounter-planner__option-group--abilities
                  "
                >

                  <legend>
                    <i
                      class="fa-solid fa-wand-magic-sparkles"
                      aria-hidden="true"
                    ></i>

                    Habilidades
                  </legend>


                  <div class="poke5e-encounter-planner__ability-options">

                    <label class="poke5e-encounter-planner__toggle">

                      <input
                        type="checkbox"
                        data-role="allow-hidden-abilities"
                        ${
                          state.allowHiddenAbilities
                            ? " checked"
                            : ""
                        }
                      >

                      <span>
                        <strong>Permitir ocultas</strong>
                        <small>Incluye habilidades ocultas en el sorteo.</small>
                      </span>

                    </label>


                    <label class="poke5e-encounter-planner__compact-field">

                      <span>Probabilidad oculta</span>

                      <span class="poke5e-encounter-planner__input-suffix">

                        <input
                          type="number"
                          data-role="hidden-ability-chance"
                          min="0"
                          max="100"
                          step="1"
                          value="${state.hiddenAbilityChancePercent}"
                          ${
                            state.allowHiddenAbilities
                              ? ""
                              : " disabled"
                          }
                        >

                        <span>%</span>

                      </span>

                    </label>

                  </div>

                </fieldset>`;
}


function renderOptionsPanel({ state, itemPolicy, activeStudioTab }) {
  return `<section
            class="poke5e-encounter-planner__studio-panel"
            data-studio-tab="options"
            role="tabpanel"
            ${activeStudioTab === "options" ? "" : "hidden"}
          >

            <section class="poke5e-encounter-planner__options">

              <div class="poke5e-encounter-planner__options-intro">

                <span class="poke5e-encounter-planner__options-icon">
                  <i
                    class="fa-solid fa-sliders"
                    aria-hidden="true"
                  ></i>
                </span>

                <div>
                  <strong>
                    Opciones de generación
                  </strong>

                  <span class="hint">
                    Configura qué puede regenerarse y las probabilidades
                    especiales antes de crear o actualizar el encuentro.
                  </span>
                </div>

              </div>


              <div class="poke5e-encounter-planner__options-grid">

                ${renderRerollOptions({ state })}


                ${renderItemOptions({ itemPolicy })}


                ${renderAbilityOptions({ state })}

              </div>

            </section>
          </section>`;
}

export function renderPlannerContent(
  state,
  context,
  view
) {
    const trainerEncounter =
      state.type === "trainer";

    // Rows whose trainer is gone: creating the encounter would leave them without a team.
    const trainerIds =
      new Set((state.trainers ?? []).map(trainer => String(trainer.id)));

    const unassignedCount =
      trainerEncounter
        ? context.rows.filter(row => !trainerIds.has(String(row.trainerId ?? ""))).length
        : 0;

    const { itemPolicy } = view;

    // Why «Crear encuentro» / «Guardar cambios» (or, after the combat, «Publicar recompensa») is off, in words.
    let generateBlocked = "";
    if (!context.rows.length) {
      generateBlocked = "Añade Pokémon para crear el encuentro.";
    } else if (unassignedCount) {
      generateBlocked = `Asigna un entrenador ${unassignedCount === 1 ? "al Pokémon pendiente" : `a los ${unassignedCount} Pokémon pendientes`} antes de crear el encuentro.`;
    } else if (state.encounterKey && !view.dirty) {
      generateBlocked = "Sin cambios que guardar.";
    }
    // After the combat the hint is kept, hidden, so marking a result by hand (no render) can switch it off and on.
    const publishHint = state.combatPhase === "after" && context.rows.length > 0;
    const actionHint = publishHint && !hasCombatResults(context.rows) ? "" : generateBlocked;

    const activeStudioTab =
      state.activeTab;

    const compositionView =
      state.compositionView;

    const searchResultsMarkup =
      renderSearchResultsMarkup({
        search:
          state.search,

        searchResults:
          context.searchResults,

        language:
          context.language
      });

    const existingOptions =
      renderSavedEncounterOptions(
        context.savedEncountersForLocation,
        state
          .selectedEncounterKey
      );

    const editingLabel =
      state.encounterKey

        ? (
            `Abierto: ` +
            `${state.location} — ` +
            `${state.name}`
          )

        : "Abierto: un encuentro nuevo";

    const compositionSummary =
      buildCompositionSummary({
        encounterType:
          state.type,

        rowCount:
          context.rows.length,

        trainerCount:
          state
            .trainers
            .length,

        tokens:
          context.totals.tokens
      });

    const encounterCompositionMarkup =
      renderEncounterComposition({
        rows:
          context.rows.map(row => ({
            ...row,
            change: view.changes?.rows[row.id],
            inspected: row.id === view.inspectedRow?.id
          })),

        encounterType:
          state.type,

        trainers:
          state.trainers.map(trainer => ({ ...trainer, change: view.changes?.trainers[trainer.id] })),

        changedBoosts:
          view.changes?.boosts ?? [],

        compositionView,

        collapsedTrainerIds:
          state
            .collapsedTrainerIds,

        boosts:
          view.boosts
      });

    return `
      <section
        class="poke5e-encounter-planner__content"
        data-encounter-type="${escapeHtml(
          state.type
        )}"
        data-phase="${state.combatPhase === "after" ? "after" : "prepare"}"
      >

        <aside class="poke5e-encounter-planner__sidebar">
          <div class="poke5e-encounter-planner__brand">
            <span class="poke5e-encounter-planner__leds" aria-hidden="true"><i></i><i></i><i></i></span>
            <span>Planificador</span>
          </div>

          ${renderPlannerStudioTabs({ view, activeStudioTab })}

          ${renderPlannerLibrary({ state, context, view, existingOptions, editingLabel })}
        </aside>

        <main class="poke5e-encounter-planner__workspace">
          ${renderPlannerConsoleHead({ state, context, view, trainerEncounter, generateBlocked, publishHint, actionHint })}

          ${renderPlannerCards({ state, context, view, compositionSummary })}

          ${renderGeneratorPanel({ state, context, view, trainerEncounter, activeStudioTab })}

          ${renderCompositionPanel({ state, context, trainerEncounter, activeStudioTab, compositionView, searchResultsMarkup, encounterCompositionMarkup })}

          <section
            class="poke5e-encounter-planner__studio-panel"
            data-studio-tab="group"
            role="tabpanel"
            ${activeStudioTab === "group" ? "" : "hidden"}
          >
            ${view.party ? renderPartyPanel(view.party, state.type === "trainer") : ""}
          </section>

          ${renderOptionsPanel({ state, itemPolicy, activeStudioTab })}

        </main>

        ${activeStudioTab === "composition" ? renderRowInspector(view.inspectedRow) : ""}

      </section>
    `;
}
