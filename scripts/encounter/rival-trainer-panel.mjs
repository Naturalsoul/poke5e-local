/* ============================================================
 * RIVAL TRAINER PANEL
 *
 * The GM's small window for a trainer battle: one card per rival trainer of the chosen encounter, its team split
 * into the field and the reserve. A reserve Pokémon is deployed where the GM clicks on the map; one on the field is
 * recalled or switched for a reserve one on its square, keeping its turn. The Poké Ball plays as for the players'.
 * Tokens placed here are linked to their actor, so a recalled Pokémon keeps its HP and conditions.
 * ============================================================ */

import { assertCanLeaveField } from "../combat/condition-riders.mjs";
import { escapeHtml } from "../core/html.mjs";
import { getLanguage } from "../core/i18n.mjs";
import { offerIllusion } from "../abilities/illusion-ability-service.mjs";
import { removePokemonPeriodicEffectsOnSwitch } from "../combat/periodic-engine.mjs";
import { staticSpriteSource } from "../pokemon/pokemon-pc-boxes.mjs";
import {
  encounterPlaces,
  pickableEncounters,
  placeOf,
  rivalEncounters,
  rivalTrainerOf,
  speciesName,
} from "./rival-trainer.mjs";
import { requestCanvasPlacement } from "../trainer/trainer-command-actions.mjs";
import {
  deletePokemonTokenDocument,
  deployPokemonToken,
  transferPokemonTokenCombatants,
} from "../trainer/trainer-token-service.mjs";

const APP_ID = "poke5e-rival-trainers";
const MODULE_ID = "poke5e-local";
const RECENT_KEY = `${MODULE_ID}.rivalRecent`;
const RECENT_MAX = 5;

const TEXT = {
  es: {
    title: "Entrenadores rivales",
    open: "Rivales",
    none: "No hay encuentros de entrenador.",
    search: "Buscar lugar, encuentro o entrenador",
    place: "Lugar",
    recent: "Recientes",
    encounters: "Encuentros",
    noMatch: "Ningún encuentro coincide.",
    deploy: "Desplegar",
    recall: "Retirar",
    switch: "Cambiar",
    comeIn: "Entra",
    cancel: "Cancelar",
    pick: name => `Elige quién entra por ${name}.`,
    fainted: "Debilitado",
    full: "Campo lleno",
    defeated: "Derrotado",
    onField: (count, max) => `En campo ${count} de ${max}`,
    inField: "En campo",
    noCanvas: "No hay una escena en vista.",
    placement: name => `Haz clic en el mapa para desplegar a ${name}. Esc cancela.`,
    hp: (value, max) => `PS ${value} de ${max}`,
    level: level => `Nv ${level}`,
    failed: {
      deploy: name => `No se pudo desplegar a ${name}.`,
      recall: name => `No se pudo retirar a ${name}.`,
      switch: name => `No se pudo cambiar a ${name}.`,
    },
  },
  en: {
    title: "Rival trainers",
    open: "Rivals",
    none: "No trainer encounters.",
    search: "Search place, encounter or trainer",
    place: "Place",
    recent: "Recent",
    encounters: "Encounters",
    noMatch: "No encounter matches.",
    deploy: "Deploy",
    recall: "Recall",
    switch: "Switch",
    comeIn: "Send in",
    cancel: "Cancel",
    pick: name => `Choose who comes in for ${name}.`,
    fainted: "Fainted",
    full: "Field full",
    defeated: "Defeated",
    onField: (count, max) => `On the field ${count} of ${max}`,
    inField: "On the field",
    noCanvas: "No scene is being viewed.",
    placement: name => `Click the map to deploy ${name}. Esc cancels.`,
    hp: (value, max) => `HP ${value} of ${max}`,
    level: level => `Lv ${level}`,
    failed: {
      deploy: name => `Could not deploy ${name}.`,
      recall: name => `Could not recall ${name}.`,
      switch: name => `Could not switch ${name}.`,
    },
  },
};

