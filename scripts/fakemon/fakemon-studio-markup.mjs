import { escapeHtml } from "../core/html.mjs";
import { renderFakemonSpeciesThumbnail } from "./fakemon-identity-ui.mjs";
import { POKEMON_TYPES } from "../pokemon/types.mjs";
import { normalizeSearch } from "./fakemon-studio-drafts.mjs";

export const ABILITY_IDS = [
  "str",
  "dex",
  "con",
  "int",
  "wis",
  "cha"
];

export const SIZE_OPTIONS = [
  "tiny",
  "small",
  "medium",
  "large",
  "huge",
  "gargantuan"
];

export const STUDIO_TABS = new Set([
  "general",
  "stats",
  "moves",
  "evolution",
  "media"
]);

/* ============================================================
 * LIST
 * ============================================================ */

export function renderSpeciesList(
  species,
  selectedId,
  language
) {

  return species
    .map(
      entry => {

        const selected =
          entry.id ===
            selectedId
            ? " is-selected"
            : "";


        const typeLabels =
          (
            entry.types ??
            []
          )
            .map(
              type =>
                pokemonTypeLabel(
                  type,
                  language
                )
            )
            .join(
              " / "
            );


        const searchText =
          normalizeSearch(
            [
              entry.id,
              entry.name,
              entry.types?.join(
                " "
              ),
              entry.sr
            ].join(
              " "
            )
          );


        return `
          <article
            class="fakemon-studio__species-card${selected}"
            data-search="${escapeHtml(
              searchText
            )}"
          >

            <button
              type="button"
              class="fakemon-studio__species-main"
              data-action="edit-species"
              data-species-id="${escapeHtml(
                entry.id
              )}"
            >

              ${renderFakemonSpeciesThumbnail(
                entry
              )}


              <span class="fakemon-studio__species-copy">

                <strong>
                  ${escapeHtml(
                    entry.name
                  )}
                </strong>

                <small>
                  ${escapeHtml(
                    entry.id
                  )}
                </small>

                <span>
                  ${escapeHtml(
                    typeLabels ||
                    "Sin tipo"
                  )}
                  · SR ${escapeHtml(
                    String(
                      entry.sr
                    )
                  )}
                  · Nv. ${escapeHtml(
                    String(
                      entry.minimumLevel
                    )
                  )}
                </span>

              </span>

            </button>


            <div class="fakemon-studio__species-actions">

              <button
                type="button"
                data-action="duplicate-species"
                data-species-id="${escapeHtml(
                  entry.id
                )}"
                title="Duplicar"
              >
                <i class="fa-regular fa-copy"></i>
              </button>


              <button
                type="button"
                data-action="delete-species"
                data-species-id="${escapeHtml(
                  entry.id
                )}"
                title="Eliminar"
              >
                <i class="fa-solid fa-trash"></i>
              </button>

            </div>

          </article>
        `;
      }
    )
    .join(
      ""
    );
}

export function renderEmptyEditor() {

  return `
    <div class="fakemon-studio__empty-workspace">

      <i class="poke5e-icon-pokedex"></i>

      <h2>
        Fakemon Studio
      </h2>

      <p>
        Selecciona una especie o crea una nueva para comenzar.
      </p>

      <p class="hint">
        Los Fakemon se guardan fuera de los datos normalizados oficiales de Poke5e.
      </p>

    </div>
  `;
}

/* ============================================================
 * EDITOR
 * ============================================================ */

export function renderStudioTabs(
  selectedTab
) {

  const tabs = [
    {
      id:
        "general",

      label:
        "General",

      icon:
        "fa-solid fa-id-card"
    },

    {
      id:
        "stats",

      label:
        "Stats",

      icon:
        "fa-solid fa-chart-simple"
    },

    {
      id:
        "moves",

      label:
        "Moves & Abilities",

      icon:
        "fa-solid fa-bolt"
    },

    {
      id:
        "evolution",

      label:
        "Evolution",

      icon:
        "fa-solid fa-code-branch"
    },

    {
      id:
        "media",

      label:
        "Media",

      icon:
        "fa-solid fa-image"
    }
  ];


  return `
    <nav
      class="fakemon-studio__tabs"
      aria-label="Secciones de Fakemon Studio"
    >

      ${
        tabs
          .map(
            tab => {

              const active =
                tab.id ===
                  selectedTab;


              return `
                <button
                  type="button"
                  class="fakemon-studio__tab${active ? " is-active" : ""}"
                  data-action="switch-tab"
                  data-tab="${escapeHtml(
                    tab.id
                  )}"
                  aria-selected="${active ? "true" : "false"}"
                >

                  <i
                    class="${tab.icon}"
                    aria-hidden="true"
                  ></i>

                  <span>
                    ${escapeHtml(
                      tab.label
                    )}
                  </span>

                </button>
              `;
            }
          )
          .join("")
      }

    </nav>
  `;
}

/* ============================================================
 * VALIDATION MARKUP
 * ============================================================ */

export function renderValidation(
  validation
) {

  if (!validation) {
    return "";
  }


  let icon = "fa-solid fa-circle-info";
  if (validation.kind === "success") {icon = "fa-solid fa-circle-check";} else if (validation.kind === "error") {icon = "fa-solid fa-triangle-exclamation";}


  return `
    <div
      class="fakemon-studio__validation"
      data-kind="${escapeHtml(
        validation.kind
      )}"
    >

      <i class="${icon}"></i>

      <span>
        ${escapeHtml(
          validation.message
        )}
      </span>

    </div>
  `;
}

/* ============================================================
 * CATALOG DATALISTS
 * ============================================================ */

