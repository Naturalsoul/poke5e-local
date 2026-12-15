import { escapeHtml } from "../core/html.mjs";
import { ABILITY_IDS, DEFAULT_IMAGE, MODULE_ID, normalizeType } from "./pokemon-sheet-data.mjs";
import { typeBadgeMarkup } from "./pokemon-sheet-identity-markup.mjs";

/* ============================================================
 * MOVES
 * ============================================================ */

function getMoveActivities(
  move
) {

  const activities =
    move.system
      ?.activities;


  if (
    !activities ||
    typeof activities.values !==
      "function"
  ) {

    return [];
  }


  return Array.from(
    activities.values()
  ).filter(
    activity =>
      activity?.canUse !== false
  );
}

function activityAttackScope(
  activity
) {

  const scope =
    String(
      activity?.attack
        ?.type
        ?.value ??
      ""
    )
      .trim()
      .toLowerCase();


  return (
    scope === "melee" ||
    scope === "ranged"
  )
    ? scope
    : null;
}

function hasAttackScopeVariants(
  activities
) {

  const scopes =
    new Set(
      activities
        .map(
          activityAttackScope
        )
        .filter(Boolean)
    );


  return scopes.size > 1;
}

function activityLabel(
  move,
  activity,
  labels
) {

  const scope =
    activityAttackScope(
      activity
    );


  if (
    activity?.type ===
      "attack" &&
    scope
  ) {

    return labels[
      scope
    ];
  }


  const activityName =
    String(
      activity?.name ??
      ""
    ).trim();


  const moveName =
    String(
      move.name ??
      ""
    ).trim();


  if (
    activityName &&
    moveName &&
    activityName !==
      moveName
  ) {

    const prefix =
      `${moveName} — `;


    return activityName.startsWith(
      prefix
    )
      ? activityName.slice(
          prefix.length
        )
      : activityName;
  }


  return (
    labels[
      activity?.type
    ] ??
    labels.use
  );
}

function activityIcon(
  activity
) {

  const scope =
    activityAttackScope(
      activity
    );


  if (
    scope ===
    "melee"
  ) {

    return "fa-solid fa-hand-fist";
  }


  if (
    scope ===
    "ranged"
  ) {

    return "fa-solid fa-crosshairs";
  }


  if (
    activity?.type ===
    "save"
  ) {

    return "fa-solid fa-shield-halved";
  }


  if (
    activity?.type ===
    "attack"
  ) {

    return "fa-solid fa-dice-d20";
  }


  return "fa-solid fa-sparkles";
}

function activityRange(
  activity
) {

  const value =
    activity?.range
      ?.value;


  const units =
    activity?.range
      ?.units;


  if (!value) {

    return "—";
  }


  return `${value}${
    units
      ? ` ${units}`
      : ""
  }`;
}

function moveActivityButtonMarkup(
  move,
  activity,
  labels,
  compactAttackScopes
) {

  const scope =
    compactAttackScopes
      ? activityAttackScope(
          activity
        )
      : null;


  const label =
    scope
      ? labels[
          scope
        ]
      : activityLabel(
          move,
          activity,
          labels
        );


  const icon =
    activityIcon(
      activity
    );


  const title =
    scope
      ? `${move.name} — ${label}`
      : (
          activity.name ||
          move.name
        );


  const compactClass =
    scope
      ? " poke5e-pokemon-move-card__activity--scope"
      : "";


  return `
    <button
      type="button"
      class="
        poke5e-pokemon-move-card__activity
        ${compactClass}
      "
      data-pokemon-sheet-action="move-use"
      data-move-id="${escapeHtml(move.id)}"
      data-activity-id="${escapeHtml(activity.id)}"
      title="${escapeHtml(title)}"
      aria-label="${escapeHtml(title)}"
    >

      <i
        class="${escapeHtml(icon)}"
        aria-hidden="true"
      ></i>

      ${
        scope
          ? ""
          : `
            <span>
              ${escapeHtml(label)}
            </span>

            <small>
              ${escapeHtml(
                activityRange(
                  activity
                )
              )}
            </small>
          `
      }

    </button>
  `;
}

function moveActivityButtonsMarkup(
  move,
  labels
) {

  const activities =
    getMoveActivities(
      move
    );


  if (
    !activities.length
  ) {

    return `
      <span class="poke5e-pokemon-move-card__unavailable">
        ${escapeHtml(labels.noActivity)}
      </span>
    `;
  }


  const compactAttackScopes =
    hasAttackScopeVariants(
      activities
    );


  return activities
    .map(
      activity =>
        moveActivityButtonMarkup(
          move,
          activity,
          labels,
          compactAttackScopes
        )
    )
    .join("");
}

function movePp(
  move
) {

  const max =
    Number(
      move.system
        ?.uses
        ?.max ??
      move.getFlag(
        MODULE_ID,
        "pp"
      ) ??
      0
    );


  if (
    !Number.isFinite(
      max
    ) ||
    max <= 0
  ) {

    return {
      current:
        "∞",

      max:
        "∞"
    };
  }


  const spent =
    Number(
      move.system
        ?.uses
        ?.spent ??
      0
    );


  const normalizedSpent =
    Number.isFinite(
      spent
    )
      ? spent
      : 0;


  return {
    current:
      Math.max(
        0,
        max -
          normalizedSpent
      ),

    max
  };
}

