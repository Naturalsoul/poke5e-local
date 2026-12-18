import { byLanguage, getLanguage } from "../core/i18n.mjs";

/**
 * Bulk Up: its user picks +1 to attacks or +1 AC, and each new use adds +1 more of that pick, up to +5. Its marker
 * (modifier-effects) starts empty: the pick fills it. A new use usually ends the old concentration, and with it the
 * old marker, so the pick and count are read before the use (dnd5e.preUseActivity) and carried to the new marker.
 * When the old marker survives, modifier-engine scales the chosen changes kept on it.
 */

const MODULE_ID = "poke5e-local";
const MAX = 5;
const carried = new Map();

const moveIdOf = item =>
  item?.getFlag?.(MODULE_ID, "kind") === "move" ? item.getFlag(MODULE_ID, "sourceId") : null;
const marker = actor =>
  Array.from(actor?.effects ?? []).find(
    effect =>
      effect.getFlag?.(MODULE_ID, "kind") === "pokemon-modifier" &&
      effect.getFlag(MODULE_ID, "sourceMove") === "bulk-up" &&
      effect.getFlag(MODULE_ID, "bulkUpChoice"),
  );

export function bulkUpChanges(choice, amount) {
  const keys =
    choice === "ac"
      ? ["system.attributes.ac.bonus"]
      : ["mwak", "rwak", "msak", "rsak"].map(key => `system.bonuses.${key}.attack`);
  return keys.map(key => ({
    key,
    mode: CONST.ACTIVE_EFFECT_MODES.ADD,
    value: String(amount),
    priority: 20,
  }));
}

// dnd5e.preUseActivity: remember the pick and count before the old concentration ends.
export function onPreUseActivity(activity) {
  const actor = activity?.item?.actor;
  if (moveIdOf(activity?.item) !== "bulk-up" || !actor) {
    return;
  }
  const current = marker(actor);
  carried.set(
    actor.uuid,
    current
      ? {
          choice: current.getFlag(MODULE_ID, "bulkUpChoice"),
          count: Number(current.getFlag(MODULE_ID, "stackCount")) || 1,
        }
      : null,
  );
}

const choiceLabel = choice =>
  choice === "ac"
    ? byLanguage(getLanguage(), "AC", "CA")
    : byLanguage(getLanguage(), "attacks", "ataques");

async function choose(name) {
  const language = getLanguage();
  const choice = await foundry.applications.api.DialogV2.wait({
    window: { title: name },
    content: `<p>${byLanguage(language, "Add +1 to:", "Suma +1 a:")}</p>`,
    buttons: [
      { action: "attack", label: byLanguage(language, "Attack rolls", "Tiradas de ataque") },
      { action: "ac", label: byLanguage(language, "AC", "CA") },
    ],
    rejectClose: false,
  });
  return ["attack", "ac"].includes(choice) ? choice : null;
}

const emptyMarker = effect =>
  effect?.getFlag?.(MODULE_ID, "kind") === "pokemon-modifier" &&
  effect.getFlag(MODULE_ID, "sourceMove") === "bulk-up" &&
  !effect.getFlag(MODULE_ID, "bulkUpChoice");

// createActiveEffect (on the client that made it): a carried pick goes one higher; a first one is asked for.
export async function onCreateEffect(effect, _options, userId) {
  const actor = effect?.parent;
  if (userId !== game.user?.id || !emptyMarker(effect)) {
    return;
  }
  const previous = carried.get(actor?.uuid);
  carried.delete(actor?.uuid);
  const choice = previous?.choice ?? (await choose(effect.name));
  if (!choice) {
    await effect.delete();
    return;
  }
  const count = Math.min(MAX, (previous?.count ?? 0) + 1);
  const label = choiceLabel(choice);
  await effect.update({
    name: `${effect.name.split(" — ")[0]} — ${label} +${count}`,
    changes: bulkUpChanges(choice, count),
    [`flags.${MODULE_ID}.bulkUpChoice`]: choice,
    [`flags.${MODULE_ID}.baseChanges`]: bulkUpChanges(choice, 1),
    [`flags.${MODULE_ID}.stackCount`]: count,
  });
}

let registered = false;

export function registerBulkUpMove() {
  if (registered) {
    return;
  }
  registered = true;
  Hooks.on("dnd5e.preUseActivity", onPreUseActivity);
  Hooks.on("createActiveEffect", (effect, options, userId) => {
    void onCreateEffect(effect, options, userId).catch(error =>
      console.error(`[${MODULE_ID}] bulk up`, error),
    );
  });
}
