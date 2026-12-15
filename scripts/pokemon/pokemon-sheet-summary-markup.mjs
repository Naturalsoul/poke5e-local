import { escapeHtml } from "../core/html.mjs";
import { bondMarkup } from "./pokemon-bond-service.mjs";
import { activeAbilityButton } from "../abilities/active-ability-service.mjs";
import { getPokemonExperienceState } from "./pokemon-experience-service.mjs";
import {
  getPokemonMoveLimit,
  getPokemonKnownMoves,
  getPokemonStruggleMove,
} from "../moves/pokemon-move-service.mjs";
import { getPokemonNature } from "./nature-runtime.mjs";
import { getPokemonShinyState } from "./shiny-runtime.mjs";
import { getPokemonGender } from "./gender-runtime.mjs";
import {
  DEFAULT_IMAGE,
  MODULE_ID,
  SIZE_LABELS,
  formatDexNumber,
  formatSr,
  hpPercent,
  htmlToText,
  pokemonActiveAbility,
  pokemonHp,
  pokemonInitiative,
  pokemonMovement,
  pokemonTypes,
  signedNumber,
} from "./pokemon-sheet-data.mjs";
import {
  natureMarkup,
  pokemonGenderMarkup,
  pokemonNameMarkup,
  pokemonTypesMarkup,
  shinyMarkup,
} from "./pokemon-sheet-identity-markup.mjs";
import {
  experienceMarkup,
  initiativeMarkup,
  matchupGroupMarkup,
  movementMarkup,
  pokemonMatchups,
  statsMarkup,
} from "./pokemon-sheet-stats-markup.mjs";
import { moveCardMarkup, struggleMarkup } from "./pokemon-sheet-moves-markup.mjs";

function pokemonSizeLabel(pokemon, language) {
  const size = String(pokemon.system?.traits?.size ?? "");

  return (SIZE_LABELS[language]?.[size] ?? size) || "—";
}

function toolbarMarkup(trainer, labels, technicalOpen) {
  return `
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
                aria-expanded="${technicalOpen ? "true" : "false"}"
                class="${technicalOpen ? "is-active" : ""}"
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
  `;
}

function identityMarkup(pokemon, sizeLabel, labels, language) {
  const level = Number(pokemon.flags?.[MODULE_ID]?.level ?? 1);

  return `
      <div class="poke5e-pokemon-summary__identity">

        <small>
          ${escapeHtml(labels.data)}
        </small>

        ${pokemonNameMarkup(pokemon, labels)}

        <div class="poke5e-pokemon-summary__identity-meta">

          <strong class="poke5e-pokemon-meta-chip">
            ${escapeHtml(labels.level)}
            ${level}
          </strong>

          <span class="poke5e-pokemon-meta-chip">
            ${escapeHtml(sizeLabel)}
          </span>

          ${pokemonGenderMarkup(pokemon, getPokemonGender(pokemon), labels, language)}

          ${shinyMarkup(getPokemonShinyState(pokemon), labels)}

        </div>


        <div class="poke5e-pokemon-summary__types">

          ${pokemonTypesMarkup(pokemonTypes(pokemon), language, labels)}

        </div>

        ${natureMarkup(getPokemonNature(pokemon), labels, language)}

        ${bondMarkup(pokemon)}

      </div>
  `;
}

function hpMarkup(pokemon, labels) {
  const hp = pokemonHp(pokemon);

  return `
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

        ${experienceMarkup(getPokemonExperienceState(pokemon), labels)}

      </div>
  `;
}

export function heroMarkup(pokemon, { trainer, technicalOpen, labels, language }) {
  const sizeLabel = pokemonSizeLabel(pokemon, language);

  return `
    <header class="poke5e-pokemon-summary__hero">

      <div class="poke5e-pokemon-summary__dex">
        ${escapeHtml(formatDexNumber(pokemon.flags?.[MODULE_ID]?.dexNumber))}
      </div>

      ${toolbarMarkup(trainer, labels, technicalOpen)}

      <div class="poke5e-pokemon-summary__portrait">

        <img
          src="${escapeHtml(pokemon.img || DEFAULT_IMAGE)}"
          alt="${escapeHtml(pokemon.name)}"
        >

      </div>


      ${identityMarkup(pokemon, sizeLabel, labels, language)}

      ${hpMarkup(pokemon, labels)}

    </header>
  `;
}

