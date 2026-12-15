import { escapeHtml } from "../core/html.mjs";
import { getPokemonTrainerUuid } from "../trainer/trainer-party-service.mjs";
import { canCurrentUserEditPokemonAbilityScores, getPokemonPermanentAbilityScores } from "../abilities/pokemon-ability-score-service.mjs";
import { applyStoringPowerMatchups } from "../trainer/trainer-path-effects.mjs";
import { ABILITY_IDS, DEFAULT_IMAGE, LABELS, MODULE_ID, SKILL_DEFINITIONS, formatDexNumber, formatSr, signedNumber } from "./pokemon-sheet-data.mjs";
import { typeBadgeMarkup } from "./pokemon-sheet-identity-markup.mjs";

export function movementMarkup(
  movement,
  labels
) {

  const entriesMarkup =
    movement.entries.length
      ? movement.entries
          .map(
            entry => `
              <span
                class="poke5e-pokemon-movement__entry"
                title="${escapeHtml(entry.label)}"
              >

                <i
                  class="${escapeHtml(entry.icon)}"
                  aria-hidden="true"
                ></i>

                <strong>
                  ${escapeHtml(entry.value)}
                </strong>

                <small>
                  ${escapeHtml(entry.units)}
                </small>

              </span>
            `
          )
          .join("")
      : `
        <span class="poke5e-pokemon-empty">
          —
        </span>
      `;


  const hoverMarkup =
    movement.hover
      ? `
        <span
          class="
            poke5e-pokemon-movement__entry
            poke5e-pokemon-movement__entry--hover
          "
          title="${escapeHtml(labels.hover)}"
        >

          <i
            class="fa-solid fa-wind"
            aria-hidden="true"
          ></i>

          <strong>
            ${escapeHtml(labels.hover)}
          </strong>

        </span>
      `
      : "";


  return `
    <div class="poke5e-pokemon-movement">

      ${entriesMarkup}

      ${hoverMarkup}

    </div>
  `;
}

export function initiativeMarkup(
  initiative,
  labels
) {

  const total =
    initiative.total == null
      ? "—"
      : signedNumber(
          initiative.total
        );


  const abilityId =
    String(
      initiative.abilityId ??
      ""
    )
      .trim()
      .toUpperCase();


  return `
    <button
      type="button"
      class="poke5e-pokemon-initiative"
      data-pokemon-sheet-action="initiative-roll"
      title="${escapeHtml(labels.rollInitiative)}"
      aria-label="${escapeHtml(labels.rollInitiative)}"
    >

      <span class="poke5e-pokemon-initiative__label">

        <i
          class="fa-solid fa-dice-d20"
          aria-hidden="true"
        ></i>

        <span>
          ${escapeHtml(labels.initiative)}
        </span>

      </span>


      <strong>
        ${escapeHtml(total)}
      </strong>


      <small>
        ${escapeHtml(abilityId)}
      </small>

    </button>
  `;
}

