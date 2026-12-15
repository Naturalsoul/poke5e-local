import { dragByCasing } from "../items/device-drag.mjs";
import { pokemonLevel } from "../encounter/encounter-difficulty.mjs";
import { escapeHtml } from "../core/html.mjs";
import { getLanguage } from "../core/i18n.mjs";
import {
  getPokemonBall,
  POKE_BALLS,
  pokeBallSprite,
  setPokemonBall,
} from "./pokemon-ball-service.mjs";
import { getPokemonExperienceState } from "./pokemon-experience-service.mjs";
import { getPokemonHeldItem } from "../items/pokemon-held-item-service.mjs";
import {
  applyPcMove,
  BOX_NAME_LENGTH,
  BOX_SIZE,
  BOX_THEMES,
  boxOccupancy,
  boxSlotPlace,
  groundSprite,
  pcArrowTarget,
  pcBoxCount,
  pcBoxSettings,
  pcDisplayName,
  pcMoveContext,
  pcTransfers,
  planPcMove,
  savePcBox,
  staticSpriteSource,
  trainerPcEntries,
} from "./pokemon-pc-boxes.mjs";
import { getPokemonTypes } from "./pokemon-type-service.mjs";
import { getPokemonShinyState } from "./shiny-runtime.mjs";
import { localizedType } from "../trainer/trainer-command-center.mjs";
import { isPokemonActive } from "../trainer/trainer-party-service.mjs";

const APP_ID = "poke5e-pc";
const FALLBACK_SPRITE = "icons/svg/mystery-man.svg";
// The power-on and power-off animations in pokemon-pc-oled.css, from first frame to last.
const BOOT_MS = 1300;
const POWER_OFF_MS = 600;

const LABELS = {
  es: {
    title: "PC Pokémon",
    box: (box, boxes) => `Caja ${box} de ${boxes}`,
    trainer: "Entrenador",
    previous: "Caja anterior",
    next: "Caja siguiente",
    party: "Equipo",
    inParty: "En el equipo",
    inPc: "En el PC",
    deployed: "Desplegado",
    level: "Nv.",
    hp: "PS",
    exp: "PE",
    fainted: "Debilitado",
    shiny: "Shiny",
    item: "Objeto",
    noItem: "Sin objeto",
    ball: "Poké Ball",
    caughtIn: ball => `Capturado en una ${ball}`,
    ballFailed: "No se pudo cambiar la Poké Ball.",
    emptySlot: "Casilla vacía",
    emptyBox: "Esta caja está vacía.",
    pick: "Elige un Pokémon para ver sus datos.",
    open: "Abrir ficha",
    move: "Mover",
    cancel: "Cancelar",
    moving: name => `Moviendo a ${name}: elige una casilla.`,
    keys: "Flechas: moverse · Enter o arrastrar: tomar · Doble clic: ficha · RePág/AvPág: caja",
    keysHeld: "Flechas: elegir casilla · Enter o clic: soltar · Esc: cancelar",
    deployedLimit:
      "Puede cambiar de puesto en el equipo, pero no ir a una caja hasta que lo retires.",
    active: name => `${name} está desplegado: retíralo antes de sacarlo del equipo.`,
    full: limit => `El equipo está lleno (${limit} Pokéslots).`,
    boxes: "Cajas",
    boxSummary: (box, count) => `${box}: ${count} Pokémon`,
    boxDefault: box => `Caja ${box}`,
    editBox: "Nombre y tema de la caja",
    boxName: "Nombre",
    boxTheme: "Tema",
    rocket: "Rocket",
    save: "Guardar",
    saveFailed: "No se pudo guardar la caja.",
    boxPlace: ({ box, row, column }) => `Caja ${box} · fila ${row}, columna ${column}`,
    partyPlace: number => `Equipo · puesto ${number}`,
    seat: number => `Puesto ${number}`,
    brand: "Rocket · Sistema de almacenaje",
    powerOff: "Apagar el PC",
    fold: "Minimizar el PC",
    unfold: "Restaurar el PC",
    swap: (held, other) => `Soltar aquí: ${held} ↔ ${other}`,
    moveTo: held => `Soltar aquí: ${held} pasa a esta casilla`,
    moveFailed: "No se pudo mover el Pokémon.",
    noTrainers: "No hay entrenadores que mostrar.",
    noTrainersPlayer: "No tienes ningún entrenador. Pídele al GM que te asigne uno.",
    failed: "No se pudieron cargar las cajas. Revisa la consola (F12) para ver el detalle.",
    retry: "Reintentar",
    openFailed: "No se pudo abrir el PC Pokémon.",
  },
  en: {
    title: "Pokémon PC",
    box: (box, boxes) => `Box ${box} of ${boxes}`,
    trainer: "Trainer",
    previous: "Previous box",
    next: "Next box",
    party: "Party",
    inParty: "In the party",
    inPc: "In the PC",
    deployed: "Deployed",
    level: "Lv.",
    hp: "HP",
    exp: "EXP",
    fainted: "Fainted",
    shiny: "Shiny",
    item: "Item",
    noItem: "No item",
    ball: "Poké Ball",
    caughtIn: ball => `Caught in a ${ball}`,
    ballFailed: "The Poké Ball could not be changed.",
    emptySlot: "Empty slot",
    emptyBox: "This box is empty.",
    pick: "Pick a Pokémon to see its details.",
    open: "Open sheet",
    move: "Move",
    cancel: "Cancel",
    moving: name => `Moving ${name}: pick a slot.`,
    keys: "Arrows: move · Enter or drag: pick up · Double-click: sheet · Page Up/Down: box",
    keysHeld: "Arrows: pick a slot · Enter or click: drop · Esc: cancel",
    deployedLimit: "It can change seats in the party, but not go to a box until it is recalled.",
    active: name => `${name} is deployed: recall it before taking it out of the party.`,
    full: limit => `The party is full (${limit} Pokéslots).`,
    boxes: "Boxes",
    boxSummary: (box, count) => `${box}: ${count} Pokémon`,
    boxDefault: box => `Box ${box}`,
    editBox: "Box name and theme",
    boxName: "Name",
    boxTheme: "Theme",
    rocket: "Rocket",
    save: "Save",
    saveFailed: "The box could not be saved.",
    boxPlace: ({ box, row, column }) => `Box ${box} · row ${row}, column ${column}`,
    partyPlace: number => `Party · slot ${number}`,
    seat: number => `Slot ${number}`,
    brand: "Rocket · Storage system",
    powerOff: "Turn off the PC",
    fold: "Minimize the PC",
    unfold: "Restore the PC",
    swap: (held, other) => `Drop here: ${held} ↔ ${other}`,
    moveTo: held => `Drop here: ${held} moves to this slot`,
    moveFailed: "The Pokémon could not be moved.",
    noTrainers: "There are no trainers to show.",
    noTrainersPlayer: "You have no trainer. Ask the GM to assign you one.",
    failed: "The boxes could not be loaded. Check the console (F12) for details.",
    retry: "Retry",
    openFailed: "The Pokémon PC could not be opened.",
  },
};

