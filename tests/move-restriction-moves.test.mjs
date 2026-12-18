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
