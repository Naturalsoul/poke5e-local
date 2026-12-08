/* ============================================================
 * RIVAL TRAINER PANEL
 *
 * The GM's small window for a trainer battle: one card per rival trainer of the chosen encounter, its team split
 * into the field and the reserve. A reserve Pokémon is deployed where the GM clicks on the map; one on the field is
 * recalled or switched for a reserve one on its square, keeping its turn. The Poké Ball plays as for the players'.
 * Tokens placed here are linked to their actor, so a recalled Pokémon keeps its HP and conditions.
 * ============================================================ */

import { assertCanLeaveField } from "./condition-riders.mjs";
import { escapeHtml } from "./html.mjs";
import { getLanguage } from "./i18n.mjs";
import { offerIllusion } from "./illusion-ability-service.mjs";
import { removePokemonPeriodicEffectsOnSwitch } from "./periodic-engine.mjs";
import { staticSpriteSource } from "./pokemon-pc-boxes.mjs";
import { rivalEncounters, rivalTrainerOf } from "./rival-trainer.mjs";
import { requestCanvasPlacement } from "./trainer-command-actions.mjs";
import { deletePokemonTokenDocument, deployPokemonToken, transferPokemonTokenCombatants } from "./trainer-token-service.mjs";

const APP_ID = "poke5e-rival-trainers";

const TEXT = {
  es: {
    title: "Entrenadores rivales", open: "Rivales", encounter: "Encuentro", none: "No hay encuentros de entrenador.",
    field: "En campo", reserve: "Reserva", empty: "Nadie", deploy: "Desplegar", recall: "Retirar", switch: "Cambiar",
    cancel: "Cancelar", pick: name => `Elige quién entra por ${name}.`, fainted: "Debilitado", full: "Campo lleno",
    noCanvas: "No hay una escena en vista.", placement: name => `Haz clic en el mapa para desplegar a ${name}. Esc cancela.`,
    hp: (value, max) => `PS ${value}/${max}`
  },
  en: {
    title: "Rival trainers", open: "Rivals", encounter: "Encounter", none: "No trainer encounters.",
    field: "On the field", reserve: "Reserve", empty: "No one", deploy: "Deploy", recall: "Recall", switch: "Switch",
    cancel: "Cancel", pick: name => `Choose who comes in for ${name}.`, fainted: "Fainted", full: "Field full",
    noCanvas: "No scene is being viewed.", placement: name => `Click the map to deploy ${name}. Esc cancels.`,
    hp: (value, max) => `HP ${value}/${max}`
  }
};

const text = () => TEXT[getLanguage() === "en" ? "en" : "es"];

// The Pokémon's tokens on the scene in view, linked or placed by hand.
const fieldTokens = actor => canvas.scene?.tokens.filter(token => token.actorId === actor.id) ?? [];

function emitSwitch(outgoing, incoming, reason) {
  Hooks.callAll("poke5ePokemonSwitched", { trainer: null, outgoing, incoming, reason });
}

function hpMarkup(shown) {
  const t = text();
  const hp = shown.system?.attributes?.hp ?? {};
  const value = Number(hp.value) || 0;
  const max = Number(hp.max) || 0;
  const ratio = max ? Math.max(0, Math.min(1, value / max)) : 0;
  let tone = "high";
  if (ratio <= 0.2) {tone = "low";} else if (ratio <= 0.5) {tone = "mid";}
  return `<span class="poke5e-rivals__hp" data-tone="${tone}" title="${t.hp(value, max)}" aria-label="${t.hp(value, max)}"><i style="width:${Math.round(ratio * 100)}%"></i></span>`;
}

function buttonsMarkup(actor, { onField, action, disabled, title }) {
  const t = text();
  const id = `data-actor-id="${actor.id}"`;
  if (onField) {
    return `<button type="button" data-action="recall" ${id}>${t.recall}</button>
      <button type="button" data-action="${action}" ${id}>${action === "cancelSwitch" ? t.cancel : t.switch}</button>`;
  }
  const off = disabled ? `disabled title="${escapeHtml(title)}"` : "";
  return `<button type="button" data-action="${action}" ${id} ${off}>${action === "switchIn" ? t.switch : t.deploy}</button>`;
}

