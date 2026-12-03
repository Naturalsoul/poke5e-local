import { buildPokemonMedia } from "./builder.mjs";
import { escapeHtml } from "./html.mjs";
import { getLanguage } from "./i18n.mjs";
import { loadDatabase } from "./importer.mjs";
import { combatSeenSpecies, DEX_STATES, evolutionFamily, gmDexMarks, playerHeldSpecies, pokedexEntries, withNewIds } from "./pokedex-entries.mjs";
import { localizedType } from "./trainer-command-center.mjs";

const MODULE_ID = "poke5e-local";
const APP_ID = "poke5e-pokedex";
const SEEN_SETTING = "pokedexSeen";
const CAUGHT_SETTING = "pokedexCaught";
const FALLBACK_SPRITE = "icons/svg/mystery-man.svg";
const SPEED_KEYS = { walking: "walk", flying: "fly", swimming: "swim", climbing: "climb", burrowing: "burrow" };

const LABELS = {
  es: {
    title: "Pokédex",
    search: "Buscar por nombre",
    counts: (seen, caught) => `Vistos ${seen} · Capturados ${caught}`,
    unknown: "???",
    seen: "Visto",
    caught: "Capturado",
    notSeen: "No visto",
    pick: "Elige una especie de la lista.",
    unknownEntry: "El grupo todavía no ha visto este Pokémon.",
    size: "Tamaño",
    ac: "CA",
    hp: "HP",
    hitDie: "Dado de golpe",
    speed: "Velocidad",
    sr: "SR",
    minLevel: "Nivel mínimo",
    abilities: "Habilidades",
    hidden: "oculta",
    evolutions: "Línea evolutiva",
    noEvolutions: "No evoluciona.",
    markSeen: "Marcar como visto",
    unmarkSeen: "Quitar de vistos",
    markCaught: "Marcar como capturado",
    unmarkCaught: "Quitar de capturados",
    list: "Especies",
    failed: "No se pudo cargar la Pokédex. Revisa la consola (F12) para ver el detalle.",
    retry: "Reintentar",
    openFailed: "No se pudo abrir la Pokédex.",
    settingName: "Pokédex: especies vistas",
    caughtSettingName: "Pokédex: especies marcadas como capturadas"
  },
  en: {
    title: "Pokédex",
    search: "Search by name",
    counts: (seen, caught) => `Seen ${seen} · Caught ${caught}`,
    unknown: "???",
    seen: "Seen",
    caught: "Caught",
    notSeen: "Not seen",
    pick: "Pick a species from the list.",
    unknownEntry: "The party has not seen this Pokémon yet.",
    size: "Size",
    ac: "AC",
    hp: "HP",
    hitDie: "Hit die",
    speed: "Speed",
    sr: "SR",
    minLevel: "Minimum level",
    abilities: "Abilities",
    hidden: "hidden",
    evolutions: "Evolution line",
    noEvolutions: "Does not evolve.",
    markSeen: "Mark as seen",
    unmarkSeen: "Remove from seen",
    markCaught: "Mark as caught",
    unmarkCaught: "Remove from caught",
    list: "Species",
    failed: "The Pokédex could not be loaded. Check the console (F12) for details.",
    retry: "Retry",
    openFailed: "The Pokédex could not be opened.",
    settingName: "Pokédex: seen species",
    caughtSettingName: "Pokédex: species marked as caught"
  }
};

const labels = () => LABELS[getLanguage()];
const localize = (value, fallback) => (value ? game.i18n.localize(value.label ?? value) : fallback);
const dexNumber = number => (number ? `#${String(number).padStart(3, "0")}` : "#---");
const textOf = value => (typeof value === "string" ? value : value?.[getLanguage()] ?? value?.en ?? "");

function seenSpecies() {
  return game.settings.get(MODULE_ID, SEEN_SETTING) ?? [];
}

function markedCaughtSpecies() {
  return game.settings.get(MODULE_ID, CAUGHT_SETTING) ?? [];
}

const isPokemon = actor => actor?.getFlag(MODULE_ID, "kind") === "pokemon";