const labels = () => LABELS[getLanguage()];

const hpOf = pokemon => {
  const { value = 0, max = 0 } = pokemon.system?.attributes?.hp ?? {};
  return { value: Number(value) || 0, max: Number(max) || 0 };
};
const isFainted = pokemon => {
  const { value, max } = hpOf(pokemon);
  return max > 0 && value <= 0;
};
const isShiny = pokemon => getPokemonShinyState(pokemon)?.isShiny === true;

function hpState(ratio) {
  if (ratio <= 0.2) {
    return "low";
  }
  return ratio <= 0.5 ? "mid" : "high";
}

function spriteMarkup(pokemon) {
  const fallback = pokemon.img && !/\.webm$/i.test(pokemon.img) ? pokemon.img : FALLBACK_SPRITE;
  return `<img src="${escapeHtml(staticSpriteSource(pokemon) ?? fallback)}" data-fallback="${escapeHtml(fallback)}" alt="" draggable="false">`;
}

function slotMarkup(pokemon, { zone, index, focus, tabStop, selected, held, deployed }) {
  const text = labels();
  const label = pokemon
    ? [
        pcDisplayName(pokemon.name),
        `${text.level} ${pokemonLevel(pokemon)}`,
        deployed && text.deployed,
        isShiny(pokemon) && text.shiny,
        isFainted(pokemon) && text.fainted,
      ]
        .filter(Boolean)
        .join(", ")
    : text.emptySlot;
  const classes = [
    "poke5e-pc__slot",
    selected && "is-selected",
    held && "is-held",
    deployed && "is-deployed",
    pokemon && isFainted(pokemon) && "is-fainted",
    pokemon && isShiny(pokemon) && "is-shiny",
  ]
    .filter(Boolean)
    .join(" ");
  return `<button type="button" class="${classes}" tabindex="${tabStop ? 0 : -1}" data-pc-slot data-pc-focus="${focus}"
    data-pc-zone="${zone}" data-pc-index="${index}" ${pokemon ? `data-uuid="${escapeHtml(pokemon.uuid)}" draggable="true" title="${escapeHtml(label)}"` : ""}
    aria-label="${escapeHtml(label)}">${slotContent(pokemon, zone, index)}</button>`;
}

// A box slot shows the sprite; a party seat is a Poké Ball resting in the tray's socket, with its name plate below.
function slotContent(pokemon, zone, index) {
  if (zone === "party") {
    return socketMarkup(pokemon, index);
  }
  return pokemon ? spriteMarkup(pokemon) : "";
}

// A party seat reads at a glance: name and how much HP is left; the sprite waits on the screen.
function socketMarkup(pokemon, index) {
  const text = labels();
  if (!pokemon) {
    return `<span class="poke5e-pc__well" aria-hidden="true"></span><span class="poke5e-pc__plate"><span class="poke5e-pc__plate-name">${text.seat(index + 1)}</span></span>`;
  }
  const { value, max } = hpOf(pokemon);
  const ratio = max > 0 ? Math.max(0, Math.min(1, value / max)) : 0;
  return `<span class="poke5e-pc__well" aria-hidden="true"><span class="poke5e-pc__ball" style="background-image: url('${pokeBallSprite(getPokemonBall(pokemon))}')"><i></i></span></span>
    <span class="poke5e-pc__plate"><span class="poke5e-pc__plate-name">${escapeHtml(pcDisplayName(pokemon.name))}</span>${
      max > 0
        ? `<span class="poke5e-pc__hp-bar" data-state="${hpState(ratio)}" aria-hidden="true"><span style="width:${ratio * 100}%"></span></span>`
        : ""
    }</span>`;
}

function hpMarkup(pokemon) {
  const { value, max } = hpOf(pokemon);
  if (max <= 0) {
    return "";
  }
  const ratio = Math.max(0, Math.min(1, value / max));
  return `<p class="poke5e-pc__hp"><span class="poke5e-pc__hp-track"><b>${labels().hp}</b>
    <span class="poke5e-pc__hp-bar" data-state="${hpState(ratio)}" aria-hidden="true"><span style="width:${ratio * 100}%"></span></span></span>
    <span class="poke5e-pc__hp-numbers">${value}/${max}</span></p>`;
}

function expMarkup(pokemon) {
  const { isMaxLevel, nextLevelXp, percent, total } = getPokemonExperienceState(pokemon);
  return `<p class="poke5e-pc__hp poke5e-pc__exp"><span class="poke5e-pc__hp-track"><b>${labels().exp}</b>
    <span class="poke5e-pc__hp-bar" aria-hidden="true"><span style="width:${percent}%"></span></span></span>
    <span class="poke5e-pc__hp-numbers">${isMaxLevel ? `${total} MAX` : `${total}/${nextLevelXp}`}</span></p>`;
}

function statusesMarkup(pokemon) {
  const names = [...(pokemon.effects ?? [])]
    .filter(effect => !effect.disabled && Array.from(effect.statuses ?? []).length)
    .map(effect => effect.name);
  return names.length
    ? `<p class="poke5e-pc__statuses">${names.map(name => `<span>${escapeHtml(name)}</span>`).join("")}</p>`
    : "";
}

