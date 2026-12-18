import assert from "node:assert/strict";
import test from "node:test";
import { createFlagDocument, installFoundryUtils } from "./helpers/foundry-mocks.mjs";

installFoundryUtils();
globalThis.foundry.utils.escapeHTML ??= value => String(value);
globalThis.foundry.applications = {
  api: { ApplicationV2: class {}, HandlebarsApplicationMixin: c => c, DialogV2: class {} },
  handlebars: {},
};
globalThis.game = { settings: { get: () => "es" } };
const chat = [];
globalThis.ChatMessage = {
  implementation: { getSpeaker: () => ({}), create: async data => chat.push(data.content) },
};
const { HIT_RIDERS, eternabeamEffect, onThiefMarker } =
  await import("../scripts/moves/move-riders.mjs");
const M = "poke5e-local";

test("Clear Smog resets the target's stat changes and leaves the rest", async () => {
  const effect = (id, kind) => ({ id, getFlag: (_m, key) => (key === "kind" ? kind : undefined) });
  let deleted = null;
  const target = {
    name: "Muk",
    effects: [
      effect("a", "pokemon-modifier"),
      effect("b", "pokemon-status"),
      effect("c", "pokemon-modifier"),
    ],
    deleteEmbeddedDocuments: async (_type, ids) => {
      deleted = ids;
    },
  };
  await HIT_RIDERS["clear-smog"](target);
  assert.deepEqual(deleted, ["a", "c"]);
});

test("Incinerate burns a held berry, not another held item", async () => {
  const holder = itemType => {
    const item = createFlagDocument({
      documentName: "Item",
      uuid: "Actor.p.Item.held",
      name: "Oran Berry",
      flags: { [M]: { kind: "catalog-item", itemType } },
    });
    item.deleted = false;
    item.delete = async () => {
      item.deleted = true;
    };
    const pokemon = createFlagDocument({
      name: "Oddish",
      flags: { [M]: { kind: "pokemon", heldItemId: item.id } },
    });
    pokemon.items.get = id => (id === item.id ? item : null);
    pokemon.items.push(item);
    item.parent = pokemon;
    return { pokemon, item };
  };
  const berry = holder("berry");
  await HIT_RIDERS.incinerate(berry.pokemon);
  assert.equal(berry.item.deleted, true);
  assert.match(chat.at(-1), /cenizas/);
  const band = holder("held-item");
  await HIT_RIDERS.incinerate(band.pokemon);
  assert.equal(band.item.deleted, false);
});

