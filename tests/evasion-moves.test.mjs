import assert from "node:assert/strict";
import test from "node:test";
import { createHooks, installFoundryUtils } from "./helpers/foundry-mocks.mjs";

installFoundryUtils();
createHooks();
const chat = [];
let d4 = 4;
globalThis.requestAnimationFrame = callback => setTimeout(callback, 0);
globalThis.game = { settings: { get: () => "es" }, user: { targets: new Set() } };
globalThis.ChatMessage = {
  implementation: { getSpeaker: () => ({}), create: async data => chat.push(data) },
};
globalThis.Roll = class {
  async evaluate() {
    this.total = d4;
    return this;
  }
};
const evasion = await import("../scripts/moves/evasion-moves.mjs");

const marker = sourceMove => ({
  disabled: false,
  deleted: false,
  getFlag: (_m, key) => ({ kind: "pokemon-modifier", sourceMove })[key],
  async delete() {
    this.deleted = true;
  },
});
const pokemon = (markers = [], senses = {}) => ({
  uuid: `Actor.${Math.random()}`,
  name: "Pokémon",
  isOwner: true,
  effects: markers.map(marker),
  items: [],
  statuses: new Set(),
  system: { attributes: { senses: { ranges: senses } } },
});
const move = (id, actor, moveType = "normal") => ({
  name: id,
  actor,
  documentName: "Item",
  getFlag: (_m, key) => ({ kind: "move", sourceId: id, moveType })[key],
});
const target = actor => {
  game.user.targets = new Set([{ actor }]);
};

test("Kinesis gives −2 to ranged attacks against it, not to melee ones", () => {
  target(pokemon(["kinesis"]));
  const attack = scope => {
    const config = {
      subject: { item: move("ember", pokemon()), attack: { type: { value: scope } } },
      rolls: [{ parts: ["@mod"] }],
    };
    evasion.onPreRollAttack(config);
    return config.rolls[0].parts;
  };
  assert.deepEqual(attack("ranged"), ["@mod", "-2"]);
  assert.deepEqual(attack("melee"), ["@mod"]);
});

test("Magnet Rise takes no damage from Ground Moves", () => {
  const user = pokemon(["magnet-rise"]);
  const hitBy = item => ({ originatingMessage: { getAssociatedItem: () => item } });
  const quake = hitBy(move("earthquake", pokemon(), "ground"));
  evasion.onPreCalculateDamage(user, [], quake);
  assert.equal(quake.multiplier, 0);
  const tackle = hitBy(move("tackle", pokemon()));
  evasion.onPreCalculateDamage(user, [], tackle);
  assert.equal(tackle.multiplier, undefined);
});

test("Double Team's image takes the hit on a 3 or 4 and then disappears; Truesight sees through it", async () => {
  const user = pokemon(["double-team"]);
  const flags = {};
  const message = {
    id: null,
    documentName: "ChatMessage",
    getFlag: (_m, key) => flags[key],
    setFlag: async (_m, key, value) => {
      flags[key] = value;
    },
  };
  target(user);
  await evasion.onRollDamage([{ parent: message }], {
    subject: { item: move("tackle", pokemon(["tackle"], { truesight: 30 })) },
  });
  assert.equal(flags.doubleTeamDodge, undefined, "Truesight skips the roll");

  await evasion.onRollDamage([{ parent: message }], {
    subject: { item: move("tackle", pokemon()) },
  });
  assert.equal(flags.doubleTeamDodge[user.uuid], true);
  const options = {
    originatingMessage: { ...message, getAssociatedItem: () => move("tackle", pokemon()) },
  };
  evasion.onPreCalculateDamage(user, [], options);
  assert.equal(options.multiplier, 0);
  await evasion.onApplyDamage(user, 0, options);
  assert.equal(user.effects[0].deleted, true);

  d4 = 2;
  const other = pokemon(["double-team"]);
  delete flags.doubleTeamDodge;
  target(other);
  await evasion.onRollDamage([{ parent: message }], {
    subject: { item: move("tackle", pokemon()) },
  });
  assert.equal(flags.doubleTeamDodge, undefined, "a 1 or 2 leaves the image");
  assert.match(chat.at(-1).content, /Doble Equipo: 2/);
});
