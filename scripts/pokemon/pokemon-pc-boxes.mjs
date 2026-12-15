import { canCurrentUserOperateTrainer } from "../trainer/trainer-ownership-service.mjs";
import {
  addPokemonToParty,
  getTrainerOwnedPokemon,
  getTrainerPartyState,
  getTrainerPokeslotLimit,
  isPokemonActive,
  removePokemonFromParty,
  setTrainerPartyOrder,
} from "../trainer/trainer-party-service.mjs";
import { isTrainerActor } from "../trainer/trainer-service.mjs";

const MODULE_ID = "poke5e-local";
const SLOTS_FLAG = "pcSlots";
const BOXES_FLAG = "pcBoxes";

const SPRITE_SAMPLE = 96;
// Where a sprite's feet touch the platform of a portrait, as a share of the image's height.
const PORTRAIT_GROUND = 0.925;

export const BOX_COLUMNS = 6;
export const BOX_SIZE = BOX_COLUMNS * 5;
export const PC_BOXES = 8;

// The token may be the animated WebM when the animated tokens setting is on; its PNG sits next to it.
export function staticSpriteSource(pokemon) {
  const token = String(pokemon?.prototypeToken?.texture?.src ?? "");
  const still = token.replace(/sprite-animated(-shiny)?\.webm$/i, "sprite$1.png");
  return still && !/\.webm$/i.test(still) ? still : pokemon?.img;
}

/**
 * How far to shift a sprite so its lowest visible row rests on `ground`, because each sprite leaves a different blank
 * margin under its feet. `alpha` is RGBA from a square canvas of `size` pixels, `rendered` the height it is shown at. A
 * tall sprite stops rising when its top reaches the edge. Nothing visible: no shift.
 */
export function spriteGroundShift(alpha, size, rendered, ground) {
  const rows = [];
  for (let row = 0; row < size; row += 1) {
    for (let column = 0; column < size; column += 1) {
      if (alpha[(row * size + column) * 4 + 3] > 16) {
        rows.push(row);
        break;
      }
    }
  }
  if (!rows.length) {
    return 0;
  }
  const scale = rendered / size;
  return Math.max(ground - (rows.at(-1) + 1) * scale, -rows[0] * scale);
}

// shortcut: samples the image as a square, so non-square custom art lands a little off; measure its real ratio if it shows.
export function groundSprite(image) {
  const canvas = document.createElement("canvas");
  canvas.width = SPRITE_SAMPLE;
  canvas.height = SPRITE_SAMPLE;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  context.drawImage(image, 0, 0, SPRITE_SAMPLE, SPRITE_SAMPLE);
  try {
    const { data } = context.getImageData(0, 0, SPRITE_SAMPLE, SPRITE_SAMPLE);
    const rendered = image.clientHeight;
    image.style.transform = `translateY(${spriteGroundShift(data, SPRITE_SAMPLE, rendered, rendered * PORTRAIT_GROUND)}px)`;
  } catch (error) {
    // Art hosted on another site cannot be read; it just keeps its own margin.
    console.warn("[poke5e-local] sprite", error);
  }
}

// Imported actors carry their level in the name, and the PC already shows it on its own.
export const pcDisplayName = name => String(name).replace(/\s*\((?:lvl|lv|nv)\.?\s*\d+\)\s*$/i, "");

const byName = (left, right) => left.name.localeCompare(right.name);

/**
 * Where each stored Pokémon sits: an array of UUIDs (or null) whose index counts slots across every box. Saved places
 * are kept; a Pokémon without one, such as a new capture or one back from the party, takes the first free slot.
 */
export function resolvePcLayout(stored, saved) {
  const storedUuids = new Set(stored.map(pokemon => pokemon.uuid));
  const placed = new Set();
  const slots = [];
  (Array.isArray(saved) ? saved : []).forEach((uuid, index) => {
    if (!storedUuids.has(uuid) || placed.has(uuid)) {
      return;
    }
    slots[index] = uuid;
    placed.add(uuid);
  });
  let free = 0;
  for (const { uuid } of stored) {
    if (placed.has(uuid)) {
      continue;
    }
    while (slots[free]) {
      free += 1;
    }
    slots[free] = uuid;
  }
  return Array.from(slots, uuid => uuid ?? null);
}

