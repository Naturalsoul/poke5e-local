import { escapeHtml } from "../core/html.mjs";
import { renderFakemonMediaEditor } from "./fakemon-media-editor.mjs";
import { renderFakemonEditorIdentity } from "./fakemon-identity-ui.mjs";
import { renderFakemonProficiencies, renderFakemonSenseRow, renderFakemonSpeedRow, renderFakemonStatsDatalists } from "./fakemon-stats-editor.mjs";
import { renderFakemonAbilityEditor } from "./fakemon-moves-abilities-ui.mjs";
import { renderFakemonEggMoveEditor, renderFakemonLevelMoveEditor, renderFakemonTmEditor } from "./fakemon-move-editor-ui.mjs";
import { POKEMON_TYPE_IDS } from "../pokemon/types.mjs";
import { ABILITY_IDS, SIZE_OPTIONS, STUDIO_TABS, pokemonTypeLabel, renderCatalogDatalists, renderStudioTabs, renderValidation } from "./fakemon-studio-markup.mjs";

export function renderEditor({
  draft,
  options,
  originalId,
  validation,
  dirty,
  activeTab,
  language,
  moves,
  abilities,
  evolutionMarkup,
  busy
}) {

  const levelMoves =
    draft.levelMoves ??
    draft.learnset
      ?.level
      ?.flatMap(
        group =>
          (
            group.moveIds ??
            []
          ).map(
            moveId => ({
              level:
                group.level,

              moveId
            })
          )
      ) ??
    [];

  const selectedTab =
    STUDIO_TABS.has(
      activeTab
    )
      ? activeTab
      : "general";


  return `
    ${renderCatalogDatalists(
      moves,
      abilities,
      language
    )}

    ${renderFakemonStatsDatalists(
      language
    )}

    <form
      class="fakemon-studio__editor"
      onsubmit="return false;"
    >

      <header class="fakemon-studio__editor-header">

        ${renderFakemonEditorIdentity({
          draft,
          originalId,
          language
        })}


        <div class="fakemon-studio__editor-actions">
          <span
            class="fakemon-studio__dirty-indicator"
            data-role="species-dirty-indicator"
            data-dirty="${dirty ? "true" : "false"}"
          >
            <i class="fa-solid fa-circle"></i>
            Cambios sin guardar
          </span>
          <button
            type="button"
            data-action="cancel-edit"
            ${busy ? "disabled" : ""}
          >
            Cancelar
          </button>


          ${
            originalId
              ? `
                <button
                  type="button"
                  data-action="import-species"
                  ${
                    busy ||
                    options.enabled ===
                      false
                      ? "disabled"
                      : ""
                  }
                >
                  <i class="fa-solid fa-file-import"></i>
                  Importar
                </button>
              `
              : ""
          }


          <button
            type="button"
            data-action="validate-species"
            ${busy ? "disabled" : ""}
          >
            <i class="fa-solid fa-check"></i>
            Validar
          </button>


          <button
            type="button"
            class="primary"
            data-action="save-species"
            ${busy ? "disabled" : ""}
          >
            <i class="fa-solid fa-floppy-disk"></i>
            ${busy ? "Guardando…" : "Guardar"}
          </button>

        </div>

      </header>

      ${renderStudioTabs(
        selectedTab
      )}

      ${renderValidation(
        validation
      )}


      <section
        class="fakemon-studio__panel"
        data-studio-tab="general"
        ${selectedTab === "general" ? "" : "hidden"}
      >

        <header>
          <i class="fa-solid fa-id-card"></i>
          <h3>General</h3>
        </header>


        <div class="fakemon-studio__grid fakemon-studio__grid--4">

          ${renderField({
            label:
              "Nombre",

            role:
              "species-name",

            value:
              draft.name
          })}


          ${renderField({
            label:
              "ID canónico",

            role:
              "species-id",

            value:
              draft.id,

            readonly:
              Boolean(
                originalId
              ),

            hint:
              originalId
                ? "Bloqueado para preservar referencias."
                : "Inglés, minúsculas y guiones."
          })}


          ${renderNumberField({
            label:
              "Pokédex #",

            role:
              "dex-number",

            value:
              draft.dexNumber ??
              0,

            min:
              0
          })}


          ${renderNumberField({
            label:
              "SR",

            role:
              "sr",

            value:
              draft.sr ??
              0,

            min:
              0,

            step:
              "any"
          })}


          ${renderTypeSelect({
            label:
              "Tipo primario",

            role:
              "primary-type",

            value:
              draft.primaryType ??
              draft.types?.[0] ??
              "normal",

            language
          })}


          ${renderSecondaryTypeSelect({
            role:
              "secondary-type",

            value:
              draft.types?.[1] ??
              "",

            language
          })}


          ${renderSelectField({
            label:
              "Tamaño",

            role:
              "size",

            value:
              draft.size ??
              "medium",

            options:
              SIZE_OPTIONS.map(
                size => ({
                  value:
                    size,

                  label:
                    size
                })
              )
          })}


          ${renderNumberField({
            label:
              "Nivel mínimo",

            role:
              "minimum-level",

            value:
              draft.minimumLevel ??
              1,

            min:
              1,

            max:
              20
          })}

        </div>


        <div class="fakemon-studio__grid fakemon-studio__grid--2">

          ${renderTextarea({
            label:
              "Descripción ES",

            role:
              "description-es",

            value:
              draft.description?.es ??
              ""
          })}


          ${renderTextarea({
            label:
              "Description EN",

            role:
              "description-en",

            value:
              draft.description?.en ??
              ""
          })}

        </div>

        <div class="fakemon-studio__section-label">

          <i class="fa-solid fa-dna"></i>

          <span>
            Biology
          </span>

        </div>


        <div class="fakemon-studio__grid fakemon-studio__grid--2">

          ${renderField({
            label:
              "Egg Groups",

            role:
              "egg-groups",

            value:
              (
                draft.biology
                  ?.eggGroups ??
                []
              ).join(
                ", "
              ),

            hint:
              "Grupos separados por coma."
          })}


          ${renderField({
            label:
              "Gender Ratio",

            role:
              "gender-ratio",

            value:
              draft.biology
                ?.genderRatio ??
              "1:1",

            hint:
              "Formato Poke5e, por ejemplo 1:1 o 1:7."
          })}

        </div>

      </section>


      <section
        class="fakemon-studio__panel fakemon-studio__panel--stats"
        data-studio-tab="stats"
        ${selectedTab === "stats" ? "" : "hidden"}
      >

        <header>

          <i class="fa-solid fa-chart-simple"></i>

          <h3>
            Stats & Combat
          </h3>

          <small>
            Perfil base de especie
          </small>

        </header>


        <div class="fakemon-studio__stats-overview">

          <label class="fakemon-studio__metric-card">

            <span class="fakemon-studio__metric-icon">
              <i class="fa-solid fa-shield-halved"></i>
            </span>


            <span class="fakemon-studio__metric-copy">

              <small>
                Armor Class
              </small>

              <strong>
                AC
              </strong>

            </span>


            <input
              type="number"
              data-role="ac"
              min="1"
              step="1"
              value="${escapeHtml(
                draft.combat?.ac ??
                10
              )}"
            >

          </label>


          <label class="fakemon-studio__metric-card">

            <span class="fakemon-studio__metric-icon">
              <i class="fa-solid fa-heart"></i>
            </span>


            <span class="fakemon-studio__metric-copy">

              <small>
                Base Hit Points
              </small>

              <strong>
                HP
              </strong>

            </span>


            <input
              type="number"
              data-role="hp"
              min="1"
              step="1"
              value="${escapeHtml(
                draft.combat?.hp ??
                10
              )}"
            >

          </label>


          <label class="fakemon-studio__metric-card">

            <span class="fakemon-studio__metric-icon">
              <i class="fa-solid fa-dice-d20"></i>
            </span>


            <span class="fakemon-studio__metric-copy">

              <small>
                Hit Die
              </small>

              <strong>
                HD
              </strong>

            </span>


            <select data-role="hit-die">

              ${
                [
                  "d4",
                  "d6",
                  "d8",
                  "d10",
                  "d12",
                  "d20"
                ]
                  .map(
                    die => `
                      <option
                        value="${die}"
                        ${
                          die ===
                            (
                              draft.combat
                                ?.hitDie ??
                              "d6"
                            )
                            ? "selected"
                            : ""
                        }
                      >
                        ${die}
                      </option>
                    `
                  )
                  .join(
                    ""
                  )
              }

            </select>

          </label>

        </div>


        <div class="fakemon-studio__stats-block">

          <div class="fakemon-studio__stats-block-header">

            <div>

              <i class="fa-solid fa-chart-column"></i>

              <strong>
                Base Attributes
              </strong>

            </div>


            <small>
              Estadísticas base Poke5e
            </small>

          </div>


          <div class="fakemon-studio__stat-grid">

            ${
              ABILITY_IDS
                .map(
                  abilityId =>
                    renderAbilityStatCard(
                      abilityId,
                      draft.combat
                        ?.attributes
                        ?.[abilityId] ??
                      10
                    )
                )
                .join(
                  ""
                )
            }

          </div>

        </div>


        <div class="fakemon-studio__stats-block">

          <div class="fakemon-studio__stats-block-header">

            <div>

              <i class="fa-solid fa-graduation-cap"></i>

              <strong>
                Proficiencies
              </strong>

            </div>

          </div>

          ${renderFakemonProficiencies({
            skills:
              draft.combat
                ?.skills ??
              [],

            savingThrows:
              draft.combat
                ?.savingThrows ??
              [],

            language
          })}

        </div>


        <div class="fakemon-studio__stats-detail-grid">

          <div class="fakemon-studio__stats-block">

            <div class="fakemon-studio__stats-block-header">

              <div>

                <i class="fa-solid fa-person-running"></i>

                <strong>
                  Movement
                </strong>

              </div>

            </div>


            ${renderCollectionSection({
              title:
                "Velocidades",

              addAction:
                "add-speed",

              rows:
                draft.combat
                  ?.speed ??
                [],

              rowRenderer:
                renderFakemonSpeedRow
            })}

          </div>


          <div class="fakemon-studio__stats-block">

            <div class="fakemon-studio__stats-block-header">

              <div>

                <i class="fa-solid fa-eye"></i>

                <strong>
                  Senses
                </strong>

              </div>

            </div>


            ${renderCollectionSection({
              title:
                "Sentidos especiales",

              addAction:
                "add-sense",

              rows:
                draft.combat
                  ?.senses ??
                [],

              rowRenderer:
                renderFakemonSenseRow
            })}

          </div>

        </div>

      </section>


      ${renderMovesWorkspace({
        draft,
        levelMoves,
        moves,
        abilities,
        language,
        selectedTab
      })}


      <section
        class="fakemon-studio__panel"
        data-studio-tab="general"
        ${selectedTab === "general" ? "" : "hidden"}
      >

        <header>
          <i class="fa-solid fa-map"></i>
          <h3>Habitat & Catálogo</h3>
        </header>


        <div class="fakemon-studio__grid fakemon-studio__grid--3">

          ${renderField({
            label:
              "Región nativa",

            role:
              "native-region",

            value:
              draft.habitat
                ?.nativeRegion ??
              ""
          })}


          ${renderField({
            label:
              "Regiones",

            role:
              "regions",

            value:
              (
                draft.habitat
                  ?.regions ??
                []
              ).join(
                ", "
              )
          })}


          ${renderField({
            label:
              "Biomas",

            role:
              "biomes",

            value:
              (
                draft.habitat
                  ?.biomes ??
                []
              ).join(
                ", "
              )
          })}

        </div>


        <div class="fakemon-studio__toggles">

          ${renderCheckbox({
            label:
              "Especie habilitada",

            role:
              "enabled",

            checked:
              options.enabled !==
              false
          })}


          ${renderCheckbox({
            label:
              "Selección manual",

            role:
              "encounter-manual",

            checked:
              options.encounters
                ?.manual !==
              false
          })}

        </div>

      </section>

      <div
        data-studio-tab="evolution"
        ${selectedTab === "evolution" ? "" : "hidden"}
      >
        ${evolutionMarkup}
      </div>

      ${renderFakemonMediaEditor({
        media:
          draft.media,

        visible:
          selectedTab ===
            "media"
      })}

    </form>
  `;
}