test("Bug Bite eats a berry; Covet, Thief and Knock Off take a held item unless Sticky Hold", async () => {
  const pokemon = (name, itemType, extra = {}) => {
    const result = createFlagDocument({
      uuid: `Actor.${name}`,
      name,
      flags: { [M]: { kind: "pokemon", ...extra } },
    });
    result.items.get = id => result.items.find(entry => entry.id === id);
    result.createEmbeddedDocuments = async (_type, sources) =>
      sources.map(source => {
        const copy = createFlagDocument({
          documentName: "Item",
          uuid: `${result.uuid}.Item.copy`,
          name: source.name,
          flags: source.flags,
        });
        copy.parent = result;
        result.items.push(copy);
        return copy;
      });
    if (itemType) {
      const item = createFlagDocument({
        documentName: "Item",
        uuid: `${result.uuid}.Item.held`,
        name: itemType === "berry" ? "Oran Berry" : "Leftovers",
        flags: { [M]: { kind: "catalog-item", itemType } },
      });
      item.parent = result;
      item.toObject = () => ({
        name: item.name,
        flags: { [M]: { kind: "catalog-item", itemType } },
      });
      item.delete = async () => result.items.splice(result.items.indexOf(item), 1);
      result.items.push(item);
      result.setFlag(M, "heldItemId", item.id);
    }
    return result;
  };
  const held = actor => actor.items.find(item => item.id === actor.getFlag(M, "heldItemId"));

  const bitten = pokemon("Oddish", "berry");
  await HIT_RIDERS["bug-bite"](bitten, { user: pokemon("Scyther") });
  assert.equal(bitten.items.length, 0);
  assert.match(chat.at(-1), /Scyther se come su Oran Berry/);

  const coveter = pokemon("Meowth");
  const victim = pokemon("Snorlax", "held-item");
  await HIT_RIDERS.covet(victim, { user: coveter });
  assert.equal(held(coveter)?.name, "Leftovers");
  assert.equal(victim.items.length, 0);

  const sticky = pokemon("Muk", "held-item", { copiedAbilityId: "sticky-hold" });
  await HIT_RIDERS.covet(sticky, { user: pokemon("Purrloin") });
  await HIT_RIDERS["knock-off"](sticky);
  assert.equal(held(sticky)?.name, "Leftovers");
  assert.equal(sticky.getFlag(M, "knockedOffItemId"), undefined);
  assert.match(chat.at(-1), /Sticky Hold/);

  const knocked = pokemon("Chansey", "held-item");
  await HIT_RIDERS["knock-off"](knocked);
  assert.equal(knocked.getFlag(M, "knockedOffItemId"), held(knocked).id);

  const thief = pokemon("Sneasel");
  const robbed = pokemon("Blissey", "held-item");
  globalThis.fromUuidSync = uuid => (uuid === thief.uuid ? thief : null);
  let markerDeleted = false;
  await onThiefMarker({
    parent: { ...robbed, documentName: "Actor" },
    getFlag: (_m, key) =>
      ({ kind: "pokemon-modifier", sourceMove: "thief", sourceActorUuid: thief.uuid })[key],
    delete: async () => {
      markerDeleted = true;
    },
  });
  assert.equal(held(thief)?.name, "Leftovers");
  assert.equal(markerDeleted, true);
});

test("Eternabeam incapacitates its user until the end of its next turn", () => {
  const effect = eternabeamEffect();
  assert.deepEqual(effect.statuses, ["incapacitated"]);
  assert.equal(effect.flags[M].expireAtEndOfNextTurn, true);
});

test("wider critical ranges are set on the attack roll, keeping a wider one already there", async () => {
  const { onPreRollAttackCritical } = await import("../scripts/moves/move-riders.mjs");
  const item = id => createFlagDocument({ flags: { [M]: { kind: "move", sourceId: id } } });
  const config = (id, criticalSuccess) => ({
    subject: { item: item(id) },
    rolls: [{ options: criticalSuccess ? { criticalSuccess } : {} }],
  });
  const slash = config("slash");
  onPreRollAttackCritical(slash);
  assert.equal(slash.rolls[0].options.criticalSuccess, 19);
  const frost = config("frost-breath");
  onPreRollAttackCritical(frost);
  assert.equal(frost.rolls[0].options.criticalSuccess, 16);
  const lucky = config("slash", 18);
  onPreRollAttackCritical(lucky);
  assert.equal(lucky.rolls[0].options.criticalSuccess, 18);
  const tackle = config("tackle");
  onPreRollAttackCritical(tackle);
  assert.equal(tackle.rolls[0].options.criticalSuccess, undefined);
  assert.equal(tackle.rolls[0].options.advantage, undefined);
  const feint = config("feint-attack");
  onPreRollAttackCritical(feint);
  assert.equal(feint.rolls[0].options.advantage, true);
});

