import { escapeHtml } from "../core/html.mjs";
import { bondMarkup } from "./pokemon-bond-service.mjs";
import { activeAbilityButton } from "../abilities/active-ability-service.mjs";
import {
  getPokemonExperienceState
} from "./pokemon-experience-service.mjs";
import {
  getPokemonMoveLimit,
  getPokemonKnownMoves,
  getPokemonStruggleMove
} from "../moves/pokemon-move-service.mjs";
import { isPokemonActor } from "../trainer/trainer-party-service.mjs";
import {
  PokemonActorSheet
} from "./pokemon-actor-sheet.mjs";
import {
  activatePokemonSheetActions
} from "./pokemon-sheet-actions.mjs";
import {
  canCurrentUserTransferPokemonHeldItem,
  getPokemonHeldItem
} from "../items/pokemon-held-item-service.mjs";
import { canUsePokemonHeldItem } from "../items/pokemon-held-item-actions.mjs";
import {
  getPokemonNature
} from "./nature-runtime.mjs";
import {
  getPokemonShinyState
} from "./shiny-runtime.mjs";
import {
  canCurrentUserModifyPokemonStatuses,
  getPokemonAppliedStatuses,
  getPokemonStatusOptions
} from "./pokemon-status-service.mjs";
import { getPokemonGender } from "./gender-runtime.mjs";
import {
  getPokemonConcentrations
} from "./pokemon-concentration-service.mjs";
import { pokemonMoveEffectsMarkup } from "../moves/pokemon-move-effects.mjs";
import { getLanguage } from "../core/i18n.mjs";
import { applyPcLayout, currentPokemonSheetDesign } from "./pokemon-sheet-pc.mjs";
import { DEFAULT_IMAGE, LABELS, MODULE_ID, SIZE_LABELS, formatDexNumber, formatSr, hpPercent, htmlToText, pokemonActiveAbility, pokemonHp, pokemonInitiative, pokemonMovement, pokemonPrimaryType, pokemonTrainer, pokemonTypes, signedNumber } from "./pokemon-sheet-data.mjs";
import { heldItemPanelMarkup, natureMarkup, pokemonGenderMarkup, pokemonNameMarkup, pokemonTypesMarkup, shinyMarkup, shinyStateId } from "./pokemon-sheet-identity-markup.mjs";
import { experienceMarkup, initiativeMarkup, matchupGroupMarkup, movementMarkup, pokemonConcentrationMarkup, pokemonMatchups, pokemonSkills, pokemonStatusesMarkup, skillsPanelMarkup, statsMarkup, technicalDetailsMarkup } from "./pokemon-sheet-stats-markup.mjs";
import { moveCardMarkup, struggleMarkup } from "./pokemon-sheet-moves-markup.mjs";

const SUMMARY_CLASS =
  "poke5e-pokemon-summary";

const SUMMARY_HOST_SELECTOR =
  "[data-poke5e-pokemon-summary-host]";

const SUMMARY_SCROLL_HOST_SELECTOR =
  ".poke5e-pokemon-sheet__host";

const APPLICATION_SCROLL_STATE =
  new WeakMap();

const TRACKED_SCROLL_HOSTS =
  new WeakSet();

/* ============================================================
 * SUMMARY
 * ============================================================ */