function pokemonMarkup(actor, { onField, action, disabled = false, title = "" }) {
  const shown = fieldTokens(actor)[0]?.actor ?? actor;
  const fainted = (Number(shown.system?.attributes?.hp?.value) || 0) <= 0;
  return `<li class="poke5e-rivals__pokemon ${fainted ? "is-fainted" : ""}">
    <img src="${escapeHtml(staticSpriteSource(actor) ?? actor.img)}" alt="" draggable="false">
    <span class="poke5e-rivals__name">${escapeHtml(shown.name)}</span>
    ${hpMarkup(shown)}
    <span class="poke5e-rivals__buttons">${buttonsMarkup(actor, { onField, action, disabled, title })}</span></li>`;
}

export class RivalTrainerPanel extends foundry.applications.api.ApplicationV2 {
  static DEFAULT_OPTIONS = {
    id: APP_ID,
    classes: ["poke5e-rivals"],
    tagName: "div",
    position: { width: 420, height: "auto" },
    window: { frame: true, positioned: true, resizable: true, icon: "fa-solid fa-people-group" },
    actions: {
      deploy: RivalTrainerPanel.#deploy,
      recall: RivalTrainerPanel.#recall,
      switch: RivalTrainerPanel.#startSwitch,
      cancelSwitch: RivalTrainerPanel.#cancelSwitch,
      switchIn: RivalTrainerPanel.#switchIn
    }
  };

  encounterKey = null;
  // The Pokémon on the field that a switch takes out, while the GM picks who comes in.
  outgoingId = null;
  busy = false;

  get title() {
    return text().title;
  }

  async _renderHTML() {
    const t = text();
    const label = encounter => `${encounter.key.split("::")[0]} · ${encounter.name}`;
    const encounters = [...rivalEncounters(game.actors).values()].sort((a, b) => label(a).localeCompare(label(b)));
    if (!encounters.length) {return `<p class="poke5e-rivals__empty">${t.none}</p>`;}
    // Opens on the encounter that already has a Pokémon in the scene in view.
    const onScene = encounters.find(encounter => encounter.trainers.some(trainer => trainer.pokemon.some(actor => fieldTokens(actor).length)));
    const encounter = encounters.find(each => each.key === this.encounterKey) ?? onScene ?? encounters[0];
    this.encounterKey = encounter.key;
    const options = encounters.map(each => `<option value="${escapeHtml(each.key)}" ${each === encounter ? "selected" : ""}>
      ${escapeHtml(label(each))}</option>`).join("");
    return `<label class="poke5e-rivals__encounter">${t.encounter}<select data-rival-encounter>${options}</select></label>
      ${encounter.trainers.map(trainer => this.#trainerMarkup(trainer)).join("")}`;
  }

