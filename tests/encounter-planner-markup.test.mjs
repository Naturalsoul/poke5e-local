import assert from "node:assert/strict";
import test from "node:test";
import { getDefaultEncounterItemPolicy } from "../scripts/encounter/encounter-item-policy.mjs";
import {
  listTrainerArchetypeGroups,
  getTrainerArchetype,
} from "../scripts/encounter/encounter-trainer-archetypes.mjs";
import {
  calculateEncounterTotals,
  getDefaultMixedTrainerArchetypeIds,
} from "../scripts/encounter/encounter-planner-data.mjs";
import { plannerBoosts } from "../scripts/encounter/encounter-planner-generation.mjs";
import {
  deleteLabel,
  describeParty,
  renderEncounterComposition,
  renderPlannerContent,
  renderStepPanel,
} from "../scripts/encounter/encounter-planner-markup.mjs";

globalThis.game = { settings: { get: () => "es" }, user: { isGM: true } };

function freshState(type) {
  return {
    activeTab: "composition",
    compositionView: "compact",
    collapsedTrainerIds: new Set(),
    type,
    location: "Ruta 1",
    name: "Hierba alta",
    encounterKey: null,
    selectedEncounterKey: "",
    selectedEncounterLocation: "",
    search: "",
    rows: [],
    trainers: [],
    selectedTrainerId: "",
    randomRegion: "",
    randomBiome: "",
    randomMinLevel: 1,
    randomMaxLevel: 5,
    randomSize: "normal",
    randomMinSr: "",
    randomMaxSr: "",
    trainerRandomRegion: "",
    trainerRandomCount: "auto",
    trainerRandomOnField: "auto",
    trainerRandomPokemonCount: "auto",
    trainerRandomRank: "route",
    trainerRandomArchetype: "generic",
    trainerRandomMixedArchetypes: getDefaultMixedTrainerArchetypeIds(),
    rerollMoves: false,
    rerollAbilities: false,
    rerollItems: false,
    itemPolicies: {
      wild: getDefaultEncounterItemPolicy("wild"),
      trainer: getDefaultEncounterItemPolicy("trainer"),
    },
    allowHiddenAbilities: true,
    hiddenAbilityChancePercent: 5,
    busy: false,
  };
}

function emptyContext(state) {
  return {
    language: "es",
    existingEncounters: [],
    savedEncounterLocations: [],
    savedEncountersForLocation: [],
    searchResults: [],
    rows: [],
    totals: calculateEncounterTotals([], state.type),
    randomRegions: [],
    wildRandomRegions: [],
    randomBiomes: [],
    randomSrValues: [],
    randomCandidateCount: 0,
    randomLockedCount: 0,
    trainerRandomCandidateCount: 0,
    trainerArchetypeGroups: listTrainerArchetypeGroups(),
    selectedTrainerArchetype: getTrainerArchetype("generic"),
    trainerRandomMixedArchetypes: [...state.trainerRandomMixedArchetypes],
  };
}

for (const type of ["wild", "trainer"]) {
  test(`the planner body renders an empty ${type} encounter`, () => {
    const state = freshState(type);
    const html = renderPlannerContent(state, emptyContext(state), {
      itemPolicy: state.itemPolicies[type],
      party: { size: 4, level: 5, team: 4, pokemon: [], strongest: null, participants: 4 },
      boosts: plannerBoosts(state),
      routeSummary: '<p data-test="route"></p>',
      stepPanel: type === "trainer" ? '<p data-test="steps"></p>' : "",
      difficulty: { tier: "easy", title: "t", label: "Fácil" },
      progress: { title: "p", label: "Nivel 5" },
    });
    assert.match(html, new RegExp(`data-encounter-type="${type}"`));
    assert.match(html, /data-test="route"/);
    assert.equal(/data-test="steps"/.test(html), type === "trainer");
    assert.match(html, /data-tier="easy"/);
    assert.match(html, /Hierba alta/);
    assert.doesNotMatch(html, /undefined|\[object Object\]/);
  });
}

// The window refreshes these by name with querySelector: each must render exactly once, or a refresh misses its copy.
test("the console layout renders every refreshed name exactly once", () => {
  for (const type of ["wild", "trainer"]) {
    const state = { ...freshState(type), stepHistory: [{}] };
    const html = renderPlannerContent(state, emptyContext(state), {
      itemPolicy: state.itemPolicies[type],
      party: { size: 4, level: 5, team: 4, pokemon: [], strongest: null, participants: 4 },
      boosts: plannerBoosts(state),
      routeSummary: "",
      stepPanel: "",
      difficulty: { tier: "easy", title: "t", label: "Fácil" },
      progress: { title: "p", label: "Nivel 5" },
    });
    for (const name of [
      'data-role="editing-label"',
      'data-role="encounter-name"',
      'data-role="encounter-location"',
      'data-role="encounter-type"',
      'data-role="difficulty-status"',
      'data-role="progress-status"',
      'data-role="composition-summary"',
      'data-role="route-summary"',
      'data-total="tokens"',
      'data-total="defeated"',
      'data-total="captured"',
      'data-total="earned"',
      'data-action="generate"',
      'data-action="publish-reward"',
      'data-action="toggle-optional"',
      'data-action="new-encounter"',
    ]) {
      assert.equal(html.split(name).length - 1, 1, `${type}: ${name}`);
    }
    assert.match(html, /class="poke5e-encounter-planner__sidebar"/);
    assert.match(html, /class="poke5e-encounter-planner__workspace"/);
  }
});

