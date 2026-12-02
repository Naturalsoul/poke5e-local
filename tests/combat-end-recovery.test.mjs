import assert from "node:assert/strict";
import test from "node:test";
import { createHooks, installFoundryUtils } from "./helpers/foundry-mocks.mjs";

installFoundryUtils();
const hooks = createHooks();
const MODULE_ID = "poke5e-local";
globalThis.CONST = { ACTIVE_EFFECT_MODES: { ADD: 2, MULTIPLY: 1 } };
globalThis.game = { user: { id: "gm", isGM: true }, users: { activeGM: { id: "gm" } }, actors: [], scenes: [], settings: { get: () => "es" } };
globalThis.canvas = { tokens: { controlled: [], placeables: [] } };
globalThis.ui = { notifications: { info() {}, warn() {}, error() {} } };
const { clearPokemonAfterCombat, clearPokemonOnSwitch, isCombatEffect, recoverPokemonAtCenter, registerCombatEndRecovery } = await import("../scripts/pokemon-recovery-service.mjs");
const { isPokemonRecoveryInProgress } = await import("../scripts/pokemon-recovery-context.mjs");

let sequence = 0;
const effect = (flags = {}, statuses = []) => ({ id: `e${++sequence}`, flags: { [MODULE_ID]: flags }, statuses: new Set(statuses),
  getFlag: (scope, key) => scope === MODULE_ID ? flags[key] : undefined });
const status = (id, volatile) => effect({ kind: "pokemon-status", status: id, volatile, nonVolatile: !volatile }, [id]);

function pokemon(name, effects) {
  const actor = { uuid: `Actor.${name}`, name, documentName: "Actor", effects: [...effects],
    getFlag: (scope, key) => scope === MODULE_ID && key === "kind" ? "pokemon" : undefined,
    unsetFlag: async () => {}, setFlag: async () => {},
    async deleteEmbeddedDocuments(type, ids) {
      assert.equal(type, "ActiveEffect");
      for (const id of ids) {assert.ok(actor.effects.some(entry => entry.id === id), `${id} deleted twice`);}
      actor.effects = actor.effects.filter(entry => !ids.includes(entry.id));
    } };
  return actor;
}

const kept = () => [status("burned", false), effect({}, ["unconscious"]), effect({}, ["exhaustion"]),
  effect({ kind: "pokemon-periodic", periodic: { removeOnCombatEnd: false } }), effect({ heldItem: true }), effect({ conditionalAbility: "guts" })];

test("what lasts only in battle is told apart from what waits for the Pokémon Center", () => {
  for (const combat of [status("confused", true), status("flinched", true), effect({ kind: "pokemon-modifier" }),
    effect({ kind: "move-condition", condition: "prone" }, ["prone"]), effect({ kind: "pokemon-safeguard", untilRound: 4 }),
    effect({ kind: "paralysis-turn-lock" }), effect({ kind: "confusion-turn-lock" }), effect({ kind: "move-lock", expireAtEndOfNextTurn: true }),
    effect({ kind: "pokemon-periodic", periodic: { removeOnCombatEnd: true } }), effect({}, ["prone"]), effect({}, ["charmed"])]) {
    assert.equal(isCombatEffect(combat), true, JSON.stringify(combat.flags));
  }
  for (const stays of kept()) {assert.equal(isCombatEffect(stays), false, JSON.stringify(stays.flags));}
});

test("concentrations end first for everyone, without Outrage leaving Confused, then the rest is cleared", async () => {
  const bound = effect({ kind: "move-condition", condition: "grappled" }, ["grappled"]);
  const target = pokemon("Onix", [bound, ...kept()]);
  const concentrating = effect({}, ["concentrating"]);
  const user = pokemon("Arbok", [concentrating, status("confused", true), effect({ kind: "pokemon-modifier" }), ...kept()]);
  const ended = [];
  user.concentration = { effects: new Set([concentrating]) };
  user.endConcentration = async id => {
    ended.push([id, isPokemonRecoveryInProgress(user)]);
    user.effects = user.effects.filter(entry => entry.id !== id);
    target.effects = target.effects.filter(entry => entry !== bound);
  };

  await clearPokemonAfterCombat([target, user]);

  assert.deepEqual(ended, [[concentrating.id, true]]);
  for (const actor of [target, user]) {
    assert.deepEqual(actor.effects.map(entry => [...entry.statuses][0] ?? Object.keys(entry.flags[MODULE_ID])[0]),
      ["burned", "unconscious", "exhaustion", "kind", "heldItem", "conditionalAbility"], actor.name);
  }
});