function buildPokemonSummary(
  pokemon,
  {
    technicalOpen =
      false
  } = {}
) {

  const language =
    getLanguage();


  const labels =
    LABELS[
      language
    ];


  const flags =
    pokemon.flags
      ?.[MODULE_ID] ??
    {};


  const types =
    pokemonTypes(
      pokemon
    );


  const primaryType =
    pokemonPrimaryType(
      pokemon
    );


  const hp =
    pokemonHp(
      pokemon
    );

  const experience =
    getPokemonExperienceState(
      pokemon
    );


  const trainer =
    pokemonTrainer(
      pokemon
    );

  const ability =
    pokemonActiveAbility(
      pokemon
    );

  const nature =
    getPokemonNature(
      pokemon
    );


  const shinyState =
    getPokemonShinyState(
      pokemon
    );


  const heldItem =
    getPokemonHeldItem(
      pokemon
    );

  const canTransferHeldItem =
    Boolean(
      heldItem &&
      trainer &&
      canCurrentUserTransferPokemonHeldItem(
        pokemon,
        trainer
      )
    );

  const gender =
    getPokemonGender(
      pokemon
    );

  const statuses =
    getPokemonAppliedStatuses(
      pokemon,
      language
    );


  const statusOptions =
    getPokemonStatusOptions(
      language
    );


  const canModifyStatuses =
    canCurrentUserModifyPokemonStatuses(
      pokemon
    );

  const concentrations =
    getPokemonConcentrations(
      pokemon
    );

  const movement =
    pokemonMovement(
      pokemon,
      labels
    );

  const initiative =
    pokemonInitiative(
      pokemon
    );

  const matchups =
    pokemonMatchups(
      pokemon
    );

  const skills =
    pokemonSkills(
      pokemon,
      language
    );


  const knownMoves =
    getPokemonKnownMoves(
      pokemon
    );


  const struggle =
    getPokemonStruggleMove(
      pokemon
    );


  const moveLimit =
    getPokemonMoveLimit(
      pokemon
    );


  const level =
    Number(
      flags.level ??
      1
    );


  const ac =
    Number(
      pokemon.system
        ?.attributes
        ?.ac
        ?.value ??
      pokemon.system
        ?.attributes
        ?.ac
        ?.flat ??
      0
    );


  const pb =
    Number(
      flags.proficiencyBonus ??
      flags.proficiency ??
      0
    );

  const size =
    String(
      pokemon.system
        ?.traits
        ?.size ??
      ""
    );


  const sizeLabel =
  (
    SIZE_LABELS[
      language
    ]?.[
      size
    ] ??
    size
  ) ||
  "—";

  const abilityDescription =
    ability
      ? htmlToText(
          ability.system
            ?.description
            ?.value
        )
      : "";

  const root =
    document.createElement(
      "section"
    );


  root.className =
    SUMMARY_CLASS;


  root.dataset.pokemonId =
    pokemon.id;

  root.dataset.pokemonUuid =
    pokemon.uuid;


  root.dataset.pokemonType =
    primaryType;

  root.dataset.shinyState =
    shinyStateId(shinyState, shinyState?.isShiny);

  root.dataset.fainted =
    hp.value <= 0
      ? "true"
      : "false";

  root.dataset.technicalOpen =
    technicalOpen
      ? "true"
      : "false";

  root.innerHTML = `
    <header class="poke5e-pokemon-summary__hero">

      <div class="poke5e-pokemon-summary__dex">
        ${escapeHtml(
          formatDexNumber(
            flags.dexNumber
          )
        )}
      </div>

      <div class="poke5e-pokemon-summary__toolbar">

        ${
          trainer
            ? `
              <button
                type="button"
                data-pokemon-sheet-action="trainer-open"
                title="${escapeHtml(labels.openTrainer)}"
                aria-label="${escapeHtml(labels.openTrainer)}"
              >

                <i
                  class="fa-solid fa-user"
                  aria-hidden="true"
                ></i>

                <span>
                  ${escapeHtml(labels.trainer)}
                </span>

              </button>
            `
            : ""
        }


        ${
          game.user.isGM && trainer
            ? `
              <button
                type="button"
                data-pokemon-sheet-action="evolution-on-demand"
                title="${escapeHtml(labels.evolvePokemon)}"
                aria-label="${escapeHtml(labels.evolvePokemon)}"
              >
                <i
                  class="fa-solid fa-dna"
                  aria-hidden="true"
                ></i>
                <span>${escapeHtml(labels.evolvePokemon)}</span>
              </button>
            `
            : ""
        }


        ${
          game.user.isGM
            ? `
              <button
                type="button"
                data-pokemon-sheet-action="technical-toggle"
                title="${escapeHtml(labels.technicalDetails)}"
                aria-label="${escapeHtml(labels.technicalDetails)}"
                aria-expanded="${
                  technicalOpen
                    ? "true"
                    : "false"
                }"
                class="${
                  technicalOpen
                    ? "is-active"
                    : ""
                }"
              >

                <i
                  class="fa-solid fa-sliders"
                  aria-hidden="true"
                ></i>

                <span>
                  ${escapeHtml(labels.technicalDetails)}
                </span>

              </button>
            `
            : ""
        }

      </div>

      <div class="poke5e-pokemon-summary__portrait">

        <img
          src="${escapeHtml(
            pokemon.img ||
            DEFAULT_IMAGE
          )}"
          alt="${escapeHtml(pokemon.name)}"
        >

      </div>


      <div class="poke5e-pokemon-summary__identity">

        <small>
          ${escapeHtml(labels.data)}
        </small>

        ${pokemonNameMarkup(
          pokemon,
          labels
        )}

        <div class="poke5e-pokemon-summary__identity-meta">

          <strong class="poke5e-pokemon-meta-chip">
            ${escapeHtml(labels.level)}
            ${level}
          </strong>

          <span class="poke5e-pokemon-meta-chip">
            ${escapeHtml(sizeLabel)}
          </span>

          ${pokemonGenderMarkup(
            pokemon,
            gender,
            labels,
            language
          )}

          ${shinyMarkup(
            shinyState,
            labels
          )}

        </div>


        <div class="poke5e-pokemon-summary__types">

          ${pokemonTypesMarkup(
            types,
            language,
            labels
          )}

        </div>

        ${natureMarkup(
          nature,
          labels,
          language
        )}

        ${bondMarkup(
          pokemon
        )}

      </div>


      <div class="poke5e-pokemon-summary__hp">

        <div>

          <strong>
            ${escapeHtml(labels.hp)}
          </strong>

          <div class="poke5e-pokemon-summary__hp-controls">

            <button
              type="button"
              data-pokemon-sheet-action="hp-adjust"
              data-hp-delta="-1"
              title="${escapeHtml(labels.hpDecrease)}"
              aria-label="${escapeHtml(labels.hpDecrease)}"
            >

              <i
                class="fa-solid fa-minus"
                aria-hidden="true"
              ></i>

            </button>


            <span>
              <input
                type="text"
                inputmode="numeric"
                autocomplete="off"
                value="${escapeHtml(hp.value)}"
                data-pokemon-sheet-field="hp"
                data-hp-current="${escapeHtml(hp.value)}"
                title="${escapeHtml(labels.editHp)}"
                aria-label="${escapeHtml(labels.editHp)}"
              >/${hp.max}
            </span>


            <button
              type="button"
              data-pokemon-sheet-action="hp-adjust"
              data-hp-delta="1"
              title="${escapeHtml(labels.hpIncrease)}"
              aria-label="${escapeHtml(labels.hpIncrease)}"
            >

              <i
                class="fa-solid fa-plus"
                aria-hidden="true"
              ></i>

            </button>

          </div>

        </div>

        <div class="poke5e-pokemon-summary__hp-track">

          <span
            style="width: ${hpPercent(hp)}%"
          ></span>

        </div>

        ${experienceMarkup(
          experience,
          labels
        )}

      </div>

    </header>

    ${technicalDetailsMarkup({
      pokemon,
      trainer,
      flags,
      primaryType,
      knownMoves,
      moveLimit,
      labels,
      open:
        technicalOpen
    })}

    <div class="poke5e-pokemon-summary__dashboard">

      ${pokemonConcentrationMarkup(
        concentrations,
        labels
      )}

      ${pokemonMoveEffectsMarkup(pokemon, language)}

      ${pokemonStatusesMarkup({
        statuses,

        options:
          statusOptions,

        labels,

        canModify:
          canModifyStatuses
      })}

      <section class="poke5e-pokemon-panel">

        <header>
          <i
            class="fa-solid fa-chart-simple"
            aria-hidden="true"
          ></i>

          <h3>
            ${escapeHtml(labels.stats)}
          </h3>
        </header>

        <div class="poke5e-pokemon-stats">
          ${statsMarkup(
            pokemon,
            labels
          )}
        </div>

      </section>


      <section class="poke5e-pokemon-panel">

        <header>
          <i
            class="fa-solid fa-shield"
            aria-hidden="true"
          ></i>

          <h3>
            ${escapeHtml(labels.battle)}
          </h3>
        </header>

        <div class="poke5e-pokemon-battle-grid">

          <div>
            <span>AC</span>
            <strong>${ac}</strong>
          </div>

          <div>
            <span>PB</span>
            <strong>${signedNumber(pb)}</strong>
          </div>

          <div>
            <span>SR</span>
            <strong>
              ${escapeHtml(
                formatSr(
                  flags.sr
                )
              )}
            </strong>
          </div>

          <div>
            <span>${escapeHtml(labels.size)}</span>
            <strong>${escapeHtml(sizeLabel)}</strong>
          </div>

          <div>
            <span>${escapeHtml(labels.trainer)}</span>
            <strong>
              ${escapeHtml(
                trainer
                  ?.name ??
                labels.noTrainer
              )}
            </strong>
          </div>

          <div class="poke5e-pokemon-battle-grid__movement">

            <span>
              ${escapeHtml(labels.movement)}
            </span>

            ${movementMarkup(
              movement,
              labels
            )}

          </div>

          ${initiativeMarkup(
            initiative,
            labels
          )}

        </div>

      </section>

      <div class="poke5e-pokemon-utility-row">

        ${skillsPanelMarkup(
          skills,
          labels
        )}

        ${heldItemPanelMarkup(
          heldItem,
          labels,
          {
            canTransfer:
              canTransferHeldItem,
            canUse: canUsePokemonHeldItem(pokemon, trainer),
            language
          }
        )}

      </div>

      <section
        class="
          poke5e-pokemon-panel
          poke5e-pokemon-panel--ability
        "
      >

        <header>
          <i
            class="fa-solid fa-star"
            aria-hidden="true"
          ></i>

          <h3>
            ${escapeHtml(labels.ability)}
          </h3>
        </header>

        ${
          ability
            ? `
              <div class="poke5e-pokemon-ability">

                <img
                  src="${escapeHtml(
                    ability.img ||
                    DEFAULT_IMAGE
                  )}"
                  alt=""
                >


                <div>

                  <div class="poke5e-pokemon-ability__heading">

                    <button
                      type="button"
                      class="poke5e-pokemon-ability__details"
                      data-pokemon-sheet-action="item-open"
                      data-item-id="${escapeHtml(ability.id)}"
                      title="${escapeHtml(
                        `${labels.details}: ${ability.name}`
                      )}"
                    >

                      <span>
                        ${escapeHtml(ability.name)}
                      </span>

                      <i
                        class="fa-solid fa-circle-info"
                        aria-hidden="true"
                      ></i>

                    </button>

                    ${activeAbilityButton(pokemon)}

                    ${
                      game.user.isGM
                        ? `
                          <button
                            type="button"
                            class="poke5e-pokemon-item-delete"
                            data-pokemon-sheet-action="item-delete"
                            data-item-id="${escapeHtml(ability.id)}"
                            title="${escapeHtml(labels.deleteAbility)}"
                            aria-label="${escapeHtml(labels.deleteAbility)}"
                          >

                            <i
                              class="fa-solid fa-trash"
                              aria-hidden="true"
                            ></i>

                          </button>
                        `
                        : ""
                    }

                  </div>


                  <p>
                    ${escapeHtml(abilityDescription)}
                  </p>

                </div>

              </div>
            `
            : `
              <div class="poke5e-pokemon-empty">
                ${escapeHtml(labels.noAbility)}
              </div>
            `
        }

      </section>

      <section
        class="
          poke5e-pokemon-panel
          poke5e-pokemon-panel--matchups
        "
      >

        <header>
          <i
            class="fa-solid fa-circle-half-stroke"
            aria-hidden="true"
          ></i>

          <h3>
            ${escapeHtml(labels.matchups)}
          </h3>
        </header>

        <div class="poke5e-pokemon-matchups">

          ${matchupGroupMarkup(
            labels.resistances,
            matchups.resistances,
            language
          )}

          ${matchupGroupMarkup(
            labels.weaknesses,
            matchups.weaknesses,
            language
          )}

          ${
            matchups.immunities.length
              ? matchupGroupMarkup(
                  labels.immunities,
                  matchups.immunities,
                  language
                )
              : ""
          }
          ${
            [...matchups.resistances, ...matchups.weaknesses].some(entry => entry.storingPower)
              ? `<small class="poke5e-pokemon-matchup-note">* ${escapeHtml(labels.storingPower)}</small>`
              : ""
          }
        </div>

      </section>


      <section
        class="
          poke5e-pokemon-panel
          poke5e-pokemon-panel--moves
        "
      >

        <header>

          <div>
            <i
              class="fa-solid fa-bolt"
              aria-hidden="true"
            ></i>

            <h3>
              ${escapeHtml(labels.moves)}
            </h3>
          </div>

          <strong>
            ${knownMoves.length}/${moveLimit}
          </strong>

        </header>


        <div class="poke5e-pokemon-moves">

          ${
            knownMoves
              .map(
                move =>
                  moveCardMarkup(
                    move,
                    labels,
                    language
                  )
              )
              .join("")
          }

        </div>


        ${
          struggle
            ? struggleMarkup(
                struggle,
                labels
              )
            : ""
        }

      </section>

    </div>
  `;

  if (currentPokemonSheetDesign() !== "classic") {
    applyPcLayout(root, pokemon, language);
  }

  activatePokemonSheetActions({
    root,
    pokemon,
    trainer,

    refresh:
      () =>
        refreshRenderedPokemonSummaries(
          pokemon
        )
  });

  return root;
}