test("the Grupo card counts Pokémon per player in a trainer battle and participants in a wild one", () => {
  const party = { size: 4, level: 11, team: 5, participants: 4 };
  assert.deepEqual(describeParty(party, "trainer"), {
    summary: "4 × Nv 11",
    caption: "5 Pokémon por jugador",
  });
  assert.equal(describeParty(party, "wild").caption, "4 Pokémon participan");
  assert.equal(describeParty(null, "wild").summary, "—");
});

test("the difficulty steps are chips: the climb first, then only the steps that apply", () => {
  assert.equal(renderStepPanel({ current: null }), "");
  const hard = { id: "hard", label: "Difícil" };
  const html = renderStepPanel({
    current: { tier: { id: "medium", label: "Media" }, ratio: 1 },
    climb: { tier: hard, steps: [{ label: "Características +1" }] },
    previews: [
      {
        step: { id: "stats-1", label: "Características +1", hint: "h" },
        state: {},
        tier: hard,
        ratio: 1.12,
      },
      { step: { id: "ace", label: "As +1 nivel", hint: "h" }, state: null },
    ],
  });
  assert.ok(html.indexOf('data-step="next"') < html.indexOf('data-step="stats-1"'));
  assert.match(html, /\+12 %/);
  assert.doesNotMatch(html, /As \+1 nivel/);
});

test("Compacta names the columns once per list; Detallada keeps its labels", () => {
  const rows = [
    {
      id: "r1",
      localizedName: "Onix",
      level: 10,
      quantity: 1,
      locked: false,
      moveNames: [],
      captured: 0,
      defeated: 0,
      earnedXp: 0,
      xp: { defeated: 10, captured: 0 },
      pokemon: { id: "onix", sr: 3, types: ["rock"] },
    },
  ];
  const compact = renderEncounterComposition({
    rows,
    encounterType: "wild",
    compositionView: "compact",
  });
  assert.equal(compact.split("__table-head").length - 1, 1);
  const detailed = renderEncounterComposition({
    rows,
    encounterType: "wild",
    compositionView: "detailed",
  });
  assert.doesNotMatch(detailed, /__table-head/);
});

test("the last draw or step marks new and changed rows, trainers and boosts, not the GM's own marks", async () => {
  const { diffEncounterChanges } = await import("../scripts/encounter/encounter-planner-data.mjs");
  const before = {
    rows: [
      { id: "a", level: 9, locked: false },
      { id: "b", level: 9, defeated: 0 },
    ],
    trainers: [{ id: "t", onField: 1 }],
    boosts: { statBonus: 0, items: false },
  };
  const after = {
    rows: [
      { id: "a", level: 10, locked: false },
      { id: "b", level: 9, defeated: 1 },
      { id: "c", level: 9 },
    ],
    trainers: [{ id: "t", onField: 2 }],
    boosts: { statBonus: 1, items: false },
  };
  assert.deepEqual(diffEncounterChanges(before, after), {
    rows: { a: "changed", c: "new" },
    trainers: { t: "changed" },
    boosts: ["statBonus"],
  });
});

test("the inspector is read-only and only shows in Compacta on the Composición tab", async () => {
  const { renderRowInspector } = await import("../scripts/encounter/encounter-planner-markup.mjs");
  const row = {
    id: "r1",
    localizedName: "Gyarados",
    level: 10,
    moveNames: [],
    pokemon: {
      id: "gyarados",
      sr: 10,
      types: ["water"],
      dexNumber: 130,
      combat: { ac: 16, hp: 80, attributes: { str: 18 }, speed: [{ type: "swimming", value: 40 }] },
      media: { portrait: "assets/pokemon/gyarados/main.png" },
    },
  };
  const html = renderRowInspector(row);
  assert.match(html, /Nº 130/);
  assert.match(html, /nadar 40/);
  assert.doesNotMatch(html, /data-role=|data-row-id=/);
  assert.equal(renderRowInspector(null), "");
});

test("the card shows the three gentlest steps and folds the rest under Más pasos", () => {
  const hard = { id: "hard", label: "Difícil" };
  const previews = [1.5, 1.1, 1.3, 1.05, 1.2].map((ratio, index) => ({
    step: { id: `s${index}`, label: `Paso ${index}`, hint: "h" },
    state: {},
    tier: hard,
    ratio,
  }));
  const html = renderStepPanel({
    current: { tier: { id: "medium", label: "Media" }, ratio: 1 },
    previews,
  });
  const [visible, folded] = html.split("Más pasos (2)");
  assert.ok(folded, "the two biggest steps are folded");
  assert.deepEqual(
    [...visible.matchAll(/data-step="(s\d)"/g)].map(match => match[1]),
    ["s3", "s1", "s4"],
  );
  assert.deepEqual(
    [...folded.matchAll(/data-step="(s\d)"/g)].map(match => match[1]),
    ["s2", "s0"],
  );
  assert.match(
    renderStepPanel({
      current: { tier: { id: "medium", label: "Media" }, ratio: 1 },
      previews,
      expanded: true,
    }),
    /<details[^>]*open/,
  );
});

test("Eliminar names the encounter picked in the list", () => {
  const saved = [{ key: "ruta-3::a", name: "Emboscada" }];
  assert.equal(deleteLabel(saved, "ruta-3::a"), "Eliminar «Emboscada»");
  assert.equal(deleteLabel(saved, ""), "Eliminar");
});