function pokemonView(actor) {
  const owner = actor.getFlag(MODULE_ID, "trainerOwnerUuid");
  return { sourceId: String(actor.getFlag(MODULE_ID, "sourceId") ?? ""), trainer: owner ? fromUuidSync(owner, { strict: false }) : null };
}

// What the players hold now. The caught list keeps them afterwards, so evolving or releasing one does not undo the catch.
function caughtSpecies() {
  return playerHeldSpecies(game.actors.filter(isPokemon).map(pokemonView));
}

function spriteMarkup(species) {
  const { token, portrait } = buildPokemonMedia(species);
  return `<img src="${escapeHtml(token)}" data-fallback="${escapeHtml(portrait)}" alt="" loading="lazy" draggable="false">`;
}

function typesMarkup(species) {
  return `<p class="poke5e-pokedex__types">${(species.types ?? []).map(type =>
    `<span class="poke5e-pc__type" data-type="${escapeHtml(String(type).toLowerCase())}">${escapeHtml(localizedType(type))}</span>`).join("")}</p>`;
}

function statsMarkup(species) {
  const text = labels();
  const combat = species.combat ?? {};
  const scores = Object.entries(combat.attributes ?? {}).map(([key, value], index) =>
    `<li style="--i:${index}"><b>${escapeHtml(localize(CONFIG.DND5E.abilities[key]?.abbreviation, key.toUpperCase()))}</b><span>${value}</span></li>`);
  // Walking is the plain speed; dnd5e labels it "Speed", which would repeat the row's label.
  const speeds = (combat.speed ?? []).map(({ type, value, unit }) =>
    `${type === "walking" ? "" : localize(CONFIG.DND5E.movementTypes?.[SPEED_KEYS[type]], type)} ${value} ${unit ?? ""}`.trim());
  const facts = [
    [text.ac, combat.ac], [text.hp, combat.hp], [text.hitDie, combat.hitDie], [text.speed, speeds.join(", ")],
    [text.sr, species.sr], [text.minLevel, species.minimumLevel]
  ].filter(([, value]) => value !== undefined && value !== null && value !== "");
  return `<ul class="poke5e-pokedex__scores">${scores.join("")}</ul>
    <dl class="poke5e-pokedex__facts">${facts.map(([label, value]) => `<dt>${label}</dt><dd>${escapeHtml(String(value))}</dd>`).join("")}</dl>`;
}

function abilitiesMarkup(species, abilities) {
  const text = labels();
  const names = (species.abilities ?? []).map(({ id, hidden }) => {
    const name = textOf(abilities.get(id)?.name) || id;
    return `<li>${escapeHtml(name)}${hidden ? ` <small>(${text.hidden})</small>` : ""}</li>`;
  });
  return names.length ? `<h4>${text.abilities}</h4><ul class="poke5e-pokedex__abilities">${names.join("")}</ul>` : "";
}

function evolutionsMarkup(entry, byId, evolutions) {
  const text = labels();
  const family = evolutionFamily(entry.id, evolutions);
  if (family.length < 2) {return `<h4>${text.evolutions}</h4><p class="poke5e-pokedex__muted">${text.noEvolutions}</p>`;}
  const members = family.map(id => {
    const member = byId.get(id);
    const current = id === entry.id ? "aria-current=\"true\"" : "";
    if (!member?.species) {return `<li><span class="poke5e-pokedex__evo" ${current}>${text.unknown}</span></li>`;}
    return `<li><button type="button" class="poke5e-pokedex__evo" data-dex-pick="${escapeHtml(id)}" ${current}>
      ${spriteMarkup(member.species)}<span>${escapeHtml(member.species.name)}</span></button></li>`;
  });
  return `<h4>${text.evolutions}</h4><ol class="poke5e-pokedex__evolutions">${members.join("")}</ol>`;
}

function stateLabel(state) {
  const text = labels();
  return { [DEX_STATES.caught]: text.caught, [DEX_STATES.seen]: text.seen, [DEX_STATES.unknown]: text.notSeen }[state];
}