const text = () => TEXT[getLanguage() === "en" ? "en" : "es"];

// The Pokémon's tokens on the scene in view, linked or placed by hand.
const fieldTokens = actor => canvas.scene?.tokens.filter(token => token.actorId === actor.id) ?? [];
const hpOf = actor => {
  const hp = actor.system?.attributes?.hp ?? {};
  return { value: Number(hp.value) || 0, max: Number(hp.max) || 0 };
};
const levelOf = actor =>
  Number(actor.getFlag(MODULE_ID, "encounter")?.level ?? actor.system?.details?.level) || 0;

// The encounters this GM picked last, on this browser only.
function recentKeys() {
  try {
    const keys = JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]");
    return Array.isArray(keys) ? keys : [];
  } catch {
    return [];
  }
}

function remember(key) {
  localStorage.setItem(
    RECENT_KEY,
    JSON.stringify([key, ...recentKeys().filter(each => each !== key)].slice(0, RECENT_MAX)),
  );
}

function emitSwitch(outgoing, incoming, reason) {
  Hooks.callAll("poke5ePokemonSwitched", { trainer: null, outgoing, incoming, reason });
}

function hpMarkup(shown) {
  const t = text();
  const { value, max } = hpOf(shown);
  const ratio = max ? Math.max(0, Math.min(1, value / max)) : 0;
  let tone = "high";
  if (ratio <= 0.2) {
    tone = "low";
  } else if (ratio <= 0.5) {
    tone = "mid";
  }
  return `<span class="poke5e-rivals__hp" data-tone="${tone}" role="img" aria-label="${t.hp(value, max)}">
    <b aria-hidden="true">${value}/${max}</b><span class="poke5e-rivals__bar" aria-hidden="true"><i style="width:${Math.round(ratio * 100)}%"></i></span></span>`;
}

function buttonsMarkup(actor, { onField, action, disabled, title }) {
  const t = text();
  const id = `data-actor-id="${actor.id}"`;
  const focus = name => `data-rival-focus="${name}:${actor.id}"`;
  if (onField) {
    const switching = action === "cancelSwitch";
    return `<button type="button" class="poke5e-rivals__main" data-action="${action}" ${id} ${focus(action)} aria-pressed="${switching}">${switching ? t.cancel : t.switch}</button>
      <button type="button" class="poke5e-rivals__minor" data-action="recall" ${id} ${focus("recall")}>${t.recall}</button>`;
  }
  const label = action === "switchIn" ? t.comeIn : t.deploy;
  // A disabled button gets no pointer events: its reason hangs on the wrapper, and is read with it.
  const why = disabled
    ? `<span class="poke5e-rivals__why" data-tooltip="${escapeHtml(title)}">`
    : "<span>";
  const off = disabled ? `disabled aria-label="${escapeHtml(`${label}: ${title}`)}"` : "";
  return `${why}<button type="button" class="${action === "switchIn" ? "poke5e-rivals__main" : "poke5e-rivals__quiet"}" data-action="${action}" ${id} ${focus(action)} ${off}>${label}</button></span>`;
}

function pokemonMarkup(actor, { onField, action, disabled = false, title = "" }) {
  const t = text();
  const shown = fieldTokens(actor)[0]?.actor ?? actor;
  const fainted = hpOf(shown).value <= 0;
  return `<li class="poke5e-rivals__pokemon ${onField ? "is-field" : ""} ${fainted ? "is-fainted" : ""}">
    <img src="${escapeHtml(staticSpriteSource(actor) ?? actor.img)}" alt="" draggable="false" decoding="async">
    <span class="poke5e-rivals__name">${onField ? `<span class="poke5e-rivals__sr">${t.inField}: </span>` : ""}${escapeHtml(speciesName(shown.name))}
      <small>${t.level(levelOf(actor))}</small></span>
    ${hpMarkup(shown)}
    <span class="poke5e-rivals__buttons">${buttonsMarkup(actor, { onField, action, disabled, title })}</span></li>`;
}