export function experienceMarkup(
  experience,
  labels
) {

  const percent =
    Math.max(
      0,
      Math.min(
        100,
        Number(
          experience.percent
        ) ||
        0
      )
    );


  const thresholdMarkup =
    experience.isMaxLevel
      ? `
        <span class="poke5e-pokemon-experience__max">
          ${escapeHtml(labels.maxLevel)}
        </span>
      `
      : `
        <span>
          /
          ${escapeHtml(
            experience.nextLevelXp
          )}
        </span>
      `;


  let remainingMarkup =
    !experience.isMaxLevel &&
    !experience.readyToLevel
      ? `
        <small>
          ${escapeHtml(labels.experienceRemaining)}
          ${escapeHtml(experience.xpRemaining)}
          XP
        </small>
      `
      : "";


  if (
    experience.atLevelCap &&
    !experience.isMaxLevel
  ) {

    remainingMarkup = `
      <small class="poke5e-pokemon-experience__cap">
        ${escapeHtml(labels.atLevelCap(experience.levelCap))}
      </small>
    `;
  }


  const readyMarkup =
    game.user.isGM &&
    experience.readyToLevel
      ? `
        <strong class="poke5e-pokemon-experience__ready">

          <i
            class="fa-solid fa-star"
            aria-hidden="true"
          ></i>

          ${escapeHtml(labels.readyToLevel)}

        </strong>
      `
      : "";


  return `
    <section
      class="poke5e-pokemon-experience"
      data-ready-to-level="${
        experience.readyToLevel
          ? "true"
          : "false"
      }"
      data-max-level="${
        experience.isMaxLevel
          ? "true"
          : "false"
      }"
    >

      <div class="poke5e-pokemon-experience__header">

        <div class="poke5e-pokemon-experience__label">

          <i
            class="fa-solid fa-chart-line"
            aria-hidden="true"
          ></i>

          <strong>
            ${escapeHtml(labels.experience)}
          </strong>

        </div>


        <div class="poke5e-pokemon-experience__value">

          <span>
            EXP
          </span>

          <input
            type="text"
            inputmode="numeric"
            autocomplete="off"
            value="${escapeHtml(experience.total)}"
            data-pokemon-sheet-field="experience"
            data-experience-current="${escapeHtml(experience.total)}"
            title="${escapeHtml(labels.editExperience)}"
            aria-label="${escapeHtml(labels.editExperience)}"
          >

          ${thresholdMarkup}

        </div>

      </div>


      <div class="poke5e-pokemon-experience__track">

        <span
          style="width: ${percent}%"
        ></span>

      </div>


      <div class="poke5e-pokemon-experience__footer">

        ${remainingMarkup}

        ${readyMarkup}

      </div>

    </section>
  `;
}

function technicalValueMarkup(
  label,
  value
) {

  return `
    <div class="poke5e-pokemon-technical__field">

      <span>
        ${escapeHtml(label)}
      </span>

      <code>
        ${escapeHtml(
          value ??
          "—"
        )}
      </code>

    </div>
  `;
}

export function technicalDetailsMarkup({
  pokemon,
  trainer,
  flags,
  primaryType,
  knownMoves,
  moveLimit,
  labels,
  open
}) {

  if (
    !game.user.isGM
  ) {

    return "";
  }


  const trainerUuid =
    getPokemonTrainerUuid(
      pokemon
    );


  const sheetClass =
    pokemon.getFlag(
      "core",
      "sheetClass"
    );


  return `
    <section
      class="poke5e-pokemon-technical"
      data-pokemon-technical-panel
      ${open ? "" : "hidden"}
    >

      <header>

        <i
          class="fa-solid fa-code"
          aria-hidden="true"
        ></i>

        <strong>
          ${escapeHtml(labels.technicalData)}
        </strong>

      </header>


      <div class="poke5e-pokemon-technical__grid">

        ${technicalValueMarkup(
          labels.actorId,
          pokemon.id
        )}

        ${technicalValueMarkup(
          labels.actorUuid,
          pokemon.uuid
        )}

        ${technicalValueMarkup(
          labels.actorType,
          pokemon.type
        )}

        ${technicalValueMarkup(
          labels.sourceId,
          flags.sourceId
        )}

        ${technicalValueMarkup(
          "Dex",
          formatDexNumber(
            flags.dexNumber
          )
        )}

        ${technicalValueMarkup(
          labels.level,
          flags.level
        )}

        ${technicalValueMarkup(
          "SR",
          formatSr(
            flags.sr
          )
        )}

        ${technicalValueMarkup(
          labels.primaryTypeId,
          primaryType
        )}

        ${technicalValueMarkup(
          labels.activeAbilityId,
          flags.activeAbilityId
        )}

        ${technicalValueMarkup(
          labels.trainerUuid,
          trainerUuid ??
          trainer?.uuid
        )}

        ${technicalValueMarkup(
          labels.sheetClass,
          sheetClass
        )}

        ${technicalValueMarkup(
          labels.moveSlots,
          `${knownMoves.length}/${moveLimit}`
        )}

      </div>

    </section>
  `;
}

/* ============================================================
 * STATS
 * ============================================================ */

