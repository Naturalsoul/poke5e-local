// Characterization tests for activatePokemonSheetActions: they drive the sheet only through the
// listeners it registers, so they must keep passing unchanged when the function is split.
import assert from "node:assert/strict";
import test from "node:test";

const notifications = [];
globalThis.game = { user: { isGM: true }, settings: { get: () => "es" } };
globalThis.ui = {
  notifications: {
    error: message => notifications.push(["error", message]),
    warn: message => notifications.push(["warn", message]),
    info: message => notifications.push(["info", message]),
  },
};
globalThis.foundry ??= {};
globalThis.foundry.applications ??= { api: { ApplicationV2: class {} } };

const { activatePokemonSheetActions } =
  await import("../scripts/pokemon/pokemon-sheet-actions.mjs");

const ACTION_SELECTOR = "button[data-pokemon-sheet-action]";

function makePokemon({ flags = {}, owner = true } = {}) {
  const pokemon = {
    documentName: "Actor",
    name: "Pikachu",
    uuid: "Actor.pikachu",
    items: new Map(),
    effects: [],
    updates: [],
    rolls: [],
    system: { attributes: { hp: { value: 10, max: 20 } }, abilities: { str: { value: 12 } } },
    getFlag: (_scope, key) => flags[key],
    testUserPermission: () => owner,
    rollAbilityCheck: async options => {
      pokemon.rolls.push(["check", options]);
    },
    rollSavingThrow: async options => {
      pokemon.rolls.push(["save", options]);
    },
    update: async changes => {
      pokemon.updates.push(changes);
      if ("system.attributes.hp.value" in changes) {
        pokemon.system.attributes.hp.value = changes["system.attributes.hp.value"];
      }
    },
  };
  return pokemon;
}

function makeSheet({ pokemon = makePokemon(), trainer = null, refresh } = {}) {
  const listeners = {};
  let busy = false;
  const root = {
    dataset: {},
    addEventListener: (type, handler) => {
      listeners[type] = handler;
    },
    contains: () => true,
    querySelector: () => null,
    querySelectorAll: () => [],
    classList: {
      contains: name => name === "is-busy" && busy,
      toggle: (name, value) => {
        if (name === "is-busy") {
          busy = value;
        }
      },
    },
  };
  const refreshes = [];
  activatePokemonSheetActions({
    root,
    pokemon,
    trainer,
    refresh:
      refresh === undefined
        ? () => {
            refreshes.push(true);
          }
        : refresh,
  });
  return {
    root,
    pokemon,
    refreshes,
    isBusy: () => busy,
    setBusy: value => {
      busy = value;
    },
    click: button =>
      listeners.click({
        target: { closest: selector => (selector === ACTION_SELECTOR ? button : null) },
      }),
    change: element => listeners.change({ target: element }),
    keydown: (element, key) => {
      const event = {
        key,
        target: element,
        prevented: false,
        preventDefault() {
          event.prevented = true;
        },
      };
      listeners.keydown(event);
      return event;
    },
  };
}

const button = (action, dataset = {}) => ({
  dataset: { pokemonSheetAction: action, ...dataset },
  attributes: {},
  setAttribute(name, value) {
    this.attributes[name] = value;
  },
  classList: {
    active: false,
    toggle(_name, value) {
      this.active = value;
    },
  },
});

// closest() answers only selectors naming this tag and data-pokemon-sheet-field value, as the DOM would.
function field(tag, name, { value = "", dataset = {} } = {}) {
  const element = {
    value,
    disabled: false,
    isConnected: true,
    blurred: 0,
    dataset: { pokemonSheetField: name, ...dataset },
    blur() {
      element.blurred++;
    },
    closest: selector =>
      selector
        .split(",")
        .some(
          part =>
            part.trim().startsWith(tag) && part.includes(`data-pokemon-sheet-field="${name}"`),
        )
        ? element
        : null,
  };
  return element;
}

function quiet(t) {
  notifications.length = 0;
  t.mock.method(console, "error", () => {});
}

async function asPlayer(run) {
  game.user.isGM = false;
  try {
    await run();
  } finally {
    game.user.isGM = true;
  }
}

test("clicks outside an action button, or on an unknown action, change nothing", async t => {
  quiet(t);
  const sheet = makeSheet();
  await sheet.click(null);
  await sheet.click(button("not-an-action"));
  await sheet.click(button(""));
  assert.deepEqual(sheet.pokemon.updates, []);
  assert.deepEqual(notifications, []);
  assert.deepEqual(sheet.refreshes, []);
  assert.equal(sheet.isBusy(), false);
});