function pipsMarkup(count, max) {
  const pips = Array.from(
    { length: Math.max(count, max) },
    (_, index) => `<i class="${index < count ? "is-on" : ""}"></i>`,
  ).join("");
  return `<span class="poke5e-rivals__pips" role="img" aria-label="${text().onField(count, max)}">${pips}</span>`;
}

// A redraw drops the focus: it goes back to the same control, or to the list if that control is gone.
function refocus(content, focusKey, caret) {
  const again =
    [...content.querySelectorAll("[data-rival-focus]")].find(
      each => each.dataset.rivalFocus === focusKey && !each.disabled,
    ) ??
    content.querySelector(".poke5e-rivals__trainers") ??
    content;
  again.focus({ preventScroll: true });
  if (caret !== null && again.matches?.("input")) {
    again.setSelectionRange(caret, caret);
  }
}

class RivalTrainerPanel extends foundry.applications.api.ApplicationV2 {
  static DEFAULT_OPTIONS = {
    id: APP_ID,
    classes: ["poke5e-rivals"],
    tagName: "div",
    position: { width: 440, height: "auto" },
    window: { frame: true, positioned: true, resizable: true, icon: "fa-solid fa-people-group" },
    actions: {
      pick: RivalTrainerPanel.#pick,
      deploy: RivalTrainerPanel.#deploy,
      recall: RivalTrainerPanel.#recall,
      switch: RivalTrainerPanel.#startSwitch,
      cancelSwitch: RivalTrainerPanel.#cancelSwitch,
      switchIn: RivalTrainerPanel.#switchIn,
    },
  };

  encounterKey = null;
  // The place whose encounters show as chips: a place's name, "recent", or null until the first render picks one.
  place = null;
  query = "";
  // The Pokémon on the field that a switch takes out, while the GM picks who comes in.
  outgoingId = null;
  busy = false;
  // Trainers the GM folded or unfolded by hand, by key: the rest follow whether their team is defeated.
  folded = new Map();

  get title() {
    return text().title;
  }

