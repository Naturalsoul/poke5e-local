import { isPokeBallItem, throwFromBag } from "../items/capture-service.mjs";
import { dragByCasing } from "../items/device-drag.mjs";
import { pokemonLevel } from "../encounter/encounter-difficulty.mjs";
import { HELD_ITEM_LOAN } from "../items/held-item-loan-sync.mjs";
import { escapeHtml } from "../core/html.mjs";
import { getLanguage } from "../core/i18n.mjs";
import { getPokemonBall, pokeBallSprite } from "../pokemon/pokemon-ball-service.mjs";
import {
  canCurrentUserTransferPokemonHeldItem,
  getPokemonHeldItem,
  isTrainerInventoryBerry,
  isTrainerInventoryHeldItem,
  transferPokemonHeldItemToTrainer,
  transferTrainerBerryToPokemon,
  transferTrainerHeldItemToPokemon,
} from "../items/pokemon-held-item-service.mjs";
import {
  pcDisplayName,
  staticSpriteSource,
  trainerPcEntries,
} from "../pokemon/pokemon-pc-boxes.mjs";
import {
  BAG_CREATABLE_TYPES,
  BAG_CREATE_POCKET,
  BAG_POCKETS,
  bagContents,
  canUseBagItem,
  isEquippable,
  moveInSleeves,
} from "./trainer-bag-rules.mjs";

/* ============================================================
 * TRAINER BAG
 *
 * A roll-top pack unrolled on the table: the trainer's label on
 * the rolled top, the five pockets open side by side as sewn
 * sleeves, the chosen item on a luggage tag, and the party
 * clipped to the strap beside the coin purse.
 * Styles: styles/trainer-bag.css.
 * ============================================================ */

const APP_ID = "poke5e-bag";
const MODULE_ID = "poke5e-local";
const FALLBACK_ITEM = "icons/svg/item-bag.svg";
const FALLBACK_SPRITE = "icons/svg/mystery-man.svg";
// Gold first: it is the coin the table counts in.
const CURRENCIES = ["gp", "pp", "ep", "sp", "cp"];
// Unroll and roll-up, kept in step with trainer-bag.css.
const OPEN_MS = 640;
const CLOSE_MS = 300;

const LABELS = {
  es: {
    title: "Mochila",
    trainer: "Entrenador",
    pockets: "Bolsillos",
    money: "Monedero",
    party: "Party",
    empty: "Vacío. Arrastra aquí un objeto para guardarlo.",
    pick: "Elige un objeto para ver qué hace.",
    quantity: "Cantidad",
    less: "Quitar uno",
    more: "Añadir uno",
    use: "Usar",
    throw: "Lanzar",
    give: "Dar a un Pokémon",
    cancel: "Cancelar",
    equip: "Equipar",
    unequip: "Desequipar",
    open: "Abrir ficha",
    drop: "Desechar",
    create: "Crear objeto",
    close: "Cerrar la mochila",
    uses: "Usos",
    lent: name => `Lo lleva ${name}.`,
    lentUnknown: "Está prestado a un Pokémon.",
    level: "Nv.",
    holding: "Lleva",
    noItem: "Sin objeto",
    takeBack: "Guardar en la mochila",
    openPokemon: "Abrir ficha",
    giving: name => `Dando ${name}: elige un Pokémon de la party. Esc para cancelar.`,
    keys: "Flechas para moverte por la mochila, Intro para ir a sus botones · arrastra una baya u objeto a un Pokémon para dárselo.",
    noTrainers: "No hay entrenadores que mostrar.",
    noTrainersPlayer: "No tienes ningún entrenador. Pídele al GM que te asigne uno.",
    failed: "No se pudo cargar la mochila. Revisa la consola (F12) para ver el detalle.",
    retry: "Reintentar",
    openFailed: "No se pudo abrir la mochila.",
    actionFailed: "No se pudo completar la acción.",
  },
  en: {
    title: "Bag",
    trainer: "Trainer",
    pockets: "Pockets",
    money: "Coin purse",
    party: "Party",
    empty: "Empty. Drag an item here to store it.",
    pick: "Pick an item to see what it does.",
    quantity: "Quantity",
    less: "Remove one",
    more: "Add one",
    use: "Use",
    throw: "Throw",
    give: "Give to a Pokémon",
    cancel: "Cancel",
    equip: "Equip",
    unequip: "Unequip",
    open: "Open sheet",
    drop: "Discard",
    create: "New item",
    close: "Close the bag",
    uses: "Uses",
    lent: name => `${name} is holding it.`,
    lentUnknown: "It is lent to a Pokémon.",
    level: "Lv.",
    holding: "Holding",
    noItem: "No item",
    takeBack: "Put in the bag",
    openPokemon: "Open sheet",
    giving: name => `Giving ${name}: pick a Pokémon from the party. Esc to cancel.`,
    keys: "Arrow keys move around the bag, Enter goes to its buttons · drag a berry or held item onto a Pokémon to give it.",
    noTrainers: "There are no trainers to show.",
    noTrainersPlayer: "You have no trainer. Ask the GM to assign you one.",
    failed: "The bag could not be loaded. Check the console (F12) for details.",
    retry: "Retry",
    openFailed: "The bag could not be opened.",
    actionFailed: "The action could not be completed.",
  },
};