/* ============================================================
 * REFRESH
 * ============================================================ */

function refreshRenderedPokemonSummaries(
  pokemon
) {

  if (
    !isPokemonActor(
      pokemon
    )
  ) {

    return;
  }


  const roots =
    [
      ...document.querySelectorAll(
        `.${SUMMARY_CLASS}`
      )
    ];


  const exactUuidMatches =
    roots.filter(
      root =>
        root.dataset
          .pokemonUuid ===
        pokemon.uuid
    );


  const targets =
    exactUuidMatches.length
      ? exactUuidMatches
      : roots.filter(
          root =>
            root.dataset
              .pokemonId ===
            pokemon.id
        );


  for (
    const root
    of targets
  ) {

    const technicalOpen =
      root.dataset
        .technicalOpen ===
      "true";


    const scrollHost =
      resolveSummaryScrollHost(
        root
      );


    const scrollPosition =
      captureScrollPosition(
        scrollHost
      );


    root.replaceWith(
      buildPokemonSummary(
        pokemon,
        {
          technicalOpen
        }
      )
    );


    restoreScrollPosition(
      scrollHost,
      scrollPosition
    );
  }
}

function actorFromOwnedDocument(
  documentValue
) {

  let current =
    documentValue ??
    null;


  while (current) {

    if (
      current.documentName ===
      "Actor"
    ) {

      return current;
    }


    /*
     * TokenDocument y otros documentos
     * vinculados al canvas pueden exponer
     * directamente el Actor runtime.
     *
     * Esto es importante para ActiveEffects
     * aplicados desde Tokens.
     */
    if (
      current.actor
        ?.documentName ===
      "Actor"
    ) {

      return current.actor;
    }


    current =
      current.parent ??
      null;
  }


  return null;
}

