import assert from "node:assert/strict";
import test from "node:test";
import { createFlagDocument, installFoundryUtils } from "./helpers/foundry-mocks.mjs";

installFoundryUtils();
const MODULE_ID = "poke5e-local";
globalThis.game = { actors: [], user: { isGM: true }, settings: { get: () => undefined } };
globalThis.fromUuidSync = uuid => game.actors.find(each => each.uuid === uuid) ?? null;
const {
  BOX_SIZE,
  boxOccupancy,
  boxSlotPlace,
  BOX_THEMES,
  moveSlot,
  pcArrowTarget,
  pcBoxCount,
  pcBoxSettings,
  pcDisplayName,
  pcTransfers,
  planPcMove,
  resolvePcLayout,
  spriteGroundShift,
  staticSpriteSource,
  trainerPcEntries,
} = await import("../scripts/pokemon/pokemon-pc-boxes.mjs");

function actor(name, flags, extra = {}) {
  const document = createFlagDocument({
    uuid: `Actor.${name}`,
    documentName: "Actor",
    flags: { [MODULE_ID]: flags },
  });
  Object.assign(document, { name, testUserPermission: () => false }, extra);
  game.actors.push(document);
  return document;
}

const trainer = (name, partyUuids = [], extra = {}, flags = {}) =>
  actor(
    name,
    { kind: "trainer", trainerLevel: 1, trainerParty: { pokemonUuids: partyUuids }, ...flags },
    extra,
  );
const pokemon = (name, owner) =>
  actor(name, { kind: "pokemon", trainerOwnerUuid: `Actor.${owner}` });
const sprite = (src, img) => staticSpriteSource({ prototypeToken: { texture: { src } }, img });
const stored = (...uuids) => uuids.map(uuid => ({ uuid }));
const context = (party, slots, { limit = 3, active = [] } = {}) => ({
  party,
  slots,
  limit,
  isActive: uuid => active.includes(uuid),
});

test("the static sprite swaps an animated token for the PNG next to it, shiny included", () => {
  const folder = "modules/poke5e-local/assets/pokemon/abra";
  assert.equal(sprite(`${folder}/sprite-animated.webm`, "main.png"), `${folder}/sprite.png`);
  assert.equal(
    sprite(`${folder}/sprite-animated-shiny.webm`, "main.png"),
    `${folder}/sprite-shiny.png`,
  );
});

test("the static sprite keeps custom art, and never returns a video it cannot convert", () => {
  assert.equal(sprite("worlds/art/my-abra.png", "main.png"), "worlds/art/my-abra.png");
  assert.equal(sprite("worlds/art/my-abra.webm", "main.png"), "main.png");
  assert.equal(sprite("", "main.png"), "main.png");
});

test("a sprite is shifted until its feet rest on the ground, however much blank margin it has", () => {
  const sprite4 = (...visible) => {
    const data = new Uint8ClampedArray(4 * 4 * 4);
    for (const row of visible) {
      data[row * 4 * 4 + 3] = 255;
    }
    return data;
  };
  assert.equal(spriteGroundShift(sprite4(0, 1), 4, 100, 90), 40, "floating: it comes down");
  assert.equal(spriteGroundShift(sprite4(1, 2), 4, 100, 75), 0, "already there");
  assert.equal(spriteGroundShift(sprite4(1, 3), 4, 100, 90), -10, "low: it goes up");
  assert.equal(spriteGroundShift(sprite4(0, 3), 4, 100, 90), -0, "too tall to rise past the top");
  assert.equal(spriteGroundShift(sprite4(), 4, 100, 90), 0, "nothing visible");
});

test("the shown name drops the level suffix of imported actors, and nothing else", () => {
  assert.equal(pcDisplayName("Eevee (Lv. 6)"), "Eevee");
  assert.equal(pcDisplayName("Eevee (Nv. 12)"), "Eevee");
  assert.equal(pcDisplayName("Harambe (Lvl. 10)"), "Harambe");
  assert.equal(pcDisplayName("Porygon (2)"), "Porygon (2)");
  assert.equal(pcDisplayName("Rocky"), "Rocky");
});

test("the layout keeps saved places, fills gaps with the rest, and forgets who left the PC", () => {
  assert.deepEqual(resolvePcLayout(stored("a", "b"), undefined), ["a", "b"]);
  assert.deepEqual(resolvePcLayout(stored("a", "b", "c"), [null, "b", null, "a"]), [
    "c",
    "b",
    null,
    "a",
  ]);
  assert.deepEqual(resolvePcLayout(stored("a"), ["gone", "a"]), [null, "a"]);
  assert.deepEqual(
    resolvePcLayout(stored("a"), ["a", "a"]),
    ["a"],
    "a duplicated uuid keeps its first place",
  );
});