export function statsPanelMarkup(pokemon, labels) {
  return `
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
          ${statsMarkup(pokemon, labels)}
        </div>

      </section>
  `;
}

export function battlePanelMarkup(pokemon, trainer, labels, language) {
  const flags = pokemon.flags?.[MODULE_ID] ?? {};

  const ac = Number(
    pokemon.system?.attributes?.ac?.value ?? pokemon.system?.attributes?.ac?.flat ?? 0,
  );

  const pb = Number(flags.proficiencyBonus ?? flags.proficiency ?? 0);

  return `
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
              ${escapeHtml(formatSr(flags.sr))}
            </strong>
          </div>

          <div>
            <span>${escapeHtml(labels.size)}</span>
            <strong>${escapeHtml(pokemonSizeLabel(pokemon, language))}</strong>
          </div>

          <div>
            <span>${escapeHtml(labels.trainer)}</span>
            <strong>
              ${escapeHtml(trainer?.name ?? labels.noTrainer)}
            </strong>
          </div>

          <div class="poke5e-pokemon-battle-grid__movement">

            <span>
              ${escapeHtml(labels.movement)}
            </span>

            ${movementMarkup(pokemonMovement(pokemon, labels), labels)}

          </div>

          ${initiativeMarkup(pokemonInitiative(pokemon), labels)}

        </div>

      </section>
  `;
}

function deleteAbilityMarkup(ability, labels) {
  return `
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
  `;
}

export function abilityPanelMarkup(pokemon, labels) {
  const ability = pokemonActiveAbility(pokemon);

  return `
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
                  src="${escapeHtml(ability.img || DEFAULT_IMAGE)}"
                  alt=""
                >


                <div>

                  <div class="poke5e-pokemon-ability__heading">

                    <button
                      type="button"
                      class="poke5e-pokemon-ability__details"
                      data-pokemon-sheet-action="item-open"
                      data-item-id="${escapeHtml(ability.id)}"
                      title="${escapeHtml(`${labels.details}: ${ability.name}`)}"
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

                    ${game.user.isGM ? deleteAbilityMarkup(ability, labels) : ""}

                  </div>


                  <p>
                    ${escapeHtml(htmlToText(ability.system?.description?.value))}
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
  `;
}

export function matchupsPanelMarkup(pokemon, labels, language) {
  const matchups = pokemonMatchups(pokemon);

  return `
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

          ${matchupGroupMarkup(labels.resistances, matchups.resistances, language)}

          ${matchupGroupMarkup(labels.weaknesses, matchups.weaknesses, language)}

          ${
            matchups.immunities.length
              ? matchupGroupMarkup(labels.immunities, matchups.immunities, language)
              : ""
          }
          ${
            [...matchups.resistances, ...matchups.weaknesses].some(entry => entry.storingPower)
              ? `<small class="poke5e-pokemon-matchup-note">* ${escapeHtml(labels.storingPower)}</small>`
              : ""
          }
        </div>

      </section>
  `;
}

export function movesPanelMarkup(pokemon, labels, language) {
  const knownMoves = getPokemonKnownMoves(pokemon);

  const struggle = getPokemonStruggleMove(pokemon);

  return `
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
            ${knownMoves.length}/${getPokemonMoveLimit(pokemon)}
          </strong>

        </header>


        <div class="poke5e-pokemon-moves">

          ${knownMoves.map(move => moveCardMarkup(move, labels, language)).join("")}

        </div>


        ${struggle ? struggleMarkup(struggle, labels) : ""}

      </section>
  `;
}