const labels = () => LABELS[getLanguage()];
const language = () => (getLanguage() === "en" ? "en" : "es");
const textEditor = () => foundry.applications.ux.TextEditor.implementation;
const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

const isLent = item => Boolean(item.getFlag(MODULE_ID, HELD_ITEM_LOAN));
const canGive = item =>
  (isTrainerInventoryBerry(item) || isTrainerInventoryHeldItem(item)) &&
  !isLent(item) &&
  Number(item.system.quantity) > 0;

function itemImage(item, className = "") {
  return `<img class="${className}" src="${escapeHtml(item.img || FALLBACK_ITEM)}" data-fallback="${FALLBACK_ITEM}" alt="" draggable="false">`;
}

function spriteImage(pokemon) {
  return `<img src="${escapeHtml(staticSpriteSource(pokemon) ?? FALLBACK_SPRITE)}" data-fallback="${FALLBACK_SPRITE}" alt="" draggable="false">`;
}

function itemRowMarkup(item, { selected, giving, tabStop }) {
  const text = labels();
  const quantity = Number(item.system.quantity);
  // A lent item is not spent: its row shows who holds it instead of a zero.
  const lent = isLent(item);
  const holder = lent ? lentHolder(item) : null;
  const label = lent
    ? `${item.name}, ${holder ? text.lent(pcDisplayName(holder.name)) : text.lentUnknown}`
    : `${item.name}, ${text.quantity.toLowerCase()} ${quantity}`;
  const classes = [
    "poke5e-bag__row",
    selected && "is-selected",
    giving && "is-held",
    lent ? "is-lent" : quantity < 1 && "is-spent",
  ]
    .filter(Boolean)
    .join(" ");
  const count = lent
    ? `<span class="poke5e-bag__holder" aria-hidden="true">${holder ? spriteImage(holder) : `<i class="fa-solid fa-hand-holding"></i>`}</span>`
    : `<b aria-hidden="true">${quantity}</b>`;
  return `<li><button type="button" class="${classes}" tabindex="${tabStop ? 0 : -1}" data-bag-slot data-bag-focus="item-${escapeHtml(item.id)}"
    data-bag-item="${escapeHtml(item.id)}" draggable="true" aria-label="${escapeHtml(label)}">${itemImage(item)}
    <span class="poke5e-bag__row-name">${escapeHtml(item.name)}</span>${count}</button></li>`;
}

function sleeveMarkup(pocket, items, { trainer, selectedItemId, givingId, current, firstStop }) {
  const text = labels();
  const name = pocket[language()];
  const rows = items
    .map(item =>
      itemRowMarkup(item, {
        selected: item.id === selectedItemId,
        giving: item.id === givingId,
        tabStop: selectedItemId ? item.id === selectedItemId : item.id === firstStop,
      }),
    )
    .join("");
  const create =
    pocket.id === BAG_CREATE_POCKET && trainer.isOwner
      ? `<button type="button" class="poke5e-bag__create" data-action="createItem" data-bag-focus="create"><i class="fa-solid fa-plus" aria-hidden="true"></i> ${text.create}</button>`
      : "";
  return `<section class="poke5e-bag__sleeve${current ? " is-current" : ""}" data-bag-sleeve="${pocket.id}" aria-labelledby="poke5e-bag-${pocket.id}">
    <h3 class="poke5e-bag__sleeve-head" id="poke5e-bag-${pocket.id}">${escapeHtml(name)} <span>${items.length}</span></h3>
    <div class="poke5e-bag__rows" tabindex="-1" data-bag-scroll="${escapeHtml(`${trainer.uuid}/${pocket.id}`)}">
      ${items.length ? `<ol>${rows}</ol>` : `<p class="poke5e-bag__empty">${text.empty}</p>`}
    </div>
    ${create}</section>`;
}

function partyBallMarkup(pokemon, index, { selected, tabStop }) {
  const text = labels();
  if (!pokemon) {
    return `<span class="poke5e-bag__ball is-empty" aria-hidden="true"><span class="poke5e-bag__clip"></span></span>`;
  }
  const held = getPokemonHeldItem(pokemon);
  const name = pcDisplayName(pokemon.name);
  const label = `${name}, ${held ? `${text.holding} ${held.name}` : text.noItem}`;
  return `<button type="button" class="poke5e-bag__ball${selected ? " is-selected" : ""}" tabindex="${tabStop ? 0 : -1}" data-bag-slot
    data-bag-focus="party-${index}" data-uuid="${escapeHtml(pokemon.uuid)}" aria-label="${escapeHtml(label)}" data-tooltip="${escapeHtml(label)}">
    <span class="poke5e-bag__clip">${spriteImage(pokemon)}<img class="poke5e-bag__ball-icon" src="${pokeBallSprite(getPokemonBall(pokemon))}" alt="" draggable="false">
    ${held ? itemImage(held, "poke5e-bag__held") : ""}</span><span class="poke5e-bag__ball-name">${escapeHtml(name)}</span></button>`;
}