// How many Pokémon each box holds, so a box can say what is inside before it is opened.
export const boxOccupancy = (slots, boxes) =>
  Array.from(
    { length: boxes },
    (_, box) => slots.slice(box * BOX_SIZE, (box + 1) * BOX_SIZE).filter(Boolean).length,
  );

// Where a slot of the boxes sits, counted from 1: its box, then its row and column there.
export function boxSlotPlace(index) {
  const within = index % BOX_SIZE;
  return {
    box: Math.floor(index / BOX_SIZE) + 1,
    row: Math.floor(within / BOX_COLUMNS) + 1,
    column: (within % BOX_COLUMNS) + 1,
  };
}

// A box's theme is a Pokémon type (or the Rocket's own colours): it paints the wallpaper and the name banner.
export const BOX_THEMES = [
  "water",
  "grass",
  "fire",
  "electric",
  "psychic",
  "ice",
  "dragon",
  "ghost",
  "normal",
  "fighting",
  "flying",
  "poison",
  "ground",
  "rock",
  "bug",
  "steel",
  "dark",
  "fairy",
  "rocket",
];
export const BOX_NAME_LENGTH = 16;

/**
 * Each box's name (null: the default "Box n") and theme, from what the trainer saved. A new box, or one saved with an
 * unknown theme, takes the next type in line, so a fresh PC already has eight different boxes.
 */
export function pcBoxSettings(saved, boxes) {
  return Array.from({ length: boxes }, (_, index) => {
    const entry = Array.isArray(saved) ? saved[index] : null;
    const name = String(entry?.name ?? "")
      .trim()
      .slice(0, BOX_NAME_LENGTH);
    return {
      name: name || null,
      theme: BOX_THEMES.includes(entry?.theme) ? entry.theme : BOX_THEMES[index % 8],
    };
  });
}

// Renames a box or changes its theme; the other boxes keep what they had.
export async function savePcBox(trainer, index, { name, theme }) {
  const boxes = pcBoxSettings(
    trainer.getFlag(MODULE_ID, BOXES_FLAG),
    Math.max(PC_BOXES, index + 1),
  );
  boxes[index] = {
    name:
      String(name ?? "")
        .trim()
        .slice(0, BOX_NAME_LENGTH) || null,
    theme: BOX_THEMES.includes(theme) ? theme : boxes[index].theme,
  };
  await trainer.setFlag(MODULE_ID, BOXES_FLAG, boxes);
}

// Every trainer has the same boxes; a PC that outgrows them gets more, so nobody is ever out of reach.
export const pcBoxCount = slots => Math.max(PC_BOXES, Math.ceil(slots.length / BOX_SIZE));

// The trainers this user may operate, players' first, each with their party and their PC: whatever they own outside it.
export function trainerPcEntries() {
  const trainers = game.actors.filter(
    actor => isTrainerActor(actor) && canCurrentUserOperateTrainer(actor),
  );
  trainers.sort(
    (left, right) =>
      Number(Boolean(right.hasPlayerOwner)) - Number(Boolean(left.hasPlayerOwner)) ||
      byName(left, right),
  );
  return trainers.map(trainer => {
    const party = getTrainerPartyState(trainer)
      .pokemonUuids.map(uuid => fromUuidSync(uuid, { strict: false }))
      .filter(Boolean);
    const partyUuids = new Set(party.map(pokemon => pokemon.uuid));
    const stored = getTrainerOwnedPokemon(trainer)
      .filter(pokemon => !partyUuids.has(pokemon.uuid))
      .sort(byName);
    const limit = getTrainerPokeslotLimit(trainer);
    return {
      trainer,
      party,
      limit,
      partySlots: Math.max(limit, party.length),
      slots: resolvePcLayout(stored, trainer.getFlag(MODULE_ID, SLOTS_FLAG)),
      boxes: trainer.getFlag(MODULE_ID, BOXES_FLAG),
      pokemon: new Map([...party, ...stored].map(pokemon => [pokemon.uuid, pokemon])),
    };
  });
}

/**
 * The party and slots after dropping `held` on `target` ({ zone: "party" | "box", index }), swapping with whoever is
 * there. Null when nothing changes, { error } when the rules forbid it: "full" with no Pokéslot left, "active" when a
 * deployed Pokémon would have to leave the party.
 */
