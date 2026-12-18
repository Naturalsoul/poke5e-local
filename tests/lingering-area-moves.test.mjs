import assert from "node:assert/strict";
import test from "node:test";
import { createFlagDocument, createHooks, installFoundryUtils } from "./helpers/foundry-mocks.mjs";

installFoundryUtils();
createHooks();
const MODULE_ID = "poke5e-local";
globalThis.CONST = { ACTIVE_EFFECT_MODES: { ADD: 2, MULTIPLY: 1 } };
globalThis.game = {
  user: { id: "gm", isGM: true },
  users: { activeGM: { id: "gm" } },
  settings: { get: () => "es" },
};
const documents = new Map();
globalThis.fromUuidSync = uuid => documents.get(uuid) ?? null;
const areas = await import("../scripts/moves/lingering-area-moves.mjs");

function pokemon(name) {
  const actor = createFlagDocument({
    uuid: `Actor.${name}`,
    flags: { [MODULE_ID]: { kind: "pokemon", level: 5 } },
  });
  actor.system = { abilities: {}, attributes: { prof: 3 } };
  return actor;
}

function area(id, user, inside) {
  const item = createFlagDocument({
    uuid: `Item.${id}`,
    flags: { [MODULE_ID]: { kind: "move", sourceId: id } },
  });
  item.actor = user;
  documents.set(item.uuid, item);
  const template = createFlagDocument({ flags: { dnd5e: { item: item.uuid } } });
  Object.assign(template, {
    x: 0,
    y: 0,
    deleted: false,
    object: { shape: { contains: () => inside } },
    async delete() {
      this.deleted = true;
    },
  });
  return template;
}

test("in v14 the areas are the scene's Regions and a token is inside by testPoint", () => {
  game.release = { generation: 14 };
  const user = pokemon("koffing");
  const region = area("smog", user, false);
  region.testPoint = ({ x }) => x < 10;
  const scene = { regions: [region], templates: [area("smog", user, true)] };
  try {
    assert.deepEqual(
      areas.lingeringAreas(scene).map(entry => entry.template),
      [region],
    );
    assert.equal(areas.tokenInArea(region, { center: { x: 5, y: 0 } }), true);
    assert.equal(areas.tokenInArea(region, { center: { x: 50, y: 0 } }), false);
  } finally {
    delete game.release;
  }
});

test("Rototiller adds the STAB again to a Grass Pokémon's Grass Move inside it, and lasts 3 of its user's turns", async () => {
  const user = pokemon("diggersby");
  const field = area("rototiller", user, true);
  const scene = { templates: [field] };
  const grass = pokemon("bulbasaur");
  await grass.setFlag(MODULE_ID, "types", ["grass", "poison"]);
  grass.getActiveTokens = () => [{ center: { x: 0, y: 0 }, scene }];
  const move = sourceId =>
    Object.assign(
      createFlagDocument({
        flags: { [MODULE_ID]: { kind: "move", sourceId, moveDefinition: { type: "grass" } } },
      }),
      { actor: grass },
    );
  const config = { subject: { item: move("vine-whip") }, rolls: [{ parts: ["1d6"] }] };
  areas.onPreRollDamage(config);
  assert.deepEqual(config.rolls[0].parts, ["1d6", "@prof"]);

  await grass.setFlag(MODULE_ID, "types", ["water"]);
  const other = { subject: { item: move("vine-whip") }, rolls: [{ parts: ["1d6"] }] };
  areas.onPreRollDamage(other);
  assert.deepEqual(other.rolls[0].parts, ["1d6"], "only Grass Pokémon");

  user.getActiveTokens = () => [{ center: { x: 0, y: 0 }, scene }];
  for (let turn = 0; turn < 2; turn += 1) {
    await areas.processLingeringAreasStartTurn(user);
  }
  assert.equal(field.deleted, false);
  await areas.processLingeringAreasStartTurn(user);
  assert.equal(field.deleted, true);
});

test("lingering areas are the scene's templates of Poison Gas, Smog and Sludge Bomb", () => {
  const user = pokemon("koffing");
  const scene = { templates: [area("smog", user, true), area("flamethrower", user, true)] };
  assert.deepEqual(
    areas.lingeringAreas(scene).map(entry => entry.rule),
    [areas.LINGERING_AREAS.smog],
  );
});

test("Poison Gas dissipates at the start of its user's next turn", async () => {
  const user = pokemon("grimer");
  const gas = area("poison-gas", user, false);
  user.getActiveTokens = () => [{ center: { x: 0, y: 0 }, scene: { templates: [gas] } }];
  await areas.processLingeringAreasStartTurn(user);
  assert.equal(gas.deleted, true);
});