/* ============================================================
 * SCROLL STATE
 * ============================================================ */

function resolveSummaryScrollHost(
  element
) {

  return (
    element.closest(
      SUMMARY_SCROLL_HOST_SELECTOR
    ) ??
    element.closest(
      SUMMARY_HOST_SELECTOR
    ) ??
    null
  );
}

function captureScrollPosition(
  scrollHost
) {

  if (!scrollHost) {

    return {
      top: 0,
      left: 0
    };
  }


  return {
    top:
      scrollHost.scrollTop,

    left:
      scrollHost.scrollLeft
  };
}

function restoreScrollPosition(
  scrollHost,
  position
) {

  if (!scrollHost) {

    return;
  }


  const restore =
    () => {

      if (
        !scrollHost.isConnected
      ) {

        return;
      }


      scrollHost.scrollTop =
        position.top;


      scrollHost.scrollLeft =
        position.left;
    };


  /*
   * Primera restauración inmediata.
   */
  restore();


  /*
   * Segunda restauración después del layout.
   *
   * Evita que el navegador vuelva a reajustar
   * el scroll cuando el Summary recién creado
   * termina de ocupar su altura definitiva.
   */
  window.requestAnimationFrame(
    restore
  );
}

function trackApplicationScroll(
  application,
  scrollHost
) {

  if (
    !application ||
    !scrollHost ||
    TRACKED_SCROLL_HOSTS.has(
      scrollHost
    )
  ) {

    return;
  }


  scrollHost.addEventListener(
    "scroll",
    () => {

      if (
        !scrollHost.isConnected
      ) {

        return;
      }


      APPLICATION_SCROLL_STATE.set(
        application,
        captureScrollPosition(
          scrollHost
        )
      );
    },
    {
      passive:
        true
    }
  );


  TRACKED_SCROLL_HOSTS.add(
    scrollHost
  );
}