function detailMarkup(entry, data) {
  const text = labels();
  if (!entry) {return `<p class="poke5e-pokedex__muted">${text.pick}</p>`;}
  const { species } = entry;
  if (!species) {
    return `<div class="poke5e-pokedex__portrait"></div>
      <div class="poke5e-pokedex__nameplate"><h3>${text.unknown}</h3><span>${dexNumber(entry.number)}</span></div>
      <p class="poke5e-pokedex__muted">${text.unknownEntry}</p>`;
  }
  const marks = game.user.isGM ? gmDexMarks(entry.id, data) : [];
  const buttons = marks.map(mark => (mark === DEX_STATES.seen
    ? `<button type="button" data-action="toggleSeen">${entry.state === DEX_STATES.seen ? text.unmarkSeen : text.markSeen}</button>`
    : `<button type="button" data-action="toggleCaught">${data.markedCaught.has(entry.id) ? text.unmarkCaught : text.markCaught}</button>`));
  const toggle = buttons.length ? `<div class="poke5e-pokedex__marks">${buttons.join("")}</div>` : "";
  return `<div class="poke5e-pokedex__portrait">${spriteMarkup(species)}</div>
    <div class="poke5e-pokedex__nameplate"><h3>${escapeHtml(species.name)}</h3><span>${dexNumber(entry.number)}</span></div>
    <p class="poke5e-pokedex__state" data-state="${entry.state}">${stateLabel(entry.state)}</p>
    ${typesMarkup(species)}
    <p class="poke5e-pokedex__size">${text.size}: ${escapeHtml(localize(CONFIG.DND5E.actorSizes?.[species.size], species.size ?? "—"))}</p>
    ${textOf(species.description) ? `<p class="poke5e-pokedex__description">${escapeHtml(textOf(species.description))}</p>` : ""}
    ${statsMarkup(species)}
    ${abilitiesMarkup(species, data.abilities)}
    ${evolutionsMarkup(entry, data.byId, data.evolutions)}
    ${toggle}`;
}

function rowMarkup(entry, selected) {
  const name = entry.species?.name ?? labels().unknown;
  const searchable = entry.species ? `data-dex-name="${escapeHtml(name.toLowerCase())}"` : "";
  return `<li><button type="button" class="poke5e-pokedex__row" data-dex-pick="${escapeHtml(entry.id)}" data-state="${entry.state}"
    ${searchable} tabindex="${selected ? 0 : -1}" ${selected ? "aria-current=\"true\"" : ""}>
    <span class="poke5e-pokedex__number">${dexNumber(entry.number)}</span>
    <span class="poke5e-pokedex__thumb">${entry.species ? spriteMarkup(entry.species) : ""}</span>
    <span class="poke5e-pokedex__row-name">${escapeHtml(name)}</span>
    ${entry.state === DEX_STATES.caught ? `<i class="poke5e-pokedex__ball" title="${labels().caught}" aria-label="${labels().caught}"></i>` : ""}
  </button></li>`;
}

export class Pokedex extends foundry.applications.api.ApplicationV2 {
  static DEFAULT_OPTIONS = {
    id: APP_ID,
    classes: ["poke5e-pokedex"],
    tagName: "div",
    position: { width: 900, height: 680 },
    window: { frame: true, positioned: true, resizable: true, icon: "poke5e-icon-dex" },
    actions: {
      toggleSeen: Pokedex.#toggleSeen,
      toggleCaught: Pokedex.#toggleCaught,
      retry: Pokedex.#retry
    }
  };

  database = null;
  data = null;
  selectedId = null;
  query = "";

  get title() {
    return labels().title;
  }

