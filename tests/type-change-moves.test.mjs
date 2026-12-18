import assert from "node:assert/strict";
import test from "node:test";
import { installFoundryUtils } from "./helpers/foundry-mocks.mjs";

installFoundryUtils();
globalThis.CONST = { ACTIVE_EFFECT_MODES: { ADD: 2, MULTIPLY: 1, OVERRIDE: 5 } };
const MODULE_ID = "poke5e-local";
const warnings = [];
globalThis.game = { settings: { get: () => "es" }, user: { id: "me" }, messages: { contents: [] } };
globalThis.ui = { notifications: { warn: text => warnings.push(text), info: () => {} } };
const { buildMoveModifierEffects, typeChanges } =
  await import("../scripts/combat/modifier-effects.mjs");
const types = await import("../scripts/moves/type-change-moves.mjs");

const flagged = flags => ({ getFlag: (_m, key) => flags[key] });
const moveItem = (id, moveType) => ({
  documentName: "Item",
  ...flagged({ kind: "move", sourceId: id, moveType }),
});
const marker = (sourceMove, parent) => {
  const effect = {
    ...flagged({ kind: "pokemon-modifier", sourceMove }),
    name: sourceMove,
    parent,
    updateSource: data => Object.assign(effect, data),
    update: async data => Object.assign(effect, data),
    delete: async () => {
      effect.deleted = true;
    },
  };
  return effect;
};
const valueOf = (changes, key) => changes.filter(change => change.key === key).map(c => c.value);

test("typeChanges overrides the types flag and dnd5e's defences with the new type's", () => {
  const changes = typeChanges(["water"]);
  assert.deepEqual(valueOf(changes, "flags.poke5e-local.types"), ["water"]);
  assert.deepEqual(valueOf(changes, "system.traits.dv.value"), ["electric", "grass"]);
  assert.ok(valueOf(changes, "system.traits.dr.value").includes("fire"));
  assert.deepEqual(valueOf(changes, "system.traits.di.value"), ["", ""], "no immunities: emptied");
  const dual = typeChanges(["ghost", "normal"]);
  assert.deepEqual(valueOf(dual, "flags.poke5e-local.types"), ["ghost", "normal"]);
  assert.equal(dual[1].mode, 2, "the second type is added after the override");
});

test("Soak is a failed-save target effect that makes its target Water for three rounds", () => {
  const { effects } = buildMoveModifierEffects({ id: "soak" }, { language: "es" });
  const [soak] = effects;
  assert.match(JSON.stringify(soak), /failed-save/);
  assert.ok(JSON.stringify(soak).includes(`"flags.${MODULE_ID}.types"`), "it carries the override");
});

test("Reflect Type copies its target's types as its marker is made", () => {
  const rival = { actor: flagged({ types: ["steel", "psychic"] }) };
  globalThis.fromUuidSync = () => rival;
  const bronzor = { documentName: "Actor", uuid: "Actor.me" };
  game.messages.contents = [
    {
      type: "usage",
      getAssociatedItem: () => ({ ...moveItem("reflect-type"), actor: bronzor }),
      getFlag: (_scope, key) => (key === "targets" ? [{ uuid: "Token.rival" }] : undefined),
    },
  ];
  const effect = marker("reflect-type", bronzor);
  types.onPreCreateEffect(effect);
  assert.deepEqual(valueOf(effect.changes, "flags.poke5e-local.types"), ["steel", "psychic"]);
  assert.match(effect.name, /Acero \/ Psíquico/);

  game.messages.contents = [];
  assert.equal(
    types.onPreCreateEffect(marker("reflect-type", bronzor)),
    false,
    "no target, no copy",
  );
});

test("Conversion offers its Moves' types; Conversion 2 the types that resist the last hit", async () => {
  const porygon = {
    items: [
      moveItem("tackle", "normal"),
      moveItem("thunderbolt", "electric"),
      moveItem("conversion-2"),
    ],
    flags: {},
    getFlag: (_m, key) => porygon.flags[key],
    setFlag: async (_m, key, value) => {
      porygon.flags[key] = value;
    },
  };
  assert.deepEqual(types.conversionChoices(porygon, "conversion"), ["normal", "electric"]);
  assert.deepEqual(types.conversionChoices(porygon, "conversion-2"), [], "no hit remembered yet");

  const hit = { originatingMessage: { getAssociatedItem: () => moveItem("ember", "fire") } };
  await types.onApplyDamage(porygon, 6, hit);
  const resist = types.conversionChoices(porygon, "conversion-2");
  assert.ok(resist.includes("water") && resist.includes("fire") && !resist.includes("grass"));

  globalThis.foundry.applications = { api: { DialogV2: { prompt: async () => "water" } } };
  const effect = marker("conversion-2", porygon);
  await types.onCreateEffect(effect, {}, "me");
  assert.deepEqual(valueOf(effect.changes, "flags.poke5e-local.types"), ["water"]);

  globalThis.foundry.applications.api.DialogV2.prompt = async () => null;
  const cancelled = marker("conversion", porygon);
  await types.onCreateEffect(cancelled, {}, "me");
  assert.equal(cancelled.deleted, true, "closing the dialog drops the effect");
});