function placeLabel(entry, pokemon) {
  const text = labels();
  if (!entry.party.includes(pokemon)) {
    return text.inPc;
  }
  return isPokemonActive(entry.trainer, pokemon) ? text.deployed : text.inParty;
}

// Where a slot is, in words: its box, row and column, or its place in the party.
function slotPlace({ zone, index }) {
  return zone === "party" ? labels().partyPlace(index + 1) : labels().boxPlace(boxSlotPlace(index));
}

function previewMarkup(entry, pokemon, holding, place = null) {
  const text = labels();
  // An empty slot keeps the stage, so the panel does not collapse to one line while the cursor walks the box.
  if (!pokemon) {
    return `<div class="poke5e-pc__portrait is-empty"></div>
      ${place ? `<div class="poke5e-pc__nameplate"><h3 class="poke5e-pc__name">${text.emptySlot}</h3></div><p class="poke5e-pc__item">${place}</p>` : ""}
      <p class="poke5e-pc__hint">${text.pick}</p>`;
  }
  let types = [];
  let item = null;
  let exp = "";
  try {
    exp = expMarkup(pokemon);
    types = getPokemonTypes(pokemon);
    item = getPokemonHeldItem(pokemon);
  } catch (error) {
    // A Pokémon with broken flags is still worth showing.
    console.warn(`[poke5e-local] ${APP_ID}`, error);
  }
  const deployed = entry.party.includes(pokemon) && isPokemonActive(entry.trainer, pokemon);
  return `
    <div class="poke5e-pc__portrait"${types.length ? ` data-type="${escapeHtml(String(types[0]).toLowerCase())}"` : ""}>${spriteMarkup(pokemon)}</div>
    <div class="poke5e-pc__nameplate">
      <h3 class="poke5e-pc__name">${escapeHtml(pcDisplayName(pokemon.name))}${isShiny(pokemon) ? ` <i class="fa-solid fa-star" title="${text.shiny}" aria-label="${text.shiny}"></i>` : ""}</h3>
      <p class="poke5e-pc__level">${text.level} ${pokemonLevel(pokemon)}</p>
    </div>
    <p class="poke5e-pc__types">${types.map(type => `<span class="poke5e-pc__type" data-type="${escapeHtml(String(type).toLowerCase())}">${escapeHtml(localizedType(type))}</span>`).join("")}</p>
    ${hpMarkup(pokemon)}
    ${exp}
    ${isFainted(pokemon) ? `<p class="poke5e-pc__fainted">${text.fainted}</p>` : ""}
    ${statusesMarkup(pokemon)}
    <p class="poke5e-pc__item">${item ? `${text.item}: ${escapeHtml(item.name)}` : text.noItem}</p>
    ${ballMarkup(pokemon)}
    <p class="poke5e-pc__place${deployed ? " is-deployed" : ""}">${placeLabel(entry, pokemon)}</p>
    ${deployed ? `<p class="poke5e-pc__item">${text.deployedLimit}</p>` : ""}
    <div class="poke5e-pc__actions">
      <button type="button" data-action="toggleMove" data-pc-focus="move">${holding ? text.cancel : text.move}</button>
      <button type="button" data-action="openSheet" data-pc-focus="open">${text.open}</button>
    </div>`;
}

// The ball the Pokémon was caught in: the GM sets it here, everyone else reads it.
function ballMarkup(pokemon) {
  const text = labels();
  const current = getPokemonBall(pokemon);
  if (!game.user.isGM) {
    return `<p class="poke5e-pc__item">${text.caughtIn(POKE_BALLS[current])}</p>`;
  }
  const options = Object.entries(POKE_BALLS).map(
    ([id, name]) => `<option value="${id}" ${id === current ? "selected" : ""}>${name}</option>`,
  );
  return `<label class="poke5e-pc__item poke5e-pc__ball-pick">${text.ball}
    <select data-pc-ball data-pc-focus="ball">${options.join("")}</select></label>`;
}

function messageMarkup(message, retry = false) {
  return `<div class="poke5e-pc__message"><p>${message}</p>${
    retry
      ? `<button type="button" data-action="retry" data-pc-focus="retry">${labels().retry}</button>`
      : ""
  }</div>`;
}

function trainerPickerMarkup(entries, entry) {
  if (entries.length < 2) {
    return "";
  }
  const options = entries.map(
    ({ trainer }) =>
      `<option value="${escapeHtml(trainer.uuid)}" ${trainer === entry.trainer ? "selected" : ""}>${escapeHtml(trainer.name)}</option>`,
  );
  return `<label class="poke5e-pc__trainer">${labels().trainer}
    <select data-pc-trainer data-pc-focus="trainer">${options.join("")}</select></label>`;
}

// The message on the left, the keys that work right now always on the right.
function statusMarkup(held, message = null) {
  const text = labels();
  const keys = `<span class="poke5e-pc__keys">${escapeHtml(held ? text.keysHeld : text.keys)}</span>`;
  if (!held) {
    return `<span class="poke5e-pc__say">${escapeHtml(message ?? "")}</span>${keys}`;
  }
  return `<span class="poke5e-pc__sprite-small">${spriteMarkup(held)}</span><span class="poke5e-pc__say">${escapeHtml(message ?? text.moving(pcDisplayName(held.name)))}</span>${keys}`;
}

// The boxes at a glance: one cell each, filled when it holds anyone, to jump straight to it.
function boxStripMarkup(counts, current, settings) {
  const text = labels();
  return `<nav class="poke5e-pc__boxes" aria-label="${text.boxes}">${counts
    .map((count, box) => {
      const summary = escapeHtml(
        text.boxSummary(settings[box].name ?? text.boxDefault(box + 1), count),
      );
      return `<button type="button" class="poke5e-pc__box-pick${count ? " is-filled" : ""}" data-pc-box="${box}" data-pc-focus="box-pick-${box}"
      tabindex="${box === current ? 0 : -1}"
      data-type="${settings[box].theme}" aria-label="${summary}" title="${summary}" ${box === current ? 'aria-current="true"' : ""}>${box + 1}</button>`;
    })
    .join("")}</nav>`;
}

