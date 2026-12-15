import { escapeHtml } from "../core/html.mjs";
import { heldItemActionButtons } from "../items/pokemon-held-item-actions.mjs";
import { localizedNatureName, listNatureDefinitions } from "./nature-rules.mjs";
import { canCurrentUserRenamePokemon } from "./pokemon-name-service.mjs";
import { canCurrentUserModifyPokemonGender } from "./gender-runtime.mjs";
import { POKEMON_GENDER_IDS, localizedPokemonGenderName } from "./gender-rules.mjs";
import { POKEMON_TYPE_IDS } from "./types.mjs";
import { DEFAULT_IMAGE, cleanPokemonName, htmlToText, normalizeType, typeLabel } from "./pokemon-sheet-data.mjs";

function heldItemMarkup(
  item,
  labels,
  {
    canTransfer = false,
    canUse = false,
    language = "es"
  } = {}
) {

  if (!item) {

    return `
      <div class="poke5e-pokemon-held-item-empty">

        <i
          class="fa-solid fa-box-open"
          aria-hidden="true"
        ></i>

        <span>
          ${escapeHtml(labels.noHeldItem)}
        </span>

      </div>
    `;
  }


  const description =
    htmlToText(
      item.system
        ?.description
        ?.value
    );

  const useButtons = heldItemActionButtons(item, { language, canUse });


  return `
    <article class="poke5e-pokemon-held-item">

      <div class="poke5e-pokemon-held-item__header">

        <div class="poke5e-pokemon-held-item__portrait">

          <img
            src="${escapeHtml(
              item.img ||
              DEFAULT_IMAGE
            )}"
            alt=""
          >

        </div>


        <div class="poke5e-pokemon-held-item__identity">

          <div class="poke5e-pokemon-held-item__title-row">

          <button
            type="button"
            class="poke5e-pokemon-held-item__details"
            data-pokemon-sheet-action="item-open"
            data-item-id="${escapeHtml(item.id)}"
            title="${escapeHtml(
              `${labels.details}: ${item.name}`
            )}"
            aria-label="${escapeHtml(
              `${labels.details}: ${item.name}`
            )}"
          >

            <span>
              ${escapeHtml(item.name)}
            </span>

            <i
              class="fa-solid fa-circle-info"
              aria-hidden="true"
            ></i>

          </button>

          ${useButtons ? `<div class="poke5e-pokemon-held-item__use-controls">${useButtons}</div>` : ""}

          </div>


          <small class="poke5e-pokemon-held-item__hint">

            <i
              class="fa-solid fa-up-right-from-square"
              aria-hidden="true"
            ></i>

            ${escapeHtml(labels.details)}

          </small>

        </div>


        <button
          type="button"
          class="poke5e-pokemon-held-item__remove"
          data-pokemon-sheet-action="held-item-remove"
          data-item-id="${escapeHtml(item.id)}"
          title="${escapeHtml(labels.removeHeldItem)}"
          aria-label="${escapeHtml(labels.removeHeldItem)}"
        >

          <i
            class="fa-solid fa-xmark"
            aria-hidden="true"
          ></i>

        </button>

      </div>


      ${
        description
          ? `
            <p class="poke5e-pokemon-held-item__description">
              ${escapeHtml(description)}
            </p>
          `
          : ""
      }


      ${
        canTransfer
          ? `
            <footer class="poke5e-pokemon-held-item__actions">

              <button
                type="button"
                class="poke5e-pokemon-held-item__transfer"
                data-pokemon-sheet-action="held-item-transfer"
                data-item-id="${escapeHtml(item.id)}"
                title="${escapeHtml(labels.transferHeldItem)}"
                aria-label="${escapeHtml(labels.transferHeldItem)}"
              >

                <i
                  class="fa-solid fa-arrow-right-arrow-left"
                  aria-hidden="true"
                ></i>

                <span>
                  ${escapeHtml(labels.transferHeldItem)}
                </span>

                <i
                  class="fa-solid fa-chevron-right"
                  aria-hidden="true"
                ></i>

              </button>

            </footer>
          `
          : ""
      }

    </article>
  `;
}

export function heldItemPanelMarkup(
  item,
  labels,
  {
    canTransfer = false,
    canUse = false,
    language = "es"
  } = {}
) {

  return `
    <section
      class="
        poke5e-pokemon-panel
        poke5e-pokemon-panel--held-item
      "
    >

      <header>

        <i
          class="fa-solid fa-bag-shopping"
          aria-hidden="true"
        ></i>

        <h3>
          ${escapeHtml(labels.heldItem)}
        </h3>

      </header>


      ${heldItemMarkup(
        item,
        labels,
        {
          canTransfer, canUse, language
        }
      )}

    </section>
  `;
}