test("HP-based damage: low HP multiplies Flail, a hurt target doubles Brine, bonuses join the roll", async () => {
  const { onPreRollDamageRiders } = await import("../scripts/moves/move-riders.mjs");
  const actor = (value, max = 100, extra = {}) => ({
    system: { attributes: { hp: { value, max }, prof: 3 }, abilities: { str: { mod: 4 } } },
    effects: [],
    getFlag: (_m, key) => (key === "types" ? ["fire"] : undefined),
    ...extra,
  });
  const roll = (id, user, target = null, type = "normal") => {
    game.user = { targets: target ? new Set([{ actor: target }]) : new Set() };
    const item = createFlagDocument({
      flags: { [M]: { kind: "move", sourceId: id, moveDefinition: { type } } },
    });
    const config = {
      subject: { item, actor: user, attack: { ability: "str" } },
      rolls: [{ parts: ["1d6 + 4"] }],
    };
    onPreRollDamageRiders(config);
    return config.rolls[0].parts;
  };
  assert.deepEqual(roll("flail", actor(60)), ["1d6 + 4"]);
  assert.deepEqual(roll("flail", actor(40)), ["1d6 + 4", "1d6 + 4"]);
  assert.deepEqual(roll("reversal", actor(10)), ["1d6 + 4", "1d6 + 4", "1d6 + 4"]);
  assert.deepEqual(roll("brine", actor(100), actor(30)), ["1d6 + 4", "1d6 + 4"]);
  assert.deepEqual(roll("brine", actor(100), actor(80)), ["1d6 + 4"]);
  assert.deepEqual(roll("wring-out", actor(100), actor(80)), ["1d6 + 4", "4"]);
  assert.deepEqual(roll("hard-press", actor(100), actor(50)), ["1d6 + 4"]);
  const poisoned = actor(50, 100, {
    effects: [{ disabled: false, getFlag: () => "pokemon-status" }],
  });
  assert.deepEqual(roll("hex", actor(100), poisoned), ["1d6 + 4", "4"]);
  assert.deepEqual(roll("eruption", actor(100), null, "fire"), ["1d6 + 4", "3"]);
  assert.deepEqual(roll("eruption", actor(99), null, "fire"), ["1d6 + 4"]);
  assert.deepEqual(roll("dragon-energy", actor(65)), ["1d6 + 4", "3d6"]);
  assert.deepEqual(roll("rage-fist", actor(35)), ["1d6 + 4", "6"]);
  assert.deepEqual(roll("tackle", actor(10)), ["1d6 + 4"]);
  game.user = undefined;
});

test("Jump Kick and Supercell Slam hurt their user on a miss", async () => {
  const { MISS_RIDERS } = await import("../scripts/moves/move-riders.mjs");
  const user = { system: { attributes: { prof: 3 } } };
  assert.equal(MISS_RIDERS["jump-kick"](user), 1);
  assert.equal(MISS_RIDERS["high-jump-kick"](user), 1);
  assert.equal(MISS_RIDERS["supercell-slam"](user), 3);
});

test("battle-state damage: boosts add dice, a missed last attack powers up, consecutive hits double", async () => {
  const { onPreRollDamageRiders, recordAttack, clearAttackHistory } =
    await import("../scripts/moves/move-riders.mjs");
  const boost = value => ({
    disabled: false,
    changes: [{ value }],
    getFlag: (_m, key) => (key === "kind" ? "pokemon-modifier" : undefined),
  });
  const user = {
    uuid: "Actor.u",
    effects: [boost("2"), boost("5"), boost("-5")],
    system: { attributes: { hp: { value: 10, max: 10 } } },
  };
  const roll = (id, target = null, parts = ["2d6 + 4"]) => {
    game.user = { targets: target ? new Set([{ actor: target }]) : new Set() };
    const item = createFlagDocument({ flags: { [M]: { kind: "move", sourceId: id } } });
    const config = {
      subject: { item, actor: user, attack: { ability: "str" } },
      rolls: [{ parts: [...parts] }],
    };
    onPreRollDamageRiders(config);
    return config.rolls[0].parts;
  };
  const attack = (moveId, hit, round = null, targetActorUuid = "Actor.t") => {
    game.combat = round === null ? null : { round };
    recordAttack({ actorUuid: "Actor.u", moveId, hit, targetActorUuid });
  };
  assert.deepEqual(
    roll("stored-power"),
    ["2d6 + 4", "2d6"],
    "two boosts, the penalty doesn't count",
  );
  assert.deepEqual(roll("punishment", { effects: [boost("1")] }), ["2d6 + 4", "1d6"]);
  clearAttackHistory();
  attack("tackle", false);
  attack("stomping-tantrum", true);
  assert.deepEqual(roll("stomping-tantrum"), ["2d6 + 4", "2d6"]);
  assert.deepEqual(roll("temper-flare"), ["2d6 + 4", "1d6"]);
  clearAttackHistory();
  attack("fury-cutter", true, 1);
  attack("fury-cutter", true, 2);
  attack("fury-cutter", true, 3);
  assert.deepEqual(roll("fury-cutter", null, ["1d4 + 4"]), ["1d4 + 4", "3d4"], "third round: x4");
  attack("fury-cutter", true, 5);
  assert.deepEqual(
    roll("fury-cutter", null, ["1d4 + 4"]),
    ["1d4 + 4"],
    "a skipped round resets it",
  );
  clearAttackHistory();
  attack("power-up-punch", true);
  attack("power-up-punch", true);
  attack("power-up-punch", true);
  assert.deepEqual(
    roll("power-up-punch", null, ["1d6 + 4"]),
    ["1d6 + 4", "1d6"],
    "capped at double the dice",
  );
  attack("power-up-punch", true, null, "Actor.other");
  assert.deepEqual(
    roll("power-up-punch", null, ["1d6 + 4"]),
    ["1d6 + 4"],
    "a new target resets it",
  );
  game.user = undefined;
  game.combat = undefined;
});

