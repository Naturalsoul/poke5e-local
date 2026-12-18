import assert from "node:assert/strict";
import test from "node:test";
import { createHooks, installFoundryUtils } from "./helpers/foundry-mocks.mjs";

installFoundryUtils();
createHooks();
globalThis.game = { settings: { get: () => "es" } };
globalThis.requestAnimationFrame = callback => setTimeout(callback, 0);
const { onCalculateDamage, onPreApplyDamage, onRollDamage } =
  await import("../scripts/moves/damage-rule-moves.mjs");

const from = id => ({
  originatingMessage: {
    getAssociatedItem: () => ({
      documentName: "Item",
      getFlag: (_module, key) => ({ kind: "move", sourceId: id })[key],
    }),
  },
});
const summary = (entries, amount) => Object.assign(entries, { amount });

test("Sonic Boom always deals 16, 8 on a successful save, ignoring resistance and bonuses but not immunity", () => {
  const resisted = summary(
    [{ type: "normal", value: 9, active: { type: { resistance: true } } }],
    9,
  );
  onCalculateDamage(null, resisted, from("sonic-boom"));
  assert.equal(resisted.amount, 16);
  assert.equal(resisted[0].value, 16);

  const saved = summary([{ type: "normal", value: 11, active: {} }], 11);
  onCalculateDamage(null, saved, { ...from("sonic-boom"), multiplier: 0.5 });
  assert.equal(saved.amount, 8);

  const ghost = summary([{ type: "normal", value: 0, active: { type: { immunity: true } } }], 0);
  onCalculateDamage(null, ghost, from("sonic-boom"));
  assert.equal(ghost.amount, 0);

  const tackle = summary([{ type: "normal", value: 5, active: {} }], 5);
  onCalculateDamage(null, tackle, from("tackle"));
  assert.equal(tackle.amount, 5);
});

test("False Swipe leaves at 1 HP a target it would make faint, and only that", () => {
  const target = hp => ({ system: { attributes: { hp: { value: hp } } } });
  const hit = value => ({ "system.attributes.hp.value": value });

  const fainting = hit(0);
  onPreApplyDamage(target(6), 9, fainting, from("false-swipe"));
  assert.equal(fainting["system.attributes.hp.value"], 1);

  const surviving = hit(3);
  onPreApplyDamage(target(6), 3, surviving, from("false-swipe"));
  assert.equal(surviving["system.attributes.hp.value"], 3);

  const alreadyDown = hit(0);
  onPreApplyDamage(target(0), 4, alreadyDown, from("false-swipe"));
  assert.equal(alreadyDown["system.attributes.hp.value"], 0);

  const tackled = hit(0);
  onPreApplyDamage(target(6), 9, tackled, from("tackle"));
  assert.equal(tackled["system.attributes.hp.value"], 0);
});

test("Light Screen, Reflect and Aurora Veil halve the damage they cover; Brick Break goes through and Psychic Fangs ends the veil", () => {
  const attack = (id, scope) => ({
    originatingMessage: {
      getAssociatedItem: from(id).originatingMessage.getAssociatedItem,
      getOriginatingMessage: () => ({
        getAssociatedActivity: () => ({ type: "attack", attack: { type: { value: scope } } }),
      }),
    },
  });
  const shielded = screen => {
    const effect = {
      disabled: false,
      deleted: false,
      getFlag: (_module, key) => ({ kind: "pokemon-modifier", sourceMove: screen })[key],
      async delete() {
        this.deleted = true;
      },
    };
    return { effects: [effect], system: { attributes: { hp: { value: 30 } } } };
  };
  const taken = (actor, options) => {
    const damages = summary([{ type: "fire", value: 11, active: {} }], 11);
    onCalculateDamage(actor, damages, options);
    return damages.amount;
  };

  assert.equal(taken(shielded("light-screen"), attack("ember", "ranged")), 5);
  assert.equal(taken(shielded("light-screen"), attack("fire-punch", "melee")), 11);
  assert.equal(taken(shielded("reflect"), attack("fire-punch", "melee")), 5);
  assert.equal(taken(shielded("reflect"), from("heat-wave")), 11, "a save isn't melee");
  assert.equal(taken(shielded("aurora-veil"), from("heat-wave")), 5);
  assert.equal(taken(shielded("reflect"), attack("brick-break", "melee")), 11);
  assert.equal(taken({ effects: [] }, attack("ember", "ranged")), 11);

  const veiled = shielded("aurora-veil");
  assert.equal(taken(veiled, attack("psychic-fangs", "ranged")), 11);
  onPreApplyDamage(
    veiled,
    11,
    { "system.attributes.hp.value": 19 },
    attack("psychic-fangs", "ranged"),
  );
  assert.equal(veiled.effects[0].deleted, true);
});