/* ============================================================
 * NATURE
 * ============================================================ */

function natureOptionLabel(
  definition,
  language,
  labels
) {

  const name =
    localizedNatureName(
      definition,
      language
    );


  if (
    !definition.increase ||
    !definition.decrease
  ) {

    return (
      `${name} — ` +
      labels.natureNeutral
    );
  }


  return (
    `${name} — ` +
    `${definition.increase.toUpperCase()} +1 / ` +
    `${definition.decrease.toUpperCase()} −1`
  );
}

function natureModifiersMarkup(
  definition,
  labels
) {

  if (!definition) {

    return `
      <span
        class="
          poke5e-pokemon-nature__modifier
          poke5e-pokemon-nature__modifier--neutral
        "
      >
        —
      </span>
    `;
  }


  if (
    !definition.increase ||
    !definition.decrease
  ) {

    return `
      <span
        class="
          poke5e-pokemon-nature__modifier
          poke5e-pokemon-nature__modifier--neutral
        "
      >
        ${escapeHtml(labels.natureNeutral)}
      </span>
    `;
  }


  return `
    <div class="poke5e-pokemon-nature__modifiers">

      <span class="poke5e-pokemon-nature__modifier--increase">

        <i
          class="fa-solid fa-arrow-up"
          aria-hidden="true"
        ></i>

        <strong>
          ${escapeHtml(
            definition.increase.toUpperCase()
          )}
        </strong>

        <small>
          +1
        </small>

      </span>


      <span class="poke5e-pokemon-nature__modifier--decrease">

        <i
          class="fa-solid fa-arrow-down"
          aria-hidden="true"
        ></i>

        <strong>
          ${escapeHtml(
            definition.decrease.toUpperCase()
          )}
        </strong>

        <small>
          −1
        </small>

      </span>

    </div>
  `;
}

export function natureMarkup(
  nature,
  labels,
  language
) {

  const definition =
    nature?.definition ??
    null;


  const currentId =
    String(
      nature?.id ??
      ""
    );


  const currentName =
    definition
      ? localizedNatureName(
          definition,
          language
        )
      : labels.noNature;


  const controlMarkup =
    game.user.isGM
      ? `
        <select
          data-pokemon-sheet-field="nature"
          data-nature-current="${escapeHtml(currentId)}"
          title="${escapeHtml(labels.editNature)}"
          aria-label="${escapeHtml(labels.editNature)}"
        >

          ${
            currentId
              ? ""
              : `
                <option
                  value=""
                  selected
                  disabled
                >
                  ${escapeHtml(labels.noNature)}
                </option>
              `
          }

          ${
            listNatureDefinitions()
              .map(
                natureDefinition => `
                  <option
                    value="${escapeHtml(natureDefinition.id)}"
                    ${
                      natureDefinition.id ===
                        currentId
                        ? "selected"
                        : ""
                    }
                  >
                    ${escapeHtml(
                      natureOptionLabel(
                        natureDefinition,
                        language,
                        labels
                      )
                    )}
                  </option>
                `
              )
              .join("")
          }

        </select>
      `
      : `
        <strong class="poke5e-pokemon-nature__name">
          ${escapeHtml(currentName)}
        </strong>
      `;


  return `
    <div
      class="poke5e-pokemon-nature"
      data-nature-id="${escapeHtml(currentId)}"
    >

      <span class="poke5e-pokemon-nature__label">

        <i
          class="fa-solid fa-sparkles"
          aria-hidden="true"
        ></i>

        ${escapeHtml(labels.nature)}

      </span>


      <div class="poke5e-pokemon-nature__control">

        ${controlMarkup}

      </div>


      ${natureModifiersMarkup(
        definition,
        labels
      )}

    </div>
  `;
}

/* ============================================================
 * SHINY
 * ============================================================ */

export function shinyStateId(resolved, isShiny) {
  if (!resolved) {return "unresolved";}
  return isShiny ? "shiny" : "normal";
}