function movePowerAbilities(
  move
) {

  const definition =
    move.getFlag(
      MODULE_ID,
      "moveDefinition"
    );


  const configured =
    Array.isArray(
      definition
        ?.powerAbilities
    )
      ? definition
          .powerAbilities
      : [];


  const abilities =
    configured
      .map(
        abilityId =>
          normalizeType(
            abilityId
          )
      )
      .filter(
        abilityId =>
          ABILITY_IDS.includes(
            abilityId
          )
      );


  if (abilities.length) {

    return [
      ...new Set(
        abilities
      )
    ];
  }


  /*
   * Struggle es especial.
   *
   * Su característica ya fue resuelta por el
   * builder y está persistida en metadata.
   * La UI solo la consume; no recalcula reglas.
   */
  const struggleAbility =
    normalizeType(
      move.getFlag(
        MODULE_ID,
        "struggle"
      )
        ?.ability
    );


  return ABILITY_IDS.includes(
    struggleAbility
  )
    ? [
        struggleAbility
      ]
    : [];
}

function movePowerAbilitiesMarkup(
  move,
  labels
) {

  const abilities =
    movePowerAbilities(
      move
    );


  if (!abilities.length) {

    return "";
  }


  return `
    <span
      class="poke5e-pokemon-move-power"
      title="${escapeHtml(labels.movePowerAbilities)}"
      aria-label="${escapeHtml(labels.movePowerAbilities)}"
    >

      <span class="poke5e-pokemon-move-power__label">
        STAT
      </span>

      <span class="poke5e-pokemon-move-power__values">

        ${
          abilities
            .map(
              abilityId => `
                <strong
                  class="poke5e-pokemon-move-power__ability"
                  data-ability="${escapeHtml(abilityId)}"
                >
                  ${escapeHtml(
                    abilityId.toUpperCase()
                  )}
                </strong>
              `
            )
            .join("")
        }

      </span>

    </span>
  `;
}

export function moveCardMarkup(
  move,
  labels,
  language
) {

  const type =
    normalizeType(
      move.getFlag(
        MODULE_ID,
        "moveType"
      )
    ) ||
    "typeless";


  const pp =
    movePp(
      move
    );


  const editablePp =
    Number.isFinite(
      pp.current
    ) &&
    Number.isFinite(
      pp.max
    );


  const ppMarkup =
    editablePp
      ? `
        <span class="poke5e-pokemon-move-card__pp">

          <span>
            PP
          </span>

          <input
            type="number"
            inputmode="numeric"
            min="0"
            max="${escapeHtml(pp.max)}"
            step="1"
            value="${escapeHtml(pp.current)}"
            data-pokemon-sheet-field="move-pp"
            data-move-id="${escapeHtml(move.id)}"
            data-move-pp-current="${escapeHtml(pp.current)}"
            title="${escapeHtml(labels.editMovePp)}"
            aria-label="${escapeHtml(
              `${labels.editMovePp}: ${move.name}`
            )}"
          >

          <strong>
            /
            ${escapeHtml(pp.max)}
          </strong>

        </span>
      `
      : `
        <span class="poke5e-pokemon-move-card__pp">

          <span>
            PP
          </span>

          <strong>
            ∞
          </strong>

        </span>
      `;


  return `
    <article
      class="poke5e-pokemon-move-card"
      data-move-type="${escapeHtml(type)}"
      data-move-id="${escapeHtml(move.id)}"
      title="${escapeHtml(move.name)}"
    >

      <img
        src="${escapeHtml(
          move.img ||
          DEFAULT_IMAGE
        )}"
        alt=""
      >


      <div class="poke5e-pokemon-move-card__body">

        <div class="poke5e-pokemon-move-card__heading">

          <button
            type="button"
            class="poke5e-pokemon-move-card__details"
            data-pokemon-sheet-action="item-open"
            data-item-id="${escapeHtml(move.id)}"
            title="${escapeHtml(
              `${labels.details}: ${move.name}`
            )}"
          >

            <span>
              ${escapeHtml(move.name)}
            </span>

            <i
              class="fa-solid fa-circle-info"
              aria-hidden="true"
            ></i>

          </button>


          ${
            game.user.isGM
              ? `
                <button
                  type="button"
                  class="poke5e-pokemon-item-delete"
                  data-pokemon-sheet-action="item-delete"
                  data-item-id="${escapeHtml(move.id)}"
                  title="${escapeHtml(labels.deleteMove)}"
                  aria-label="${escapeHtml(labels.deleteMove)}"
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


        <div class="poke5e-pokemon-move-card__meta">

          ${typeBadgeMarkup(
            type,
            language
          )}

          ${ppMarkup}

          ${movePowerAbilitiesMarkup(
            move,
            labels
          )}

        </div>

      </div>


      <div class="poke5e-pokemon-move-card__activities">

        ${moveActivityButtonsMarkup(
          move,
          labels
        )}

      </div>

    </article>
  `;
}

export function struggleMarkup(
  struggle,
  labels
) {

  return `
    <div class="poke5e-pokemon-struggle">

      <span>
        ${escapeHtml(labels.defaultMove)}
      </span>

      <img
        src="${escapeHtml(
          struggle.img ||
          DEFAULT_IMAGE
        )}"
        alt=""
      >

      <button
        type="button"
        class="poke5e-pokemon-struggle__details"
        data-pokemon-sheet-action="item-open"
        data-item-id="${escapeHtml(struggle.id)}"
        title="${escapeHtml(
          `${labels.details}: ${struggle.name}`
        )}"
      >

        <span>
          ${escapeHtml(struggle.name)}
        </span>

        <i
          class="fa-solid fa-circle-info"
          aria-hidden="true"
        ></i>

      </button>

      <small>
        PP ∞
      </small>

      ${movePowerAbilitiesMarkup(
        struggle,
        labels
      )}

      <div class="poke5e-pokemon-struggle__activities">

        ${moveActivityButtonsMarkup(
          struggle,
          labels
        )}

      </div>

    </div>
  `;
}