test("each box counts what it holds, and each slot knows its box, row and column", () => {
  const slots = [];
  slots[0] = "a";
  slots[29] = "b";
  slots[31] = "c";
  assert.deepEqual(boxOccupancy(slots, 3), [2, 1, 0]);
  assert.deepEqual(boxSlotPlace(0), { box: 1, row: 1, column: 1 });
  assert.deepEqual(boxSlotPlace(29), { box: 1, row: 5, column: 6 });
  assert.deepEqual(boxSlotPlace(37), { box: 2, row: 2, column: 2 });
});

test("every trainer has 8 boxes of 30, and more only if their PC outgrows them", () => {
  assert.equal(pcBoxCount([]), 8);
  assert.equal(pcBoxCount(Array(BOX_SIZE * 8).fill("a")), 8);
  assert.equal(pcBoxCount(Array(BOX_SIZE * 8 + 1).fill("a")), 9);
  assert.equal(BOX_SIZE, 30);
});

test("moving inside the PC goes to an empty slot, another box, or swaps", () => {
  const box = { zone: "box" };
  assert.deepEqual(planPcMove(context([], ["a", "b"]), "a", { ...box, index: 3 }).slots, [
    null,
    "b",
    null,
    "a",
  ]);
  assert.equal(planPcMove(context([], ["a", "b"]), "a", { ...box, index: 31 }).slots[31], "a");
  assert.deepEqual(planPcMove(context([], ["a", "b"]), "a", { ...box, index: 1 }).slots, [
    "b",
    "a",
  ]);
  assert.equal(planPcMove(context([], ["a"]), "a", { ...box, index: 0 }), null);
});

test("a planned layout has no holes, which would not survive being saved as a flag", () => {
  const { slots } = planPcMove(context([], ["a"]), "a", { zone: "box", index: 5 });
  assert.deepEqual(slots, [null, null, null, null, null, "a"]);
  assert.equal(Object.keys(slots).length, slots.length);
});

test("moving from the PC to the party respects the Pokéslots and swaps with the member there", () => {
  const added = planPcMove(context(["x"], ["a"]), "a", { zone: "party", index: 1 });
  assert.deepEqual([added.party, added.slots], [["x", "a"], [null]]);
  assert.deepEqual(
    planPcMove(context(["x", "y"], ["a"], { limit: 2 }), "a", { zone: "party", index: 2 }),
    { error: "full" },
  );
  const swapped = planPcMove(context(["x", "y"], ["a"], { limit: 2 }), "a", {
    zone: "party",
    index: 0,
  });
  assert.deepEqual([swapped.party, swapped.slots], [["a", "y"], ["x"]]);
});

test("a deployed Pokémon cannot leave the party, either way", () => {
  const deployed = { active: ["x"] };
  assert.deepEqual(planPcMove(context(["x"], [], deployed), "x", { zone: "box", index: 0 }), {
    error: "active",
  });
  assert.deepEqual(planPcMove(context(["x"], ["a"], deployed), "a", { zone: "party", index: 0 }), {
    error: "active",
  });
});

test("moving from the party to the PC frees its place, or swaps", () => {
  const freed = planPcMove(context(["x", "y"], []), "x", { zone: "box", index: 2 });
  assert.deepEqual([freed.party, freed.slots], [["y"], [null, null, "x"]]);
  const swapped = planPcMove(context(["x", "y"], ["a"]), "x", { zone: "box", index: 0 });
  assert.deepEqual([swapped.party, swapped.slots], [["a", "y"], ["x"]]);
});

test("party members swap places, and dropping on an empty party slot changes nothing", () => {
  assert.deepEqual(planPcMove(context(["x", "y"], []), "x", { zone: "party", index: 1 }).party, [
    "y",
    "x",
  ]);
  assert.equal(planPcMove(context(["x"], []), "x", { zone: "party", index: 2 }), null);
});

test("arrow keys cross from the box to the party row and stop at the edges", () => {
  const count = BOX_SIZE + 3;
  assert.equal(moveSlot(0, "ArrowRight", 6, count), 1);
  assert.equal(moveSlot(7, "ArrowUp", 6, count), 1);
  assert.equal(moveSlot(0, "ArrowLeft", 6, count), 0);
  assert.equal(moveSlot(5, "ArrowRight", 6, count), 5, "no wrapping onto the next row");
  assert.equal(
    moveSlot(24, "ArrowDown", 6, count),
    30,
    "down from the last row lands on the party",
  );
  assert.equal(moveSlot(30, "ArrowUp", 6, count), 24);
  assert.equal(moveSlot(29, "ArrowDown", 6, count), 29, "no party slot below");
});

test("the entries split party from PC, drop deleted party members, keep saved places, and list player trainers first", () => {
  game.actors.length = 0;
  trainer("Zed", [], { hasPlayerOwner: true });
  const npc = trainer("Alma", ["Actor.Onix", "Actor.gone"], {}, { pcSlots: [null, "Actor.Zubat"] });
  pokemon("Onix", "Alma");
  pokemon("Zubat", "Alma");
  pokemon("Abra", "Alma");
  const [first, second] = trainerPcEntries();
  assert.equal(first.trainer.name, "Zed");
  assert.equal(second.trainer, npc);
  assert.deepEqual(
    second.party.map(each => each.name),
    ["Onix"],
  );
  assert.deepEqual(second.slots, ["Actor.Abra", "Actor.Zubat"]);
  assert.equal(second.partySlots, 3);
});