test("size, DEX and frustration change the damage; Hold Back leaves 1 HP", async () => {
  const {
    onPreRollDamageRiders,
    onPreRollAttackCritical,
    onPreApplyDamage,
    recordAttack,
    clearAttackHistory,
  } = await import("../scripts/moves/move-riders.mjs");
  const actor = (size, dex = 10, effects = []) => ({
    uuid: `Actor.${size}`,
    effects,
    system: {
      traits: { size },
      abilities: { str: { mod: 4 }, dex: { value: dex } },
      attributes: { hp: { value: 20, max: 20 } },
    },
  });
  const item = id => createFlagDocument({ flags: { [M]: { kind: "move", sourceId: id } } });
  const roll = (id, user, target = null) => {
    game.user = { targets: target ? new Set([{ actor: target }]) : new Set() };
    const config = {
      subject: { item: item(id), actor: user, attack: { ability: "str" } },
      rolls: [{ parts: ["1d8 + 4"] }],
    };
    onPreRollDamageRiders(config);
    return config.rolls[0].parts;
  };
  assert.deepEqual(
    roll("heavy-slam", actor("huge"), actor("med")),
    ["1d8 + 4", "8"],
    "two sizes above: MOVE twice",
  );
  assert.deepEqual(roll("body-press", actor("med"), actor("med")), ["1d8 + 4"]);
  assert.deepEqual(roll("gyro-ball", actor("med", 8), actor("med", 16)), ["1d8 + 4", "1d8"]);
  clearAttackHistory();
  const sniper = actor("sm");
  recordAttack({ actorUuid: sniper.uuid, moveId: "snipe-shot", hit: true, advantage: true });
  assert.deepEqual(roll("snipe-shot", sniper), ["1d8 + 4", "1d8"]);
  const lowered = actor("med", 10, [
    {
      disabled: false,
      changes: [{ value: "-1" }],
      getFlag: (_m, key) => (key === "kind" ? "pokemon-modifier" : undefined),
    },
  ]);
  assert.deepEqual(roll("lash-out", lowered), ["1d8 + 4", "4"]);
  const attack = { subject: { item: item("lash-out"), actor: lowered }, rolls: [{ options: {} }] };
  onPreRollAttackCritical(attack);
  assert.equal(attack.rolls[0].options.advantage, true);
  const holdBack = { getAssociatedItem: () => item("hold-back") };
  const updates = { "system.attributes.hp.value": -3 };
  onPreApplyDamage(actor("med"), 23, updates, { originatingMessage: holdBack });
  assert.equal(updates["system.attributes.hp.value"], 1);
  const other = { "system.attributes.hp.value": -3 };
  onPreApplyDamage(actor("med"), 23, other, {
    originatingMessage: { getAssociatedItem: () => item("tackle") },
  });
  assert.equal(other["system.attributes.hp.value"], -3);
  game.user = undefined;
});

