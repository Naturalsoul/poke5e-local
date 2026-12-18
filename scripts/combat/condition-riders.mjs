import { endOfNextTurnFlags } from "./turn-duration-runtime.mjs";
import { pokemonTypes } from "./status-runtime.mjs";

/*
 * Condition riders
 *
 * Moves that leave a D&D condition (frightened, blinded, grappled) or a lasting mark (Mean Look, Salt Cure)
 * instead of a Pokémon status. Their templates ride on the Move like status templates and are applied by the
 * same triggers (a failed save or a hit), but with their own kind, so nothing treats them as Pokémon statuses
 * (exclusivity, cures, status announcements).
 * - Frightened from Glare, Scary Face and Roar ends with a WIS save at the end of each of the creature's
 *   turns, against the Move's DC.
 * - Mean Look: the target can't be switched out or recalled for 3 rounds; Spirit Shackle and Thousand Waves until
 *   the GM removes it (they last while the user stays in battle).
 * - Prone from many Moves: on a failed save, on a hit and a failed save, or on a high natural attack roll.
 * - Salt Cure: 1d4 rock damage at the start of each of its turns (double to Water and Steel) until it is
 *   healed or leaves the field.
 */

const MODULE_ID = "poke5e-local";
export const CONDITION_KIND = "move-condition";
const ICONS = "systems/dnd5e/icons/svg/statuses";

const LABELS = {
  es: {
    frightened: "Asustado",
    blinded: "Cegado",
    prone: "Derribado",
    grappled: "Apresado",
    restrained: "Inmovilizado",
    trapped: "Mean Look — No puede huir ni cambiarse",
    shackled: "Atrapado — No puede huir ni cambiarse",
    lifted: "Telekinesis — Apresado e inmovilizado",
    salted: "Salt Cure — Salado",
    "heal-blocked": "Psychic Noise — No puede recuperar PG",
    save: "Salvación contra",
    overcomes: "se sobrepone a",
    saltHurts: "sufre daño por Salt Cure",
    saltEnds: "ya no sufre Salt Cure",
    cantLeave: (name, source) => `${name} no puede huir ni ser cambiado (${source}).`,
  },
  en: {
    frightened: "Frightened",
    blinded: "Blinded",
    prone: "Prone",
    grappled: "Grappled",
    restrained: "Restrained",
    trapped: "Mean Look — Can't flee or switch out",
    shackled: "Trapped — Can't flee or switch out",
    lifted: "Telekinesis — Grappled and restrained",
    salted: "Salt Cure — Salted",
    "heal-blocked": "Psychic Noise — Can't regain HP",
    save: "Save against",
    overcomes: "overcomes",
    saltHurts: "is hurt by Salt Cure",
    saltEnds: "is no longer hurt by Salt Cure",
    cantLeave: (name, source) => `${name} can't flee or be switched out (${source}).`,
  },
};
const text = () => LABELS[game.settings.get(MODULE_ID, "language") === "en" ? "en" : "es"];
const escape = value => foundry.utils.escapeHTML(String(value ?? ""));