test("a player only gets the trainers they own", () => {
  game.actors.length = 0;
  game.user.isGM = false;
  trainer("Theirs");
  trainer("Mine", [], { testUserPermission: () => true });
  assert.deepEqual(
    trainerPcEntries().map(entry => entry.trainer.name),
    ["Mine"],
  );
  game.user.isGM = true;
});

test("arrows step from the box's last column into the party tray beside it and come back", () => {
  assert.deepEqual(pcArrowTarget({ zone: "box", index: 11 }, "ArrowRight", 6), {
    zone: "party",
    index: 1,
  });
  assert.deepEqual(
    pcArrowTarget({ zone: "box", index: 29 }, "ArrowRight", 3),
    { zone: "party", index: 2 },
    "a short party takes the nearest socket",
  );
  assert.deepEqual(pcArrowTarget({ zone: "box", index: 10 }, "ArrowRight", 6), {
    zone: "box",
    index: 11,
  });
  assert.deepEqual(
    pcArrowTarget({ zone: "box", index: 5 }, "ArrowRight", 0),
    { zone: "box", index: 5 },
    "no party, nowhere to go",
  );
  assert.deepEqual(pcArrowTarget({ zone: "box", index: 2 }, "ArrowUp", 6), {
    zone: "box",
    index: 2,
  });
  assert.deepEqual(pcArrowTarget({ zone: "party", index: 3 }, "ArrowLeft", 6), {
    zone: "box",
    index: 23,
  });
  assert.deepEqual(
    pcArrowTarget({ zone: "party", index: 7 }, "ArrowLeft", 8),
    { zone: "box", index: 29 },
    "a long party lands on the last row",
  );
  assert.deepEqual(pcArrowTarget({ zone: "party", index: 2 }, "ArrowDown", 6), {
    zone: "party",
    index: 3,
  });
  assert.deepEqual(
    pcArrowTarget({ zone: "party", index: 5 }, "ArrowDown", 6),
    { zone: "party", index: 5 },
    "the tray's end stops it",
  );
  assert.deepEqual(pcArrowTarget({ zone: "party", index: 0 }, "ArrowUp", 6), {
    zone: "party",
    index: 0,
  });
  assert.deepEqual(pcArrowTarget({ zone: "party", index: 1 }, "ArrowRight", 6), {
    zone: "party",
    index: 1,
  });
});

test("a move names who goes into the PC and who comes out of it", () => {
  assert.deepEqual(pcTransfers(["A", "B"], { party: ["B"] }), { deposited: ["A"], withdrawn: [] });
  assert.deepEqual(pcTransfers(["A", "B"], { party: ["C", "B"] }), {
    deposited: ["A"],
    withdrawn: ["C"],
  });
  assert.deepEqual(
    pcTransfers(["A", "B"], { party: ["B", "A"] }),
    { deposited: [], withdrawn: [] },
    "reordering the party crosses nothing",
  );
});

test("each box keeps its saved name and theme, and new boxes take the next type in line", () => {
  const boxes = pcBoxSettings(
    [{ name: "  Agua  ", theme: "fire" }, null, { name: "", theme: "lava" }],
    10,
  );
  assert.equal(boxes.length, 10);
  assert.deepEqual(boxes[0], { name: "Agua", theme: "fire" });
  assert.deepEqual(boxes[1], { name: null, theme: BOX_THEMES[1] });
  assert.deepEqual(
    boxes[2],
    { name: null, theme: BOX_THEMES[2] },
    "an unknown theme falls back to the default",
  );
  assert.equal(boxes[8].theme, BOX_THEMES[0], "the ninth box starts the line again");
  assert.equal(pcBoxSettings([{ name: "x".repeat(40) }], 1)[0].name.length, 16);
  assert.equal(
    new Set(pcBoxSettings(undefined, 8).map(box => box.theme)).size,
    8,
    "a fresh PC has eight different themes",
  );
});

test("a Pokémon's Poké Ball falls back to the Poké Ball when unset or unknown", async () => {
  const { resolvePokeBall, pokeBallSprite, POKE_BALLS } =
    await import("../scripts/pokemon/pokemon-ball-service.mjs");
  assert.equal(resolvePokeBall(undefined), "poke-ball");
  assert.equal(resolvePokeBall("cherish-ball"), "poke-ball");
  assert.equal(resolvePokeBall("toString"), "poke-ball");
  assert.equal(resolvePokeBall("dusk-ball"), "dusk-ball");
  assert.equal(pokeBallSprite("nope"), "modules/poke5e-local/assets/items/poke-ball/sprite.png");
  const { existsSync } = await import("node:fs");
  for (const id of Object.keys(POKE_BALLS)) {
    assert.ok(
      existsSync(
        new URL(`../${pokeBallSprite(id).replace("modules/poke5e-local/", "")}`, import.meta.url),
      ),
      id,
    );
  }
});