test("a wild Pokémon on an unlinked token loses Confused when the combat is deleted", async () => {
  const confused = status("confused", true);
  const wild = pokemon("Zubat", [confused, status("poisoned", false)]);
  const linked = pokemon("Pikachu", [status("flinched", true)]);
  game.actors = [linked];
  game.scenes = [{ tokens: [{ actorLink: false, actor: wild }] }];
  registerCombatEndRecovery();
  hooks.handler("deleteCombat")({ id: "Combat.done" });
  await new Promise(resolve => setTimeout(resolve, 0));
  assert.deepEqual(wild.effects.map(entry => entry.flags[MODULE_ID].status), ["poisoned"]);
  assert.deepEqual(linked.effects, []);
});

test("the Pokémon Center also ends a concentration kept outside combat, and cures the non-volatile status", async () => {
  const concentrating = effect({}, ["concentrating"]);
  const held = effect({ heldItem: true });
  const center = pokemon("Gengar", [concentrating, status("asleep", false), effect({}, ["prone"]), held]);
  Object.assign(center, { system: { attributes: { hp: { value: 3, max: 30, temp: 0 } } }, items: [],
    concentration: { effects: new Set([concentrating]) },
    endConcentration: async id => { center.effects = center.effects.filter(entry => entry.id !== id); },
    update: async changes => { center.system.attributes.hp.value = changes["system.attributes.hp.value"]; } });
  await recoverPokemonAtCenter(center);
  assert.deepEqual(center.effects, [held]);
  assert.equal(center.system.attributes.hp.value, 30);
});

test("if a bind vanishes under the batch, the rest is still cleared", async () => {
  const bind = effect({ kind: "move-condition", condition: "grappled" }, ["grappled"]);
  const onix = pokemon("Onix", [bind, status("confused", true), status("burned", false)]);
  const remove = onix.deleteEmbeddedDocuments;
  let first = true;
  onix.deleteEmbeddedDocuments = async (type, ids) => {
    if (first) {
      first = false;
      onix.effects = onix.effects.filter(entry => entry !== bind);
      throw new Error(`${bind.id} does not exist`);
    }
    return remove(type, ids);
  };
  await clearPokemonAfterCombat([onix]);
  assert.deepEqual(onix.effects.map(entry => entry.flags[MODULE_ID].status), ["burned"]);
});

test("switching out ends volatile statuses, concentrations and battle effects; periodic effects follow their own rule", async () => {
  const concentrating = effect({}, ["concentrating"]);
  const seeded = effect({ kind: "pokemon-periodic", periodic: { removeOnCombatEnd: true, removeOnSwitch: false } });
  const gengar = pokemon("Gengar", [concentrating, status("confused", true), effect({ kind: "pokemon-modifier" }), seeded, ...kept()]);
  const ended = [];
  gengar.concentration = { effects: new Set([concentrating]) };
  gengar.endConcentration = async id => {
    ended.push([id, isPokemonRecoveryInProgress(gengar)]);
    gengar.effects = gengar.effects.filter(entry => entry.id !== id);
  };
  await clearPokemonOnSwitch(gengar);
  assert.deepEqual(ended, [[concentrating.id, true]], "without Outrage leaving Confused");
  assert.deepEqual(gengar.effects.map(entry => [...entry.statuses][0] ?? Object.keys(entry.flags[MODULE_ID])[0]),
    ["kind", "burned", "unconscious", "exhaustion", "kind", "heldItem", "conditionalAbility"]);
  assert.equal(gengar.effects[0], seeded, "the periodic engine decides on switch");
});