const frightened = { condition: "frightened", trigger: "failed-save", repeatSave: "wis" };
// A STR save at the start of each of its turns frees it.
const restrained = (trigger, extra = {}) => ({
  condition: "restrained",
  trigger,
  repeatSave: "str",
  saveAtStart: true,
  ...extra,
});
export const CONDITION_RIDERS = Object.freeze({
  glare: frightened,
  "scary-face": frightened,
  // shortcut: the forced move away from the user is the GM's.
  roar: frightened,
  flash: { condition: "blinded", trigger: "failed-save", untilEndOfNextTurn: true },
  "crush-grip": { condition: "grappled", trigger: "hit" },
  "snap-trap": { condition: "grappled", trigger: "failed-save" },
  // shortcut: being hit by Ground Moves while grounded is the GM's; no engine tracks Ground immunity yet.
  "thousand-arrows": { condition: "prone", trigger: "failed-save" },
  // shortcut: the difficult terrain it leaves and Raised creatures other than Fly's are the GM's.
  earthquake: { condition: "prone", trigger: "failed-save" },
  ...Object.fromEntries(
    ["rock-slide", "surf", "waterfall", "syrup-bomb", "hydro-cannon"].map(id => [
      id,
      { condition: "prone", trigger: "failed-save" },
    ]),
  ),
  ...Object.fromEntries(
    ["body-slam", "low-sweep", "thunderous-kick"].map(id => [
      id,
      { condition: "prone", trigger: "hit-and-failed-save" },
    ]),
  ),
  headbutt: { condition: "prone", trigger: "natural-attack-18+" },
  "icy-wind": { condition: "prone", trigger: "natural-attack-18+" },
  "grass-knot": { condition: "prone", trigger: "natural-attack-19+" },
  // shortcut: only "Raised" creatures fall; the GM removes it from one that wasn't.
  "smack-down": { condition: "prone", trigger: "hit" },
  "spirit-shackle": { condition: "shackled", trigger: "hit", img: "icons/svg/net.svg" },
  "thousand-waves": { condition: "shackled", trigger: "failed-save", img: "icons/svg/net.svg" },
  "mean-look": {
    condition: "trapped",
    trigger: "failed-save",
    img: "icons/svg/net.svg",
    rounds: 3,
  },
  // shortcut: it ends at the end of the target's next turn, not the user's.
  "psychic-noise": {
    condition: "heal-blocked",
    trigger: "failed-save",
    img: "icons/svg/silenced.svg",
    untilEndOfNextTurn: true,
  },
  "sticky-web": restrained("hit"),
  // shortcut: continuing the Move for an automatic 1d10 + MOVE while it's restrained is the GM's.
  "rock-tomb": restrained("failed-save"),
  "anchor-shot": restrained("hit", { blocksLeaving: true }),
  // shortcut: the smoke wall (obscured areas, disadvantage on ranged attacks across it) is the GM's, and the
  // blindness doesn't end with the user's concentration; delete the effect then.
  smokescreen: {
    condition: "blinded",
    trigger: "failed-save",
    repeatSave: "con",
    saveAtStart: true,
    rounds: 10,
  },
  // Escaping takes an action (a STR save), so the GM deletes the effect instead of a start-of-turn save.
  "spider-web": {
    condition: "restrained",
    trigger: "hit",
    blocksLeaving: true,
    rounds: 10,
    img: "icons/svg/net.svg",
  },
  // shortcut: it doesn't end with the user's concentration, and "Raised" is the GM's; delete the effect then.
  telekinesis: {
    condition: "lifted",
    trigger: "failed-save",
    statuses: ["grappled", "restrained"],
    rounds: 3,
    img: `${ICONS}/restrained.svg`,
  },
  "salt-cure": {
    condition: "salted",
    trigger: "failed-save",
    img: "icons/svg/acid.svg",
    startTurnDamage: { formula: "1d4", type: "rock", vulnerableTypes: ["water", "steel"] },
  },
});
const DND_CONDITIONS = new Set(["frightened", "blinded", "grappled", "prone", "restrained"]);

const effectId = (moveId, condition) =>
  `P5c${moveId}${condition}`
    .replace(/[^A-Za-z0-9]/g, "")
    .padEnd(16, "0")
    .slice(0, 16);

export function buildConditionEffects(move, language = "es") {
  const rider = CONDITION_RIDERS[move?.id];
  if (!rider) {
    return [];
  }
  const labels = LABELS[language === "en" ? "en" : "es"];
  return [
    {
      _id: effectId(move.id, rider.condition),
      name: labels[rider.condition],
      img: rider.img ?? `${ICONS}/${rider.condition}.svg`,
      disabled: false,
      transfer: false,
      statuses: rider.statuses ?? (DND_CONDITIONS.has(rider.condition) ? [rider.condition] : []),
      changes: [],
      duration: rider.rounds ? { rounds: rider.rounds } : {},
      flags: {
        [MODULE_ID]: {
          kind: CONDITION_KIND,
          condition: rider.condition,
          trigger: rider.trigger,
          sourceMove: move.id,
          ...(rider.repeatSave ? { repeatSave: rider.repeatSave } : {}),
          ...(rider.saveAtStart ? { repeatSaveAtStart: true } : {}),
          ...(rider.blocksLeaving ? { blocksLeaving: true } : {}),
          ...(rider.startTurnDamage ? { startTurnDamage: rider.startTurnDamage } : {}),
          ...(rider.untilEndOfNextTurn ? endOfNextTurnFlags() : {}),
        },
      },
    },
  ];
}

const conditions = (actor, condition) =>
  Array.from(actor?.effects ?? []).filter(
    effect =>
      effect.getFlag?.(MODULE_ID, "kind") === CONDITION_KIND &&
      (!condition || effect.getFlag(MODULE_ID, "condition") === condition),
  );

async function chat(actor, html) {
  await ChatMessage.implementation.create({
    speaker: ChatMessage.implementation.getSpeaker({ actor }),
    content: `<div class="poke5e-turn-message">${html}</div>`,
  });
}