  async _renderHTML() {
    const text = labels();
    try {
      // The species do not change while the window is open; who has seen or caught them does.
      this.database ??= await loadDatabase();
      const held = new Set(caughtSpecies());
      const markedCaught = new Set(markedCaughtSpecies());
      const entries = pokedexEntries(this.database.pokemon, { seen: seenSpecies(), caught: [...held, ...markedCaught], isGM: game.user.isGM });
      this.data = {
        entries,
        held,
        markedCaught,
        byId: new Map(entries.map(entry => [entry.id, entry])),
        abilities: new Map(this.database.abilities.map(ability => [ability.id, ability])),
        evolutions: this.database.evolutions ?? []
      };
    } catch (error) {
      console.error(`[poke5e-local] ${APP_ID}`, error);
      return `<div class="poke5e-pokedex__message"><p>${text.failed}</p><button type="button" data-action="retry">${text.retry}</button></div>`;
    }
    const { entries, byId } = this.data;
    if (!byId.has(this.selectedId)) {this.selectedId = entries.find(entry => entry.species)?.id ?? entries[0]?.id ?? null;}
    const seen = entries.filter(entry => entry.state !== DEX_STATES.unknown).length;
    const caught = entries.filter(entry => entry.state === DEX_STATES.caught).length;
    return `<section class="poke5e-pokedex__detail" data-dex-detail aria-live="polite">${detailMarkup(byId.get(this.selectedId), this.data)}</section>
      <section class="poke5e-pokedex__index">
        <header class="poke5e-pokedex__header">
          <input type="search" data-dex-search value="${escapeHtml(this.query)}" placeholder="${text.search}" aria-label="${text.search}">
          <p>${text.counts(seen, caught)}</p>
        </header>
        <ol class="poke5e-pokedex__list" aria-label="${text.list}">${entries.map(entry => rowMarkup(entry, entry.id === this.selectedId)).join("")}</ol>
      </section>`;
  }

  _replaceHTML(result, content) {
    const focused = content.contains(document.activeElement) ? document.activeElement : null;
    let restore = focused?.dataset.dexPick ? ".poke5e-pokedex__row[aria-current]" : null;
    if (focused?.matches("[data-dex-search]")) {restore = "[data-dex-search]";}
    content.innerHTML = `<div class="poke5e-pokedex__layout">${result}</div>`;
    this.#filter();
    if (restore) {content.querySelector(restore)?.focus();}
    content.querySelector(".poke5e-pokedex__row[aria-current]")?.scrollIntoView({ block: "nearest" });
  }

  _onFirstRender(context, options) {
    super._onFirstRender(context, options);
    const root = this.element;
    root.classList.add("is-booting");
    // Image errors do not bubble.
    root.addEventListener("error", event => {
      const image = event.target;
      if (image.tagName !== "IMG") {return;}
      const next = image.getAttribute("src") === image.dataset.fallback ? FALLBACK_SPRITE : image.dataset.fallback;
      if (next && next !== image.getAttribute("src")) {image.src = next;}
    }, true);
    root.addEventListener("click", event => {
      const pick = event.target.closest("[data-dex-pick]");
      if (!pick) {return;}
      const inCard = pick.closest("[data-dex-detail]");
      this.#select(pick.dataset.dexPick);
      // The card was redrawn under the button: keep the focus on the same species in it.
      if (inCard) {this.element.querySelector("[data-dex-detail] [aria-current]")?.focus();}
    });
    root.addEventListener("input", event => {
      if (!event.target.matches("[data-dex-search]")) {return;}
      this.query = event.target.value;
      this.#filter();
    });
    root.addEventListener("keydown", event => this.#onKeyDown(event));
  }

  #filter() {
    const query = this.query.trim().toLowerCase();
    for (const row of this.element.querySelectorAll(".poke5e-pokedex__row")) {
      row.parentElement.hidden = Boolean(query) && !row.dataset.dexName?.includes(query);
    }
  }