function renderMovesWorkspace({
  draft,
  levelMoves,
  moves,
  abilities,
  language,
  selectedTab
}) {

  const abilityRows =
    draft.abilities ??
    [];

  const tmRows =
    draft.learnset
      ?.tms ??
    [];

  const eggMoveIds =
    draft.learnset
      ?.eggMoveIds ??
    [];


  return `
    <section
      class="fakemon-studio__panel fakemon-studio__panel--moves"
      data-studio-tab="moves"
      ${selectedTab === "moves" ? "" : "hidden"}
    >

      <header>

        <i class="fa-solid fa-bolt"></i>

        <h3>
          Moves & Abilities
        </h3>

        <small>
          ${abilityRows.length} Abilities
          · ${levelMoves.length} Moves
          · ${eggMoveIds.length} Egg
          · ${tmRows.length} TMs
        </small>

      </header>


      <div class="fakemon-studio__moves-top-grid">

        <section class="fakemon-studio__moves-card">

          <div class="fakemon-studio__moves-card-header">

            <div>

              <i class="fa-solid fa-sparkles"></i>

              <span>
                Abilities
              </span>

            </div>


            <button
              type="button"
              data-action="add-ability"
            >
              <i class="fa-solid fa-plus"></i>
              Agregar manual
            </button>

          </div>


          ${renderFakemonAbilityEditor({
            abilityRefs:
              abilityRows,

            catalog:
              abilities,

            language
          })}

        </section>


        <section
          class="
            fakemon-studio__moves-card
            fakemon-studio__moves-card--egg
          "
        >

          <div class="fakemon-studio__moves-card-header">

            <div>

              <i class="fa-solid fa-egg"></i>

              <span>
                Egg Moves
              </span>

            </div>


            <div class="fakemon-studio__moves-card-header-actions">

              <span class="fakemon-studio__moves-count">
                ${eggMoveIds.length}
              </span>

              <button
                type="button"
                data-action="add-egg-move"
              >
                <i class="fa-solid fa-plus"></i>
                Agregar manual
              </button>

            </div>

          </div>


          ${renderFakemonEggMoveEditor({
            moveIds:
              eggMoveIds,

            catalog:
              moves,

            language
          })}

        </section>

      </div>


      <section class="fakemon-studio__moves-card">

        <div class="fakemon-studio__moves-card-header">

          <div>

            <i class="fa-solid fa-book-open"></i>

            <span>
              Learnset por nivel
            </span>

          </div>


          <button
            type="button"
            data-action="add-level-move"
          >
            <i class="fa-solid fa-plus"></i>
            Agregar manual
          </button>

        </div>


        ${renderFakemonLevelMoveEditor({
          rows:
            levelMoves,

          catalog:
            moves,

          language
        })}

      </section>


      <section class="fakemon-studio__moves-card">

        <div class="fakemon-studio__moves-card-header">

          <div>

            <i class="fa-solid fa-compact-disc"></i>

            <span>
              Technical Machines
            </span>

          </div>


          <button
            type="button"
            data-action="add-tm"
          >
            <i class="fa-solid fa-plus"></i>
            Agregar manual
          </button>

        </div>


        ${renderFakemonTmEditor({
          rows:
            tmRows,

          catalog:
            moves,

          language
        })}

      </section>

    </section>
  `;
}