// Mean Look, Anchor Shot, Spider Web: the switch and recall services refuse while it lasts
// (a fainted Pokémon still goes back).
export function assertCanLeaveField(pokemon) {
  const hold = conditions(pokemon).find(
    effect =>
      !effect.disabled &&
      (["trapped", "shackled"].includes(effect.getFlag(MODULE_ID, "condition")) ||
        effect.getFlag(MODULE_ID, "blocksLeaving")),
  );
  if (Number(pokemon?.system?.attributes?.hp?.value) > 0 && hold) {
    throw new Error(text().cantLeave(pokemon.name, hold.name));
  }
}

// The Move's save DC, from the Move that applied it.
function moveDc(effect) {
  const item = effect.origin ? fromUuidSync(effect.origin, { strict: false }) : null;
  const save = Array.from(item?.system?.activities ?? []).find(
    activity => activity.type === "save",
  );
  return Number(save?.save?.dc?.value) || null;
}

// Start of the creature's turn: the escape saves of restraining Moves, then Salt Cure's damage.
export async function processConditionRidersStartTurn(actor) {
  await rollRepeatSaves(actor, true);
  for (const effect of conditions(actor).filter(entry =>
    entry.getFlag(MODULE_ID, "startTurnDamage"),
  )) {
    const { formula, type, vulnerableTypes = [] } = effect.getFlag(MODULE_ID, "startTurnDamage");
    const roll = await new Roll(formula).evaluate();
    const message = await roll.toMessage({
      speaker: ChatMessage.implementation.getSpeaker({ actor }),
      flavor: `${effect.name} (${type})`,
    });
    await game.dice3d?.waitFor3DAnimationByMessageID?.(message?.id);
    const value =
      roll.total * (pokemonTypes(actor).some(entry => vulnerableTypes.includes(entry)) ? 2 : 1);
    await actor.applyDamage([{ value, type }]);
    await chat(actor, `<strong>${escape(actor.name)}</strong> ${text().saltHurts}: ${value}.`);
  }
}

// A save against each of these conditions; a success ends it.
async function rollRepeatSaves(actor, atStart) {
  const pending = conditions(actor).filter(
    entry =>
      entry.getFlag(MODULE_ID, "repeatSave") &&
      Boolean(entry.getFlag(MODULE_ID, "repeatSaveAtStart")) === atStart,
  );
  for (const effect of pending) {
    const dc = moveDc(effect);
    if (!dc) {
      continue;
    }
    const ability = effect.getFlag(MODULE_ID, "repeatSave");
    const [roll] =
      (await actor.rollSavingThrow(
        { ability, target: dc },
        { configure: false },
        { data: { flavor: `${text().save} ${effect.name} — ${actor.name} (DC ${dc})` } },
      )) ?? [];
    if (!roll || roll.total < dc || !actor.effects.get(effect.id)) {
      continue;
    }
    await effect.delete();
    await chat(
      actor,
      `<strong>${escape(actor.name)}</strong> ${text().overcomes} <strong>${escape(effect.name)}</strong>.`,
    );
  }
}

// End of the creature's turn: the saves most conditions allow.
export async function processConditionRidersEndTurn(actor) {
  await rollRepeatSaves(actor, false);
}

// Salt Cure ends when the creature is healed or leaves the field.
async function endSaltCure(actor) {
  const salted = conditions(actor, "salted");
  if (!salted.length) {
    return;
  }
  await actor.deleteEmbeddedDocuments(
    "ActiveEffect",
    salted.map(effect => effect.id),
  );
  await chat(actor, `<strong>${escape(actor.name)}</strong> ${text().saltEnds}.`);
}

const logged = task => {
  void task.catch(error => console.error(`[${MODULE_ID}] condition riders`, error));
};

function onPreUpdateActor(actor, changes, options) {
  if (conditions(actor, "salted").length) {
    options[MODULE_ID] = { ...options[MODULE_ID], saltHpBefore: actor.system.attributes.hp.value };
  }
}

// Only the client that healed it reacts, so it ends once.
function onUpdateActor(actor, changes, options, userId) {
  const before = options?.[MODULE_ID]?.saltHpBefore;
  const after = foundry.utils.getProperty(changes, "system.attributes.hp.value");
  if (userId === game.user.id && before !== undefined && after > before) {
    logged(endSaltCure(actor));
  }
}

let registered = false;

export function registerConditionRiders() {
  if (registered) {
    return;
  }
  registered = true;
  Hooks.on("preUpdateActor", onPreUpdateActor);
  Hooks.on("updateActor", onUpdateActor);
  // The switching client owns the Pokémon leaving the field.
  Hooks.on("poke5ePokemonSwitched", ({ outgoing }) => {
    if (outgoing?.isOwner) {
      logged(endSaltCure(outgoing));
    }
  });
}
