import assert from "node:assert/strict";
import test from "node:test";
import { installFoundryUtils } from "./helpers/foundry-mocks.mjs";

installFoundryUtils();
globalThis.CONST = { ACTIVE_EFFECT_MODES: { ADD: 2, MULTIPLY: 1, OVERRIDE: 5 } };
const MODULE_ID = "poke5e-local";
globalThis.game = { settings: { get: () => "es" }, user: { id: "me" }, messages: { contents: [] } };
globalThis.ChatMessage = { implementation: { getSpeaker: () => ({}), create: async () => {} } };
const stats = await import("../scripts/moves/stat-change-moves.mjs");
const bulkUp = await import("../scripts/moves/bulk-up-move.mjs");

let ids = 0;
const effect = (actor, source) => {
  const flags = source.flags?.[MODULE_ID] ?? {};
  const doc = {
    ...source,
    id: `e${++ids}`,
    parent: actor,
    getFlag: (_m, key) => doc.flags?.[MODULE_ID]?.[key],
    toObject: () => JSON.parse(JSON.stringify({ ...source, flags: { ...source.flags } })),
    update: async data => {
      for (const [key, value] of Object.entries(data)) {
        foundry.utils.setProperty(doc, key, value);
      }
    },
    delete: async () => {
      actor.effects.splice(actor.effects.indexOf(doc), 1);
    },
  };
  doc.flags = { ...source.flags, [MODULE_ID]: { ...flags } };
  return doc;
};
const actor = name => {
  const a = {
    name,
    uuid: `Actor.${name}`,
    documentName: "Actor",
    effects: [],
    createEmbeddedDocuments: async (_t, data) =>
      data.map(source => a.effects.push(effect(a, source))),
    deleteEmbeddedDocuments: async (_t, list) => {
      a.effects = a.effects.filter(each => !list.includes(each.id));
    },
    updateEmbeddedDocuments: async (_t, updates) => {
      for (const { _id, ...data } of updates) {
        await a.effects.find(each => each.id === _id).update(data);
      }
    },
  };
  return a;
};
const modifier = (bearer, sourceMove, value, rollModes = null) =>
  bearer.effects.push(
    effect(bearer, {
      name: sourceMove,
      changes: [{ key: "system.attributes.ac.bonus", mode: 2, value: String(value) }],
      flags: { [MODULE_ID]: { kind: "pokemon-modifier", sourceMove, rollModes } },
    }),
  );
const values = bearer => bearer.effects.map(each => each.changes[0]?.value);

test("Spectral Thief takes only the positive stat changes", async () => {
  const user = actor("marshadow");
  const target = actor("machamp");
  modifier(target, "bulk-up", 2);
  modifier(target, "growl", -1);
  await stats.moveStatChanges("spectral-thief", user, target);
  assert.deepEqual(values(user), ["2"]);
  assert.deepEqual(values(target), ["-1"]);
});

test("Heart Swap swaps them, Psych Up copies them, Topsy-Turvy turns them around", async () => {
  const user = actor("alakazam");
  const target = actor("gyarados");
  modifier(user, "growl", -1);
  modifier(target, "swords-dance", 2);
  await stats.moveStatChanges("heart-swap", user, target);
  assert.deepEqual(values(user), ["2"]);
  assert.deepEqual(values(target), ["-1"]);

  await stats.moveStatChanges("psych-up", target, user);
  assert.deepEqual(values(target).sort(), ["-1", "2"]);

  modifier(user, "sand-attack", 0, { own: -1 });
  await stats.moveStatChanges("topsy-turvy", null, user);
  assert.deepEqual(values(user), ["-2", "0"]);
  assert.equal(user.effects[1].flags[MODULE_ID].rollModes.own, 1);
});

test("Bulk Up asks the pick once and carries it to the next use, up to +5", async () => {
  let asked = 0;
  globalThis.foundry.applications = {
    api: {
      DialogV2: {
        wait: async () => {
          asked += 1;
          return "ac";
        },
      },
    },
  };
  const user = actor("machoke");
  const use = {
    item: { actor: user, getFlag: (_m, key) => ({ kind: "move", sourceId: "bulk-up" })[key] },
  };
  const newMarker = () => {
    user.effects = [];
    user.effects.push(
      effect(user, {
        name: "Corpulencia",
        changes: [],
        flags: { [MODULE_ID]: { kind: "pokemon-modifier", sourceMove: "bulk-up" } },
      }),
    );
    return user.effects[0];
  };
  bulkUp.onPreUseActivity(use);
  const first = newMarker();
  await bulkUp.onCreateEffect(first, {}, "me");
  assert.equal(first.changes[0].value, "1");
  assert.equal(first.changes[0].key, "system.attributes.ac.bonus");

  bulkUp.onPreUseActivity(use);
  const second = newMarker();
  await bulkUp.onCreateEffect(second, {}, "me");
  assert.equal(second.changes[0].value, "2");
  assert.equal(asked, 1, "the pick is only asked the first time");
});