export function shinyMarkup(
  shinyState,
  labels
) {

  const resolved =
    Boolean(
      shinyState
    );


  const isShiny =
    shinyState?.isShiny ===
    true;


  /*
   * Para Players solo mostramos información
   * cuando el Pokémon realmente es Shiny.
   */
  if (
    !game.user.isGM &&
    !isShiny
  ) {

    return "";
  }


  const stateId =
    shinyStateId(resolved, isShiny);


  /*
   * Player: badge informativo.
   */
  if (
    !game.user.isGM
  ) {

    return `
      <span
        class="poke5e-pokemon-shiny-badge"
        data-shiny-state="shiny"
      >

        <i
          class="fa-solid fa-star"
          aria-hidden="true"
        ></i>

        ${escapeHtml(labels.shiny)}

      </span>
    `;
  }


  /*
   * GM: selector explícito.
   *
   * No confundimos un estado no resuelto
   * con "Normal".
   */
  const currentValue =
    resolved
      ? String(
          isShiny
        )
      : "";


  return `
    <label
      class="poke5e-pokemon-shiny-control"
      data-shiny-state="${escapeHtml(stateId)}"
    >

      <i
        class="fa-solid fa-star"
        aria-hidden="true"
      ></i>

      <select
        data-pokemon-sheet-field="shiny"
        data-shiny-current="${escapeHtml(currentValue)}"
        title="${escapeHtml(labels.editShiny)}"
        aria-label="${escapeHtml(labels.editShiny)}"
      >

        ${
          resolved
            ? ""
            : `
              <option
                value=""
                selected
                disabled
              >
                ${escapeHtml(labels.unresolvedShiny)}
              </option>
            `
        }

        <option
          value="false"
          ${resolved && !isShiny ? "selected" : ""}
        >
          ${escapeHtml(labels.normalAppearance)}
        </option>

        <option
          value="true"
          ${isShiny ? "selected" : ""}
        >
          ${escapeHtml(labels.shiny)}
        </option>

      </select>

    </label>
  `;
}

/* ============================================================
 * NAME
 * ============================================================ */

export function pokemonNameMarkup(
  pokemon,
  labels
) {

  const displayName =
    cleanPokemonName(
      pokemon.name
    );


  if (
    !canCurrentUserRenamePokemon(
      pokemon
    )
  ) {

    return `
      <h2
        class="
          poke5e-pokemon-nickname
          poke5e-pokemon-nickname--readonly
        "
      >

        <span class="poke5e-pokemon-nickname__text">
          ${escapeHtml(displayName)}
        </span>

      </h2>
    `;
  }


  return `
    <h2 class="poke5e-pokemon-nickname">

      <span class="poke5e-pokemon-nickname__field">

        <input
          type="text"
          class="poke5e-pokemon-nickname__input"
          autocomplete="off"
          spellcheck="false"
          value="${escapeHtml(displayName)}"
          data-pokemon-sheet-field="nickname"
          data-nickname-current="${escapeHtml(displayName)}"
          title="${escapeHtml(labels.editNickname)}"
          aria-label="${escapeHtml(labels.editNickname)}"
        >


        <i
          class="
            fa-solid
            fa-pen
            poke5e-pokemon-nickname__edit-icon
          "
          aria-hidden="true"
        ></i>

      </span>

    </h2>
  `;
}

/* ============================================================
 * GENDER
 * ============================================================ */

function pokemonGenderSymbol(
  genderId
) {

  if (
    genderId ===
      "male"
  ) {

    return "♂";
  }


  if (
    genderId ===
      "female"
  ) {

    return "♀";
  }


  return "○";
}

export function pokemonGenderMarkup(
  pokemon,
  gender,
  labels,
  language
) {

  const canModify =
    canCurrentUserModifyPokemonGender(
      pokemon
    );


  if (
    !gender &&
    !canModify
  ) {

    return "";
  }


  /*
   * Player:
   * badge informativo compacto.
   */
  if (!canModify) {

    const genderId =
      gender?.id;


    if (!genderId) {

      return "";
    }


    return `
      <span
        class="
          poke5e-pokemon-gender
          poke5e-pokemon-gender--readonly
        "
        data-gender="${escapeHtml(genderId)}"
      >

        <span
          class="poke5e-pokemon-gender__symbol"
          aria-hidden="true"
        >
          ${escapeHtml(
            pokemonGenderSymbol(
              genderId
            )
          )}
        </span>


        <span class="poke5e-pokemon-gender__name">
          ${escapeHtml(
            localizedPokemonGenderName(
              genderId,
              language
            )
          )}
        </span>

      </span>
    `;
  }


  /*
   * GM:
   * mismo lenguaje visual,
   * pero con selector editable.
   */
  const currentId =
    gender?.id ??
    "";


  return `
    <label
      class="
        poke5e-pokemon-gender
        poke5e-pokemon-gender--editable
      "
      data-gender="${escapeHtml(
        currentId ||
        "unresolved"
      )}"
    >

      <span
        class="poke5e-pokemon-gender__symbol"
        aria-hidden="true"
      >
        ${escapeHtml(
          currentId
            ? pokemonGenderSymbol(
                currentId
              )
            : "?"
        )}
      </span>


      <select
        class="poke5e-pokemon-gender__select"
        data-pokemon-sheet-field="gender"
        data-gender-current="${escapeHtml(currentId)}"
        title="${escapeHtml(labels.editGender)}"
        aria-label="${escapeHtml(labels.editGender)}"
      >

        ${
          currentId
            ? ""
            : `
              <option
                value=""
                selected
                disabled
              >
                ${escapeHtml(labels.genderUnresolved)}
              </option>
            `
        }

        ${
          POKEMON_GENDER_IDS
            .map(
              genderId => `
                <option
                  value="${escapeHtml(genderId)}"
                  ${genderId === currentId ? "selected" : ""}
                >
                  ${escapeHtml(
                    localizedPokemonGenderName(
                      genderId,
                      language
                    )
                  )}
                </option>
              `
            )
            .join("")
        }

      </select>

    </label>
  `;
}

