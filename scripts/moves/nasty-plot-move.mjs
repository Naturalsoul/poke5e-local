import { modifierFrom } from "./evasion-moves.mjs";

/**
 * Nasty Plot (its concentration marker comes from modifier-effects): while it lasts, its user's Moves made with WIS,
 * INT or CHA roll the attack with advantage, and a target saving with WIS, INT or CHA against them has disadvantage.
 */

const MODULE_ID = "poke5e-local";
const MENTAL = new Set(["wis", "int", "cha"]);

const plotting = item =>
  item?.getFlag?.(MODULE_ID, "kind") === "move" && Boolean(modifierFrom(item.actor, "nasty-plot"));

// dnd5e.preRollAttack
export function onPreRollAttack(config) {
  const item = config?.subject?.item;
  const powers = item?.getFlag?.(MODULE_ID, "moveDefinition")?.powerAbilities ?? [];
  if (!plotting(item) || !powers.some(ability => MENTAL.has(ability))) {
    return;
  }
  for (const roll of config.rolls ?? []) {
    roll.options = { ...(roll.options ?? {}), advantage: true };
  }
}

// dnd5e.preRollSavingThrow, after save-outcome-engine tagged which Move the save is against.
export function onPreRollSavingThrow(config) {
  const roll = config?.rolls?.[0];
  const ability = String(config?.ability ?? roll?.options?.ability ?? "");
  const itemUuid = roll?.options?.[MODULE_ID]?.modifierUsage?.itemUuid;
  if (!MENTAL.has(ability) || !itemUuid) {
    return;
  }
  if (plotting(fromUuidSync(itemUuid, { strict: false }))) {
    roll.options.disadvantage = true;
  }
}

let registered = false;

export function registerNastyPlotMove() {
  if (registered) {
    return;
  }
  registered = true;
  Hooks.on("dnd5e.preRollAttack", onPreRollAttack);
  Hooks.on("dnd5e.preRollSavingThrow", onPreRollSavingThrow);
}
