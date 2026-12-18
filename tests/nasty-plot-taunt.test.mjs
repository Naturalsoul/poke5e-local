import assert from "node:assert/strict";
import test from "node:test";
import { createHooks, installFoundryUtils } from "./helpers/foundry-mocks.mjs";

installFoundryUtils();
createHooks();
const items = new Map();
globalThis.game = { settings: { get: () => "es" }, user: { targets: new Set() } };
globalThis.fromUuidSync = uuid => items.get(uuid) ?? null;
const nastyPlot = await import("../scripts/moves/nasty-plot-move.mjs");
const restriction = await import("../scripts/moves/move-restriction-moves.mjs");

const marker = (sourceMove, sourceActorUuid = null) => ({
  disabled: false,
  getFlag: (_m, key) => ({ kind: "pokemon-modifier", sourceMove, sourceActorUuid })[key],
});
const pokemon = (effects = []) => ({ uuid: `Actor.${Math.random()}`, effects });
const move = (id, actor, definition = {}) => ({
  actor,
  getFlag: (_m, key) => ({ kind: "move", sourceId: id, moveDefinition: definition })[key],
});

test("Nasty Plot: advantage on mental attacks, disadvantage on mental saves against its Moves", () => {
  const user = pokemon([marker("nasty-plot")]);
  const attack = powerAbilities => {
    const config = { subject: { item: move("x", user, { powerAbilities }) }, rolls: [{}] };
    nastyPlot.onPreRollAttack(config);
    return config.rolls[0].options?.advantage;
  };
  assert.equal(attack(["str", "wis"]), true);
  assert.equal(attack(["str"]), undefined);

  items.set("Item.psy", move("psychic", user));
  const save = ability => {
    const config = {
      ability,
      rolls: [{ options: { "poke5e-local": { modifierUsage: { itemUuid: "Item.psy" } } } }],
    };
    nastyPlot.onPreRollSavingThrow(config);
    return config.rolls[0].options.disadvantage;
  };
  assert.equal(save("wis"), true);
  assert.equal(save("dex"), undefined);
});

test("Taunt: only damaging Moves, and only at the taunter when there are targets", () => {
  const taunter = pokemon();
  const actor = pokemon([marker("taunt", taunter.uuid)]);
  const tackle = move("tackle", actor, { damage: { dice: {} } });
  assert.ok(restriction.tauntingEffect(actor, move("growl", actor, { damage: null }), []));
  assert.equal(restriction.tauntingEffect(actor, tackle, []), null);
  assert.equal(restriction.tauntingEffect(actor, tackle, [taunter.uuid]), null);
  assert.ok(restriction.tauntingEffect(actor, tackle, ["Actor.other"]));
  assert.equal(restriction.tauntingEffect(pokemon(), move("growl", actor), []), null);
});