/* ============================================================
 * COLLECTION MARKUP
 * ============================================================ */

function renderCollectionSection({
  title,
  addAction,
  rows,
  rowRenderer
}) {

  return `
    <div class="fakemon-studio__collection">

      <div class="fakemon-studio__collection-header">

        <strong>
          ${escapeHtml(
            title
          )}
        </strong>


        <button
          type="button"
          data-action="${escapeHtml(
            addAction
          )}"
        >
          <i class="fa-solid fa-plus"></i>
          Agregar
        </button>

      </div>


      <div class="fakemon-studio__collection-rows">

        ${
          rows.length
            ? rows
                .map(
                  (
                    row,
                    index
                  ) =>
                    rowRenderer(
                      row,
                      index
                    )
                )
                .join(
                  ""
                )

            : '<span class="hint">Sin entradas.</span>'
        }

      </div>

    </div>
  `;
}

function renderAbilityStatCard(
  abilityId,
  value
) {

  const labels = {
    str:
      {
        name:
          "Strength",

        icon:
          "fa-solid fa-dumbbell"
      },

    dex:
      {
        name:
          "Dexterity",

        icon:
          "fa-solid fa-person-running"
      },

    con:
      {
        name:
          "Constitution",

        icon:
          "fa-solid fa-heart-pulse"
      },

    int:
      {
        name:
          "Intelligence",

        icon:
          "fa-solid fa-brain"
      },

    wis:
      {
        name:
          "Wisdom",

        icon:
          "fa-solid fa-eye"
      },

    cha:
      {
        name:
          "Charisma",

        icon:
          "fa-solid fa-comments"
      }
  };


  const definition =
    labels[
      abilityId
    ] ??
    {
      name:
        abilityId,

      icon:
        "fa-solid fa-circle"
    };


  return `
    <label class="fakemon-studio__stat-card">

      <span class="fakemon-studio__stat-card-icon">

        <i class="${definition.icon}"></i>

      </span>


      <span class="fakemon-studio__stat-card-copy">

        <strong>
          ${escapeHtml(
            abilityId.toUpperCase()
          )}
        </strong>

        <small>
          ${escapeHtml(
            definition.name
          )}
        </small>

      </span>


      <input
        type="number"
        data-role="attribute-${escapeHtml(
          abilityId
        )}"
        min="1"
        step="1"
        value="${escapeHtml(
          value
        )}"
      >

    </label>
  `;
}