test("the damage type is picked for the player: primary type, held Drive, weather", async () => {
  const { onPreRollDamageRiders } = await import("../scripts/moves/move-riders.mjs");
  const user = (types, held = null) => {
    const actor = createFlagDocument({
      name: "Genesect",
      flags: { [M]: { kind: "pokemon", types, ...(held ? { heldItemId: held.id } : {}) } },
    });
    if (held) {
      actor.items.push(held);
      actor.items.get = id => (id === held.id ? held : null);
      held.parent = actor;
    }
    return actor;
  };
  const roll = (id, actor) => {
    game.user = { targets: new Set() };
    const item = createFlagDocument({ flags: { [M]: { kind: "move", sourceId: id } } });
    const config = {
      subject: { item, actor, attack: { ability: "str" } },
      rolls: [{ parts: ["1d8 + 4"], options: { type: "normal", types: ["normal"] } }],
    };
    onPreRollDamageRiders(config);
    return config.rolls[0];
  };
  assert.equal(roll("multi-attack", user(["dragon", "flying"])).options.type, "dragon");
  const drive = createFlagDocument({
    documentName: "Item",
    uuid: "Actor.g.Item.d",
    name: "Chill Drive",
    flags: { [M]: { kind: "catalog-item", itemType: "held-item" } },
  });
  assert.equal(roll("techno-blast", user(["bug", "steel"], drive)).options.type, "ice");
  game.combat = { getFlag: () => ({ weather: { id: "rain" } }), combatants: [] };
  const ball = roll("weather-ball", user(["normal"]));
  assert.equal(ball.options.type, "water");
  assert.deepEqual(ball.parts, ["1d8 + 4", "1d8"]);
  game.combat = null;
  assert.equal(roll("weather-ball", user(["normal"])).options.type, "normal");
  game.user = undefined;
  game.combat = undefined;
});

test("AC boosts ignored, Focus Energy widens the critical range, Tail Glow adds STAB again", async () => {
  const { onPreRollAttackCritical, onPreRollDamageRiders } =
    await import("../scripts/moves/move-riders.mjs");
  const marker = sourceMove => ({
    disabled: false,
    changes: [],
    getFlag: (_m, key) => ({ kind: "pokemon-modifier", sourceMove })[key],
  });
  const user = (effects = []) => ({
    effects,
    items: [],
    system: { attributes: { prof: 3 } },
    getFlag: (_m, key) => (key === "types" ? ["fire"] : undefined),
  });
  const item = (id, type = "normal") =>
    createFlagDocument({
      flags: { [M]: { kind: "move", sourceId: id, moveDefinition: { type } } },
    });
  const armored = {
    effects: [
      {
        disabled: false,
        changes: [{ key: "system.attributes.ac.bonus", value: "2" }],
        getFlag: (_m, key) => (key === "kind" ? "pokemon-modifier" : undefined),
      },
    ],
  };
  game.user = { targets: new Set([{ actor: armored }]) };
  const chip = {
    subject: { item: item("chip-away"), actor: user() },
    rolls: [{ options: {}, parts: [] }],
  };
  onPreRollAttackCritical(chip);
  assert.deepEqual(chip.rolls[0].parts, ["2"], "adds back the target's +2 AC");
  const slash = {
    subject: { item: item("slash"), actor: user([marker("focus-energy")]) },
    rolls: [{ options: {} }],
  };
  onPreRollAttackCritical(slash);
  assert.equal(slash.rolls[0].options.criticalSuccess, 17);
  const ember = {
    subject: { item: item("ember", "fire"), actor: user([marker("tail-glow")]) },
    rolls: [{ parts: ["1d10 + 4 + 3"] }],
  };
  onPreRollDamageRiders(ember);
  assert.deepEqual(ember.rolls[0].parts, ["1d10 + 4 + 3", "3"]);
  const tackle = {
    subject: { item: item("tackle"), actor: user([marker("tail-glow")]) },
    rolls: [{ parts: ["1d6 + 4"] }],
  };
  onPreRollDamageRiders(tackle);
  assert.deepEqual(tackle.rolls[0].parts, ["1d6 + 4"], "not the user's type");
  game.user = undefined;
});

