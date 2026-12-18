import assert from "node:assert/strict";
import test from "node:test";
import { createHooks, installFoundryUtils } from "./helpers/foundry-mocks.mjs";

installFoundryUtils();
createHooks();
const warnings = [];
globalThis.game = { settings: { get: () => "es" }, messages: { contents: [] } };
globalThis.ui = { notifications: { warn: text => warnings.push(text), info: () => {} } };
const { lastMoveUsed, onPreCreateEffect, onPreUseActivity } =
  await import("../scripts/moves/move-restriction-moves.mjs");

const move = (id, actor) => ({
  name: id,
  actor,
  getFlag: (_module, key) => ({ kind: "move", sourceId: id })[key],
});
const effectOf = (sourceMove, extra = {}) => {
  const flags = { kind: "pokemon-modifier", sourceMove, ...extra };
  return {
    name: sourceMove,
    disabled: false,
    getFlag: (_module, key) => flags[key],
    updateSource(changes) {
      Object.assign(flags, { lockedMove: changes["flags.poke5e-local.lockedMove"] });
    },
  };
};
const usage = item => ({
  type: "usage",
  getAssociatedItem: () => item,
});
const tries = (actor, id) => onPreUseActivity({ item: move(id, actor) });

test("Disable and Encore fix the target's last Move; Imprison blocks the user's Moves", () => {
  const target = { uuid: "Actor.target", documentName: "Actor", name: "Rattata", effects: [] };
  const other = { uuid: "Actor.other" };
  globalThis.game.messages.contents = [
    usage(move("tackle", target)),
    usage(move("quick-attack", target)),
    usage(move("ember", other)),
    { type: "base" },
  ];
  assert.equal(lastMoveUsed(target), "quick-attack");

  const disable = effectOf("disable");
  disable.parent = target;
  onPreCreateEffect(disable);
  target.effects = [disable];
  assert.equal(tries(target, "quick-attack"), false);
  assert.equal(tries(target, "tackle"), true);
  assert.match(warnings.at(-1), /quick-attack no se puede usar: disable/);

  const encore = effectOf("encore");
  encore.parent = target;
  onPreCreateEffect(encore);
  target.effects = [encore];
  assert.equal(tries(target, "quick-attack"), true);
  assert.equal(tries(target, "tackle"), false);

  const user = { items: [move("tackle"), { getFlag: () => "feat" }] };
  globalThis.fromUuidSync = uuid => (uuid === "Actor.user" ? user : null);
  target.effects = [effectOf("imprison", { sourceActorUuid: "Actor.user" })];
  assert.equal(tries(target, "tackle"), false);
  assert.equal(tries(target, "quick-attack"), true);

  target.effects = [{ ...effectOf("imprison", { sourceActorUuid: "Actor.user" }), disabled: true }];
  assert.equal(tries(target, "tackle"), true);
});

test("Encore with no Move used yet blocks nothing", () => {
  const fresh = { uuid: "Actor.fresh", documentName: "Actor", name: "Pidgey", effects: [] };
  globalThis.game.messages.contents = [];
  const encore = effectOf("encore");
  encore.parent = fresh;
  onPreCreateEffect(encore);
  fresh.effects = [encore];
  assert.equal(tries(fresh, "gust"), true);
});

test("Odor Sleuth's target can't use a Move that raises its AC and loses the AC it had", async () => {
  const { onCreateEffect } = await import("../scripts/moves/move-restriction-moves.mjs");
  const target = { uuid: "Actor.target", documentName: "Actor", name: "Gastly", effects: [] };
  const user = { uuid: "Actor.user", documentName: "Actor", name: "Growlithe", effects: [] };
  const sleuthMove = move("odor-sleuth", user);
  globalThis.game.messages.contents = [
    {
      type: "usage",
      getAssociatedItem: () => sleuthMove,
      getFlag: (scope, key) =>
        scope === "dnd5e" && key === "targets" ? [{ uuid: target.uuid }] : undefined,
    },
  ];
  const sleuth = effectOf("odor-sleuth");
  sleuth.parent = user;
  sleuth.updateSource = changes => {
    sleuth.odorTarget = changes["flags.poke5e-local.odorTarget"];
  };
  onPreCreateEffect(sleuth);
  assert.equal(sleuth.odorTarget, target.uuid);
  const placed = effectOf("odor-sleuth", { odorTarget: target.uuid });
  user.effects = [placed];
  globalThis.game.combat = { combatants: [{ actor: user }, { actor: target }] };

  const acChange = [{ key: "system.attributes.ac.bonus", value: "2" }];
  const shield = Object.assign(effectOf("cotton-guard"), { id: "cg", changes: acChange });
  const growl = Object.assign(effectOf("growl"), { id: "gr", changes: [] });
  target.effects = [shield, growl];
  let deleted = null;
  target.deleteEmbeddedDocuments = async (_type, ids) => {
    deleted = ids;
  };
  globalThis.fromUuidSync = uuid => (uuid === target.uuid ? target : null);
  await onCreateEffect(placed);
  assert.deepEqual(deleted, ["cg"]);

  const withTemplate = (id, changes) =>
    Object.assign(move(id, target), {
      effects: [
        {
          changes,
          getFlag: (_m, key) => ({ kind: "pokemon-modifier", target: "self" })[key],
        },
      ],
    });
  assert.equal(onPreUseActivity({ item: withTemplate("cotton-guard", acChange) }), false);
  assert.equal(onPreUseActivity({ item: withTemplate("growl", []) }), true);
  delete globalThis.game.combat;
});
