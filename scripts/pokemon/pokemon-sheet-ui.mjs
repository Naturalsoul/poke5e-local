import { getPokemonMoveLimit, getPokemonKnownMoves } from "../moves/pokemon-move-service.mjs";
import { isPokemonActor } from "../trainer/trainer-party-service.mjs";
import { PokemonActorSheet } from "./pokemon-actor-sheet.mjs";
import { activatePokemonSheetActions } from "./pokemon-sheet-actions.mjs";
import {
  canCurrentUserTransferPokemonHeldItem,
  getPokemonHeldItem,
} from "../items/pokemon-held-item-service.mjs";
import { canUsePokemonHeldItem } from "../items/pokemon-held-item-actions.mjs";
import { getPokemonShinyState } from "./shiny-runtime.mjs";
import {
  canCurrentUserModifyPokemonStatuses,
  getPokemonAppliedStatuses,
  getPokemonStatusOptions,
} from "./pokemon-status-service.mjs";
import { getPokemonConcentrations } from "./pokemon-concentration-service.mjs";
import { pokemonMoveEffectsMarkup } from "../moves/pokemon-move-effects.mjs";
import { getLanguage } from "../core/i18n.mjs";
import { applyPcLayout, currentPokemonSheetDesign } from "./pokemon-sheet-pc.mjs";
import {
  LABELS,
  MODULE_ID,
  pokemonHp,
  pokemonPrimaryType,
  pokemonTrainer,
} from "./pokemon-sheet-data.mjs";
import { heldItemPanelMarkup, shinyStateId } from "./pokemon-sheet-identity-markup.mjs";
import {
  pokemonConcentrationMarkup,
  pokemonSkills,
  pokemonStatusesMarkup,
  skillsPanelMarkup,
  technicalDetailsMarkup,
} from "./pokemon-sheet-stats-markup.mjs";
import {
  heroMarkup,
  statsPanelMarkup,
  battlePanelMarkup,
  abilityPanelMarkup,
  matchupsPanelMarkup,
  movesPanelMarkup,
} from "./pokemon-sheet-summary-markup.mjs";

const SUMMARY_CLASS = "poke5e-pokemon-summary";

const SUMMARY_HOST_SELECTOR = "[data-poke5e-pokemon-summary-host]";

const SUMMARY_SCROLL_HOST_SELECTOR = ".poke5e-pokemon-sheet__host";

const APPLICATION_SCROLL_STATE = new WeakMap();

const TRACKED_SCROLL_HOSTS = new WeakSet();

/* ============================================================
 * SUMMARY
 * ============================================================ */

function buildPokemonSummary(pokemon, { technicalOpen = false } = {}) {
  const language = getLanguage();

  const labels = LABELS[language];

  const flags = pokemon.flags?.[MODULE_ID] ?? {};

  const primaryType = pokemonPrimaryType(pokemon);

  const trainer = pokemonTrainer(pokemon);

  const shinyState = getPokemonShinyState(pokemon);

  const heldItem = getPokemonHeldItem(pokemon);

  const canTransferHeldItem = Boolean(
    heldItem && trainer && canCurrentUserTransferPokemonHeldItem(pokemon, trainer),
  );

  const root = document.createElement("section");

  root.className = SUMMARY_CLASS;

  root.dataset.pokemonId = pokemon.id;

  root.dataset.pokemonUuid = pokemon.uuid;

  root.dataset.pokemonType = primaryType;

  root.dataset.shinyState = shinyStateId(shinyState, shinyState?.isShiny);

  root.dataset.fainted = pokemonHp(pokemon).value <= 0 ? "true" : "false";

  root.dataset.technicalOpen = technicalOpen ? "true" : "false";

  root.innerHTML = `
    ${heroMarkup(pokemon, { trainer, technicalOpen, labels, language })}

    ${technicalDetailsMarkup({
      pokemon,
      trainer,
      flags,
      primaryType,
      knownMoves: getPokemonKnownMoves(pokemon),
      moveLimit: getPokemonMoveLimit(pokemon),
      labels,
      open: technicalOpen,
    })}

    <div class="poke5e-pokemon-summary__dashboard">

      ${pokemonConcentrationMarkup(getPokemonConcentrations(pokemon), labels)}

      ${pokemonMoveEffectsMarkup(pokemon, language)}

      ${pokemonStatusesMarkup({
        statuses: getPokemonAppliedStatuses(pokemon, language),

        options: getPokemonStatusOptions(language),

        labels,

        canModify: canCurrentUserModifyPokemonStatuses(pokemon),
      })}

      ${statsPanelMarkup(pokemon, labels)}

      ${battlePanelMarkup(pokemon, trainer, labels, language)}

      <div class="poke5e-pokemon-utility-row">

        ${skillsPanelMarkup(pokemonSkills(pokemon, language), labels)}

        ${heldItemPanelMarkup(heldItem, labels, {
          canTransfer: canTransferHeldItem,
          canUse: canUsePokemonHeldItem(pokemon, trainer),
          language,
        })}

      </div>

      ${abilityPanelMarkup(pokemon, labels)}

      ${matchupsPanelMarkup(pokemon, labels, language)}

      ${movesPanelMarkup(pokemon, labels, language)}

    </div>
  `;

  if (currentPokemonSheetDesign() !== "classic") {
    applyPcLayout(root, pokemon, language);
  }

  activatePokemonSheetActions({
    root,
    pokemon,
    trainer,

    refresh: () => refreshRenderedPokemonSummaries(pokemon),
  });

  return root;
}