test("vulnerability, PP spent and downed allies add damage", async () => {
  const { onPreRollDamageRiders } = await import("../scripts/moves/move-riders.mjs");
  const actor = (extra = {}) => ({
    effects: [],
    system: {
      abilities: { str: { mod: 4 } },
      attributes: { hp: { value: 10, max: 10 } },
      traits: { dv: { value: new Set() } },
    },
    getActiveTokens: () => [{ document: { disposition: 1 } }],
    getFlag: () => undefined,
    ...extra,
  });
  const roll = (id, user, target = null, spent = 0) => {
    game.user = { targets: target ? new Set([{ actor: target }]) : new Set() };
    const item = createFlagDocument({
      flags: { [M]: { kind: "move", sourceId: id, moveDefinition: { type: "electric" } } },
    });
    item.system = { uses: { spent } };
    const config = {
      subject: { item, actor: user, attack: { ability: "str" } },
      rolls: [{ parts: ["1d6 + 4"] }],
    };
    onPreRollDamageRiders(config);
    return config.rolls[0].parts;
  };
  const weak = actor({
    system: {
      attributes: { hp: { value: 10, max: 10 } },
      traits: { dv: { value: new Set(["electric"]) } },
    },
  });
  assert.deepEqual(roll("electro-drift", actor(), weak), ["1d6 + 4", "4"]);
  assert.deepEqual(roll("electro-drift", actor(), actor()), ["1d6 + 4"]);
  assert.deepEqual(
    roll("trump-card", actor(), null, 3),
    ["1d6 + 4", "8"],
    "two PP spent before this use",
  );
  const user = actor();
  const fainted = actor({ system: { attributes: { hp: { value: 0, max: 10 } } } });
  game.combat = { combatants: [{ actor: user }, { actor: fainted }, { actor: fainted }] };
  assert.deepEqual(roll("last-respects", user), ["1d6 + 4", "4d6"]);
  game.combat = undefined;
  game.user = undefined;
});

test("Payback and Bolt Beak read the attacks in chat since the user's last one; Electro Ball takes the next tier", async () => {
  const { onPreRollDamageRiders } = await import("../scripts/moves/move-riders.mjs");
  const user = {
    uuid: "Actor.u",
    effects: [],
    system: { abilities: { str: { mod: 4 } }, attributes: { movement: { walk: 40 } } },
    getFlag: (_m, key) => (key === "level" ? 6 : undefined),
  };
  const foe = {
    uuid: "Actor.f",
    effects: [],
    system: { attributes: { movement: { walk: 30, fly: 20 } } },
  };
  // A d20 that hit (target AC 10), by `actor` at `target`.
  const message = (actor, target) => ({
    rolls: [{ total: 15, options: { target: 10, poke5eTargetActorUuid: target?.uuid }, dice: [] }],
    getFlag: (scope, key) => (scope === "dnd5e" && key === "roll.type" ? "attack" : undefined),
    getAssociatedActivity: () => ({ actor, item: { getFlag: () => undefined } }),
  });
  const roll = (id, parts = ["1d8 + 4"]) => {
    game.user = { targets: new Set([{ actor: foe }]) };
    const definition = {
      type: "electric",
      damage: { dice: { 1: "1d6", 5: "1d12", 10: "2d8", 17: "4d6" } },
    };
    const item = createFlagDocument({
      flags: { [M]: { kind: "move", sourceId: id, moveDefinition: definition } },
    });
    const config = {
      subject: { item, actor: user, attack: { ability: "str" } },
      rolls: [{ parts: [...parts] }],
    };
    onPreRollDamageRiders(config);
    return config.rolls[0].parts;
  };
  game.messages = { contents: [message(user, foe), message(foe, user), message(user, foe)] };
  assert.deepEqual(roll("payback"), ["1d8 + 4", "1d8 + 4"], "the foe hit it since its last attack");
  assert.deepEqual(roll("bolt-beak"), ["1d8 + 4"]);
  game.messages = { contents: [message(user, foe), message(user, foe)] };
  assert.deepEqual(roll("payback"), ["1d8 + 4"]);
  assert.deepEqual(roll("bolt-beak"), ["1d8 + 4", "4"], "the foe didn't attack");
  assert.deepEqual(
    roll("electro-ball", ["1d12 + 4"]),
    ["2d8 + 4"],
    "faster: level 6 rolls the level 10 dice",
  );
  game.messages = undefined;
  game.user = undefined;
});

