import { escapeHtml } from "./html.mjs";
import { getLanguage } from "./i18n.mjs";
import { barPercent, hpTone, partyHudActions } from "./party-hud-entries.mjs";
import { getPokemonBall, pokeBallSprite } from "./pokemon-ball-service.mjs";
import { getPokemonExperienceState } from "./pokemon-experience-service.mjs";
import { pcDisplayName, staticSpriteSource } from "./pokemon-pc-boxes.mjs";
import { getTrainerCommandUiState, runTrainerPokemonCommand } from "./trainer-command-actions.mjs";
import { canCurrentUserOperateTrainer } from "./trainer-ownership-service.mjs";
import { getPokemonTrainerUuid, getTrainerPartyState, isPokemonActor } from "./trainer-party-service.mjs";
import { getTrainerLevel, isTrainerActor } from "./trainer-service.mjs";

const MODULE_ID = "poke5e-local";
const SETTING = "partyHud";
const ROOT_ID = "poke5e-party-hud";
const FALLBACK_SPRITE = "icons/svg/mystery-man.svg";

const LABELS = {
  es: {
    party: name => `Equipo de ${name}`,
    field: "En el campo",
    bench: "Reserva",
    level: "Nv.",
    hp: "PS",
    exp: "PE",
    fainted: "Debilitado",
    deploy: "Desplegar",
    recall: "Retirar",
    switchFor: name => `Cambiar por ${name}`,
    switchIn: name => `Sustituir a ${name}`,
    open: "Abrir ficha",
    noActions: "Debilitado: no puede salir al campo.",
    actions: name => `Acciones de ${name}`,
    hint: "Clic: ficha · Clic derecho: desplegar, cambiar o retirar",
    trainerHint: "Clic: ficha",
    benchHint: "Clic derecho: desplegar o sustituir",
    error: "No se pudo completar la acción.",
    settingName: "Poke5e - HUD del equipo",
    settingHint: "Muestra arriba a la izquierda el equipo de tu entrenador con sus PS y PE. El GM ve el del token seleccionado."
  },
  en: {
    party: name => `${name}'s party`,
    field: "On the field",
    bench: "Bench",
    level: "Lv.",
    hp: "HP",
    exp: "XP",
    fainted: "Fainted",
    deploy: "Deploy",
    recall: "Recall",
    switchFor: name => `Switch for ${name}`,
    switchIn: name => `Replace ${name}`,
    open: "Open sheet",
    noActions: "Fainted: cannot take the field.",
    actions: name => `${name} actions`,
    hint: "Click: sheet · Right-click: deploy, switch or recall",
    trainerHint: "Click: sheet",
    benchHint: "Right-click: deploy or replace",
    error: "The action could not be completed.",
    settingName: "Poke5e - Party HUD",
    settingHint: "Shows your trainer's party with its HP and XP at the top left. The GM sees the selected token's."
  }
};

const labels = () => LABELS[getLanguage()];
const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const actorOf = uuid => fromUuidSync(uuid, { strict: false });

let busy = false;
let menu = null;

function hpOf(pokemon) {
  const { value = 0, max = 0 } = pokemon.system?.attributes?.hp ?? {};
  return { value: Number(value) || 0, max: Number(max) || 0 };
}

const isFainted = pokemon => {
  if (!pokemon) {return false;}
  const { value, max } = hpOf(pokemon);
  return max > 0 && value <= 0;
};

function enabled() {
  try {
    return game.settings.get(MODULE_ID, SETTING) !== false;
  } catch {
    return true;
  }
}

/** The player's own trainer; for the GM, the trainer of the selected token, or the selected trainer itself. */
function hudTrainer() {
  if (game.user.isGM) {
    const actor = canvas?.tokens?.controlled?.[0]?.actor ?? null;
    if (isTrainerActor(actor)) {return actor;}
    const owner = getPokemonTrainerUuid(actor);
    const trainer = owner ? actorOf(owner) : null;
    return isTrainerActor(trainer) ? trainer : null;
  }
  const own = game.user.character;
  if (isTrainerActor(own)) {return own;}
  return game.actors.find(actor => canCurrentUserOperateTrainer(actor)) ?? null;
}

/* ============================================================
 * MARKUP
 * ============================================================ */

function bar(value, max, tone, className) {
  return `<span class="poke5e-hud__bar ${className}" data-tone="${tone}"><b style="width:${barPercent(value, max)}%"></b></span>`;
}