/* ============================================================
 * GENERIC FIELDS
 * ============================================================ */

function renderField({
  label,
  role,
  value,
  readonly = false,
  hint = ""
}) {

  return `
    <label class="fakemon-studio__field">

      <span>
        ${escapeHtml(
          label
        )}
      </span>


      <input
        type="text"
        data-role="${escapeHtml(
          role
        )}"
        value="${escapeHtml(
          value ??
          ""
        )}"
        ${readonly ? "readonly" : ""}
      >


      ${
        hint
          ? `
            <small>
              ${escapeHtml(
                hint
              )}
            </small>
          `
          : ""
      }

    </label>
  `;
}

function renderNumberField({
  label,
  role,
  value,
  min = null,
  max = null,
  step = 1
}) {

  return `
    <label class="fakemon-studio__field">

      <span>
        ${escapeHtml(
          label
        )}
      </span>


      <input
        type="number"
        data-role="${escapeHtml(
          role
        )}"
        value="${escapeHtml(
          value ??
          ""
        )}"
        ${
          min == null
            ? ""
            : `min="${min}"`
        }
        ${
          max == null
            ? ""
            : `max="${max}"`
        }
        step="${escapeHtml(
          step
        )}"
      >

    </label>
  `;
}

function renderTextarea({
  label,
  role,
  value
}) {

  return `
    <label class="fakemon-studio__field">

      <span>
        ${escapeHtml(
          label
        )}
      </span>


      <textarea
        data-role="${escapeHtml(
          role
        )}"
        rows="4"
      >${escapeHtml(
        value ??
        ""
      )}</textarea>

    </label>
  `;
}