export function renderCatalogDatalists(
  moves,
  abilities,
  language
) {

  const moveOptions =
    moves
      .filter(
        move =>
          move?.id
      )
      .map(
        move => `
          <option value="${escapeHtml(
            move.id
          )}">
            ${escapeHtml(
              localizedCatalogName(
                move,
                language
              )
            )}
          </option>
        `
      )
      .join(
        ""
      );


  const abilityOptions =
    abilities
      .filter(
        ability =>
          ability?.id
      )
      .map(
        ability => `
          <option value="${escapeHtml(
            ability.id
          )}">
            ${escapeHtml(
              localizedCatalogName(
                ability,
                language
              )
            )}
          </option>
        `
      )
      .join(
        ""
      );


  return `
    <datalist id="fakemon-studio-moves">
      ${moveOptions}
    </datalist>

    <datalist id="fakemon-studio-abilities">
      ${abilityOptions}
    </datalist>
  `;
}

/* ============================================================
 * OFFICIAL TEMPLATE PICKER
 * ============================================================ */

export function renderOfficialTemplatePicker(
  species,
  language
) {

  const options =
    species
      .map(
        entry => {

          const typeLabel =
            (
              entry.types ??
              []
            )
              .map(
                type =>
                  pokemonTypeLabel(
                    type,
                    language
                  )
              )
              .join(
                " / "
              );


          const label = [
            localizedCatalogName(
              entry,
              language
            ),

            typeLabel,

            `SR ${String(
              entry.sr ??
              "?"
            )}`
          ]
            .filter(
              Boolean
            )
            .join(
              " · "
            );


          return `
            <option
              value="${escapeHtml(
                entry.id
              )}"
              label="${escapeHtml(
                label
              )}"
            ></option>
          `;
        }
      )
      .join(
        ""
      );


  return `
    <div class="fakemon-template-picker">

      <p class="fakemon-template-picker__intro">
        Selecciona una especie oficial de Poke5e para usarla
        como punto de partida.
      </p>


      <label class="fakemon-template-picker__field">

        <span>
          Pokémon base
        </span>

        <input
          type="text"
          name="sourceId"
          list="fakemon-template-species"
          placeholder="Escribe un nombre o ID, por ejemplo dragonair"
          autocomplete="off"
          required
          autofocus
        >

      </label>


      <datalist id="fakemon-template-species">
        ${options}
      </datalist>


      <div class="fakemon-template-picker__notice">

        <i class="fa-solid fa-copy"></i>

        <div>

          <strong>
            Se crea una copia independiente
          </strong>

          <span>
            Se copian Stats, tipos, SR, nivel, Biology,
            Abilities, Moves, TMs, Habitat y Media.
            Las Evolutions no se copian y el Pokédex # parte en 0.
          </span>

        </div>

      </div>

    </div>
  `;
}

/* ============================================================
 * BACKUP MARKUP
 * ============================================================ */

export function renderBackupFilePicker() {

  return `
    <div class="fakemon-backup-picker">

      <p class="fakemon-backup-picker__intro">
        Selecciona un backup JSON exportado por Fakemon Studio.
        El archivo será analizado antes de modificar el world.
      </p>


      <label class="fakemon-backup-picker__field">

        <span>
          Archivo JSON
        </span>

        <input
          type="file"
          name="backupFile"
          accept=".json,application/json"
          required
        >

      </label>


      <div class="fakemon-backup-picker__notice">

        <i class="fa-solid fa-shield-halved"></i>

        <div>

          <strong>
            Restauración segura
          </strong>

          <span>
            El backup se normaliza y valida contra el catálogo
            Poke5e actual antes de reemplazar los Fakemon guardados.
          </span>

        </div>

      </div>

    </div>
  `;
}

export function renderBackupRestoreConfirmation({
  filename,
  summary
}) {

  return `
    <div class="fakemon-backup-confirm">

      <p>
        El archivo
        <strong>
          ${escapeHtml(
            filename
          )}
        </strong>
        pasó la validación previa.
      </p>


      <div class="fakemon-backup-confirm__summary">

        <span>
          <strong>
            ${summary.speciesCount}
          </strong>
          especies
        </span>

        <span>
          <strong>
            ${summary.enabledSpeciesCount}
          </strong>
          habilitadas
        </span>

        <span>
          <strong>
            ${summary.evolutionCount}
          </strong>
          Evolutions
        </span>

        <span>
          <strong>
            v${summary.schemaVersion}
          </strong>
          schema
        </span>

      </div>


      <p class="fakemon-backup-confirm__warning">
        <i class="fa-solid fa-triangle-exclamation"></i>
        Esto reemplazará por completo el catálogo Fakemon actual.
      </p>

    </div>
  `;
}

export function pokemonTypeLabel(
  type,
  language
) {

  return (
    POKEMON_TYPES[
      type
    ]?.[language] ??
    POKEMON_TYPES[
      type
    ]?.en ??
    type
  );
}

export function localizedCatalogName(
  entry,
  language
) {

  const name =
    entry?.name;


  if (
    typeof name ===
      "string"
  ) {

    return name;
  }


  if (
    name &&
    typeof name ===
      "object"
  ) {

    return String(
      name[language] ??
      name.en ??
      name.es ??
      entry.id
    );
  }


  return String(
    entry?.id ??
    ""
  );
}

export function catalogNameMap(
  entries,
  language
) {

  return new Map(
    (
      Array.isArray(
        entries
      )
        ? entries
        : []
    )
      .filter(
        entry =>
          entry?.id
      )
      .map(
        entry => [
          String(
            entry.id
          ),

          localizedCatalogName(
            entry,
            language
          )
        ]
      )
  );
}
