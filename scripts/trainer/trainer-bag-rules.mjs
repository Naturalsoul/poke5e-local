/* ============================================================
 * TRAINER BAG RULES
 *
 * What goes in which pocket of the bag (trainer-bag.mjs). No
 * Foundry calls, so it can be tested on its own.
 * ============================================================ */

const MODULE_ID = "poke5e-local";

export const BAG_COLUMNS = 6;
export const BAG_MIN_SLOTS = BAG_COLUMNS * 4;
const EQUIPPABLE_TYPES = new Set(["weapon", "equipment"]);

// "other" takes whatever the catalog does not classify, like the D&D items dropped on a trainer.
export const BAG_POCKETS = Object.freeze([
  { id: "pokeball", es: "Poké Balls", en: "Poké Balls", itemTypes: ["pokeball"] },
  { id: "medicine", es: "Medicina", en: "Medicine", itemTypes: ["medicine"] },
  { id: "berry", es: "Bayas", en: "Berries", itemTypes: ["berry"] },
  { id: "held", es: "Objetos", en: "Items", itemTypes: ["held-item", "evolution"] },
  { id: "other", es: "Equipo", en: "Gear", itemTypes: [] },
]);

// Only the pocket for what the catalog does not classify, and only types that have a quantity and so show up in the bag.
export const BAG_CREATE_POCKET = "other";
export const BAG_CREATABLE_TYPES = Object.freeze([
  "loot",
  "equipment",
  "weapon",
  "consumable",
  "tool",
]);

// Features, classes and spells have no quantity: they live on the sheet, not in the bag.
export const isBagItem = item => item?.system?.quantity !== undefined;

export function bagPocketOf(item) {
  const itemType = item.getFlag(MODULE_ID, "itemType");
  return BAG_POCKETS.find(pocket => pocket.itemTypes.includes(itemType))?.id ?? "other";
}

const isEmptyStack = item => Number(item.system.quantity) < 1;

export function bagContents(items) {
  const contents = new Map(BAG_POCKETS.map(pocket => [pocket.id, []]));
  for (const item of items) {
    if (isBagItem(item)) {
      contents.get(bagPocketOf(item)).push(item);
    }
  }
  for (const pocket of contents.values()) {
    // What can still be used comes first; stacks at zero (spent or lent) sink to the end, both in name order.
    pocket.sort(
      (left, right) =>
        isEmptyStack(left) - isEmptyStack(right) || left.name.localeCompare(right.name),
    );
  }
  return contents;
}

// Full rows, with room to spare: a pocket never looks full when it can still take more.
export function bagSlotCount(count) {
  return Math.max(BAG_MIN_SLOTS, (Math.floor(count / BAG_COLUMNS) + 1) * BAG_COLUMNS);
}

export const isEquippable = item => EQUIPPABLE_TYPES.has(item.type);

// Not only items with activities: a Poké Ball has none, using it throws it at the targeted wild Pokémon (capture-service.mjs).
export const canUseBagItem = item => Number(item.system.quantity) > 0;

/**
 * Where a key moves the keyboard among the bag's sleeves, laid side by side. `counts` holds each sleeve's item count.
 * Up and down walk a sleeve's rows; left and right step to the next sleeve that has items, on the nearest row;
 * Page Up and Page Down do the same from its first row. Keys that lead nowhere leave the place as it was.
 */
export function moveInSleeves({ sleeve, row }, key, counts) {
  if (key === "ArrowUp" || key === "ArrowDown") {
    const next = row + (key === "ArrowUp" ? -1 : 1);
    return next < 0 || next >= counts[sleeve] ? { sleeve, row } : { sleeve, row: next };
  }
  const step = { ArrowLeft: -1, PageUp: -1, ArrowRight: 1, PageDown: 1 }[key] ?? 0;
  for (let next = sleeve + step; step && next >= 0 && next < counts.length; next += step) {
    if (counts[next]) {
      return { sleeve: next, row: key.startsWith("Page") ? 0 : Math.min(row, counts[next] - 1) };
    }
  }
  return { sleeve, row };
}