test("Harden rolls its reduction for each damage roll against it and takes it off, unless Brick Break", async () => {
  const shown = [];
  const chat = [];
  globalThis.game.dice3d = { showForRoll: async roll => shown.push(roll.formula) };
  globalThis.ChatMessage = {
    implementation: { getSpeaker: () => ({}), create: async data => chat.push(data.content) },
  };
  globalThis.Roll = class {
    constructor(formula) {
      this.formula = formula;
    }
    async evaluate() {
      this.total = 6;
      return this;
    }
  };
  const flags = {};
  const message = {
    documentName: "ChatMessage",
    getFlag: (_module, key) => flags[key],
    async setFlag(_module, key, value) {
      flags[key] = value;
    },
  };
  const shell = {
    uuid: "Actor.shellder",
    name: "Shellder",
    system: { abilities: { con: { mod: 2 } } },
    getFlag: (_module, key) => (key === "level" ? 6 : undefined),
    effects: [
      {
        disabled: false,
        getFlag: (_module, key) => ({ kind: "pokemon-modifier", sourceMove: "harden" })[key],
      },
    ],
  };
  const plain = { uuid: "Actor.rattata", effects: [] };
  globalThis.game.user = { targets: new Set([{ actor: shell }, { actor: plain }]) };
  const roller = id => ({
    subject: { item: { getFlag: (_module, key) => ({ kind: "move", sourceId: id })[key] } },
  });
  await onRollDamage([{ parent: message }], roller("water-gun"));
  assert.deepEqual(shown, ["1d8 + 2"]);
  assert.deepEqual(flags.hardenReduction, { "Actor.shellder": 6 });
  assert.match(chat.at(-1), /Harden: −6/);

  const options = {
    originatingMessage: {
      ...message,
      getAssociatedItem: from("water-gun").originatingMessage.getAssociatedItem,
    },
  };
  const damages = summary(
    [
      { type: "water", value: 4, active: {} },
      { type: "normal", value: 5, active: {} },
    ],
    9,
  );
  onCalculateDamage(shell, damages, options);
  assert.equal(damages.amount, 3);
  assert.deepEqual(
    damages.map(damage => damage.value),
    [0, 3],
  );

  const other = summary([{ type: "water", value: 9, active: {} }], 9);
  onCalculateDamage(plain, other, options);
  assert.equal(other.amount, 9, "only the hardened target");

  shown.length = 0;
  await onRollDamage([{ parent: message }], roller("brick-break"));
  assert.deepEqual(shown, []);
  delete globalThis.game.user;
});

test("Foresight marks its next Ghost, Normal or Fighting Move, whose damage ignores immunities; so does Odor Sleuth", async () => {
  const { onPreCalculateDamage, onPostUseActivity } =
    await import("../scripts/moves/damage-rule-moves.mjs");
  const modifier = sourceMove => ({
    disabled: false,
    deleted: false,
    getFlag: (_m, key) => ({ kind: "pokemon-modifier", sourceMove })[key],
    async delete() {
      this.deleted = true;
    },
  });
  const user = { effects: [modifier("foresight")] };
  const item = (id, moveType) => ({
    documentName: "Item",
    actor: user,
    getFlag: (_m, key) => ({ kind: "move", sourceId: id, moveType })[key],
  });
  const card = () => {
    const flags = {};
    return {
      getFlag: (_m, key) => flags[key],
      setFlag: async (_m, key, value) => {
        flags[key] = value;
      },
    };
  };

  const ember = card();
  await onPostUseActivity({ item: item("ember", "fire") }, {}, { message: ember });
  assert.equal(user.effects[0].deleted, false, "a Fire Move doesn't spend it");
  const own = card();
  await onPostUseActivity({ item: item("foresight", "normal") }, {}, { message: own });
  assert.equal(user.effects[0].deleted, false, "nor Foresight itself");
  const tackle = card();
  await onPostUseActivity({ item: item("tackle", "normal") }, {}, { message: tackle });
  assert.equal(user.effects[0].deleted, true);

  const options = (move, usage) => ({
    originatingMessage: { getAssociatedItem: () => move, getOriginatingMessage: () => usage },
  });
  const marked = options(item("tackle", "normal"), tackle);
  onPreCalculateDamage({}, [], marked);
  assert.deepEqual([...marked.ignore.immunity], ["ghost", "normal", "fighting"]);
  const plain = options(item("tackle", "normal"), card());
  onPreCalculateDamage({}, [], plain);
  assert.equal(plain.ignore, undefined);

  user.effects = [modifier("odor-sleuth")];
  const sleuth = options(item("karate-chop", "fighting"), card());
  onPreCalculateDamage({}, [], sleuth);
  assert.equal(sleuth.ignore.immunity.has("ghost"), true);
  const fire = options(item("ember", "fire"), card());
  onPreCalculateDamage({}, [], fire);
  assert.equal(fire.ignore, undefined);
});
