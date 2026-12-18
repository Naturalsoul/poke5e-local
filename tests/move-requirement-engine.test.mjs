import test from "node:test";
import assert from "node:assert/strict";
import {
  createAbilityItem,
  createFlagDocument,
  createHooks,
  installFoundryUtils,
} from "./helpers/foundry-mocks.mjs";

installFoundryUtils();
const hooks = createHooks();
const warnings = [];

globalThis.game = {
  settings: {
    get() {
      return "es";
    },
  },
};

globalThis.ui = {
  notifications: {
    warn(message) {
      warnings.push(message);
    },
  },
};

const actors = new Map();
globalThis.fromUuidSync = uuid => actors.get(uuid) ?? null;

const { registerMoveRequirementEngine, onPostUseActivity } =
  await import("../scripts/moves/move-requirement-engine.mjs");

registerMoveRequirementEngine();

function dreamEaterActivity() {
  const item = {
    name: "Dream Eater",
    documentName: "Item",
    getFlag(moduleId, key) {
      if (moduleId !== "poke5e-local") {
        return undefined;
      }
      if (key === "kind") {
        return "move";
      }
      if (key === "sourceId") {
        return "dream-eater";
      }
      return undefined;
    },
  };

  return { item };
}

function messageConfig(uuid) {
  return {
    data: {
      flags: {
        dnd5e: {
          targets: [{ uuid }],
        },
      },
    },
  };
}

test("Dream Eater accepts a Comatose target as effectively Asleep", () => {
  const target = createFlagDocument({
    uuid: "Actor.comatose",
    items: [createAbilityItem("comatose")],
  });
  actors.set(target.uuid, target);

  const handler = hooks.handler("dnd5e.preUseActivity");
  const result = handler(dreamEaterActivity(), {}, {}, messageConfig(target.uuid));

  assert.equal(result, true);
});

test("Dream Eater blocks an awake target", () => {
  warnings.length = 0;
  const target = createFlagDocument({ uuid: "Actor.awake" });
  actors.set(target.uuid, target);

  const handler = hooks.handler("dnd5e.preUseActivity");
  const result = handler(dreamEaterActivity(), {}, {}, messageConfig(target.uuid));

  assert.equal(result, false);
  assert.equal(warnings.length, 1);
  assert.match(warnings[0], /Dormido/);
});

test("Steel Roller needs an active terrain", () => {
  const item = {
    name: "Steel Roller",
    documentName: "Item",
    getFlag: (_m, key) => ({ kind: "move", sourceId: "steel-roller" })[key],
  };
  const handler = hooks.handler("dnd5e.preUseActivity");
  game.combat = { getFlag: () => ({}) };
  assert.equal(handler({ item }, {}, {}, null), false);
  assert.match(warnings.at(-1), /terreno activo/);
  game.combat = { getFlag: () => ({ terrain: { id: "grassy" } }) };
  assert.equal(handler({ item }, {}, {}, null), true);
  game.combat = undefined;
});

test("Hyper Beam locks itself on its user's next turn in combat, and only itself", async () => {
  const actor = createFlagDocument({ uuid: "Actor.snorlax", name: "Snorlax" });
  actor.isOwner = true;
  actor.createEmbeddedDocuments = async (_type, sources) =>
    sources.map(source => {
      const effect = createFlagDocument({
        uuid: `Actor.snorlax.ActiveEffect.${actor.effects.length}`,
        name: source.name,
        flags: source.flags,
      });
      effect.disabled = false;
      actor.effects.push(effect);
      return effect;
    });
  const moveItem = id => ({
    name: id,
    uuid: `Actor.snorlax.Item.${id}`,
    documentName: "Item",
    actor,
    getFlag: (_module, key) => ({ kind: "move", sourceId: id })[key],
  });
  const beam = { item: moveItem("hyper-beam") };
  const preUse = hooks.handler("dnd5e.preUseActivity");

  game.combat = null;
  await onPostUseActivity(beam);
  assert.equal(actor.effects.length, 0, "no lock out of combat");

  game.combat = { started: true };
  await onPostUseActivity(beam);
  await onPostUseActivity({ item: moveItem("tackle") });
  assert.equal(actor.effects.length, 1);
  assert.match(actor.effects[0].name, /hyper-beam — recargando/);
  assert.notEqual(preUse(beam, {}, {}, null), false, "still usable this turn");

  await actor.effects[0].setFlag("poke5e-local", "nextTurnStarted", true);
  assert.equal(preUse(beam, {}, {}, null), false);
  assert.match(warnings.at(-1), /hyper-beam: no puede usar este movimiento durante este turno/);
  assert.notEqual(preUse({ item: moveItem("tackle") }, {}, {}, null), false);
  game.combat = null;
});