function chargesMarkup(item) {
  const max = Number(item.system.uses?.max);
  if (!(max > 0)) {
    return "";
  }
  return `<p class="poke5e-bag__fact">${labels().uses}: ${Number(item.system.uses.value ?? 0)}/${max}</p>`;
}

// The Pokémon holding a lent item, when it is a loaded actor; a stale loan or a compendium entry gives nothing.
function lentHolder(item) {
  const loan = item.getFlag(MODULE_ID, HELD_ITEM_LOAN);
  const holder = loan && fromUuidSync(loan.pokemonUuid, { strict: false });
  return holder instanceof Actor ? holder : null;
}

// Only while the holder still holds this very item: otherwise taking back would return something else.
function canTakeBackLoan(item, trainer) {
  const holder = lentHolder(item);
  return (
    Boolean(holder) &&
    getPokemonHeldItem(holder)?.id === item.getFlag(MODULE_ID, HELD_ITEM_LOAN).pokemonItemId &&
    canCurrentUserTransferPokemonHeldItem(holder, trainer)
  );
}

function lentMarkup(item) {
  if (!isLent(item)) {
    return "";
  }
  const holder = lentHolder(item);
  return `<p class="poke5e-bag__fact">${holder ? escapeHtml(labels().lent(pcDisplayName(holder.name))) : labels().lentUnknown}</p>`;
}

function itemTagMarkup(item, { trainer, editable, giving }) {
  const text = labels();
  const quantity = Number(item.system.quantity);
  const lent = isLent(item);
  const button = (action, label, focus = action) =>
    `<button type="button" data-action="${action}" data-bag-focus="${focus}">${label}</button>`;
  // A lent item's only errand is coming back to the bag.
  const own = lent
    ? [canTakeBackLoan(item, trainer) && button("takeBackLoan", text.takeBack)]
    : [
        canUseBagItem(item) && button("useItem", isPokeBallItem(item) ? text.throw : text.use),
        canGive(item) && button("toggleGive", giving ? text.cancel : text.give),
        isEquippable(item) &&
          button("toggleEquip", item.system.equipped ? text.unequip : text.equip),
      ];
  const actions = editable
    ? [...own, button("openItem", text.open), !lent && button("dropItem", text.drop)].filter(
        Boolean,
      )
    : [button("openItem", text.open)];
  return `
    <div class="poke5e-bag__picture">${itemImage(item)}</div>
    <h3 class="poke5e-bag__tag-name">${escapeHtml(item.name)}</h3>
    ${
      editable && !lent
        ? `
      <p class="poke5e-bag__stepper" role="group" aria-label="${text.quantity}">
        <button type="button" data-action="changeQuantity" data-step="-1" data-bag-focus="less" aria-label="${text.less}" data-tooltip="${text.less}" ${quantity < 1 ? "disabled" : ""}><i class="fa-solid fa-minus" aria-hidden="true"></i></button>
        <span>${quantity}</span>
        <button type="button" data-action="changeQuantity" data-step="1" data-bag-focus="more" aria-label="${text.more}" data-tooltip="${text.more}"><i class="fa-solid fa-plus" aria-hidden="true"></i></button>
      </p>`
        : `<p class="poke5e-bag__count">×${quantity}</p>`
    }
    ${lentMarkup(item)}
    ${chargesMarkup(item)}
    <div class="poke5e-bag__description" tabindex="0" data-bag-description></div>
    <div class="poke5e-bag__actions">${actions.join("")}</div>`;
}

function pokemonTagMarkup(pokemon, trainer) {
  const text = labels();
  const held = getPokemonHeldItem(pokemon);
  const canTake = canCurrentUserTransferPokemonHeldItem(pokemon, trainer);
  return `
    <div class="poke5e-bag__picture is-pokemon">${spriteImage(pokemon)}</div>
    <h3 class="poke5e-bag__tag-name">${escapeHtml(pcDisplayName(pokemon.name))}</h3>
    <p class="poke5e-bag__count">${text.level} ${pokemonLevel(pokemon)}</p>
    <p class="poke5e-bag__fact">${held ? `${text.holding}: ${escapeHtml(held.name)}` : text.noItem}</p>
    <div class="poke5e-bag__actions">
      ${canTake ? `<button type="button" data-action="takeBack" data-bag-focus="takeBack">${text.takeBack}</button>` : ""}
      <button type="button" data-action="openPokemon" data-bag-focus="openPokemon">${text.openPokemon}</button>
    </div>`;
}