function restoreApplicationScroll(
  application,
  scrollHost
) {

  if (
    !application ||
    !scrollHost
  ) {

    return;
  }


  const position =
    APPLICATION_SCROLL_STATE.get(
      application
    );


  if (!position) {

    return;
  }


  restoreScrollPosition(
    scrollHost,
    position
  );
}

/* ============================================================
 * SHEET
 * ============================================================ */

function onRenderApplicationV2(
  application,
  element
) {

  const pokemon =
    application
      ?.document;


  if (
    !(
      application instanceof
        PokemonActorSheet
    ) ||
    !(element instanceof HTMLElement) ||
    !isPokemonActor(
      pokemon
    )
  ) {

    return;
  }


  const host =
    element.querySelector(
      SUMMARY_HOST_SELECTOR
    );


  if (!host) {

    return;
  }


  const scrollHost =
    resolveSummaryScrollHost(
      host
    );


  host.replaceChildren(
    buildPokemonSummary(
      pokemon
    )
  );


  /*
   * El scroll host puede ser un elemento completamente
   * nuevo después de un render de ApplicationV2.
   *
   * Primero conectamos el nuevo elemento al estado
   * persistente de esta instancia de Sheet.
   */
  trackApplicationScroll(
    application,
    scrollHost
  );


  /*
   * Después restauramos la última posición conocida.
   *
   * restoreScrollPosition() ya realiza una restauración
   * inmediata y otra en requestAnimationFrame.
   */
  restoreApplicationScroll(
    application,
    scrollHost
  );
}