test("cures clear the statuses of allies in range; Purify heals its user; Psychic Noise blocks healing", async () => {
  const { runCures, onPreApplyDamage } = await import("../scripts/moves/move-riders.mjs");
  const status = id => ({
    id,
    name: id,
    getFlag: (_m, key) => (key === "kind" ? "pokemon-status" : undefined),
  });
  const pokemon = (name, disposition, x, effects = []) => {
    const token = { center: { x, y: 0 }, document: { disposition } };
    const actor = {
      name,
      effects: [...effects],
      healed: 0,
      getFlag: (_m, key) => (key === "level" ? 7 : undefined),
      getActiveTokens: () => [token],
      deleteEmbeddedDocuments: async (_type, ids) => {
        actor.effects = actor.effects.filter(effect => !ids.includes(effect.id));
      },
      applyDamage: async amount => {
        actor.healed -= amount;
      },
    };
    token.actor = actor;
    return actor;
  };
  const user = pokemon("Chansey", 1, 0, [status("burn")]);
  const near = pokemon("Pikachu", 1, 5, [status("poison")]);
  const far = pokemon("Eevee", 1, 50, [status("sleep")]);
  const foe = pokemon("Gengar", -1, 5, [status("burn")]);
  globalThis.canvas = {
    tokens: { placeables: [user, near, far, foe].map(actor => actor.getActiveTokens()[0]) },
    grid: { measurePath: ([a, b]) => ({ distance: Math.abs(a.x - b.x) }) },
  };
  await runCures("aromatherapy", user, {});
  assert.deepEqual(
    [user, near, far, foe].map(actor => actor.effects.length),
    [0, 0, 1, 1],
  );
  globalThis.fromUuidSync = uuid => (uuid === "far" ? far : null);
  await runCures("purify", user, {
    getFlag: (scope, key) =>
      scope === "dnd5e" && key === "targets" ? [{ uuid: "far" }] : undefined,
  });
  assert.equal(far.effects.length, 0);
  assert.equal(user.healed, 14, "twice its level");
  const marked = {
    system: { attributes: { hp: { value: 5 } } },
    effects: [
      { disabled: false, getFlag: (_m, key) => (key === "condition" ? "heal-blocked" : undefined) },
    ],
  };
  const updates = { "system.attributes.hp.value": 12 };
  onPreApplyDamage(marked, -7, updates, {});
  assert.equal(updates["system.attributes.hp.value"], 5);
  delete globalThis.canvas;
});

