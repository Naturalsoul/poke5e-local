import assert from "node:assert/strict";
import test from "node:test";
import { installFoundryUtils } from "./helpers/foundry-mocks.mjs";

installFoundryUtils();
globalThis.game = { actors: [], user: { isGM: true }, settings: { get: () => "en" } };
globalThis.CONFIG = {};

const { LABELS } = await import("../scripts/pokemon/pokemon-sheet-data.mjs");
const { abilityPanelMarkup, battlePanelMarkup } =
  await import("../scripts/pokemon/pokemon-sheet-summary-markup.mjs");

const labels = LABELS.en;

function pokemon({ flags = {}, size = "med", items = [] } = {}) {
  return {
    id: "p1",
    uuid: "Actor.p1",
    name: "Eevee",
    flags: { "poke5e-local": flags },
    getFlag: (scope, key) => flags[key],
    system: { attributes: { ac: { flat: 13 } }, traits: { size } },
    items,
  };
}

const compact = html => html.replace(/\s+/g, " ").replace(/> | </g, match => match.trim());

test("battle panel: AC, proficiency bonus, size and a missing trainer", () => {
  const html = compact(
    battlePanelMarkup(pokemon({ flags: { proficiency: 3 } }), null, labels, "en"),
  );
  assert.match(html, /<span>AC<\/span><strong>13<\/strong>/);
  assert.match(html, /<span>PB<\/span><strong>\+3<\/strong>/);
  assert.ok(html.includes(labels.noTrainer));

  const unknown = compact(
    battlePanelMarkup(pokemon({ size: "" }), { name: "<Ash>" }, labels, "en"),
  );
  assert.match(unknown, /<strong>—<\/strong>/);
  assert.ok(unknown.includes("&lt;Ash&gt;"));
});

test("ability panel: a Pokémon without an Ability says so", () => {
  const html = abilityPanelMarkup(pokemon(), labels);
  assert.ok(html.includes(labels.noAbility));
  assert.ok(!html.includes("item-delete"));
});