export function typeBadgeMarkup(
  type,
  language,
  multiplier = null,
  title = null
) {

  const normalized =
    normalizeType(
      type
    );


  const multiplierMarkup =
    multiplier == null
      ? ""
      : `
        <small>
          ×${escapeHtml(multiplier)}
        </small>
      `;


  return `
    <span
      class="poke5e-pokemon-type-badge"
      data-type="${escapeHtml(normalized)}"
      ${title ? `title="${escapeHtml(title)}"` : ""}
    >
      ${escapeHtml(
        typeLabel(
          normalized,
          language
        )
      )}

      ${multiplierMarkup}
    </span>
  `;
}

function typeSelectOptionsMarkup({
  selected,
  disabledType = null,
  language,
  includeEmpty = false,
  emptyLabel = ""
}) {

  const emptyOption =
    includeEmpty
      ? `
        <option
          value=""
          ${selected ? "" : "selected"}
        >
          ${escapeHtml(emptyLabel)}
        </option>
      `
      : "";


  const options =
    POKEMON_TYPE_IDS
      .map(
        type => `
          <option
            value="${escapeHtml(type)}"
            ${type === selected ? "selected" : ""}
            ${type === disabledType ? "disabled" : ""}
          >
            ${escapeHtml(
              typeLabel(
                type,
                language
              )
            )}
          </option>
        `
      )
      .join("");


  return (
    emptyOption +
    options
  );
}

export function pokemonTypesMarkup(
  types,
  language,
  labels
) {

  /*
   * Players siguen viendo los badges.
   *
   * No reciben controles de edición.
   */
  if (
    !game.user.isGM
  ) {

    return types
      .map(
        type =>
          typeBadgeMarkup(
            type,
            language
          )
      )
      .join("");
  }


  const primary =
    types[0] ??
    "normal";


  const secondary =
    types[1] ??
    "";


  return `
    <div
      class="poke5e-pokemon-type-controls"
      title="${escapeHtml(labels.editTypes)}"
    >

      <label
        class="
          poke5e-pokemon-type-control
          poke5e-pokemon-type-control--primary
        "
        data-type="${escapeHtml(primary)}"
      >

        <span class="poke5e-pokemon-type-control__label">

          <i
            class="fa-solid fa-circle-dot"
            aria-hidden="true"
          ></i>

          <span>
            ${escapeHtml(labels.primaryType)}
          </span>

        </span>


        <span class="poke5e-pokemon-type-control__select-wrap">

          <span
            class="poke5e-pokemon-type-control__swatch"
            aria-hidden="true"
          ></span>

          <select
            data-pokemon-sheet-field="type-primary"
            data-type-current="${escapeHtml(primary)}"
            aria-label="${escapeHtml(labels.primaryType)}"
          >
            ${typeSelectOptionsMarkup({
              selected:
                primary,

              disabledType:
                secondary ||
                null,

              language
            })}
          </select>

        </span>

      </label>


      <label
        class="
          poke5e-pokemon-type-control
          poke5e-pokemon-type-control--secondary
        "
        data-type="${escapeHtml(
          secondary ||
          "typeless"
        )}"
      >

        <span class="poke5e-pokemon-type-control__label">

          <i
            class="fa-solid fa-circle-half-stroke"
            aria-hidden="true"
          ></i>

          <span>
            ${escapeHtml(labels.secondaryType)}
          </span>

        </span>


        <span class="poke5e-pokemon-type-control__select-wrap">

          <span
            class="poke5e-pokemon-type-control__swatch"
            aria-hidden="true"
          ></span>

          <select
            data-pokemon-sheet-field="type-secondary"
            data-type-current="${escapeHtml(secondary)}"
            aria-label="${escapeHtml(labels.secondaryType)}"
          >
            ${typeSelectOptionsMarkup({
              selected:
                secondary,

              disabledType:
                primary,

              language,

              includeEmpty:
                true,

              emptyLabel:
                labels.noSecondaryType
            })}
          </select>

        </span>

      </label>

    </div>
  `;
}
