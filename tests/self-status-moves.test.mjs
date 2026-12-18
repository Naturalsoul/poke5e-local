import assert from "node:assert/strict";
import test from "node:test";
import { createFlagDocument, createHooks, installFoundryUtils } from "./helpers/foundry-mocks.mjs";

installFoundryUtils();
const hooks = createHooks();
const MODULE_ID = "poke5e-local";
globalThis.CONST = { ACTIVE_EFFECT_MODES: { ADD: 2, MULTIPLY: 1 } };
globalThis.game = {
  user: { id: "gm", isGM: true },
  users: { activeGM: { id: "gm" } },
  settings: { get: () => "es" },
  combat: null,
};
const documents = new Map();
const chat = [];
globalThis.ChatMessage = {
  getSpeaker: () => ({}),
  create: async data => {
    chat.push(data.content);
  },
};
globalThis.fromUuidSync = uuid => documents.get(uuid) ?? null;
const moves = await import("../scripts/moves/self-status-moves.mjs");
moves.registerSelfStatusMoves();
const tick = () => new Promise(resolve => setTimeout(resolve, 0));

function pokemon(statuses = []) {
  const actor = createFlagDocument({
    uuid: `Actor.${Math.random()}`,
    flags: { [MODULE_ID]: { kind: "pokemon" } },
  });
  actor.isOwner = true;
  actor.effects = statuses.map(status => ({
    name: status,
    deleted: false,
    flags: { [MODULE_ID]: { status } },
    async delete() {
      this.deleted = true;
    },
  }));
  return actor;
}

const move = id => {
  const item = {
    uuid: `Item.${id}`,
    name: id,
    getFlag: (_module, key) => ({ kind: "move", sourceId: id })[key],
  };
  documents.set(item.uuid, item);
  return item;
};

const use = async (actor, id) => {
  hooks.handler("dnd5e.postUseActivity")({ actor, item: move(id) });
  await tick();
};

test("Refresh cures its own poison, paralysis or burn; Flame Wheel thaws it out", async () => {
  const actor = pokemon(["burned"]);
  await use(actor, "refresh");
  assert.equal(actor.effects[0].deleted, true);
  assert.ok(chat.at(-1).includes("(refresh) se cura de burned"));
  const frozen = pokemon(["frozen"]);
  await use(frozen, "flame-wheel");
  assert.equal(frozen.effects[0].deleted, true);
  const asleep = pokemon(["asleep"]);
  await use(asleep, "refresh");
  assert.equal(asleep.effects[0].deleted, false, "Refresh does not wake it up");
});

test("Rest and Thrash leave a status for the end of the turn; Petal Dance only on its second round in a row", async () => {
  const resting = pokemon();
  await use(resting, "rest");
  assert.equal(resting.getFlag(MODULE_ID, "selfStatusAtEndOfTurn"), "asleep");
  game.combat = { started: true, round: 3 };
  const dancer = pokemon();
  await use(dancer, "petal-dance");
  assert.equal(dancer.getFlag(MODULE_ID, "selfStatusAtEndOfTurn"), undefined, "first round");
  game.combat.round = 4;
  await use(dancer, "petal-dance");
  assert.equal(dancer.getFlag(MODULE_ID, "selfStatusAtEndOfTurn"), "confused");
  assert.equal(moves.endOfTurnStatus(dancer, "petal-dance", 6), null, "a round skipped");
  assert.equal(moves.endOfTurnStatus(dancer, "thrash", 0), "confused");
  game.combat = null;
});

test("Raging Fury's concentration ending in combat confuses its user", async () => {
  const actor = pokemon();
  const concentration = item => ({
    parent: actor,
    statuses: new Set(["concentrating"]),
    origin: item.uuid,
    getFlag: (scope, key) =>
      scope === "dnd5e" && key === "item" ? { uuid: item.uuid } : undefined,
  });
  assert.equal(moves.ragingFuryEnded(concentration(move("raging-fury"))), null, "outside combat");
  game.combat = { started: true, round: 1 };
  assert.equal(moves.ragingFuryEnded(concentration(move("raging-fury"))), actor);
  assert.equal(moves.ragingFuryEnded(concentration(move("agility"))), null);
  const { withPokemonRecoveryContext } =
    await import("../scripts/pokemon/pokemon-recovery-context.mjs");
  await withPokemonRecoveryContext(actor, async () => {
    assert.equal(
      moves.ragingFuryEnded(concentration(move("raging-fury"))),
      null,
      "fainting or a switch ended it",
    );
  });
  game.combat = null;
});

test("Yawn leaves sleep for the end of its target's next turn, and leaving the battle cancels it", async () => {
  const target = pokemon();
  documents.set(target.uuid, target);
  const yawn = move("yawn");
  await moves.onCreateUsageMessage({
    type: "usage",
    getAssociatedItem: () => yawn,
    getFlag: (scope, key) =>
      scope === "dnd5e" && key === "targets" ? [{ uuid: target.uuid }] : undefined,
  });
  assert.equal(target.getFlag(MODULE_ID, "selfStatusAtEndOfTurn"), "asleep");
  hooks.handler("poke5ePokemonSwitched")({ outgoing: target });
  await tick();
  assert.equal(target.getFlag(MODULE_ID, "selfStatusAtEndOfTurn"), undefined);
});

test("Rapid Spin and Mortal Spin free their user from Leech Seed, binds and grapples, and nothing else", async () => {
  for (const id of ["rapid-spin", "mortal-spin"]) {
    const actor = pokemon(["burned"]);
    const hold = (name, extra) => ({
      name,
      deleted: false,
      flags: {},
      async delete() {
        this.deleted = true;
      },
      ...extra,
    });
    actor.effects.push(
      hold("Leech Seed", { flags: { [MODULE_ID]: { periodic: { kind: "leech-seed" } } } }),
      hold("Wrap", { flags: { [MODULE_ID]: { periodic: { kind: "binding" } } } }),
      hold("Apresado", { statuses: new Set(["grappled"]) }),
      hold("Sticky Web", { statuses: ["restrained"] }),
    );
    await use(actor, id);
    assert.deepEqual(
      actor.effects.map(effect => effect.deleted),
      [false, true, true, true, true],
      id,
    );
  }
  const tackled = pokemon();
  tackled.effects.push({
    name: "Apresado",
    statuses: ["grappled"],
    deleted: false,
    async delete() {
      this.deleted = true;
    },
  });
  await use(tackled, "tackle");
  assert.equal(tackled.effects[0].deleted, false);
});