export function statsMarkup(
  pokemon,
  labels
) {

  const permanentScores =
    getPokemonPermanentAbilityScores(
      pokemon
    );


  const canEdit =
    canCurrentUserEditPokemonAbilityScores(
      pokemon
    );


  return ABILITY_IDS
    .map(
      abilityId => {

        const ability =
          pokemon.system
            ?.abilities
            ?.[abilityId];


        const effectiveValue =
          Number(
            ability?.value ??
            0
          );


        const permanentValue =
          Number(
            permanentScores[
              abilityId
            ] ??
            effectiveValue
          );


        const modifier =
          Number(
            ability?.mod ??
            0
          );


        const saveProficient =
          Boolean(
            ability
              ?.saveProf
              ?.hasProficiency
          );


        const checkTitle =
          `${labels.abilityCheck}: ${abilityId.toUpperCase()}`;


        const saveTitle =
          `${labels.savingThrow}: ${abilityId.toUpperCase()}`;


        const normalizedPermanentValue =
          Number.isFinite(
            permanentValue
          )
            ? permanentValue
            : 10;


        const normalizedEffectiveValue =
          Number.isFinite(
            effectiveValue
          )
            ? effectiveValue
            : null;


        const scoreTitle =
          `${labels.editAbilityScore}: ${abilityId.toUpperCase()} · ` +
          `${labels.effectiveAbilityScore}: ${
            normalizedEffectiveValue ??
            "—"
          }`;


        const scoreMarkup =
          canEdit
            ? `
              <div class="poke5e-pokemon-stat__score-editor">

                <input
                  type="number"
                  class="poke5e-pokemon-stat__score-input"
                  inputmode="numeric"
                  min="1"
                  max="30"
                  step="1"
                  value="${escapeHtml(normalizedPermanentValue)}"
                  data-pokemon-sheet-field="ability-score"
                  data-ability-id="${escapeHtml(abilityId)}"
                  data-ability-score-current="${escapeHtml(
                    normalizedPermanentValue
                  )}"
                  title="${escapeHtml(scoreTitle)}"
                  aria-label="${escapeHtml(scoreTitle)}"
                >

                <i
                  class="fa-solid fa-pen"
                  aria-hidden="true"
                ></i>

              </div>
            `
            : `
              <strong class="poke5e-pokemon-stat__score-value">
                ${
                  normalizedEffectiveValue ??
                  "—"
                }
              </strong>
            `;


        return `
          <article
            class="poke5e-pokemon-stat"
            data-ability-id="${escapeHtml(abilityId)}"
            data-save-proficient="${
              saveProficient
                ? "true"
                : "false"
            }"
            data-score-editable="${
              canEdit
                ? "true"
                : "false"
            }"
          >

            <header class="poke5e-pokemon-stat__header">

              <span class="poke5e-pokemon-stat__label">

                ${escapeHtml(
                  abilityId.toUpperCase()
                )}

                ${
                  saveProficient
                    ? `
                      <i
                        class="fa-solid fa-star"
                        title="${escapeHtml(labels.saveProficient)}"
                        aria-label="${escapeHtml(labels.saveProficient)}"
                      ></i>
                    `
                    : ""
                }

              </span>


              <span class="poke5e-pokemon-stat__modifier">

                <small>
                  MOD
                </small>

                <strong>
                  ${escapeHtml(
                    signedNumber(
                      modifier
                    )
                  )}
                </strong>

              </span>

            </header>


            <div class="poke5e-pokemon-stat__score">

              ${scoreMarkup}

            </div>


            <div class="poke5e-pokemon-stat__actions">

              <button
                type="button"
                data-pokemon-sheet-action="ability-roll"
                data-ability-id="${escapeHtml(abilityId)}"
                data-roll-type="check"
                title="${escapeHtml(checkTitle)}"
                aria-label="${escapeHtml(checkTitle)}"
              >

                <i
                  class="fa-solid fa-dice-d20"
                  aria-hidden="true"
                ></i>

                <span>
                  ${escapeHtml(labels.checkShort)}
                </span>

              </button>


              <button
                type="button"
                class="${
                  saveProficient
                    ? "is-proficient"
                    : ""
                }"
                data-pokemon-sheet-action="ability-roll"
                data-ability-id="${escapeHtml(abilityId)}"
                data-roll-type="save"
                title="${escapeHtml(saveTitle)}"
                aria-label="${escapeHtml(saveTitle)}"
              >

                <i
                  class="fa-solid fa-shield-halved"
                  aria-hidden="true"
                ></i>

                <span>
                  ${escapeHtml(labels.saveShort)}
                </span>

              </button>

            </div>

          </article>
        `;
      }
    )
    .join("");
}