function onCloseApplicationV2(
  application
) {

  if (
    !(
      application instanceof
        PokemonActorSheet
    )
  ) {

    return;
  }


  APPLICATION_SCROLL_STATE.delete(
    application
  );
}

/* ============================================================
 * LIVE REFRESH
 * ============================================================ */

function schedulePokemonSummaryRefresh(
  pokemon
) {

  if (
    !isPokemonActor(
      pokemon
    )
  ) {

    return;
  }


  window.requestAnimationFrame(
    () => {

      refreshRenderedPokemonSummaries(
        pokemon
      );
    }
  );
}

function onUpdateActor(
  actor
) {

  schedulePokemonSummaryRefresh(
    actor
  );
}

function onOwnedDocumentChange(
  documentValue
) {

  const pokemon =
    actorFromOwnedDocument(
      documentValue
    );


  schedulePokemonSummaryRefresh(
    pokemon
  );
}

/* ============================================================
 * REGISTER
 * ============================================================ */

export function registerPokemonSheetUi() {

  Hooks.on(
    "renderApplicationV2",
    onRenderApplicationV2
  );

  Hooks.on(
    "closeApplicationV2",
    onCloseApplicationV2
  );

  Hooks.on(
    "updateActor",
    onUpdateActor
  );


  Hooks.on(
    "createItem",
    onOwnedDocumentChange
  );

  Hooks.on(
    "updateItem",
    onOwnedDocumentChange
  );

  Hooks.on(
    "deleteItem",
    onOwnedDocumentChange
  );


  Hooks.on(
    "createActiveEffect",
    onOwnedDocumentChange
  );

  Hooks.on(
    "updateActiveEffect",
    onOwnedDocumentChange
  );

  Hooks.on(
    "deleteActiveEffect",
    onOwnedDocumentChange
  );
}