test("weather and terrain: MOVE again in sun, Terrain Pulse's type, Misty Explosion halved, advantage on terrain", async () => {
  const { onPreRollDamageRiders, onPreRollAttackCritical } =
    await import("../scripts/moves/move-riders.mjs");
  const user = (hp = 100) =>
    createFlagDocument({
      name: "Lilligant",
      system: {
        attributes: { hp: { value: hp, max: 100 }, movement: {} },
        abilities: { str: { mod: 4 } },
      },
      flags: { [M]: { kind: "pokemon", types: ["grass"] } },
    });
  const item = id =>
    createFlagDocument({
      flags: {
        [M]: {
          kind: "move",
          sourceId: id,
          moveDefinition: { damage: { modifier: "MOVE" }, powerAbilities: ["str"] },
        },
      },
    });
  const roll = (id, actor = user()) => {
    game.user = { targets: new Set() };
    const config = {
      subject: { item: item(id), actor, attack: { ability: "str" } },
      rolls: [{ parts: ["3d8 + 4"], options: { type: "normal", types: [] } }],
    };
    onPreRollDamageRiders(config);
    return config.rolls[0];
  };
  const field = state => {
    game.combat = { getFlag: () => state, combatants: [] };
  };
  field({ weather: { id: "sun" } });
  assert.deepEqual(roll("solar-beam").parts, ["3d8 + 4", "4"]);
  assert.deepEqual(roll("electro-shot").parts, ["3d8 + 4"]);
  field({ terrain: { id: "misty" } });
  assert.equal(roll("terrain-pulse").options.type, "fairy");
  assert.deepEqual(
    roll("misty-explosion", user(20)).parts,
    ["3d8 + 4"],
    "Misty Terrain: full damage",
  );
  field({});
  assert.equal(roll("terrain-pulse").options.type, "normal");
  assert.deepEqual(roll("misty-explosion", user(20)).parts, ["floor((3d8 + 4) / 2)"]);
  assert.deepEqual(roll("misty-explosion", user(50)).parts, ["3d8 + 4"]);
  field({ terrain: { id: "psychic" } });
  assert.deepEqual(roll("expanding-force").parts, ["3d8 + 4", "1d6"]);
  field({ terrain: { id: "electric" } });
  const attack = { subject: { item: item("psyblade"), actor: user() }, rolls: [{ options: {} }] };
  onPreRollAttackCritical(attack);
  assert.equal(attack.rolls[0].options.advantage, true);
  const flying = user();
  flying.system.attributes.movement.fly = 30;
  const airborne = { subject: { item: item("psyblade"), actor: flying }, rolls: [{ options: {} }] };
  onPreRollAttackCritical(airborne);
  assert.equal(
    airborne.rolls[0].options.advantage,
    undefined,
    "terrain doesn't reach a flying user",
  );
  game.user = undefined;
  game.combat = undefined;
});

test("weather healing: Synthesis doubles its dice in sun, Shore Up and Floral Healing add MOVE again", async () => {
  const { onPreRollDamageRiders } = await import("../scripts/moves/move-riders.mjs");
  const user = createFlagDocument({
    name: "Hippowdon",
    system: {
      attributes: { hp: { value: 10, max: 100 }, prof: 3 },
      abilities: { con: { mod: 3 } },
    },
    flags: { [M]: { kind: "pokemon", types: ["grass"] } },
  });
  const heal = id => {
    const item = createFlagDocument({
      flags: {
        [M]: {
          kind: "move",
          sourceId: id,
          moveDefinition: { type: "grass", damage: { modifier: "MOVE" }, powerAbilities: ["con"] },
        },
      },
    });
    const config = {
      isHealing: true,
      subject: { item, actor: user },
      rolls: [{ parts: ["2d8 + 3"], options: { type: "healing" } }],
    };
    onPreRollDamageRiders(config);
    return config.rolls[0].parts;
  };
  const field = state => {
    game.combat = { getFlag: () => state, combatants: [] };
  };
  field({ weather: { id: "sun" } });
  assert.deepEqual(heal("synthesis"), ["2d8 + 3", "2d8"]);
  assert.deepEqual(heal("shore-up"), ["2d8 + 3"]);
  field({ weather: { id: "sandstorm" }, terrain: { id: "grassy" } });
  assert.deepEqual(heal("shore-up"), ["2d8 + 3", "3"]);
  assert.deepEqual(heal("floral-healing"), ["2d8 + 3", "3"]);
  assert.deepEqual(heal("synthesis"), ["2d8 + 3"]);
  assert.deepEqual(heal("recover"), ["2d8 + 3"], "other healing stays untouched");
  game.combat = undefined;
});