export function pokemonSkills(
  pokemon,
  language
) {

  const systemSkills =
    pokemon.system
      ?.skills ??
    {};


  const rollData =
    typeof pokemon
      .getRollData ===
    "function"
      ? pokemon.getRollData()
      : {};


  const derivedSkills =
    rollData
      ?.skills ??
    {};


  return Object.entries(
    SKILL_DEFINITIONS
  )
    .map(
      (
        [
          skillId,
          definition
        ]
      ) => {

        const skill =
          systemSkills[
            skillId
          ];


        const proficiency =
          Number(
            skill?.value ??
            0
          );


        /*
         * El DataModel D&D puede contener
         * las 18 Skills aunque el Pokémon
         * no sea competente en ellas.
         *
         * Poke5e solo nos interesa aquí
         * cuando value > 0.
         */
        if (
          !skill ||
          !Number.isFinite(
            proficiency
          ) ||
          proficiency <= 0
        ) {

          return null;
        }


        const configuredAbility =
          String(
            skill.ability ??
            ""
          )
            .trim()
            .toLowerCase();


        const dndAbility =
          String(
            CONFIG.DND5E
              ?.skills
              ?.[skillId]
              ?.ability ??
            ""
          )
            .trim()
            .toLowerCase();


        const abilityId =
          configuredAbility ||
          dndAbility ||
          definition.ability;


        const total =
          Number(
            derivedSkills
              ?.[skillId]
              ?.total
          );


        return {
          id:
            skillId,

          name:
            definition[
              language
            ] ??
            definition.en,

          abilityId,

          proficiency,

          expertise:
            proficiency >= 2,

          total:
            Number.isFinite(
              total
            )
              ? total
              : null
        };
      }
    )
    .filter(Boolean)
    .sort(
      (
        left,
        right
      ) =>
        left.name.localeCompare(
          right.name,
          language
        )
    );
}

function skillMarkup(
  skill,
  labels
) {

  const proficiencyLabel =
    skill.expertise
      ? labels.skillExpertise
      : labels.skillProficient;


  const proficiencyIcon =
    skill.expertise
      ? "fa-solid fa-star"
      : "fa-solid fa-circle";


  const expertiseClass =
    skill.expertise
      ? " poke5e-pokemon-skill--expertise"
      : "";


  const title =
    `${labels.rollSkill}: ${skill.name}`;


  const total =
    skill.total == null
      ? "—"
      : signedNumber(
          skill.total
        );


  return `
    <button
      type="button"
      class="poke5e-pokemon-skill${expertiseClass}"
      data-pokemon-sheet-action="skill-roll"
      data-skill-id="${escapeHtml(skill.id)}"
      title="${escapeHtml(title)}"
      aria-label="${escapeHtml(title)}"
    >

      <span class="poke5e-pokemon-skill__name">

        <i
          class="${escapeHtml(proficiencyIcon)}"
          title="${escapeHtml(proficiencyLabel)}"
          aria-label="${escapeHtml(proficiencyLabel)}"
        ></i>

        <span>
          ${escapeHtml(skill.name)}
        </span>

      </span>


      <strong>
        ${escapeHtml(total)}
      </strong>


      <small>
        ${escapeHtml(
          skill.abilityId.toUpperCase()
        )}
      </small>

    </button>
  `;
}

export function skillsPanelMarkup(
  skills,
  labels
) {

  if (
    !skills.length
  ) {

    return "";
  }


  return `
    <section
      class="
        poke5e-pokemon-panel
        poke5e-pokemon-panel--skills
      "
    >

      <header>

        <i
          class="fa-solid fa-list-check"
          aria-hidden="true"
        ></i>

        <h3>
          ${escapeHtml(labels.skills)}
        </h3>

      </header>


      <div class="poke5e-pokemon-skills">

        ${
          skills
            .map(
              skill =>
                skillMarkup(
                  skill,
                  labels
                )
            )
            .join("")
        }

      </div>

    </section>
  `;
}

/* ============================================================
 * CONCENTRATION
 * ============================================================ */