function spriteMarkup(pokemon, { animated }) {
  const source = String(pokemon.prototypeToken?.texture?.src ?? "");
  if (animated && !reducedMotion() && /\.webm$/i.test(source)) {
    return `<video src="${escapeHtml(source)}" autoplay loop muted playsinline aria-hidden="true"></video>`;
  }
  return `<img src="${escapeHtml(staticSpriteSource(pokemon) ?? FALLBACK_SPRITE)}" alt="" draggable="false">`;
}

/** Name, level, PS and PE: the capsule of a deployed Pokémon, and the card a bench ball shows on hover. */
function readout(pokemon, text) {
  const { value, max } = hpOf(pokemon);
  const tone = hpTone(value, max);
  const experience = getPokemonExperienceState(pokemon);
  return `<span class="poke5e-hud__head"><span class="poke5e-hud__name">${escapeHtml(pcDisplayName(pokemon.name))}</span>
      <span class="poke5e-hud__level">${text.level} ${experience.level}</span></span>
    ${bar(value, max, tone, "is-hp")}
    <span class="poke5e-hud__numbers"><span>${tone === "fainted" ? text.fainted : `${text.hp} ${value}/${max}`}</span>
      <span>${text.exp} ${Math.round(experience.percent)}%</span></span>
    ${bar(experience.percent, 100, "exp", "is-exp")}`;
}

function capsuleMarkup(pokemon, text) {
  const fainted = isFainted(pokemon);
  return `<li><button type="button" class="poke5e-hud__capsule${fainted ? " is-fainted" : ""}" data-hud-pokemon="${escapeHtml(pokemon.uuid)}"
      data-tooltip="${escapeHtml(text.hint)}" data-tooltip-direction="DOWN">
    <span class="poke5e-hud__sprite">${spriteMarkup(pokemon, { animated: !fainted })}</span>
    <span class="poke5e-hud__read">${readout(pokemon, text)}</span></button></li>`;
}

function ballMarkup(pokemon, text) {
  const { value, max } = hpOf(pokemon);
  const tone = hpTone(value, max);
  return `<li><button type="button" class="poke5e-hud__ball${tone === "fainted" ? " is-fainted" : ""}" data-hud-pokemon="${escapeHtml(pokemon.uuid)}"
      aria-label="${escapeHtml(`${pcDisplayName(pokemon.name)}, ${tone === "fainted" ? text.fainted : `${text.hp} ${value}/${max}`}`)}">
    <span class="poke5e-hud__mini">${spriteMarkup(pokemon, { animated: false })}
      <img class="poke5e-hud__ball-icon" src="${pokeBallSprite(getPokemonBall(pokemon))}" alt="" draggable="false"></span>
    ${bar(value, max, tone, "is-hp")}
    <span class="poke5e-hud__peek" aria-hidden="true">
      <span class="poke5e-hud__sprite">${spriteMarkup(pokemon, { animated: false })}</span>
      <span class="poke5e-hud__read">${readout(pokemon, text)}<span class="poke5e-hud__hint">${text.benchHint}</span></span></span></button></li>`;
}

function hudMarkup(trainer, text) {
  const state = getTrainerPartyState(trainer);
  const party = state.pokemonUuids.map(actorOf).filter(isPokemonActor);
  const field = state.activePokemonUuids.map(actorOf).filter(isPokemonActor);
  const bench = party.filter(pokemon => !state.activePokemonUuids.includes(pokemon.uuid));
  const level = getTrainerLevel(trainer);
  return `<button type="button" class="poke5e-hud__trainer" data-hud-trainer aria-label="${escapeHtml(trainer.name)}"
      data-tooltip="${escapeHtml(`${trainer.name} · ${text.trainerHint}`)}" data-tooltip-direction="DOWN">
      <span class="poke5e-hud__portrait"><img src="${escapeHtml(trainer.img ?? FALLBACK_SPRITE)}" alt="" draggable="false"></span>
      <span class="poke5e-hud__name">${escapeHtml(trainer.name)}</span>
      ${level == null ? "" : `<span class="poke5e-hud__level">${text.level} ${level}</span>`}</button>
    <div class="poke5e-hud__team">
      ${field.length ? `<ol class="poke5e-hud__field" aria-label="${text.field}">${field.map(pokemon => capsuleMarkup(pokemon, text)).join("")}</ol>` : ""}
      ${bench.length ? `<ol class="poke5e-hud__bench" aria-label="${text.bench}">${bench.map(pokemon => ballMarkup(pokemon, text)).join("")}</ol>` : ""}
    </div>`;
}

