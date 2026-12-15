import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

let answers = [];
let opened = [];

const openDialog = async options => {
  opened.push(options.window.title);
  return answers.shift() ?? null;
};

globalThis.foundry = {
  applications: {
    api: { DialogV2: { wait: openDialog, prompt: openDialog } },
    ux: { TextEditor: {} },
  },
};
globalThis.ui = { notifications: { warn() {}, error() {} } };

const { runFakemonDesignWizard } = await import("../scripts/fakemon/fakemon-wizard.mjs");

const concept = types => ({ action: "next", value: { name: "", stage: "final", types } });
const roles = { primaryArchetype: "sweeper", secondaryArchetype: "" };

async function run(script, pokemon = []) {
  answers = script;
  opened = [];
  const result = await runFakemonDesignWizard({
    database: { pokemon, moves: [], abilities: [], evolutions: [] },
  });
  return { result, steps: opened.slice(1).map(title => Number(title.match(/(\d)\/\d/)?.[1])) };
}

test("Fakemon wizard: closing any step cancels the whole design", async () => {
  assert.deepEqual(await run([null]), { result: null, steps: [] });
  assert.deepEqual(await run(["standalone", concept(["fire"]), null]), {
    result: null,
    steps: [1, 2],
  });
});

test("Fakemon wizard: Back returns to the previous step", async () => {
  const { steps } = await run([
    "standalone",
    concept(["fire"]),
    { action: "next", value: roles },
    { action: "back", value: null },
    { action: "back", value: roles },
    concept(["fire"]),
    null,
  ]);

  assert.deepEqual(steps, [1, 2, 3, 2, 1, 2]);
});

test("Fakemon wizard: the concept needs at least one type", async () => {
  const { steps } = await run(["standalone", concept([]), concept(["fire"]), null]);

  assert.deepEqual(steps, [1, 1, 2]);
});

test("Fakemon wizard: an Evolution counts its extra step from the start", async () => {
  await run(["standalone", null]);
  assert.match(opened.at(-1), /1\/6$/);

  const source = {
    sourceSpeciesId: "charmander",
    narrativeOrigin: "natural",
    mutationDegree: "moderate",
  };
  const { items } = JSON.parse(readFileSync("data/normalized/pokemon.json", "utf8"));
  const charmander = items.filter(({ id }) => id === "charmander");
  await run(["evolution", source, null], charmander);
  assert.match(opened.at(-1), /1\/7$/);
});