export function planPcMove({ party, slots, limit, isActive }, held, { zone, index }) {
  const nextParty = [...party];
  const nextSlots = [...slots];
  const partyIndex = party.indexOf(held);
  const slotIndex = slots.indexOf(held);
  const occupant = (zone === "party" ? party[index] : slots[index]) ?? null;
  if (occupant === held) {
    return null;
  }

  if (zone === "party" && partyIndex >= 0) {
    if (!occupant) {
      return null;
    }
    nextParty[partyIndex] = occupant;
    nextParty[index] = held;
  } else if (zone === "party") {
    if (occupant && isActive(occupant)) {
      return { error: "active" };
    }
    if (!occupant && party.length >= limit) {
      return { error: "full" };
    }
    if (occupant) {
      nextParty[index] = held;
    } else {
      nextParty.push(held);
    }
    nextSlots[slotIndex] = occupant;
  } else if (partyIndex >= 0) {
    if (isActive(held)) {
      return { error: "active" };
    }
    if (occupant) {
      nextParty[partyIndex] = occupant;
    } else {
      nextParty.splice(partyIndex, 1);
    }
    nextSlots[index] = held;
  } else {
    nextSlots[slotIndex] = occupant;
    nextSlots[index] = held;
  }
  return { party: nextParty, slots: Array.from(nextSlots, uuid => uuid ?? null) };
}

export const pcMoveContext = entry => ({
  party: entry.party.map(pokemon => pokemon.uuid),
  slots: entry.slots,
  limit: entry.limit,
  isActive: uuid => isPokemonActive(entry.trainer, entry.pokemon.get(uuid)),
});

// The slots go first: if a party write fails, a Pokémon still in the party is simply ignored by the layout.
export async function applyPcMove({ trainer, party, pokemon }, plan) {
  await trainer.setFlag(MODULE_ID, SLOTS_FLAG, plan.slots);
  const before = party.map(each => each.uuid);
  for (const uuid of before.filter(each => !plan.party.includes(each))) {
    await removePokemonFromParty(trainer, pokemon.get(uuid));
  }
  for (const uuid of plan.party.filter(each => !before.includes(each))) {
    await addPokemonToParty(trainer, pokemon.get(uuid));
  }
  await setTrainerPartyOrder(trainer, plan.party);
}

// Where an arrow key goes in the PC, whose party tray stands to the right of the box: Right from the box's last column
// steps into the tray at the same height, Left comes back, Up and Down walk the tray.
export function pcArrowTarget({ zone, index }, key, partyCount) {
  const lastRow = BOX_SIZE / BOX_COLUMNS - 1;
  if (zone === "party") {
    if (key === "ArrowLeft") {
      return { zone: "box", index: Math.min(index, lastRow) * BOX_COLUMNS + BOX_COLUMNS - 1 };
    }
    const step = { ArrowUp: -1, ArrowDown: 1 }[key] ?? 0;
    return { zone, index: Math.min(Math.max(index + step, 0), partyCount - 1) };
  }
  if (key === "ArrowRight" && index % BOX_COLUMNS === BOX_COLUMNS - 1 && partyCount > 0) {
    return { zone: "party", index: Math.min(Math.floor(index / BOX_COLUMNS), partyCount - 1) };
  }
  return { zone, index: moveSlot(index, key, BOX_COLUMNS, BOX_SIZE) };
}

// Who crosses between the party and the boxes when `plan` is applied: those are the moves the PC animates.
export function pcTransfers(partyBefore, plan) {
  return {
    deposited: partyBefore.filter(uuid => !plan.party.includes(uuid)),
    withdrawn: plan.party.filter(uuid => !partyBefore.includes(uuid)),
  };
}

// The slot an arrow key lands on; it stops at the edges of the grid. Other keys leave it where it is.
export function moveSlot(index, key, columns, count) {
  const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -columns, ArrowDown: columns }[key] ?? 0;
  const next = index + step;
  if (next < 0 || next >= count) {
    return index;
  }
  if (Math.abs(step) === 1 && Math.floor(next / columns) !== Math.floor(index / columns)) {
    return index;
  }
  return next;
}