test("a player without the trainer is refused every gated action with the same message", async t => {
  quiet(t);
  await asPlayer(async () => {
    const clicks = [
      ["ability-roll", { abilityId: "str", rollType: "check" }],
      ["skill-roll", { skillId: "ath" }],
      ["initiative-roll", {}],
      ["hp-adjust", { hpDelta: "-4" }],
      ["held-item-remove", { itemId: "item" }],
      ["move-use", { moveId: "move", activityId: "activity" }],
    ];
    const fields = [
      field("input", "hp", { value: "5", dataset: { hpCurrent: "10" } }),
      field("input", "experience", { value: "100", dataset: { experienceCurrent: "50" } }),
      field("input", "move-pp", { value: "3", dataset: { moveId: "move", movePpCurrent: "5" } }),
    ];
    const sheet = makeSheet();
    for (const [action, dataset] of clicks) {
      await sheet.click(button(action, dataset));
    }
    for (const element of fields) {
      await sheet.change(element);
    }
    assert.equal(notifications.length, clicks.length + fields.length);
    const [, denied] = notifications[0];
    assert.match(denied, /ownership/);
    assert.ok(notifications.every(([level, message]) => level === "error" && message === denied));
    assert.deepEqual(sheet.pokemon.updates, []);
    assert.deepEqual(sheet.pokemon.rolls, []);
    assert.deepEqual(sheet.refreshes, []);
    assert.equal(sheet.isBusy(), false);
    assert.deepEqual(
      fields.map(element => element.value),
      ["10", "50", "5"],
      "refused fields go back to their stored value",
    );
  });
});

test("a player who owns the trainer and its Pokémon passes the permission gate", async t => {
  quiet(t);
  await asPlayer(async () => {
    const trainer = {
      documentName: "Actor",
      uuid: "Actor.trainer",
      getFlag: (_scope, key) => (key === "kind" ? "trainer" : undefined),
      testUserPermission: () => true,
    };
    const pokemon = makePokemon({ flags: { kind: "pokemon", trainerOwnerUuid: "Actor.trainer" } });
    const sheet = makeSheet({ pokemon, trainer });
    await sheet.click(button("hp-adjust", { hpDelta: "-4" }));
    assert.deepEqual(notifications, []);
    assert.equal(pokemon.system.attributes.hp.value, 6);

    pokemon.testUserPermission = () => false;
    await sheet.click(button("hp-adjust", { hpDelta: "-1" }));
    assert.equal(notifications.length, 1, "owning the trainer alone is not enough");
    assert.equal(pokemon.system.attributes.hp.value, 6);
  });
});

test("HP buttons add the delta, clamp between 0 and max, and skip the update when nothing changes", async t => {
  quiet(t);
  const sheet = makeSheet();
  const hp = sheet.pokemon.system.attributes.hp;
  await sheet.click(button("hp-adjust", { hpDelta: "-4" }));
  assert.equal(hp.value, 6);
  await sheet.click(button("hp-adjust", { hpDelta: "-50" }));
  assert.equal(hp.value, 0);
  await sheet.click(button("hp-adjust", { hpDelta: "100" }));
  assert.equal(hp.value, 20);
  const updates = sheet.pokemon.updates.length;
  await sheet.click(button("hp-adjust", { hpDelta: "5" }));
  assert.equal(sheet.pokemon.updates.length, updates);
  await sheet.click(button("hp-adjust", { hpDelta: "abc" }));
  assert.deepEqual(notifications, [["error", "No se pudo modificar el HP del Pokémon."]]);
  assert.deepEqual(sheet.pokemon.updates.at(-1), { "system.attributes.hp.value": 20 });
  assert.deepEqual(sheet.refreshes, [], "HP buttons leave the redraw to the actor update");
});

test("the HP field takes a value or +N / -N, writes the result back and restores it when invalid", async t => {
  quiet(t);
  const sheet = makeSheet();
  const hp = sheet.pokemon.system.attributes.hp;
  const input = field("input", "hp", { dataset: { hpCurrent: "10" } });
  for (const [typed, expected] of [
    ["+5", 15],
    ["-3", 12],
    ["7", 7],
    ["99", 20],
    [" - 30", 0],
  ]) {
    input.value = typed;
    await sheet.change(input);
    assert.equal(hp.value, expected, typed);
    assert.equal(input.value, String(expected));
    assert.equal(input.dataset.hpCurrent, String(expected));
    assert.equal(input.disabled, false);
  }
  input.value = "abc";
  await sheet.change(input);
  assert.equal(input.value, "0");
  assert.deepEqual(notifications, [["error", "No se pudo modificar el HP del Pokémon."]]);

  const detached = field("input", "hp", { value: "+4", dataset: { hpCurrent: "0" } });
  detached.isConnected = false;
  await sheet.change(detached);
  assert.equal(hp.value, 4, "the update still happens");
  assert.equal(detached.value, "+4", "a field no longer on the page is left alone");
  assert.equal(detached.disabled, true);
});

test("ability buttons roll a check or a save, and refuse anything else", async t => {
  quiet(t);
  const sheet = makeSheet();
  await sheet.click(button("ability-roll", { abilityId: " STR ", rollType: "check" }));
  await sheet.click(button("ability-roll", { abilityId: "str", rollType: "save" }));
  assert.deepEqual(sheet.pokemon.rolls, [
    ["check", { ability: "str" }],
    ["save", { ability: "str" }],
  ]);
  await sheet.click(button("ability-roll", { abilityId: "str", rollType: "attack" }));
  await sheet.click(button("ability-roll", { abilityId: "luck", rollType: "check" }));
  assert.equal(sheet.pokemon.rolls.length, 2);
  assert.equal(notifications.length, 2);
  assert.ok(notifications.every(([level]) => level === "error"));
  assert.notEqual(
    notifications[0][1],
    notifications[1][1],
    "an unknown ability has its own message",
  );
});