function renderSelectField({
  label,
  role,
  value,
  options
}) {

  return `
    <label class="fakemon-studio__field">

      <span>
        ${escapeHtml(
          label
        )}
      </span>


      <select
        data-role="${escapeHtml(
          role
        )}"
      >

        ${
          options
            .map(
              option => `
                <option
                  value="${escapeHtml(
                    option.value
                  )}"
                  ${
                    option.value ===
                      value
                      ? "selected"
                      : ""
                  }
                >
                  ${escapeHtml(
                    option.label
                  )}
                </option>
              `
            )
            .join(
              ""
            )
        }

      </select>

    </label>
  `;
}

function renderTypeSelect({
  label,
  role,
  value,
  language
}) {

  return renderSelectField({
    label,
    role,
    value,

    options:
      POKEMON_TYPE_IDS.map(
        type => ({
          value:
            type,

          label:
            pokemonTypeLabel(
              type,
              language
            )
        })
      )
  });
}

function renderSecondaryTypeSelect({
  role,
  value,
  language
}) {

  return renderSelectField({
    label:
      "Tipo secundario",

    role,
    value,

    options: [
      {
        value:
          "",

        label:
          "— Ninguno —"
      },

      ...POKEMON_TYPE_IDS.map(
        type => ({
          value:
            type,

          label:
            pokemonTypeLabel(
              type,
              language
            )
        })
      )
    ]
  });
}

function renderCheckbox({
  label,
  role,
  checked
}) {

  return `
    <label class="fakemon-studio__toggle">

      <input
        type="checkbox"
        data-role="${escapeHtml(
          role
        )}"
        ${checked ? "checked" : ""}
      >

      <span>
        ${escapeHtml(
          label
        )}
      </span>

    </label>
  `;
}