export function pokemonConcentrationMarkup(
  concentrations,
  labels
) {

  if (
    !concentrations.length
  ) {

    return "";
  }


  return `
    <section
      class="
        poke5e-pokemon-panel
        poke5e-pokemon-panel--concentration
      "
    >

      <header>

        <i
          class="fa-solid fa-brain"
          aria-hidden="true"
        ></i>

        <h3>
          ${escapeHtml(labels.concentration)}
        </h3>

      </header>


      <div class="poke5e-pokemon-concentrations">

        ${
          concentrations
            .map(
              concentration => `
                <article
                  class="poke5e-pokemon-concentration"
                  data-effect-id="${escapeHtml(
                    concentration.effectId
                  )}"
                >

                  <div class="poke5e-pokemon-concentration__icon">

                    <img
                      src="${escapeHtml(
                        concentration.img ||
                        DEFAULT_IMAGE
                      )}"
                      alt=""
                    >

                  </div>


                  <div class="poke5e-pokemon-concentration__body">

                    <small>
                      ${escapeHtml(
                        labels.concentrationMaintaining
                      )}
                    </small>

                    <strong>
                      ${escapeHtml(
                        concentration.name
                      )}
                    </strong>

                  </div>


                  ${
                    game.user.isGM
                      ? `
                        <button
                          type="button"
                          class="poke5e-pokemon-concentration__end"
                          data-pokemon-sheet-action="concentration-end"
                          data-effect-id="${escapeHtml(
                            concentration.effectId
                          )}"
                          title="${escapeHtml(
                            labels.endConcentration
                          )}"
                          aria-label="${escapeHtml(
                            labels.endConcentration
                          )}"
                        >

                          <i
                            class="fa-solid fa-xmark"
                            aria-hidden="true"
                          ></i>

                          <span>
                            ${escapeHtml(
                              labels.endConcentration
                            )}
                          </span>

                        </button>
                      `
                      : ""
                  }

                </article>
              `
            )
            .join("")
        }

      </div>

    </section>
  `;
}

/* ============================================================
 * STATUSES
 * ============================================================ */

function pokemonStatusKindLabel(
  status,
  labels
) {

  if (
    status.nonVolatile
  ) {

    return labels
      .nonVolatileStatus;
  }


  if (
    status.volatile
  ) {

    return labels
      .volatileStatus;
  }


  return labels
    .activeStatus;
}