  // Redraws only the card and the marker: a full render would rebuild a thousand rows.
  #select(id) {
    const entry = this.data?.byId.get(id);
    if (!entry) {return;}
    this.selectedId = id;
    const root = this.element;
    for (const row of root.querySelectorAll(".poke5e-pokedex__row")) {
      const current = row.dataset.dexPick === id;
      row.toggleAttribute("aria-current", current);
      row.tabIndex = current ? 0 : -1;
    }
    root.querySelector(".poke5e-pokedex__row[aria-current]")?.scrollIntoView({ block: "nearest" });
    const detail = root.querySelector("[data-dex-detail]");
    // Only a species the user picks plays the scan, not the redraws that follow an actor update.
    detail.setAttribute("data-enter", "");
    detail.innerHTML = detailMarkup(entry, this.data);
    detail.scrollTop = 0;
  }

  #onKeyDown(event) {
    const row = event.target.closest?.(".poke5e-pokedex__row");
    if (!row || !["ArrowUp", "ArrowDown", "Home", "End"].includes(event.key)) {return;}
    const rows = [...this.element.querySelectorAll(".poke5e-pokedex__row")].filter(each => !each.parentElement.hidden);
    const index = rows.indexOf(row);
    const next = { ArrowUp: index - 1, ArrowDown: index + 1, Home: 0, End: rows.length - 1 }[event.key];
    const target = rows[Math.max(0, Math.min(rows.length - 1, next))];
    // Foundry pans the canvas with the arrow keys from a listener on window.
    event.preventDefault();
    event.stopPropagation();
    if (!target) {return;}
    this.#select(target.dataset.dexPick);
    target.focus();
  }

  static async #toggleSeen() {
    const seen = new Set(seenSpecies());
    if (!seen.delete(this.selectedId)) {seen.add(this.selectedId);}
    await game.settings.set(MODULE_ID, SEEN_SETTING, [...seen]);
  }

  static async #toggleCaught() {
    const caught = new Set(markedCaughtSpecies());
    if (!caught.delete(this.selectedId)) {caught.add(this.selectedId);}
    await game.settings.set(MODULE_ID, CAUGHT_SETTING, [...caught]);
  }

  static #retry() {
    this.database = null;
    this.render();
  }
}

export async function togglePokedex() {
  const existing = foundry.applications.instances.get(APP_ID);
  if (existing) {
    await existing.close();
    return;
  }
  try {
    await new Pokedex().render({ force: true });
  } catch (error) {
    console.error(`[poke5e-local] ${APP_ID}`, error);
    ui.notifications.error(labels().openFailed);
  }
}

function rerender() {
  const app = foundry.applications.instances.get(APP_ID);
  if (app?.rendered) {app.render();}
}

// One client writes, and only a GM can write world settings.
const isActiveGm = () => game.users.activeGM?.isSelf === true;

function addSpecies(setting, found) {
  const next = withNewIds(game.settings.get(MODULE_ID, setting) ?? [], found);
  if (next) {game.settings.set(MODULE_ID, setting, next).catch(error => console.error(`[poke5e-local] ${APP_ID}`, error));}
}

// shortcut: with no GM online, a catch that evolves or is released before a GM joins is not recorded; add a player-side request if that bites.
function recordCaught() {
  if (isActiveGm()) {addSpecies(CAUGHT_SETTING, caughtSpecies());}
}

function recordCombatSeen(combat) {
  if (!isActiveGm() || !combat.started) {return;}
  const combatants = combat.combatants.filter(combatant => isPokemon(combatant.actor))
    .map(combatant => ({ ...pokemonView(combatant.actor), hidden: combatant.hidden }));
  addSpecies(SEEN_SETTING, combatSeenSpecies(combatants));
}

export function registerPokedex() {
  game.settings.register(MODULE_ID, SEEN_SETTING, {
    name: labels().settingName,
    scope: "world", config: false, type: Array, default: [],
    onChange: rerender
  });
  game.settings.register(MODULE_ID, CAUGHT_SETTING, {
    name: labels().caughtSettingName,
    scope: "world", config: false, type: Array, default: [],
    onChange: rerender
  });
  Hooks.once("ready", recordCaught);
  Hooks.on("deleteActor", rerender);
  Hooks.on("createActor", () => {
    recordCaught();
    rerender();
  });
  // HP and the rest change all combat long; only who holds which species matters here. Evolving changes sourceId.
  Hooks.on("updateActor", (actor, changes) => {
    const flags = changes.flags?.[MODULE_ID] ?? {};
    if (!["kind", "trainerOwnerUuid", "sourceId"].some(key => key in flags || `-=${key}` in flags)) {return;}
    recordCaught();
    rerender();
  });
  // Every turn, so a combatant the GM reveals mid-fight counts from the next turn on.
  Hooks.on("updateCombat", recordCombatSeen);
}