  // The places the scene in view and the active combat come from, as the encounter flags of their Pokémon say.
  static #scenePlaces() {
    const actors = [...(canvas.scene?.tokens ?? [])].map(token => token.actor);
    return encounterPlaces(
      [...actors, ...(game.combat?.combatants ?? [])].map(each => each?.actor ?? each),
    );
  }

  async _renderHTML() {
    const t = text();
    const encounters = [...rivalEncounters(game.actors).values()].sort((a, b) =>
      `${placeOf(a.key)} ${a.name}`.localeCompare(`${placeOf(b.key)} ${b.name}`),
    );
    if (!encounters.length) {
      return `<p class="poke5e-rivals__empty">${t.none}</p>`;
    }
    const places = [...new Set(encounters.map(each => placeOf(each.key)))];
    const recent = recentKeys().filter(key => encounters.some(each => each.key === key));
    const onScene = encounters.find(encounter =>
      encounter.trainers.some(trainer => trainer.pokemon.some(actor => fieldTokens(actor).length)),
    );
    if (!this.place) {
      const scenePlace = places.find(place => RivalTrainerPanel.#scenePlaces().has(place));
      this.place =
        (onScene && placeOf(onScene.key)) ??
        scenePlace ??
        (recent.length ? "recent" : placeOf((onScene ?? encounters[0]).key));
    }
    const pickable = pickableEncounters(encounters, {
      query: this.query,
      place: this.place,
      recent,
    });
    const encounter =
      encounters.find(each => each.key === this.encounterKey) ??
      onScene ??
      pickable[0] ??
      encounters[0];
    this.encounterKey = encounter.key;
    const option = (value, label) =>
      `<option value="${escapeHtml(value)}" ${value === this.place ? "selected" : ""}>${escapeHtml(label)}</option>`;
    const placeOptions =
      (recent.length ? option("recent", t.recent) : "") +
      places.map(place => option(place, place)).join("");
    const chip =
      each => `<button type="button" class="poke5e-rivals__chip" data-action="pick" data-key="${escapeHtml(each.key)}"
      data-rival-focus="pick:${escapeHtml(each.key)}" aria-pressed="${each === encounter}">${escapeHtml(each.name)}${
        this.query || this.place === "recent"
          ? `<small>${escapeHtml(placeOf(each.key))}</small>`
          : ""
      }</button>`;
    return `<div class="poke5e-rivals__picker">
        <div class="poke5e-rivals__find">
          <input type="search" data-rival-search data-rival-focus="search" value="${escapeHtml(this.query)}" placeholder="${t.search}" aria-label="${t.search}">
          <select data-rival-place data-rival-focus="place" aria-label="${t.place}" ${this.query ? "disabled" : ""}>${placeOptions}</select>
        </div>
        <div class="poke5e-rivals__chips" role="group" aria-label="${t.encounters}">
          ${pickable.length ? pickable.map(chip).join("") : `<p class="poke5e-rivals__none">${t.noMatch}</p>`}
        </div>
      </div>
      <div class="poke5e-rivals__trainers" tabindex="-1" data-rival-focus="trainers">
        ${encounter.trainers.map(trainer => this.#trainerMarkup(trainer)).join("")}
      </div>`;
  }

  #trainerMarkup(trainer) {
    const t = text();
    const field = trainer.pokemon.filter(actor => fieldTokens(actor).length);
    const reserve = trainer.pokemon.filter(actor => !field.includes(actor));
    const outgoing = field.find(actor => actor.id === this.outgoingId) ?? null;
    const full = field.length >= trainer.onField;
    const defeated = trainer.pokemon.every(
      actor => hpOf(fieldTokens(actor)[0]?.actor ?? actor).value <= 0,
    );
    const unfolded = !defeated || Boolean(outgoing);
    const open = this.folded.get(trainer.key) ?? unfolded;
    const reserveItem = actor => {
      const fainted = hpOf(actor).value <= 0;
      if (outgoing) {
        return pokemonMarkup(actor, {
          onField: false,
          action: "switchIn",
          disabled: fainted,
          title: t.fainted,
        });
      }
      return pokemonMarkup(actor, {
        onField: false,
        action: "deploy",
        disabled: fainted || full,
        title: fainted ? t.fainted : t.full,
      });
    };
    return `<details class="poke5e-rivals__trainer ${outgoing ? "is-switching" : ""} ${defeated ? "is-defeated" : ""}"
        data-trainer-key="${escapeHtml(trainer.key)}" data-unfolded="${unfolded}" ${open ? "open" : ""}>
      <summary data-rival-focus="trainer:${escapeHtml(trainer.key)}"><h2>${escapeHtml(trainer.name)}</h2>
        ${defeated ? `<span class="poke5e-rivals__tag">${t.defeated}</span>` : pipsMarkup(field.length, trainer.onField)}</summary>
      ${outgoing ? `<p class="poke5e-rivals__hint" role="status">${t.pick(escapeHtml(speciesName(outgoing.name)))}</p>` : ""}
      <ul>${field.map(actor => pokemonMarkup(actor, { onField: true, action: actor === outgoing ? "cancelSwitch" : "switch" })).join("")}
        ${reserve.map(reserveItem).join("")}</ul>
    </details>`;
  }

  _replaceHTML(result, content) {
    const active = content.contains(document.activeElement) ? document.activeElement : null;
    const focusKey = active?.dataset.rivalFocus;
    const caret = active?.matches("input") ? active.selectionStart : null;
    const scroll = content.querySelector(".poke5e-rivals__trainers")?.scrollTop ?? 0;
    content.innerHTML = result;
    const trainers = content.querySelector(".poke5e-rivals__trainers");
    if (trainers) {
      trainers.scrollTop = scroll;
    }
    content.querySelector("[data-rival-search]")?.addEventListener("input", event => {
      this.query = event.target.value;
      this.#renderSoon();
    });
    content.querySelector("[data-rival-place]")?.addEventListener("change", event => {
      this.place = event.target.value;
      this.encounterKey =
        pickableEncounters([...rivalEncounters(game.actors).values()], {
          place: this.place,
          recent: recentKeys(),
        })[0]?.key ?? this.encounterKey;
      this.outgoingId = null;
      void this.render();
    });
    for (const details of content.querySelectorAll("[data-trainer-key]")) {
      // The parser's own toggle for an open card is not the GM's: only a change from the default is kept.
      details.addEventListener("toggle", () => {
        const key = details.dataset.trainerKey;
        if (details.open === (details.dataset.unfolded === "true")) {
          this.folded.delete(key);
        } else {
          this.folded.set(key, details.open);
        }
      });
    }
    if (active) {
      refocus(content, focusKey, caret);
    }
  }

  _onRender(context, options) {
    super._onRender(context, options);
    if (this.window?.title) {
      this.window.title.textContent = this.title;
    }
    if (this.keysBound) {
      return;
    }
    this.keysBound = true;
    this.element.addEventListener("keydown", event => this.#onKeyDown(event));
  }

  // Foundry listens for keys on window: letters pan the map, Tab cycles tokens. Esc stays its own, to close.
  #onKeyDown(event) {
    if (event.key === "Escape") {
      // Esc first empties a search with text in it, or cancels a switch; otherwise it goes on to Foundry, which closes the window.
      const search = event.target.matches?.("[data-rival-search]") && event.target.value;
      if (!search && !this.outgoingId) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      if (search) {
        event.target.value = "";
        this.query = "";
      } else {
        this.outgoingId = null;
      }
      void this.render();
      return;
    }
    event.stopPropagation();
    if (event.key !== "Tab") {
      return;
    }
    const stops = [...this.element.querySelectorAll("button, select, input, summary")].filter(
      each => each.tabIndex >= 0 && !each.disabled && each.getClientRects().length,
    );
    const edge = event.shiftKey ? stops[0] : stops.at(-1);
    if (event.target !== edge) {
      return;
    }
    event.preventDefault();
    (event.shiftKey ? stops.at(-1) : stops[0])?.focus();
  }

  // Typing redraws once the GM pauses, not on every letter.
  #renderSoon = foundry.utils.debounce(() => void this.render(), 150);

  // One action at a time: a second click while the map waits for a placement does nothing.
  async #run(failed, work) {
    if (this.busy) {
      return;
    }
    this.busy = true;
    remember(this.encounterKey);
    try {
      await work();
    } catch (error) {
      console.error(`[${MODULE_ID}] ${APP_ID}`, error);
      ui.notifications.error(`${failed} ${error.message}`);
    } finally {
      this.busy = false;
      this.outgoingId = null;
      void this.render();
    }
  }

  static #pick(_event, target) {
    this.encounterKey = target.dataset.key;
    this.outgoingId = null;
    remember(this.encounterKey);
    void this.render();
  }

  static #actor(target) {
    return game.actors.get(target.dataset.actorId);
  }

  static #deploy(_event, target) {
    const actor = RivalTrainerPanel.#actor(target);
    return this.#run(text().failed.deploy(speciesName(actor.name)), async () => {
      const position = await requestCanvasPlacement(actor, text());
      if (!position) {
        return;
      }
      const scene = canvas.scene;
      await deployPokemonToken(actor, {
        position,
        scene,
        disposition: CONST.TOKEN_DISPOSITIONS.HOSTILE,
        illusionModelId: await offerIllusion(actor, scene),
      });
      emitSwitch(null, actor, "deploy");
    });
  }

  static #recall(_event, target) {
    const actor = RivalTrainerPanel.#actor(target);
    return this.#run(text().failed.recall(speciesName(actor.name)), async () => {
      const tokens = fieldTokens(actor);
      const shown = tokens[0]?.actor ?? actor;
      assertCanLeaveField(shown);
      await removePokemonPeriodicEffectsOnSwitch(shown);
      for (const token of tokens) {
        await deletePokemonTokenDocument(token);
      }
      emitSwitch(shown, null, "recall");
    });
  }

  static #startSwitch(_event, target) {
    this.outgoingId = target.dataset.actorId;
    void this.render();
  }

  static #cancelSwitch() {
    this.outgoingId = null;
    void this.render();
  }

  static #switchIn(_event, target) {
    const incoming = RivalTrainerPanel.#actor(target);
    const outgoingActor = game.actors.get(this.outgoingId);
    return this.#run(text().failed.switch(speciesName(outgoingActor?.name)), async () => {
      const [outgoingToken] = fieldTokens(outgoingActor);
      if (!outgoingToken) {
        return;
      }
      const outgoing = outgoingToken.actor ?? outgoingActor;
      assertCanLeaveField(outgoing);
      await removePokemonPeriodicEffectsOnSwitch(outgoing);
      const scene = canvas.scene;
      const { token } = await deployPokemonToken(incoming, {
        position: { x: outgoingToken.x, y: outgoingToken.y },
        scene,
        disposition: CONST.TOKEN_DISPOSITIONS.HOSTILE,
        illusionModelId: await offerIllusion(incoming, scene),
      });
      // shortcut: the turn passes on only from a linked token (one placed here); one dragged by hand loses its combatant.
      await transferPokemonTokenCombatants(outgoingActor, incoming, token, { scene });
      await deletePokemonTokenDocument(outgoingToken, {
        removeCombatants: !outgoingToken.actorLink,
      });
      emitSwitch(outgoing, incoming, "switch");
    });
  }
}