/* ============================================================
 * REFRESH
 * ============================================================ */

function refreshRenderedPokemonSummaries(pokemon) {
  if (!isPokemonActor(pokemon)) {
    return;
  }

  const roots = [...document.querySelectorAll(`.${SUMMARY_CLASS}`)];

  const exactUuidMatches = roots.filter(root => root.dataset.pokemonUuid === pokemon.uuid);

  const targets = exactUuidMatches.length
    ? exactUuidMatches
    : roots.filter(root => root.dataset.pokemonId === pokemon.id);

  for (const root of targets) {
    const technicalOpen = root.dataset.technicalOpen === "true";

    const scrollHost = resolveSummaryScrollHost(root);

    const scrollPosition = captureScrollPosition(scrollHost);

    root.replaceWith(
      buildPokemonSummary(pokemon, {
        technicalOpen,
      }),
    );

    restoreScrollPosition(scrollHost, scrollPosition);
  }
}

function actorFromOwnedDocument(documentValue) {
  let current = documentValue ?? null;

  while (current) {
    if (current.documentName === "Actor") {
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
    if (current.actor?.documentName === "Actor") {
      return current.actor;
    }

    current = current.parent ?? null;
  }

  return null;
}

/* ============================================================
 * SCROLL STATE
 * ============================================================ */

function resolveSummaryScrollHost(element) {
  return (
    element.closest(SUMMARY_SCROLL_HOST_SELECTOR) ?? element.closest(SUMMARY_HOST_SELECTOR) ?? null
  );
}

function captureScrollPosition(scrollHost) {
  if (!scrollHost) {
    return {
      top: 0,
      left: 0,
    };
  }

  return {
    top: scrollHost.scrollTop,

    left: scrollHost.scrollLeft,
  };
}

function restoreScrollPosition(scrollHost, position) {
  if (!scrollHost) {
    return;
  }

  const restore = () => {
    if (!scrollHost.isConnected) {
      return;
    }

    scrollHost.scrollTop = position.top;

    scrollHost.scrollLeft = position.left;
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
  window.requestAnimationFrame(restore);
}

function trackApplicationScroll(application, scrollHost) {
  if (!application || !scrollHost || TRACKED_SCROLL_HOSTS.has(scrollHost)) {
    return;
  }

  scrollHost.addEventListener(
    "scroll",
    () => {
      if (!scrollHost.isConnected) {
        return;
      }

      APPLICATION_SCROLL_STATE.set(application, captureScrollPosition(scrollHost));
    },
    {
      passive: true,
    },
  );

  TRACKED_SCROLL_HOSTS.add(scrollHost);
}

function restoreApplicationScroll(application, scrollHost) {
  if (!application || !scrollHost) {
    return;
  }

  const position = APPLICATION_SCROLL_STATE.get(application);

  if (!position) {
    return;
  }

  restoreScrollPosition(scrollHost, position);
}

/* ============================================================
 * SHEET
 * ============================================================ */

function onRenderApplicationV2(application, element) {
  const pokemon = application?.document;

  if (
    !(application instanceof PokemonActorSheet) ||
    !(element instanceof HTMLElement) ||
    !isPokemonActor(pokemon)
  ) {
    return;
  }

  const host = element.querySelector(SUMMARY_HOST_SELECTOR);

  if (!host) {
    return;
  }

  const scrollHost = resolveSummaryScrollHost(host);

  host.replaceChildren(
    buildPokemonSummary(pokemon, { technicalOpen: element.dataset.technicalOpen === "true" }),
  );

  /*
   * El scroll host puede ser un elemento completamente
   * nuevo después de un render de ApplicationV2.
   *
   * Primero conectamos el nuevo elemento al estado
   * persistente de esta instancia de Sheet.
   */
  trackApplicationScroll(application, scrollHost);

  /*
   * Después restauramos la última posición conocida.
   *
   * restoreScrollPosition() ya realiza una restauración
   * inmediata y otra en requestAnimationFrame.
   */
  restoreApplicationScroll(application, scrollHost);
}

function onCloseApplicationV2(application) {
  if (!(application instanceof PokemonActorSheet)) {
    return;
  }

  APPLICATION_SCROLL_STATE.delete(application);
}

/* ============================================================
 * LIVE REFRESH
 * ============================================================ */

function schedulePokemonSummaryRefresh(pokemon) {
  if (!isPokemonActor(pokemon)) {
    return;
  }

  window.requestAnimationFrame(() => {
    refreshRenderedPokemonSummaries(pokemon);
  });
}

function onUpdateActor(actor) {
  schedulePokemonSummaryRefresh(actor);
}

function onOwnedDocumentChange(documentValue) {
  const pokemon = actorFromOwnedDocument(documentValue);

  schedulePokemonSummaryRefresh(pokemon);
}

/* ============================================================
 * REGISTER
 * ============================================================ */

export function registerPokemonSheetUi() {
  Hooks.on("renderApplicationV2", onRenderApplicationV2);

  Hooks.on("closeApplicationV2", onCloseApplicationV2);

  Hooks.on("updateActor", onUpdateActor);

  Hooks.on("createItem", onOwnedDocumentChange);

  Hooks.on("updateItem", onOwnedDocumentChange);

  Hooks.on("deleteItem", onOwnedDocumentChange);

  Hooks.on("createActiveEffect", onOwnedDocumentChange);

  Hooks.on("updateActiveEffect", onOwnedDocumentChange);

  Hooks.on("deleteActiveEffect", onOwnedDocumentChange);
}