/* ============================================================
 * RENDER
 * ============================================================ */

function hudRoot() {
  let root = document.getElementById(ROOT_ID);
  if (root) {return root;}
  root = document.createElement("section");
  root.id = ROOT_ID;
  root.className = "poke5e-hud";
  (document.getElementById("ui-left") ?? document.body).append(root);
  root.addEventListener("click", onClick);
  root.addEventListener("contextmenu", onContextMenu);
  root.addEventListener("keydown", onKeyDown);
  return root;
}

function render() {
  const trainer = enabled() ? hudTrainer() : null;
  if (!trainer) {
    document.getElementById(ROOT_ID)?.remove();
    closeMenu();
    return;
  }
  const root = hudRoot();
  const text = labels();
  const focused = root.contains(document.activeElement) ? document.activeElement.dataset.hudPokemon ?? "trainer" : null;
  root.dataset.trainer = trainer.uuid;
  root.setAttribute("aria-label", text.party(trainer.name));
  root.classList.toggle("is-busy", busy);
  root.innerHTML = hudMarkup(trainer, text);
  if (focused) {
    const target = focused === "trainer" ? root.querySelector("[data-hud-trainer]") : root.querySelector(`[data-hud-pokemon="${CSS.escape(focused)}"]`);
    (target ?? root.querySelector("[data-hud-trainer]"))?.focus();
  }
}

const scheduleRender = foundry.utils.debounce(render, 60);

/* ============================================================
 * INTERACTION
 * ============================================================ */

function shownTrainer() {
  const uuid = document.getElementById(ROOT_ID)?.dataset.trainer;
  const trainer = uuid ? actorOf(uuid) : null;
  return isTrainerActor(trainer) ? trainer : null;
}

function onClick(event) {
  const pokemonButton = event.target.closest("[data-hud-pokemon]");
  if (pokemonButton) {
    actorOf(pokemonButton.dataset.hudPokemon)?.sheet?.render(true);
    return;
  }
  if (event.target.closest("[data-hud-trainer]")) {shownTrainer()?.sheet?.render(true);}
}

function onContextMenu(event) {
  const button = event.target.closest("[data-hud-pokemon]");
  if (!button) {return;}
  event.preventDefault();
  const trainer = shownTrainer();
  const pokemon = actorOf(button.dataset.hudPokemon);
  if (!trainer || !pokemon) {return;}
  // A keyboard context menu has no pointer position: open it under the button.
  const box = button.getBoundingClientRect();
  const at = event.clientX || event.clientY ? { x: event.clientX, y: event.clientY } : { x: box.left, y: box.bottom + 4 };
  openMenu(trainer, pokemon, at, { opener: button, byPointer: Boolean(event.clientX || event.clientY) });
}

// Foundry reads keys on window: W, E and the arrows would move the map while a HUD button has focus.
function onKeyDown(event) {
  event.stopPropagation();
  if (event.key === "Escape") {
    document.activeElement?.blur();
    return;
  }
  // The Menu key and Shift+F10 do not reach every browser as a contextmenu event.
  const button = event.target.closest("[data-hud-pokemon]");
  if (button && (event.key === "ContextMenu" || (event.shiftKey && event.key === "F10"))) {
    event.preventDefault();
    onContextMenu({ target: button, clientX: 0, clientY: 0, preventDefault() {} });
  }
}

function menuLabel(entry, text) {
  if (entry.action === "deploy") {return text.deploy;}
  if (entry.action === "recall") {return text.recall;}
  // From a deployed capsule the other is who comes in; from the bench, who goes out.
  const leaving = entry.outgoing === entry.self;
  const name = pcDisplayName(actorOf(leaving ? entry.incoming : entry.outgoing)?.name ?? "?");
  return leaving ? text.switchFor(name) : text.switchIn(name);
}

// Back to the keyboard user's place; a mouse user gets no focus ring, so no bench capsule stays open over the map.
function returnFocus(opener, byPointer) {
  if (byPointer) {
    document.activeElement?.blur();
    return;
  }
  opener?.focus();
}

function closeMenu() {
  if (!menu) {return;}
  menu.remove();
  menu = null;
  document.getElementById(ROOT_ID)?.classList.remove("has-menu");
  document.removeEventListener("pointerdown", onOutsidePointer, true);
}