/**
 * A Pokémon crossing between the tray and the box: a spark of light leaves the place it stood (`from`, a rect taken before
 * the move) and flies to its new slot, where it arrives in a flash. The spark lives on the window itself, outside the
 * content that renders replace. Nothing moves under reduced motion; a slot off screen just flashes.
 */
function playTransfer(root, from, slot) {
  if (!slot || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return;
  }
  const arrive = () => slot.classList.add("is-arriving");
  const to = slot.getBoundingClientRect();
  if (!from || !root.isConnected) {
    arrive();
    return;
  }
  const frame = root.getBoundingClientRect();
  const spark = document.createElement("span");
  spark.className = "poke5e-pc__spark";
  spark.style.left = `${from.left + from.width / 2 - frame.left}px`;
  spark.style.top = `${from.top + from.height / 2 - frame.top}px`;
  root.append(spark);
  const dx = to.left + to.width / 2 - (from.left + from.width / 2);
  const dy = to.top + to.height / 2 - (from.top + from.height / 2);
  const flight = spark.animate(
    [
      { transform: "translate(-50%, -50%) scale(1.6)", opacity: 1 },
      {
        transform: `translate(calc(${dx * 0.5}px - 50%), calc(${dy * 0.5 - 24}px - 50%)) scale(1)`,
        opacity: 1,
        offset: 0.5,
      },
      { transform: `translate(calc(${dx}px - 50%), calc(${dy}px - 50%)) scale(0.6)`, opacity: 0.6 },
    ],
    { duration: 380, easing: "cubic-bezier(0.4, 0, 0.2, 1)" },
  );
  // Closing the window mid-flight cancels the animation: the spark still has to go, without an uncaught rejection.
  const land = () => {
    spark.remove();
    arrive();
  };
  flight.finished.then(land, land);
}

class PokemonPc extends foundry.applications.api.ApplicationV2 {
  static DEFAULT_OPTIONS = {
    id: APP_ID,
    classes: ["poke5e-pc", "poke5e-pc--oled"],
    tagName: "div",
    position: { width: 1080, height: "auto" },
    window: { frame: true, positioned: true, resizable: false, icon: "poke5e-icon-pc" },
    actions: {
      previousBox: PokemonPc.#previousBox,
      nextBox: PokemonPc.#nextBox,
      openSheet: PokemonPc.#openSheet,
      toggleMove: PokemonPc.#toggleMove,
      retry: PokemonPc.#retry,
      editBox: PokemonPc.#editBox,
      powerOff: PokemonPc.#powerOff,
      fold: PokemonPc.#fold,
    },
  };

  entry = null;
  trainerUuid = null;
  boxIndex = 0;
  selectedUuid = null;
  selectedPlace = null;
  heldUuid = null;
  ballKeyed = false;
  folded = false;
  foldedWidth = null;
  slide = null;

  get title() {
    return labels().title;
  }

  async _renderHTML() {
    let entries;
    try {
      entries = trainerPcEntries();
    } catch (error) {
      console.error(`[poke5e-local] ${APP_ID}`, error);
      this.entry = null;
      return messageMarkup(labels().failed, true);
    }
    const text = labels();
    this.entry =
      entries.find(({ trainer }) => trainer.uuid === this.trainerUuid) ?? entries[0] ?? null;
    if (!this.entry) {
      return messageMarkup(game.user.isGM ? text.noTrainers : text.noTrainersPlayer);
    }
    this.trainerUuid = this.entry.trainer.uuid;
    if (!this.entry.pokemon.has(this.heldUuid)) {
      this.heldUuid = null;
    }
    const boxes = pcBoxCount(this.entry.slots);
    this.boxIndex = Math.min(this.boxIndex, boxes - 1);
    return this.#markup(entries, boxes);
  }