test("the technical panel toggles for the GM only", async t => {
  quiet(t);
  const sheet = makeSheet();
  const panel = { hidden: true };
  sheet.root.querySelector = selector =>
    selector === "[data-pokemon-technical-panel]" ? panel : null;
  const frame = { dataset: {} };
  sheet.root.closest = selector => (selector === ".application" ? frame : null);
  const toggle = button("technical-toggle");
  await sheet.click(toggle);
  assert.equal(panel.hidden, false);
  assert.equal(sheet.root.dataset.technicalOpen, "true");
  assert.equal(frame.dataset.technicalOpen, "true", "the window remembers it across redraws");
  assert.equal(toggle.attributes["aria-expanded"], "true");
  assert.equal(toggle.classList.active, true);
  await sheet.click(toggle);
  assert.equal(panel.hidden, true);
  assert.equal(sheet.root.dataset.technicalOpen, "false");
  assert.equal(frame.dataset.technicalOpen, "false");
  assert.equal(toggle.attributes["aria-expanded"], "false");

  await asPlayer(async () => {
    await sheet.click(toggle);
  });
  assert.equal(panel.hidden, true);
  assert.equal(notifications.length, 1);
});

test("while the sheet is busy only the move effect, evolution and held item buttons wait", async t => {
  quiet(t);
  const sheet = makeSheet();
  sheet.setBusy(true);
  for (const action of [
    "move-effect-edit",
    "move-effect-toggle",
    "move-effect-remove",
    "evolution-on-demand",
    "held-item-use",
  ]) {
    await sheet.click(button(action, { effectId: "missing", itemId: "missing" }));
  }
  assert.deepEqual(notifications, [], "the busy guard returns before doing anything");
  assert.deepEqual(sheet.refreshes, []);
  assert.equal(sheet.isBusy(), true);

  await sheet.click(button("hp-adjust", { hpDelta: "-2" }));
  assert.equal(
    sheet.pokemon.system.attributes.hp.value,
    8,
    "HP buttons do not check the busy state",
  );
});

test("a failing action reports once, frees the sheet and does not refresh", async t => {
  quiet(t);
  const sheet = makeSheet();
  await sheet.click(button("move-use", { moveId: "missing", activityId: "missing" }));
  await sheet.click(button("move-effect-toggle", { effectId: "missing" }));
  assert.deepEqual(notifications[0], [
    "error",
    "El Move seleccionado no está disponible para este Pokémon.",
  ]);
  assert.equal(notifications.length, 2);
  assert.ok(notifications.every(([level]) => level === "error"));
  assert.equal(sheet.isBusy(), false);
  assert.deepEqual(sheet.refreshes, []);
});

test("a held item button that is disabled does nothing", async t => {
  quiet(t);
  const sheet = makeSheet();
  const held = button("held-item-use", { itemId: "missing" });
  held.disabled = true;
  await sheet.click(held);
  assert.deepEqual(notifications, []);
  assert.deepEqual(sheet.refreshes, []);
});

test("choosing the empty status option applies nothing", async t => {
  quiet(t);
  const sheet = makeSheet();
  const select = field("select", "status-add", { value: "" });
  await sheet.change(select);
  assert.deepEqual(notifications, []);
  assert.deepEqual(sheet.refreshes, []);
  assert.equal(select.disabled, false);
});

test("a nickname that cannot be saved goes back to the stored name", async t => {
  quiet(t);
  const sheet = makeSheet();
  const input = field("input", "nickname", {
    value: "Sparky",
    dataset: { nicknameCurrent: "Pika" },
  });
  await sheet.change(input);
  assert.equal(input.value, "Pika");
  assert.equal(input.disabled, false);
  assert.equal(notifications.length, 1);
  assert.deepEqual(sheet.pokemon.updates, []);
});

test("Enter confirms an editable field and Escape restores its stored value", t => {
  quiet(t);
  const sheet = makeSheet();
  const stored = {
    nickname: "nicknameCurrent",
    experience: "experienceCurrent",
    hp: "hpCurrent",
    "ability-score": "abilityScoreCurrent",
    "move-pp": "movePpCurrent",
  };
  for (const [name, key] of Object.entries(stored)) {
    const input = field("input", name, { value: "typed", dataset: { [key]: "stored" } });
    const enter = sheet.keydown(input, "Enter");
    assert.equal(enter.prevented, true, name);
    assert.equal(input.value, "typed", name);
    assert.equal(input.blurred, 1, name);
    const escape = sheet.keydown(input, "Escape");
    assert.equal(escape.prevented, true, name);
    assert.equal(input.value, "stored", name);
    assert.equal(input.blurred, 2, name);
    const other = sheet.keydown(input, "a");
    assert.equal(other.prevented, false, name);
    assert.equal(input.blurred, 2, name);
  }
  const select = field("select", "nature", { value: "bold" });
  assert.equal(sheet.keydown(select, "Escape").prevented, false, "selects are not editable fields");
});
