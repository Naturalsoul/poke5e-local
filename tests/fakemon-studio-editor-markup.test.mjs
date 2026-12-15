import assert from "node:assert/strict";
import test from "node:test";

globalThis.foundry = { applications: { ux: { TextEditor: {} } } };

const { renderEditor } = await import("../scripts/fakemon/fakemon-studio-editor-markup.mjs");

const render = (draft, overrides = {}) =>
  renderEditor({
    draft,
    options: {},
    originalId: null,
    validation: null,
    dirty: false,
    activeTab: "general",
    language: "es",
    moves: [],
    abilities: [],
    evolutionMarkup: "<p>evolución</p>",
    busy: false,
    ...overrides,
  });

const visiblePanels = html =>
  [...html.matchAll(/data-studio-tab="(\w+)"\s*(hidden)?\s*>/g)]
    .filter(match => !match[2])
    .map(match => match[1]);

test("Fakemon editor: an empty draft renders every section with its defaults", () => {
  const html = render({});

  for (const role of ["species-name", "gender-ratio", "ac", "hp", "native-region", "enabled"]) {
    assert.match(html, new RegExp(`data-role="${role}"`));
  }

  assert.match(html, /value="1:1"/);
  assert.doesNotMatch(html, /undefined/);
});

test("Fakemon editor: only the sections of the active tab are visible", () => {
  assert.deepEqual(new Set(visiblePanels(render({}, { activeTab: "stats" }))), new Set(["stats"]));
  assert.ok(visiblePanels(render({}, { activeTab: "unknown" })).includes("general"));
});

test("Fakemon editor: Import only shows for a saved species and locks while busy", () => {
  assert.doesNotMatch(render({}), /import-species/);
  assert.match(render({}, { originalId: "x" }), /data-action="import-species"\s*>/);
  assert.match(render({}, { originalId: "x", busy: true }), /"import-species"\s*disabled/);
});