function purseMarkup(trainer, editable) {
  const text = labels();
  const fields = CURRENCIES.map(key => {
    const label = game.i18n.localize(CONFIG.DND5E?.currencies?.[key]?.abbreviation ?? key);
    return `<label class="poke5e-bag__coin" data-coin="${key}">${escapeHtml(label)}
      <input type="text" inputmode="numeric" pattern="^[+=\\-]?\\d*" value="${Number(trainer.system.currency?.[key] ?? 0)}" data-bag-currency="${key}" data-bag-focus="coin-${key}" ${editable ? "" : "disabled"}></label>`;
  });
  return `<div class="poke5e-bag__purse" role="group" aria-labelledby="poke5e-bag-purse"><h3 id="poke5e-bag-purse">${text.money}</h3>
    <div class="poke5e-bag__coins">${fields.join("")}</div></div>`;
}

function messageMarkup(message, retry = false) {
  return `<div class="poke5e-bag__pack poke5e-bag__message">${closeMarkup()}<p>${message}</p>${
    retry
      ? `<button type="button" data-action="retry" data-bag-focus="retry">${labels().retry}</button>`
      : ""
  }</div>`;
}

function closeMarkup() {
  const text = labels();
  return `<button type="button" class="poke5e-bag__close" data-action="closeBag" data-bag-focus="close" aria-label="${text.close}" data-tooltip="${text.close}">
    <i class="fa-solid fa-xmark" aria-hidden="true"></i></button>`;
}

// The trainer's name is woven into the label on the rolled top; the GM, or a player with several trainers, picks there.
function trainerLabelMarkup(entries, entry) {
  const text = labels();
  const name =
    entries.length < 2
      ? `<span class="poke5e-bag__owner">${escapeHtml(entry.trainer.name)}</span>`
      : `<select class="poke5e-bag__owner" data-bag-trainer data-bag-focus="trainer" aria-label="${text.trainer}">${entries
          .map(
            ({ trainer }) =>
              `<option value="${escapeHtml(trainer.uuid)}" ${trainer === entry.trainer ? "selected" : ""}>${escapeHtml(trainer.name)}</option>`,
          )
          .join("")}</select>`;
  return `<div class="poke5e-bag__label">${name}<small>${text.title}</small></div>`;
}

function statusText(giving) {
  const text = labels();
  return giving ? escapeHtml(text.giving(giving.name)) : text.keys;
}

class TrainerBag extends foundry.applications.api.ApplicationV2 {
  static DEFAULT_OPTIONS = {
    id: APP_ID,
    classes: ["poke5e-bag"],
    tagName: "div",
    position: { width: 1120, height: "auto" },
    window: { frame: true, positioned: true, resizable: false, icon: "poke5e-icon-bag" },
    actions: {
      changeQuantity: TrainerBag.#changeQuantity,
      closeBag: TrainerBag.#closeBag,
      createItem: TrainerBag.#createItem,
      dropItem: TrainerBag.#dropItem,
      openItem: TrainerBag.#openItem,
      openPokemon: TrainerBag.#openPokemon,
      retry: TrainerBag.#retry,
      takeBack: TrainerBag.#takeBack,
      takeBackLoan: TrainerBag.#takeBackLoan,
      toggleEquip: TrainerBag.#toggleEquip,
      toggleGive: TrainerBag.#toggleGive,
      useItem: TrainerBag.#useItem,
    },
  };

  entry = null;
  trainerUuid = null;
  pocketId = BAG_POCKETS[0].id;
  selectedItemId = null;
  selectedPokemonUuid = null;
  givingId = null;
  #descriptionRequest = 0;

  constructor({ trainerUuid = null, ...options } = {}) {
    super(options);
    this.trainerUuid = trainerUuid;
  }

  get title() {
    return labels().title;
  }