  #markup(entries, boxes) {
    const text = labels();
    const { entry, boxIndex } = this;
    // Only the render that changes box scrolls it in, not the ones that follow an actor update.
    const slide = this.slide ? `data-slide="${this.slide}"` : "";
    this.slide = null;
    const offset = boxIndex * BOX_SIZE;
    const boxUuids = Array.from(
      { length: BOX_SIZE },
      (_, index) => entry.slots[offset + index] ?? null,
    );
    const partyUuids = Array.from(
      { length: entry.partySlots },
      (_, index) => entry.party[index]?.uuid ?? null,
    );
    // An empty box shows itself empty: the cursor does not jump to the party.
    if (!this.selectedUuid || ![...boxUuids, ...partyUuids].includes(this.selectedUuid)) {
      this.selectedUuid = boxUuids.find(Boolean) ?? null;
    }
    const selected = entry.pokemon.get(this.selectedUuid) ?? null;
    const held = entry.pokemon.get(this.heldUuid) ?? null;
    // One Tab stop for the box and one for the party: arrows walk inside each.
    const boxStop = Math.max(0, boxUuids.indexOf(this.selectedUuid));
    const partyStop = Math.max(0, partyUuids.indexOf(this.selectedUuid));
    const slot = (uuid, position, zone, index, focus) =>
      slotMarkup(entry.pokemon.get(uuid), {
        zone,
        index,
        focus,
        tabStop: zone === "party" ? position - BOX_SIZE === partyStop : position === boxStop,
        selected: uuid && uuid === this.selectedUuid,
        held: uuid && uuid === this.heldUuid,
        deployed:
          zone === "party" &&
          Boolean(uuid) &&
          isPokemonActive(entry.trainer, entry.pokemon.get(uuid)),
      });
    const counts = boxOccupancy(entry.slots, boxes);
    const settings = pcBoxSettings(entry.boxes, boxes);
    const { name, theme } = settings[boxIndex];
    const boxLabel = escapeHtml(name ?? text.box(boxIndex + 1, boxes));
    const subtitle = [
      name && text.box(boxIndex + 1, boxes),
      entries.length > 1 ? null : escapeHtml(entry.trainer.name),
    ]
      .filter(Boolean)
      .join(" · ");
    const tray = `<div class="poke5e-pc__tray" role="group" aria-label="${text.party}"><span class="poke5e-pc__tray-label" aria-hidden="true">${text.party}</span>
      ${partyUuids.map((uuid, index) => slot(uuid, BOX_SIZE + index, "party", index, `party-${index}`)).join("")}</div>`;
    const screen = `
      <section class="poke5e-pc__storage" data-type="${theme}">
        ${trainerPickerMarkup(entries, entry)}
        <header class="poke5e-pc__header">
          <button type="button" class="poke5e-pc__arrow" data-action="previousBox" data-pc-focus="previousBox" aria-label="${text.previous}" title="${text.previous}"><i class="fa-solid fa-caret-left" aria-hidden="true"></i></button>
          <h2 class="poke5e-pc__title">${boxLabel} <span class="poke5e-pc__count">${counts[boxIndex]}/${BOX_SIZE}</span>${subtitle ? `<small>${subtitle}</small>` : ""}</h2>
          <button type="button" class="poke5e-pc__rename" data-action="editBox" data-pc-focus="editBox" aria-label="${text.editBox}" title="${text.editBox}"><i class="fa-solid fa-pen" aria-hidden="true"></i></button>
          <button type="button" class="poke5e-pc__arrow" data-action="nextBox" data-pc-focus="nextBox" aria-label="${text.next}" title="${text.next}"><i class="fa-solid fa-caret-right" aria-hidden="true"></i></button>
        </header>
        ${boxStripMarkup(counts, boxIndex, settings)}
        <div class="poke5e-pc__box" ${slide} role="group" aria-label="${boxLabel}">
          ${boxUuids.map((uuid, index) => slot(uuid, index, "box", offset + index, `box-${index}`)).join("")}
          ${boxUuids.some(Boolean) ? "" : `<p class="poke5e-pc__box-empty">${text.emptyBox}</p>`}
        </div>
      </section>
      <section class="poke5e-pc__preview" data-pc-preview>${previewMarkup(entry, selected, Boolean(held))}</section>
      <p class="poke5e-pc__status" aria-live="${held ? "polite" : "off"}" data-pc-status>${statusMarkup(held)}</p>`;
    return { screen, tray };
  }

  // Minimized, the bar says whose PC it is.
  #brand() {
    const { brand } = labels();
    return this.folded && this.entry ? `${brand} · ${this.entry.trainer.name}` : brand;
  }

  // Replacing the HTML drops the focus; a keyboard user has to stay on the same control.
  _replaceHTML(result, content) {
    // The party tray stands beside the screen, outside its glass; a message fills the screen alone.
    const { screen, tray = "" } = typeof result === "string" ? { screen: result } : result;
    const focusKey = content.contains(document.activeElement)
      ? document.activeElement.dataset.pcFocus
      : null;
    // The screen sits alone in the Rocket lab terminal's casing; the party tray is a unit of its own, joined to it by a tube.
    content.innerHTML = `<div class="poke5e-pc__rig"><div class="poke5e-pc__device">
      <div class="poke5e-pc__deck" data-pc-drag><span class="poke5e-pc__lights" aria-hidden="true"><span class="poke5e-pc__emblem">R</span><i></i></span>
        <span class="poke5e-pc__brand" aria-hidden="true">${escapeHtml(this.#brand())}</span><span class="poke5e-pc__grille" aria-hidden="true"><i></i><i></i><i></i></span></div>
      <div class="poke5e-pc__layout"><span class="poke5e-pc__crt" aria-hidden="true"><i></i></span>${screen}</div>
      <span class="poke5e-pc__switches">${this.#foldMarkup()}
        <button type="button" class="poke5e-pc__power" data-action="powerOff" aria-label="${labels().powerOff}" title="${labels().powerOff}"><i class="fa-solid fa-power-off" aria-hidden="true"></i></button></span></div>${tray ? `<span class="poke5e-pc__tube" aria-hidden="true"></span>${tray}` : ""}</div>`;
    this.element.classList.toggle("is-folded", this.folded);
    // Folded, the bar keeps the width it had: the restore switch stays under the pointer.
    if (this.folded && this.foldedWidth) {
      content.querySelector(".poke5e-pc__device").style.flex = `0 0 ${this.foldedWidth}px`;
    }
    if (focusKey) {
      content.querySelector(`[data-pc-focus="${focusKey}"]`)?.focus();
    }
    if (this.heldUuid) {
      this.#markTargets();
    }
  }

  _onFirstRender(context, options) {
    super._onFirstRender(context, options);
    const root = this.element;
    root.classList.add("is-booting");
    // The PC powers on once: renders after the first must not replay it.
    setTimeout(() => root.classList.remove("is-booting"), BOOT_MS);
    this.#followGlare(root);
    // Image errors do not bubble.
    root.addEventListener("error", event => this.#useFallback(event.target), true);
    root.addEventListener("load", event => this.#groundSprite(event.target), true);
    root.addEventListener("focusin", event => {
      const slot = event.target.closest?.("[data-pc-slot]");
      this.#selectSlot(slot);
      if (slot) {
        this.#describe(slot);
      }
    });
    // The text box names what is under the pointer, and while a Pokémon is held, what dropping it there would do.
    root.addEventListener("pointerover", event => {
      const slot = event.target.closest?.("[data-pc-slot]");
      if (slot) {
        this.#describe(slot);
      }
    });
    root.addEventListener("pointerout", event => {
      if (
        !event.target.closest?.("[data-pc-slot]") ||
        event.relatedTarget?.closest?.("[data-pc-slot]")
      ) {
        return;
      }
      this.#describe(document.activeElement?.closest?.("[data-pc-slot]") ?? null);
    });
    // No frame: the casing's top bar carries the PC around the table.
    root.addEventListener("pointerdown", event => dragByCasing(this, event, "[data-pc-drag]"));
    root.addEventListener("click", event => this.#onClick(event));
    root.addEventListener("dblclick", event =>
      this.#openFromSlot(event.target.closest("[data-pc-slot]")),
    );
    root.addEventListener("keydown", event => this.#onKeyDown(event));
    root.addEventListener("change", event => this.#onChange(event));
    root.addEventListener("focusout", event => {
      if (event.target.matches?.("[data-pc-ball]")) {
        this.#saveBall(event.target);
      }
    });
    root.addEventListener("dragstart", event => this.#onDragStart(event));
    root.addEventListener("dragover", event => {
      if (event.target.closest("[data-pc-slot]")) {
        event.preventDefault();
      }
    });
    root.addEventListener("drop", event => {
      const slot = event.target.closest("[data-pc-slot]");
      if (!slot) {
        return;
      }
      event.preventDefault();
      this.#dropOn(slot);
    });
    root.addEventListener("dragend", () => {
      if (this.heldUuid) {
        this.#setHeld(null);
      }
    });
  }

  // Powering off plays out on the whole PC before Foundry takes it off the table; that animation replaces Foundry's own.
  async _preClose(options) {
    await super._preClose(options);
    if (
      options.animate === false ||
      matchMedia("(prefers-reduced-motion: reduce)").matches ||
      !this.element?.isConnected
    ) {
      return;
    }
    options.animate = false;
    this.element.classList.remove("is-booting");
    this.element.classList.add("is-powering-off");
    // A timer rather than animationend: a background tab may never run the animation to its end.
    await new Promise(resolve => setTimeout(resolve, POWER_OFF_MS));
  }

  // The glass catches the room's light: its glare drifts against the pointer, as a reflection on a real screen does.
  #followGlare(root) {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    let frame = 0;
    let last = null;
    root.addEventListener("pointermove", event => {
      last = event;
      if (frame) {
        return;
      }
      frame = requestAnimationFrame(() => {
        frame = 0;
        const box = root.getBoundingClientRect();
        const x = Math.min(1, Math.max(0, (last.clientX - box.left) / box.width));
        const y = Math.min(1, Math.max(0, (last.clientY - box.top) / box.height));
        root.style.setProperty("--pc-glare-x", `${(40 - x * 30).toFixed(1)}%`);
        root.style.setProperty("--pc-glare-y", `${(28 - y * 22).toFixed(1)}%`);
      });
    });
  }

  #groundSprite(image) {
    if (image.closest?.(".poke5e-pc__portrait")) {
      groundSprite(image);
    }
  }

  #useFallback(image) {
    if (image.tagName !== "IMG") {
      return;
    }
    const next =
      image.getAttribute("src") === image.dataset.fallback
        ? FALLBACK_SPRITE
        : image.dataset.fallback;
    if (next !== image.getAttribute("src")) {
      image.src = next;
    }
  }

  #selectSlot(slot) {
    if (!slot) {
      return;
    }
    const root = this.element;
    for (const each of root.querySelectorAll(
      `[data-pc-slot][data-pc-zone="${slot.dataset.pcZone}"]`,
    )) {
      each.tabIndex = each === slot ? 0 : -1;
    }
    root.querySelector(".poke5e-pc__slot.is-selected")?.classList.remove("is-selected");
    const pokemon = this.entry.pokemon.get(slot.dataset.uuid) ?? null;
    slot.classList.toggle("is-selected", Boolean(pokemon));
    const changed = this.selectedUuid !== (pokemon?.uuid ?? null);
    this.selectedUuid = pokemon?.uuid ?? null;
    this.selectedPlace = { zone: slot.dataset.pcZone, index: Number(slot.dataset.pcIndex) };
    // A render puts the focus back here too: that one must not replay the hop.
    this.#drawPreview(changed);
  }

  #drawPreview(enter = false) {
    const preview = this.element.querySelector("[data-pc-preview]");
    preview.toggleAttribute("data-enter", enter);
    const focusKey = preview.contains(document.activeElement)
      ? document.activeElement.dataset.pcFocus
      : null;
    const pokemon = this.entry.pokemon.get(this.selectedUuid) ?? null;
    preview.innerHTML = previewMarkup(
      this.entry,
      pokemon,
      Boolean(this.heldUuid),
      !pokemon && this.selectedPlace ? slotPlace(this.selectedPlace) : null,
    );
    if (focusKey) {
      preview.querySelector(`[data-pc-focus="${focusKey}"]`)?.focus();
    }
  }

  // Redraws in place: a full render would abort a mouse drag in progress.
  #setHeld(uuid) {
    this.heldUuid = uuid;
    const root = this.element;
    root.querySelector(".poke5e-pc__slot.is-held")?.classList.remove("is-held");
    if (uuid) {
      root.querySelector(`[data-uuid="${CSS.escape(uuid)}"]`)?.classList.add("is-held");
    }
    const status = root.querySelector("[data-pc-status]");
    // Only what happens while a Pokémon is held is read aloud; the rest is what the pointer is over.
    status.setAttribute("aria-live", uuid ? "polite" : "off");
    status.innerHTML = statusMarkup(this.entry.pokemon.get(uuid) ?? null);
    this.#markTargets();
    this.#drawPreview();
  }

  // What dropping the held Pokémon on `slot` would do: null when nothing, { error } when the rules refuse it.
  #planFor(slot) {
    return planPcMove(pcMoveContext(this.entry), this.heldUuid, {
      zone: slot.dataset.pcZone,
      index: Number(slot.dataset.pcIndex),
    });
  }

  #refusal(slot, held, error) {
    const text = labels();
    // Whoever is deployed: the Pokémon it would swap out of the party, or the one being dropped.
    const blocker =
      slot.dataset.pcZone === "party" ? this.entry.pokemon.get(slot.dataset.uuid) : held;
    return error === "full"
      ? text.full(this.entry.limit)
      : text.active(pcDisplayName(blocker.name));
  }

  // While a Pokémon is held, the slots it cannot go to sit back before anyone tries.
  #markTargets() {
    for (const slot of this.element.querySelectorAll("[data-pc-slot]")) {
      slot.classList.toggle("is-blocked", Boolean(this.heldUuid && this.#planFor(slot)?.error));
    }
  }

  #describe(slot) {
    const status = this.element.querySelector("[data-pc-status]");
    const held = this.entry?.pokemon.get(this.heldUuid) ?? null;
    if (!status || !this.entry) {
      return;
    }
    const pokemon = this.entry.pokemon.get(slot?.dataset.uuid) ?? null;
    let message = null;
    if (held && slot) {
      const plan = this.#planFor(slot);
      if (plan?.error) {
        message = this.#refusal(slot, held, plan.error);
      } else if (plan) {
        message = pokemon
          ? labels().swap(pcDisplayName(held.name), pcDisplayName(pokemon.name))
          : labels().moveTo(pcDisplayName(held.name));
      }
    } else if (pokemon) {
      message = `${pcDisplayName(pokemon.name)} · ${labels().level} ${pokemonLevel(pokemon)}`;
    }
    status.innerHTML = statusMarkup(held, message);
  }

  async #dropOn(slot) {
    const text = labels();
    const held = this.entry.pokemon.get(this.heldUuid);
    if (!held) {
      return;
    }
    const plan = this.#planFor(slot);
    if (plan?.error) {
      ui.notifications.warn(this.#refusal(slot, held, plan.error));
      return;
    }
    this.#setHeld(null);
    if (!plan) {
      return;
    }
    this.selectedUuid = held.uuid;
    // Where everyone stood before the move: a Pokémon that crosses between the tray and the box travels from there.
    const before = new Map(
      [...this.element.querySelectorAll("[data-pc-slot][data-uuid]")].map(each => [
        each.dataset.uuid,
        each.getBoundingClientRect(),
      ]),
    );
    const { deposited, withdrawn } = pcTransfers(pcMoveContext(this.entry).party, plan);
    let moved = true;
    try {
      await applyPcMove(this.entry, plan);
    } catch (error) {
      moved = false;
      console.error(`[poke5e-local] ${APP_ID}`, error);
      ui.notifications.error(text.moveFailed);
    }
    await this.render();
    if (!moved) {
      return;
    }
    const crossing = new Set([...deposited, ...withdrawn]);
    for (const uuid of crossing) {
      playTransfer(
        this.element,
        before.get(uuid),
        this.element.querySelector(`[data-uuid="${CSS.escape(uuid)}"]`),
      );
    }
    if (!crossing.has(held.uuid)) {
      this.element
        .querySelector(`[data-uuid="${CSS.escape(held.uuid)}"]`)
        ?.classList.add("is-landing");
    }
  }

  #openFromSlot(slot) {
    if (!slot || this.heldUuid) {
      return;
    }
    this.entry.pokemon.get(slot.dataset.uuid)?.sheet?.render(true);
  }

  #changeBox(step) {
    const boxes = pcBoxCount(this.entry.slots);
    this.#showBox((this.boxIndex + step + boxes) % boxes, step > 0 ? "next" : "previous");
  }

  #showBox(index, slide) {
    if (index === this.boxIndex) {
      return;
    }
    this.boxIndex = index;
    this.slide = slide;
    this.selectedUuid = null;
    this.selectedPlace = null;
    this.render();
  }

  #onClick(event) {
    const pick = event.target.closest("[data-pc-box]");
    if (pick) {
      const index = Number(pick.dataset.pcBox);
      this.#showBox(index, index > this.boxIndex ? "next" : "previous");
      return;
    }
    const slot = event.target.closest("[data-pc-slot]");
    // Enter and Space already acted on keydown; they also fire a click with detail 0.
    if (!slot || event.detail === 0) {
      return;
    }
    slot.focus();
    if (this.heldUuid) {
      this.#dropOn(slot);
    }
  }

  #onChange(event) {
    if (event.target.matches("[data-pc-ball]")) {
      if (!this.ballKeyed) {
        this.#saveBall(event.target);
      }
      return;
    }
    if (!event.target.matches("[data-pc-trainer]")) {
      return;
    }
    this.trainerUuid = event.target.value;
    this.boxIndex = 0;
    this.selectedUuid = null;
    this.heldUuid = null;
    this.render();
  }

  #saveBall(select) {
    this.ballKeyed = false;
    // The actor's update renders the PC again, so the tray shows the new ball.
    const pokemon = this.entry?.pokemon.get(this.selectedUuid);
    if (!pokemon || !game.user.isGM || select.value === getPokemonBall(pokemon)) {
      return;
    }
    setPokemonBall(pokemon, select.value).catch(error => {
      console.error(`[poke5e-local] ${APP_ID}`, error);
      ui.notifications.error(labels().ballFailed);
    });
  }

  // Enter saves, Esc puts the saved ball back, any other key leaves the choice pending until the focus leaves.
  #onBallKey(event) {
    if (event.key === "Enter") {
      this.#saveBall(event.target);
    } else if (event.key === "Escape") {
      this.ballKeyed = false;
      const pokemon = this.entry?.pokemon.get(this.selectedUuid);
      if (pokemon) {
        event.target.value = getPokemonBall(pokemon);
      }
    } else {
      this.ballKeyed = true;
    }
  }

  #onDragStart(event) {
    const uuid = event.target.closest?.("[data-pc-slot]")?.dataset.uuid;
    if (!uuid) {
      return;
    }
    // A type of our own: Foundry's canvas ignores the drop if it lands outside the window.
    event.dataTransfer.setData("application/x-poke5e-pc", uuid);
    event.dataTransfer.effectAllowed = "move";
    this.#setHeld(uuid);
  }

  #onKeyDown(event) {
    // Tab is the browser's, to move between the window's controls: Foundry takes it on window to cycle tokens.
    if (event.key === "Tab") {
      event.stopPropagation();
      this.#wrapTab(event);
      return;
    }
    // Arrow keys change a closed select one ball at a time: only Enter or leaving it saves.
    if (event.target.matches("[data-pc-ball]")) {
      this.#onBallKey(event);
    }
    if (this.entry && (this.#walkBoxStrip(event) || this.#handleKey(event))) {
      // Foundry pans the canvas with the arrow keys and closes windows with Esc from a listener on window.
      event.preventDefault();
      event.stopPropagation();
    } else if (event.key !== "Escape") {
      // Letters would reach Foundry's shortcuts on window too (W pans the view, E goes up a level); Esc goes on, to close.
      event.stopPropagation();
    }
  }

  // The grid is the last stop in the window: Tab past either end goes round inside, never out to the page behind.
  #wrapTab(event) {
    const stops = [...this.element.querySelectorAll("button, select, [tabindex]")].filter(
      each => each.tabIndex >= 0 && !each.disabled && each.getClientRects().length,
    );
    const edge = event.shiftKey ? stops[0] : stops.at(-1);
    if (event.target !== edge) {
      return;
    }
    event.preventDefault();
    (event.shiftKey ? stops.at(-1) : stops[0])?.focus();
  }

  // The window's own keys; false for any other, which it leaves alone.
  #handleKey(event) {
    const slot = event.target.closest("[data-pc-slot]");
    if (event.key === "Escape" && this.heldUuid) {
      this.#setHeld(null);
    } else if (
      (event.key === "PageUp" || event.key === "PageDown") &&
      !event.target.matches("select")
    ) {
      this.#changeBox(event.key === "PageUp" ? -1 : 1);
    } else if (slot && (event.key === "Enter" || event.key === " ")) {
      if (this.heldUuid) {
        this.#dropOn(slot);
      } else if (slot.dataset.uuid) {
        this.#setHeld(slot.dataset.uuid);
      }
    } else if (slot && event.key.startsWith("Arrow")) {
      const zoneSlots = zone => [
        ...this.element.querySelectorAll(`[data-pc-slot][data-pc-zone="${zone}"]`),
      ];
      const { zone, index } = pcArrowTarget(
        { zone: slot.dataset.pcZone, index: zoneSlots(slot.dataset.pcZone).indexOf(slot) },
        event.key,
        zoneSlots("party").length,
      );
      zoneSlots(zone)[index]?.focus();
    } else {
      return false;
    }
    return true;
  }

  // The box strip is one Tab stop: the arrows, Home and End walk along it, Enter or a click opens the box.
  #walkBoxStrip(event) {
    const pick = event.target.closest("[data-pc-box]");
    if (!pick || !["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) {
      return false;
    }
    const picks = [...this.element.querySelectorAll("[data-pc-box]")];
    const at = picks.indexOf(pick);
    const step = { ArrowLeft: at - 1, ArrowRight: at + 1, Home: 0, End: picks.length - 1 }[
      event.key
    ];
    const next = picks[(step + picks.length) % picks.length];
    for (const each of picks) {
      each.tabIndex = each === next ? 0 : -1;
    }
    next.focus();
    return true;
  }

  static #previousBox() {
    this.#changeBox(-1);
  }

  static #nextBox() {
    this.#changeBox(1);
  }

  static #openSheet() {
    this.entry.pokemon.get(this.selectedUuid)?.sheet?.render(true);
  }

  static #toggleMove() {
    this.#setHeld(this.heldUuid ? null : this.selectedUuid);
  }

  #foldMarkup() {
    const label = labels()[this.folded ? "unfold" : "fold"];
    return `<button type="button" class="poke5e-pc__power is-fold" data-action="fold" data-pc-focus="fold" aria-label="${label}"
      title="${label}"><i class="fa-solid fa-${this.folded ? "window-maximize" : "minus"}" aria-hidden="true"></i></button>`;
  }

  // Minimized, the PC is its top bar alone: the screen and the party unit fold away until it is restored.
  static #fold() {
    if (!this.folded) {
      this.foldedWidth = this.element.querySelector(".poke5e-pc__device")?.offsetWidth ?? null;
    }
    this.folded = !this.folded;
    void this.render();
  }

  static #powerOff() {
    void this.close();
  }

  // The open box's name and theme, in a small form; saving writes the trainer's flag, whose update redraws the PC.
  static async #editBox() {
    const text = labels();
    const { trainer } = this.entry;
    const index = this.boxIndex;
    const current = pcBoxSettings(this.entry.boxes, pcBoxCount(this.entry.slots))[index];
    const themes = BOX_THEMES.map(
      theme =>
        `<option value="${theme}" ${theme === current.theme ? "selected" : ""}>${escapeHtml(theme === "rocket" ? text.rocket : localizedType(theme))}</option>`,
    );
    const values = await foundry.applications.api.DialogV2.prompt({
      window: { title: text.editBox },
      content: `<div class="form-group"><label>${text.boxName}</label><input type="text" name="name" maxlength="${BOX_NAME_LENGTH}"
          value="${escapeHtml(current.name ?? "")}" placeholder="${escapeHtml(text.boxDefault(index + 1))}" autofocus></div>
        <div class="form-group"><label>${text.boxTheme}</label><select name="theme">${themes.join("")}</select></div>`,
      rejectClose: false,
      ok: {
        label: text.save,
        callback: (_event, button) => ({
          name: button.form.elements.name.value,
          theme: button.form.elements.theme.value,
        }),
      },
    });
    if (!values) {
      return;
    }
    try {
      await savePcBox(trainer, index, values);
    } catch (error) {
      console.error(`[poke5e-local] ${APP_ID}`, error);
      ui.notifications.error(text.saveFailed);
    }
  }

  static #retry() {
    this.render();
  }
}

export async function togglePokemonPc() {
  const existing = foundry.applications.instances.get(APP_ID);
  if (existing) {
    await existing.close();
    return;
  }
  try {
    await new PokemonPc().render({ force: true });
  } catch (error) {
    console.error(`[poke5e-local] ${APP_ID}`, error);
    ui.notifications.error(labels().openFailed);
  }
}

export function registerPokemonPc() {
  for (const hook of ["createActor", "updateActor", "deleteActor"]) {
    Hooks.on(hook, () => {
      const app = foundry.applications.instances.get(APP_ID);
      if (app?.rendered) {
        app.render();
      }
    });
  }
}