function onOutsidePointer(event) {
  if (!menu?.contains(event.target)) {closeMenu();}
}

function openMenu(trainer, pokemon, { x, y }, { opener, byPointer }) {
  closeMenu();
  game.tooltip?.deactivate?.();
  document.getElementById(ROOT_ID)?.classList.add("has-menu");
  const text = labels();
  const state = getTrainerPartyState(trainer);
  const entries = partyHudActions({
    uuid: pokemon.uuid,
    active: state.activePokemonUuids,
    party: state.pokemonUuids,
    maxActive: getTrainerCommandUiState(trainer).maxActive,
    fainted: uuid => isFainted(actorOf(uuid))
  }).map(entry => ({ ...entry, self: pokemon.uuid }));
  const name = pcDisplayName(pokemon.name);
  menu = document.createElement("nav");
  menu.className = "poke5e-hud-menu";
  menu.setAttribute("aria-label", text.actions(name));
  menu.innerHTML = `<p class="poke5e-hud-menu__title">${escapeHtml(name)}</p>
    ${entries.map((entry, index) => `<button type="button" data-hud-entry="${index}" class="${entry.action === "recall" ? "is-recall" : ""}">${escapeHtml(menuLabel(entry, text))}</button>`).join("")}
    ${entries.length || !isFainted(pokemon) ? "" : `<p class="poke5e-hud-menu__note">${text.noActions}</p>`}
    <button type="button" data-hud-open>${text.open}</button>`;
  document.body.append(menu);
  const { width, height } = menu.getBoundingClientRect();
  menu.style.left = `${Math.max(8, Math.min(x, innerWidth - width - 8))}px`;
  menu.style.top = `${Math.max(8, Math.min(y, innerHeight - height - 8))}px`;
  document.addEventListener("pointerdown", onOutsidePointer, true);
  const buttons = [...menu.querySelectorAll("button")];
  buttons[0]?.focus();
  menu.addEventListener("keydown", event => {
    event.stopPropagation();
    const at = buttons.indexOf(document.activeElement);
    if (event.key === "Escape") {
      closeMenu();
      returnFocus(opener, byPointer);
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      buttons[(at + (event.key === "ArrowDown" ? 1 : -1) + buttons.length) % buttons.length]?.focus();
    } else if (event.key === "Tab") {
      closeMenu();
      returnFocus(opener, byPointer);
      event.preventDefault();
    }
  });
  menu.addEventListener("click", event => {
    if (event.target.closest("[data-hud-open]")) {
      closeMenu();
      pokemon.sheet?.render(true);
      return;
    }
    const choice = event.target.closest("[data-hud-entry]");
    if (choice) {void run(trainer, pokemon, entries[Number(choice.dataset.hudEntry)]);}
  });
}

async function run(trainer, pokemon, entry) {
  closeMenu();
  if (busy || !entry) {return;}
  busy = true;
  render();
  try {
    const isSwitch = entry.action === "switch";
    await runTrainerPokemonCommand({
      trainer,
      pokemon: isSwitch ? actorOf(entry.incoming) : pokemon,
      action: entry.action,
      outgoing: isSwitch ? actorOf(entry.outgoing) : null
    });
  } catch (error) {
    console.error(`[${MODULE_ID}] party HUD`, error);
    ui.notifications.error(error?.message ?? labels().error);
  } finally {
    busy = false;
    render();
  }
}

/* ============================================================
 * REGISTRATION
 * ============================================================ */

/** Called at init: the client setting now, the HUD once the game is ready and whenever its trainer or party changes. */
export function registerPartyHud() {
  const text = labels();
  game.settings.register(MODULE_ID, SETTING, {
    name: text.settingName,
    hint: text.settingHint,
    scope: "client",
    config: true,
    type: Boolean,
    default: true,
    onChange: () => render()
  });
  Hooks.once("ready", render);
  // Any actor can change in a fight: only the shown trainer and its Pokémon redraw the HUD, so its sprites keep playing.
  Hooks.on("updateActor", actor => {
    const shown = document.getElementById(ROOT_ID)?.dataset.trainer;
    if (!shown || actor.uuid === shown || getPokemonTrainerUuid(actor) === shown) {scheduleRender();}
  });
  for (const hook of ["createActor", "deleteActor", "controlToken", "canvasReady", "updateUser"]) {
    Hooks.on(hook, scheduleRender);
  }
}