  get #trainer() {
    return this.entry?.trainer ?? null;
  }

  get #selectedItem() {
    return this.#trainer?.items.get(this.selectedItemId) ?? null;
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
    return this.#markup(entries);
  }

  #markup(entries) {
    const text = labels();
    const { entry } = this;
    const { trainer } = entry;
    const contents = bagContents(trainer.items);
    const all = [...contents.values()].flat();
    if (!trainer.items.has(this.givingId)) {
      this.givingId = null;
    }
    if (!entry.pokemon.has(this.selectedPokemonUuid)) {
      this.selectedPokemonUuid = null;
    }
    if (!all.some(item => item.id === this.selectedItemId)) {
      this.selectedItemId = (contents.get(this.pocketId)?.[0] ?? all[0])?.id ?? null;
    }
    const selectedPocket = BAG_POCKETS.find(pocket =>
      contents.get(pocket.id).some(item => item.id === this.selectedItemId),
    );
    if (selectedPocket) {
      this.pocketId = selectedPocket.id;
    }

    const sleeves = BAG_POCKETS.map(pocket =>
      sleeveMarkup(pocket, contents.get(pocket.id), {
        trainer,
        selectedItemId: this.selectedPokemonUuid ? null : this.selectedItemId,
        givingId: this.givingId,
        current: pocket.id === this.pocketId && !this.selectedPokemonUuid,
        firstStop: this.selectedItemId,
      }),
    ).join("");
    const partyUuids = Array.from(
      { length: entry.partySlots },
      (_, index) => entry.party[index]?.uuid ?? null,
    );
    const firstPokemon = partyUuids.find(Boolean);
    const party = partyUuids
      .map((uuid, index) =>
        partyBallMarkup(entry.pokemon.get(uuid), index, {
          selected: uuid && uuid === this.selectedPokemonUuid,
          tabStop: uuid && uuid === (this.selectedPokemonUuid ?? firstPokemon),
        }),
      )
      .join("");
    return `
      <div class="poke5e-bag__pack" lang="${language()}">
        <header class="poke5e-bag__roll" data-bag-drag>
          ${trainerLabelMarkup(entries, entry)}
          <span class="poke5e-bag__buckle" aria-hidden="true"></span>
          ${closeMarkup()}
        </header>
        <div class="poke5e-bag__inside">
          <div class="poke5e-bag__sleeves" role="group" aria-label="${text.pockets}">${sleeves}</div>
          <aside class="poke5e-bag__tag" data-bag-tag><span class="poke5e-bag__cord" aria-hidden="true"></span><div class="poke5e-bag__tag-body" data-bag-tag-body></div></aside>
        </div>
        <footer class="poke5e-bag__strap" data-bag-drag>
          <div class="poke5e-bag__party">
            <h3 id="poke5e-bag-party">${text.party}</h3>
            <div class="poke5e-bag__webbing" role="group" aria-labelledby="poke5e-bag-party">${party}</div>
          </div>
          ${purseMarkup(trainer, trainer.isOwner)}
          <p class="poke5e-bag__status" role="status" data-bag-status>${statusText(trainer.items.get(this.givingId))}</p>
        </footer>
      </div>`;
  }

  // Replacing the HTML drops the focus and each sleeve's scroll; the user has to stay on the same control and the same row.
  _replaceHTML(result, content) {
    const focusKey = content.contains(document.activeElement)
      ? document.activeElement.dataset.bagFocus
      : null;
    const scrolled = new Map(
      [...content.querySelectorAll("[data-bag-scroll]")].map(list => [
        list.dataset.bagScroll,
        list.scrollTop,
      ]),
    );
    content.innerHTML = result;
    for (const list of content.querySelectorAll("[data-bag-scroll]")) {
      if (scrolled.has(list.dataset.bagScroll)) {
        list.scrollTop = scrolled.get(list.dataset.bagScroll);
      }
    }
    if (this.entry) {
      this.#drawTag();
    }
    if (focusKey) {
      content.querySelector(`[data-bag-focus="${CSS.escape(focusKey)}"]`)?.focus();
    }
  }

  _onFirstRender(context, options) {
    super._onFirstRender(context, options);
    const root = this.element;
    // The pack unrolls once, when it is taken out: renders after the first must not replay it.
    root.classList.add("is-opening");
    setTimeout(() => root.classList.remove("is-opening"), OPEN_MS);
    // Image errors do not bubble.
    root.addEventListener("error", event => this.#useFallback(event.target), true);
    // No frame: the rolled top and the strap carry the pack around the table.
    root.addEventListener("pointerdown", event => dragByCasing(this, event, "[data-bag-drag]"));
    root.addEventListener("focusin", event =>
      this.#select(event.target.closest?.("[data-bag-slot]")),
    );
    root.addEventListener("click", event => this.#onClick(event));
    root.addEventListener("dblclick", event =>
      this.#openFromSlot(event.target.closest("[data-bag-slot]")),
    );
    root.addEventListener("keydown", event => this.#onKeyDown(event));
    root.addEventListener("change", event => this.#onChange(event));
    root.addEventListener("dragstart", event => this.#onDragStart(event));
    root.addEventListener("dragover", event => event.preventDefault());
    root.addEventListener("drop", event => this.#onDrop(event));
  }

  // The pack rolls back up before Foundry takes it off the table; that animation replaces Foundry's own.
  async _preClose(options) {
    await super._preClose(options);
    if (options.animate === false || reducedMotion() || !this.element?.isConnected) {
      return;
    }
    options.animate = false;
    this.element.classList.remove("is-opening");
    this.element.classList.add("is-closing");
    // A timer rather than animationend: a background tab may never run the animation to its end.
    await new Promise(resolve => setTimeout(resolve, CLOSE_MS));
  }

  _onClose(options) {
    super._onClose(options);
    game.tooltip?.deactivate();
  }

  #useFallback(image) {
    if (
      image.tagName === "IMG" &&
      image.dataset.fallback &&
      image.getAttribute("src") !== image.dataset.fallback
    ) {
      image.src = image.dataset.fallback;
    }
  }

  #drawTag() {
    const tag = this.element.querySelector("[data-bag-tag-body]");
    const trainer = this.#trainer;
    const pokemon = this.entry.pokemon.get(this.selectedPokemonUuid);
    const item = this.#selectedItem;
    const focusKey = tag.contains(document.activeElement)
      ? document.activeElement.dataset.bagFocus
      : null;
    if (pokemon) {
      tag.innerHTML = pokemonTagMarkup(pokemon, trainer);
    } else if (item) {
      tag.innerHTML = itemTagMarkup(item, {
        trainer,
        editable: trainer.isOwner,
        giving: this.givingId === item.id,
      });
      void this.#drawDescription(item);
    } else {
      tag.innerHTML = `<p class="poke5e-bag__hint">${labels().pick}</p>`;
    }
    if (focusKey) {
      tag.querySelector(`[data-bag-focus="${focusKey}"]`)?.focus();
    }
  }

  async #drawDescription(item) {
    this.#descriptionRequest += 1;
    const request = this.#descriptionRequest;
    const { description, identified } = item.system;
    // A player must not read what an unidentified item really does.
    const source =
      identified === false && !game.user.isGM
        ? item.system.unidentified?.description
        : description?.value;
    const html = await textEditor().enrichHTML(source ?? "", {
      secrets: item.isOwner,
      relativeTo: item,
      rollData: item.getRollData?.(),
    });
    if (request !== this.#descriptionRequest) {
      return;
    }
    const host = this.element?.querySelector("[data-bag-description]");
    if (host) {
      host.innerHTML = html;
    }
  }

  #select(slot) {
    if (!slot || !this.entry) {
      return;
    }
    const itemId = slot.dataset.bagItem ?? null;
    const uuid = slot.dataset.uuid ?? null;
    if (!itemId && !uuid) {
      return;
    }
    this.#markSelected(slot);
    const changed = itemId !== this.selectedItemId || uuid !== this.selectedPokemonUuid;
    this.selectedPokemonUuid = uuid;
    if (itemId) {
      this.selectedItemId = itemId;
    }
    // While giving, the tag stays on the item being handed over.
    if (changed && !this.givingId) {
      this.#drawTag();
    }
  }

  #markSelected(slot) {
    const root = this.element;
    // One stop for the rows and one for the party: Tab goes from the bag to the strap, the arrows move inside each.
    const group = slot.dataset.bagItem ? "[data-bag-item]" : "[data-uuid]";
    for (const each of root.querySelectorAll(`[data-bag-slot]${group}`)) {
      each.tabIndex = each === slot ? 0 : -1;
    }
    for (const each of root.querySelectorAll("[data-bag-slot].is-selected")) {
      each.classList.remove("is-selected");
    }
    slot.classList.add("is-selected");
    const sleeve = slot.closest("[data-bag-sleeve]");
    for (const each of root.querySelectorAll("[data-bag-sleeve]")) {
      each.classList.toggle("is-current", each === sleeve);
    }
    if (sleeve) {
      this.pocketId = sleeve.dataset.bagSleeve;
    }
  }

  // Redraws in place: a full render would throw away the description just enriched.
  #setGiving(itemId) {
    this.givingId = itemId;
    const root = this.element;
    root.querySelector(".poke5e-bag__row.is-held")?.classList.remove("is-held");
    root.classList.toggle("is-giving", Boolean(itemId));
    if (itemId) {
      root.querySelector(`[data-bag-item="${CSS.escape(itemId)}"]`)?.classList.add("is-held");
    }
    root.querySelector("[data-bag-status]").innerHTML = statusText(this.#trainer.items.get(itemId));
    this.#drawTag();
  }

  async #run(task) {
    try {
      await task();
    } catch (error) {
      console.error(`[poke5e-local] ${APP_ID}`, error);
      ui.notifications.error(error?.message || labels().actionFailed);
    }
  }

  async #giveTo(pokemon, item) {
    if (!pokemon || !item) {
      return;
    }
    const transfer = isTrainerInventoryBerry(item)
      ? transferTrainerBerryToPokemon
      : transferTrainerHeldItemToPokemon;
    this.givingId = null;
    this.element.classList.remove("is-giving");
    this.selectedPokemonUuid = pokemon.uuid;
    await this.#run(() => transfer(pokemon, this.#trainer, item.id));
    await this.render();
  }

  #openFromSlot(slot) {
    if (!slot || this.givingId) {
      return;
    }
    if (slot.dataset.bagItem) {
      this.#trainer.items.get(slot.dataset.bagItem)?.sheet?.render(true);
    }
    if (slot.dataset.uuid) {
      this.entry.pokemon.get(slot.dataset.uuid)?.sheet?.render(true);
    }
  }

  #onClick(event) {
    const slot = event.target.closest("[data-bag-slot]");
    // Enter and Space already acted on keydown; they also fire a click with detail 0.
    if (!slot || event.detail === 0) {
      return;
    }
    slot.focus();
    this.#select(slot);
    if (this.givingId && slot.dataset.uuid) {
      void this.#giveTo(
        this.entry.pokemon.get(slot.dataset.uuid),
        this.#trainer.items.get(this.givingId),
      );
    }
  }

  #onChange(event) {
    if (event.target.matches("[data-bag-trainer]")) {
      this.trainerUuid = event.target.value;
      this.selectedItemId = null;
      this.selectedPokemonUuid = null;
      this.givingId = null;
      this.element.classList.remove("is-giving");
      this.render();
      return;
    }
    const key = event.target.dataset.bagCurrency;
    if (!key) {
      return;
    }
    const current = Number(this.#trainer.system.currency?.[key] ?? 0);
    // Same as the dnd5e sheet: "+5" adds, "-5" subtracts, "5" or "=5" sets. Coins never go below zero.
    const parsed = globalThis.dnd5e.utils.parseDelta(event.target.value, current);
    const value = Number.isFinite(parsed) ? Math.max(0, Math.floor(parsed)) : current;
    event.target.value = value;
    if (value !== current) {
      void this.#run(() => this.#trainer.update({ [`system.currency.${key}`]: value }));
    }
  }

  #onDragStart(event) {
    const item = this.#trainer?.items.get(
      event.target.closest?.("[data-bag-item]")?.dataset.bagItem,
    );
    if (item) {
      event.dataTransfer.setData("text/plain", JSON.stringify(item.toDragData()));
    }
  }

  #onDrop(event) {
    if (!this.entry) {
      return;
    }
    event.preventDefault();
    const data = textEditor().getDragEventData(event);
    if (data?.type !== "Item") {
      return;
    }
    const trainer = this.#trainer;
    // An item of this trainer's own: dropped on a Pokémon it is handed over, anywhere else nothing moves.
    if (String(data.uuid).startsWith(`${trainer.uuid}.Item.`)) {
      const item = trainer.items.get(String(data.uuid).split(".").at(-1));
      const pokemon = this.entry.pokemon.get(event.target.closest("[data-uuid]")?.dataset.uuid);
      if (item && canGive(item)) {
        void this.#giveTo(pokemon, item);
      }
      return;
    }
    if (!trainer.isOwner) {
      return;
    }
    // The sheet already knows how to stack items, and it does not need to be open for that.
    void this.#run(async () => {
      const item = await Item.implementation.fromDropData(data);
      if (item) {
        await trainer.sheet._onDropCreateItems(event, [item], "copy");
      }
    });
  }

  // Arrows inside the sleeves, between them, and along the strap.
  #moveFrom(slot, key) {
    const root = this.element;
    if (slot.dataset.uuid) {
      if (key !== "ArrowLeft" && key !== "ArrowRight") {
        return;
      }
      const balls = [...root.querySelectorAll("[data-bag-slot][data-uuid]")];
      balls[
        Math.max(
          0,
          Math.min(balls.length - 1, balls.indexOf(slot) + (key === "ArrowLeft" ? -1 : 1)),
        )
      ]?.focus();
      return;
    }
    const sleeves = [...root.querySelectorAll("[data-bag-sleeve]")].map(sleeve => [
      ...sleeve.querySelectorAll("[data-bag-item]"),
    ]);
    const sleeve = sleeves.findIndex(rows => rows.includes(slot));
    const next = moveInSleeves(
      { sleeve, row: sleeves[sleeve].indexOf(slot) },
      key,
      sleeves.map(rows => rows.length),
    );
    sleeves[next.sleeve][next.row]?.focus();
  }

  // Tab stays in the pack: past the last control it comes back to the first, and the other way round.
  #wrapTab(event) {
    const stops = [
      ...this.element.querySelectorAll("button, input, select, [tabindex='0']"),
    ].filter(each => !each.disabled && each.tabIndex >= 0 && each.offsetParent);
    const index = stops.indexOf(document.activeElement);
    if (event.shiftKey && index <= 0) {
      stops.at(-1)?.focus();
    } else if (!event.shiftKey && index === stops.length - 1) {
      stops[0]?.focus();
    } else {
      return false;
    }
    return true;
  }

  #onKeyDown(event) {
    if (!this.entry) {
      return;
    }
    if (event.key === "Tab") {
      // Foundry cycles views on Tab from a listener on window; the browser still moves the focus.
      event.stopPropagation();
      if (this.#wrapTab(event)) {
        event.preventDefault();
      }
      return;
    }
    // Esc closes the pack, unless an item is in hand: then it only puts the item back.
    if (event.key === "Escape" && !this.givingId) {
      return;
    }
    if (
      this.#keyAction(event) &&
      (!event.target.matches("select, input") || event.key === "Escape")
    ) {
      event.preventDefault();
    }
    // Letters must not reach the canvas either, where W and E pan it; Foundry listens on window.
    event.stopPropagation();
  }

  // What a key does in the pack; false when it is left to the control it was pressed on.
  #keyAction(event) {
    const slot = event.target.closest("[data-bag-slot]");
    if (event.key === "Escape") {
      this.#setGiving(null);
    } else if (
      slot?.dataset.uuid &&
      this.givingId &&
      (event.key === "Enter" || event.key === " ")
    ) {
      void this.#giveTo(
        this.entry.pokemon.get(slot.dataset.uuid),
        this.#trainer.items.get(this.givingId),
      );
    } else if (slot && !this.givingId && event.key === "Enter") {
      // Enter reaches the tag's first action without doing it: a stray key must not throw a ball or use a potion.
      this.element.querySelector("[data-bag-tag-body] .poke5e-bag__actions button")?.focus();
    } else if (
      slot &&
      (event.key.startsWith("Arrow") || event.key === "PageUp" || event.key === "PageDown")
    ) {
      this.#moveFrom(slot, event.key);
    } else {
      return false;
    }
    return true;
  }

  static #closeBag() {
    void this.close();
  }

  // The dialog never answers if it is cancelled, so nothing may wait on it. It also opens the new item's sheet.
  static #createItem() {
    const trainer = this.#trainer;
    void this.#run(async () => {
      const item = await Item.implementation.createDialog(
        { type: "loot" },
        { parent: trainer, types: [...BAG_CREATABLE_TYPES] },
      );
      if (!item) {
        return;
      }
      this.selectedItemId = item.id;
      this.selectedPokemonUuid = null;
      await this.render();
    });
  }

  static #changeQuantity(event, target) {
    const item = this.#selectedItem;
    if (!item) {
      return;
    }
    const quantity = Math.max(0, Number(item.system.quantity) + Number(target.dataset.step));
    void this.#run(() => item.update({ "system.quantity": quantity }));
  }

  // A Poké Ball is thrown at the wild Pokémon this user has targeted; other items use dnd5e's own card.
  static #useItem(event) {
    const item = this.#selectedItem;
    if (!item) {
      return;
    }
    void this.#run(() =>
      isPokeBallItem(item) ? throwFromBag(this.#trainer, item) : item.use({ event, legacy: false }),
    );
  }

  static #toggleGive() {
    this.#setGiving(this.givingId ? null : this.selectedItemId);
  }

  static #toggleEquip() {
    const item = this.#selectedItem;
    if (item) {
      void this.#run(() => item.update({ "system.equipped": !item.system.equipped }));
    }
  }

  static #openItem() {
    this.#selectedItem?.sheet?.render(true);
  }

  static #dropItem() {
    const item = this.#selectedItem;
    if (item) {
      void this.#run(() => item.deleteDialog());
    }
  }

  static #takeBack() {
    const pokemon = this.entry.pokemon.get(this.selectedPokemonUuid);
    if (pokemon) {
      void this.#run(() => transferPokemonHeldItemToTrainer(pokemon, this.#trainer));
    }
  }

  static #takeBackLoan() {
    const item = this.#selectedItem;
    // The tag may be older than the holder's last change of item: check again at the click.
    const holder = item && canTakeBackLoan(item, this.#trainer) ? lentHolder(item) : null;
    if (holder) {
      void this.#run(() => transferPokemonHeldItemToTrainer(holder, this.#trainer));
    }
  }

  static #openPokemon() {
    this.entry.pokemon.get(this.selectedPokemonUuid)?.sheet?.render(true);
  }

  static #retry() {
    this.render();
  }
}

export async function openTrainerBag(trainer = null) {
  const existing = foundry.applications.instances.get(APP_ID);
  try {
    if (existing) {
      if (trainer) {
        existing.trainerUuid = trainer.uuid;
      }
      await existing.render({ force: true });
      existing.bringToFront();
      return;
    }
    await new TrainerBag({ trainerUuid: trainer?.uuid ?? null }).render({ force: true });
  } catch (error) {
    console.error(`[poke5e-local] ${APP_ID}`, error);
    ui.notifications.error(labels().openFailed);
  }
}

export async function toggleTrainerBag() {
  const existing = foundry.applications.instances.get(APP_ID);
  if (existing) {
    await existing.close();
    return;
  }
  await openTrainerBag();
}

export function registerTrainerBag() {
  const refresh = () => {
    const app = foundry.applications.instances.get(APP_ID);
    if (app?.rendered) {
      app.render();
    }
  };
  for (const hook of [
    "createActor",
    "updateActor",
    "deleteActor",
    "createItem",
    "updateItem",
    "deleteItem",
  ]) {
    Hooks.on(hook, refresh);
  }
}