  #trainerMarkup(trainer) {
    const t = text();
    const field = trainer.pokemon.filter(actor => fieldTokens(actor).length);
    const reserve = trainer.pokemon.filter(actor => !field.includes(actor));
    const outgoing = field.find(actor => actor.id === this.outgoingId) ?? null;
    const full = field.length >= trainer.onField;
    const reserveItem = actor => {
      const fainted = (Number(actor.system?.attributes?.hp?.value) || 0) <= 0;
      if (outgoing) {return pokemonMarkup(actor, { onField: false, action: "switchIn", disabled: fainted, title: t.fainted });}
      return pokemonMarkup(actor, { onField: false, action: "deploy", disabled: fainted || full, title: fainted ? t.fainted : t.full });
    };
    const list = (items, render) => (items.length ? `<ul>${items.map(render).join("")}</ul>` : `<p class="poke5e-rivals__none">${t.empty}</p>`);
    return `<section class="poke5e-rivals__trainer ${outgoing ? "is-switching" : ""}">
      <h3>${escapeHtml(trainer.name)}<small>${t.field} ${field.length}/${trainer.onField}</small></h3>
      <h4>${t.field}</h4>
      ${list(field, actor => pokemonMarkup(actor, { onField: true, action: actor === outgoing ? "cancelSwitch" : "switch" }))}
      <h4>${outgoing ? t.pick(escapeHtml(outgoing.name)) : t.reserve}</h4>
      ${list(reserve, reserveItem)}
    </section>`;
  }

  _replaceHTML(result, content) {
    content.innerHTML = result;
    content.querySelector("[data-rival-encounter]")?.addEventListener("change", event => {
      this.encounterKey = event.target.value;
      this.outgoingId = null;
      void this.render();
    });
  }

  // One action at a time: a second click while the map waits for a placement does nothing.
  async #run(work) {
    if (this.busy) {return;}
    this.busy = true;
    try {
      await work();
    } catch (error) {
      console.error(`[poke5e-local] ${APP_ID}`, error);
      ui.notifications.error(error.message);
    } finally {
      this.busy = false;
      this.outgoingId = null;
      void this.render();
    }
  }

  static #actor(target) {
    return game.actors.get(target.dataset.actorId);
  }

  static #deploy(_event, target) {
    const actor = RivalTrainerPanel.#actor(target);
    return this.#run(async () => {
      const position = await requestCanvasPlacement(actor, text());
      if (!position) {return;}
      const scene = canvas.scene;
      await deployPokemonToken(actor, { position, scene, disposition: CONST.TOKEN_DISPOSITIONS.HOSTILE,
        illusionModelId: await offerIllusion(actor, scene) });
      emitSwitch(null, actor, "deploy");
    });
  }

  static #recall(_event, target) {
    const actor = RivalTrainerPanel.#actor(target);
    return this.#run(async () => {
      const tokens = fieldTokens(actor);
      const shown = tokens[0]?.actor ?? actor;
      assertCanLeaveField(shown);
      await removePokemonPeriodicEffectsOnSwitch(shown);
      for (const token of tokens) {await deletePokemonTokenDocument(token);}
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
    return this.#run(async () => {
      const [outgoingToken] = fieldTokens(outgoingActor);
      if (!outgoingToken) {return;}
      const outgoing = outgoingToken.actor ?? outgoingActor;
      assertCanLeaveField(outgoing);
      await removePokemonPeriodicEffectsOnSwitch(outgoing);
      const scene = canvas.scene;
      const { token } = await deployPokemonToken(incoming, { position: { x: outgoingToken.x, y: outgoingToken.y }, scene,
        disposition: CONST.TOKEN_DISPOSITIONS.HOSTILE, illusionModelId: await offerIllusion(incoming, scene) });
      // shortcut: the turn passes on only from a linked token (one placed here); one dragged by hand loses its combatant.
      await transferPokemonTokenCombatants(outgoingActor, incoming, token, { scene });
      await deletePokemonTokenDocument(outgoingToken, { removeCombatants: !outgoingToken.actorLink });
      emitSwitch(outgoing, incoming, "switch");
    });
  }
}

let panel = null;

export function openRivalTrainerPanel() {
  panel ??= new RivalTrainerPanel();
  return panel.render({ force: true });
}

// Tokens coming and going and HP changing redraw the open panel, once per burst.
const refresh = foundry.utils.debounce(() => {
  if (panel?.rendered && !panel.busy) {void panel.render();}
}, 150);

function onRenderCombatTracker(_app, html) {
  const root = html instanceof HTMLElement ? html : html?.[0];
  if (!game.user.isGM || !root || root.querySelector(".poke5e-rivals-open")) {return;}
  const button = document.createElement("button");
  button.type = "button";
  button.className = "poke5e-rivals-open";
  button.innerHTML = `<i class="fa-solid fa-people-group" aria-hidden="true"></i> ${escapeHtml(text().open)}`;
  button.addEventListener("click", () => void openRivalTrainerPanel());
  (root.querySelector(".combat-tracker-header") ?? root.querySelector("header") ?? root).append(button);
}

export function registerRivalTrainerPanel() {
  Hooks.on("renderCombatTracker", onRenderCombatTracker);
  // Only a rival's token or actor changing touches the panel.
  for (const hook of ["createToken", "deleteToken", "updateToken"]) {Hooks.on(hook, token => { if (rivalTrainerOf(token.actor)) {refresh();} });}
  Hooks.on("updateActor", actor => { if (rivalTrainerOf(actor)) {refresh();} });
  Hooks.on("canvasReady", refresh);
}
