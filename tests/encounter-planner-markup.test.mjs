import assert from "node:assert/strict";
import test from "node:test";
import { getDefaultEncounterItemPolicy } from "../scripts/encounter-item-policy.mjs";
import { listTrainerArchetypeGroups, getTrainerArchetype } from "../scripts/encounter-trainer-archetypes.mjs";
import { calculateEncounterTotals, getDefaultMixedTrainerArchetypeIds } from "../scripts/encounter-planner-data.mjs";
import { plannerBoosts } from "../scripts/encounter-planner-generation.mjs";
import { describeParty, renderPlannerContent } from "../scripts/encounter-planner-markup.mjs";

globalThis.game = { settings: { get: () => "es" }, user: { isGM: true } };

function freshState(type) {
  return {
    activeTab: "composition", compositionView: "compact", collapsedTrainerIds: new Set(), type,
    location: "Ruta 1", name: "Hierba alta", encounterKey: null, selectedEncounterKey: "", selectedEncounterLocation: "",
    search: "", rows: [], trainers: [], selectedTrainerId: "", randomRegion: "", randomBiome: "",
    randomMinLevel: 1, randomMaxLevel: 5, randomSize: "normal", randomMinSr: "", randomMaxSr: "",
    trainerRandomRegion: "", trainerRandomCount: "auto", trainerRandomOnField: "auto", trainerRandomPokemonCount: "auto",
    trainerRandomRank: "route", trainerRandomArchetype: "generic", trainerRandomMixedArchetypes: getDefaultMixedTrainerArchetypeIds(),
    rerollMoves: false, rerollAbilities: false, rerollItems: false,
    itemPolicies: { wild: getDefaultEncounterItemPolicy("wild"), trainer: getDefaultEncounterItemPolicy("trainer") },
    allowHiddenAbilities: true, hiddenAbilityChancePercent: 5, busy: false
  };
}

function emptyContext(state) {
  return {
    language: "es", existingEncounters: [], savedEncounterLocations: [], savedEncountersForLocation: [], searchResults: [],
    rows: [], totals: calculateEncounterTotals([], state.type), randomRegions: [], wildRandomRegions: [], randomBiomes: [],
    randomSrValues: [], randomCandidateCount: 0, randomLockedCount: 0, trainerRandomCandidateCount: 0,
    trainerArchetypeGroups: listTrainerArchetypeGroups(), selectedTrainerArchetype: getTrainerArchetype("generic"),
    trainerRandomMixedArchetypes: [...state.trainerRandomMixedArchetypes]
  };
}

for (const type of ["wild", "trainer"]) {
  test(`the planner body renders an empty ${type} encounter`, () => {
    const state = freshState(type);
    const html = renderPlannerContent(state, emptyContext(state), {
      itemPolicy: state.itemPolicies[type],
      party: { size: 4, level: 5, team: 4, pokemon: [], strongest: null, participants: 4 },
      boosts: plannerBoosts(state),
      routeSummary: "<p data-test=\"route\"></p>",
      stepPanel: type === "trainer" ? "<p data-test=\"steps\"></p>" : "",
      difficulty: { tier: "easy", title: "t", label: "Fácil" },
      progress: { title: "p", label: "Nivel 5" }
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
      boosts: plannerBoosts(state), routeSummary: "", stepPanel: "",
      difficulty: { tier: "easy", title: "t", label: "Fácil" }, progress: { title: "p", label: "Nivel 5" }
    });
    for (const name of [
      'data-role="editing-label"', 'data-role="encounter-name"', 'data-role="encounter-location"', 'data-role="encounter-type"',
      'data-role="difficulty-status"', 'data-role="progress-status"', 'data-role="composition-summary"', 'data-role="route-summary"',
      'data-total="tokens"', 'data-total="defeated"', 'data-total="captured"', 'data-total="earned"',
      'data-action="generate"', 'data-action="publish-reward"', 'data-action="toggle-optional"', 'data-action="new-encounter"'
    ]) {
      assert.equal(html.split(name).length - 1, 1, `${type}: ${name}`);
    }
    assert.match(html, /class="poke5e-encounter-planner__sidebar"/);
    assert.match(html, /class="poke5e-encounter-planner__workspace"/);
  }
});

test("the Grupo card counts Pokémon per player in a trainer battle and participants in a wild one", () => {
  const party = { size: 4, level: 11, team: 5, participants: 4 };
  assert.deepEqual(describeParty(party, "trainer"), { summary: "4 × Nv 11", caption: "5 Pokémon por jugador" });
  assert.equal(describeParty(party, "wild").caption, "4 Pokémon participan");
  assert.equal(describeParty(null, "wild").summary, "—");
});