let panel = null;

function openRivalTrainerPanel() {
  panel ??= new RivalTrainerPanel();
  // Opened again, it looks for the scene's place anew: the last encounters are under Recent.
  if (!panel.rendered) {
    Object.assign(panel, { place: null, encounterKey: null, query: "", outgoingId: null });
  }
  return panel.render({ force: true });
}

// Tokens coming and going and HP changing redraw the open panel, once per burst.
const refresh = foundry.utils.debounce(() => {
  if (panel?.rendered && !panel.busy) {
    void panel.render();
  }
}, 150);

function onRenderCombatTracker(_app, html) {
  const root = html instanceof HTMLElement ? html : html?.[0];
  if (!game.user.isGM || !root || root.querySelector(".poke5e-rivals-open")) {
    return;
  }
  const button = document.createElement("button");
  button.type = "button";
  button.className = "poke5e-rivals-open";
  button.innerHTML = `<i class="fa-solid fa-people-group" aria-hidden="true"></i> ${escapeHtml(text().open)}`;
  button.addEventListener("click", () => void openRivalTrainerPanel());
  (root.querySelector(".combat-tracker-header") ?? root.querySelector("header") ?? root).append(
    button,
  );
}

export function registerRivalTrainerPanel() {
  Hooks.on("renderCombatTracker", onRenderCombatTracker);
  // Only a rival's token or actor changing touches the panel.
  for (const hook of ["createToken", "deleteToken", "updateToken"]) {
    Hooks.on(hook, token => {
      if (rivalTrainerOf(token.actor)) {
        refresh();
      }
    });
  }
  Hooks.on("updateActor", actor => {
    if (rivalTrainerOf(actor)) {
      refresh();
    }
  });
  Hooks.on("canvasReady", refresh);
}