export function pokemonStatusesMarkup({
  statuses,
  options,
  labels,
  canModify
}) {

  const activeIds =
    new Set(
      statuses.map(
        status =>
          status.id
      )
    );


  const available =
    options.filter(
      option =>
        !activeIds.has(
          option.id
        )
    );


  const statusMarkup =
    statuses.length
      ? statuses
          .map(
            status => {

              let kind = "other";
              if (status.nonVolatile) {kind = "non-volatile";} else if (status.volatile) {kind = "volatile";}


              return `
                <article
                  class="poke5e-pokemon-status"
                  data-status-id="${escapeHtml(status.id)}"
                  data-status-kind="${escapeHtml(kind)}"
                >

                  <div class="poke5e-pokemon-status__icon">

                    <img
                      src="${escapeHtml(
                        status.img ||
                        DEFAULT_IMAGE
                      )}"
                      alt=""
                    >

                  </div>


                  <div class="poke5e-pokemon-status__body">

                    <strong>
                      ${escapeHtml(status.name)}
                    </strong>

                    <small>
                      ${escapeHtml(
                        pokemonStatusKindLabel(
                          status,
                          labels
                        )
                      )}
                    </small>

                  </div>


                  ${
                    canModify
                      ? `
                        <button
                          type="button"
                          class="poke5e-pokemon-status__remove"
                          data-pokemon-sheet-action="status-remove"
                          data-effect-id="${escapeHtml(status.effectId)}"
                          title="${escapeHtml(
                            `${labels.removeStatus}: ${status.name}`
                          )}"
                          aria-label="${escapeHtml(
                            `${labels.removeStatus}: ${status.name}`
                          )}"
                        >

                          <i
                            class="fa-solid fa-xmark"
                            aria-hidden="true"
                          ></i>

                        </button>
                      `
                      : ""
                  }

                </article>
              `;
            }
          )
          .join("")
      : `
        <div class="poke5e-pokemon-statuses__empty">

          <span class="poke5e-pokemon-statuses__empty-icon">

            <i
              class="fa-solid fa-heart-pulse"
              aria-hidden="true"
            ></i>

          </span>

          <div>

            <strong>
              ${escapeHtml(labels.noStatuses)}
            </strong>

            <small>
              ${escapeHtml(labels.activeStatus)}
            </small>

          </div>

        </div>
      `;


  const addMarkup =
    canModify
      ? `
        <label class="poke5e-pokemon-status-add">

          <i
            class="fa-solid fa-plus"
            aria-hidden="true"
          ></i>

          <select
            data-pokemon-sheet-field="status-add"
            aria-label="${escapeHtml(labels.addStatus)}"
            title="${escapeHtml(labels.addStatus)}"
            ${available.length ? "" : "disabled"}
          >

            <option
              value=""
              selected
              disabled
            >
              ${escapeHtml(labels.addStatus)}
            </option>

            ${
              available
                .map(
                  option => `
                    <option value="${escapeHtml(option.id)}">
                      ${escapeHtml(option.name)}
                    </option>
                  `
                )
                .join("")
            }

          </select>

        </label>
      `
      : "";


  return `
    <section
      class="
        poke5e-pokemon-panel
        poke5e-pokemon-panel--statuses
      "
    >

      <header>

        <i
          class="fa-solid fa-heart-pulse"
          aria-hidden="true"
        ></i>

        <h3>
          ${escapeHtml(labels.statuses)}
        </h3>


        <span class="poke5e-pokemon-statuses__count">

          ${statuses.length}

          <small>
            ${
              statuses.length ===
                1
                ? "ACTIVE"
                : "ACTIVE"
            }
          </small>

        </span>


        ${addMarkup}

      </header>


      <div class="poke5e-pokemon-statuses">

        ${statusMarkup}

      </div>

    </section>
  `;
}

/* ============================================================
 * MATCHUPS
 * ============================================================ */

export function pokemonMatchups(
  pokemon
) {

  const defenses =
    pokemon.getFlag(
      MODULE_ID,
      "defenses"
    );


  if (
    !defenses ||
    typeof defenses !==
      "object"
  ) {

    return {
      immunities: [],
      resistances: [],
      weaknesses: []
    };
  }


  const result = {
    immunities: [],
    resistances: [],
    weaknesses: []
  };


  for (
    const [
      type,
      rawMultiplier
    ]
    of Object.entries(
      defenses
    )
  ) {

    const multiplier =
      Number(
        rawMultiplier
      );


    if (
      !Number.isFinite(
        multiplier
      )
    ) {

      continue;
    }


    if (
      multiplier === 0
    ) {

      result.immunities.push({
        type,
        multiplier:
          "0"
      });

      continue;
    }


    /*
     * Poke5e no acumula resistencias
     * hasta ×0.25 / ×0.125.
     *
     * Cualquier resultado inferior a 1
     * se considera Resistance: ×0.5.
     */
    if (
      multiplier < 1
    ) {

      result.resistances.push({
        type,
        multiplier:
          "½"
      });

      continue;
    }


    /*
     * Poke5e no acumula vulnerabilidades
     * hasta ×4 / ×8.
     *
     * Cualquier resultado superior a 1
     * se considera Vulnerability: ×2.
     */
    if (
      multiplier > 1
    ) {

      result.weaknesses.push({
        type,
        multiplier:
          "2"
      });
    }
  }

  applyStoringPowerMatchups(
    pokemon,
    result
  );

  return result;
}

export function matchupGroupMarkup(
  title,
  entries,
  language
) {

  const content =
    entries.length
      ? entries
          .map(
            entry =>
              typeBadgeMarkup(
                entry.type,
                language,
                entry.multiplier,
                entry.storingPower ? LABELS[language].storingPower : null
              )
          )
          .join("")
      : `
        <span class="poke5e-pokemon-empty">
          ${
            LABELS[
              language
            ].none
          }
        </span>
      `;


  return `
    <div class="poke5e-pokemon-matchup-group">

      <strong>
        ${escapeHtml(title)}
      </strong>

      <div>
        ${content}
      </div>

    </div>
  `;
}
