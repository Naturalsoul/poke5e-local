import assert from "node:assert/strict";
import test from "node:test";

const {
  TRAINER_STEPS,
  WILD_STEPS,
  adaptTrainerMoves,
  climbToNextTier,
  describeClimbChanges,
  nextStep,
  previewSteps,
} = await import("../scripts/encounter/encounter-difficulty-steps.mjs");

const base = () => ({
  trainers: [{ id: "t1", archetypeId: "bug-catcher", onField: 1 }],
  rows: [
    { id: "r1", trainerId: "t1", level: 5 },
    { id: "r2", trainerId: "t1", level: 6 },
  ],
  boosts: { statBonus: 0, coverage: false, items: false },
});
const tools = {
  maxAceLevel: 9,
  maxLevel: 8,
  addPokemon: trainer => ({ id: "new", trainerId: trainer.id, level: 5 }),
  addTrainer: () => ({
    trainer: { id: "t2", onField: 1 },
    rows: [{ id: "h1", trainerId: "t2", level: 4 }],
  }),
};
// A stand-in strength: every Pokémon, out at once, extras and levels.
const measure = state => {
  const out = state.trainers.reduce(
    (sum, t) => sum + Math.min(t.onField, state.rows.filter(r => r.trainerId === t.id).length),
    0,
  );
  const ratio =
    (state.rows.reduce((sum, r) => sum + r.level, 0) / 10) *
    (1 + out) *
    (1 + 0.1 * state.boosts.statBonus) *
    (state.boosts.coverage ? 1.1 : 1) *
    (state.boosts.items ? 1.05 : 1);
  return { ratio, tier: { id: "x", label: String(ratio) } };
};

test("each step changes a copy: on the field, extras, team, helper, ace, levels", () => {
  const state = base();
  const steps = Object.fromEntries(
    TRAINER_STEPS.map(step => [step.id, step.apply(structuredClone(state), tools)]),
  );
  assert.equal(steps["on-field"].trainers[0].onField, 2);
  assert.equal(steps["stats-1"].boosts.statBonus, 1);
  assert.equal(steps.coverage.boosts.coverage, true);
  assert.equal(steps.team.rows.length, 3);
  assert.equal(steps.helper.trainers.length, 2);
  assert.equal(steps.ace.rows.find(r => r.id === "r2").level, 7, "the strongest goes up");
  assert.deepEqual(
    steps.levels.rows.map(r => r.level),
    [6, 7],
  );
  assert.deepEqual(state, base(), "the encounter itself is untouched");
});

test("steps that can't apply: all out already, a full team, levels at the cap", () => {
  const state = base();
  state.trainers[0].onField = 2;
  state.rows.forEach(r => {
    r.level = 8;
  });
  const apply = id =>
    TRAINER_STEPS.find(step => step.id === id).apply(structuredClone(state), tools);
  assert.equal(apply("on-field"), null);
  assert.equal(apply("levels"), null);
  state.rows = Array.from({ length: 6 }, (_, i) => ({ id: `r${i}`, trainerId: "t1", level: 5 }));
  assert.equal(apply("team"), null);
});

test("climbing: the gentlest step each time, levels only when nothing else is left", () => {
  let state = base();
  const taken = [];
  for (let i = 0; i < 80; i += 1) {
    const step = nextStep(previewSteps(state, tools, measure), measure(state).ratio);
    if (!step) {
      break;
    }
    taken.push(step.step.id);
    state = step.state;
  }
  assert.ok(
    taken.indexOf("items") < taken.indexOf("on-field"),
    `an item is gentler than a Pokémon more out: ${taken}`,
  );
  const firstLevel = taken.findIndex(id => id === "ace" || id === "levels");
  assert.ok(firstLevel > 0, taken.join(", "));
  assert.ok(
    taken.slice(firstLevel).every(id => id === "levels" || id === "ace"),
    `levels last: ${taken}`,
  );
});

test("climbing to the next tier: several gentle steps at once, up to where the tier changes", () => {
  const tiered = state => {
    const { ratio } = measure(state);
    return { ratio, tier: { id: ratio >= 4 ? "medium" : "easy" } };
  };
  const climb = climbToNextTier(base(), tools, tiered);
  assert.equal(climb.tier.id, "medium");
  assert.ok(climb.steps.length > 1, climb.steps.map(step => step.id).join(", "));
  assert.ok(tiered(climb.state).ratio >= 4);
});

test("+1 to the team goes to the shortest team, so repeated it spreads among the trainers", () => {
  const state = base();
  state.trainers.push({ id: "t2", onField: 1 });
  state.rows.push({ id: "h1", trainerId: "t2", level: 4 });
  const team = TRAINER_STEPS.find(step => step.id === "team");
  const once = team.apply(structuredClone(state), tools);
  assert.equal(once.rows.at(-1).trainerId, "t2", "the helper has 1, the leader 2");
  const twice = team.apply(once, tools);
  assert.equal(twice.rows.at(-1).trainerId, "t1", "tied at 2: the leader first");
});

test("the ace +1 goes to the trainer with the lowest ace, so repeated it rotates", () => {
  const state = base();
  state.trainers.push({ id: "t2", onField: 1 });
  state.rows.push({ id: "h1", trainerId: "t2", level: 4 });
  const ace = TRAINER_STEPS.find(step => step.id === "ace");
  const once = ace.apply(structuredClone(state), tools);
  assert.equal(
    once.rows.find(r => r.id === "h1").level,
    5,
    "the helper's ace (4) before the leader's (6)",
  );
  assert.equal(once.rows.find(r => r.id === "r2").level, 6);
});

test("the Moves steps choose them now, TMs only after, and new Pokémon get theirs too", () => {
  const picked = [];
  const moveTools = {
    ...tools,
    pickMoves: (row, boosts) => {
      picked.push(boosts);
      return [boosts.tmMoves ? "tm" : "best"];
    },
  };
  const moves = TRAINER_STEPS.find(step => step.id === "moves").apply(
    structuredClone(base()),
    moveTools,
  );
  assert.ok(moves.boosts.bestMoves && moves.rows.every(row => row.moveIds[0] === "best"));
  const tm = TRAINER_STEPS.find(step => step.id === "tm-moves").apply(
    structuredClone(moves),
    moveTools,
  );
  assert.ok(tm.boosts.tmMoves && tm.rows.every(row => row.moveIds[0] === "tm"));
  const team = TRAINER_STEPS.find(step => step.id === "team").apply(
    structuredClone(moves),
    moveTools,
  );
  assert.equal(team.rows.at(-1).moveIds[0], "best", "the new Pokémon too");
});

test("adapt a trainer's Moves: kept rows stay and are teammates, the rest pick around them, ace first", () => {
  const calls = [];
  const picker = {
    pickMoves: (row, boosts, teammates) => {
      calls.push([row.id, teammates.map(each => each.id)]);
      return [`m-${row.id}`];
    },
  };
  const state = {
    rows: [
      { id: "a", trainerId: "t1", level: 5, moveIds: ["old-a"], locked: true },
      { id: "b", trainerId: "t1", level: 9, moveIds: ["old-b"] },
      { id: "c", trainerId: "t1", level: 7, moveIds: [] },
      { id: "d", trainerId: "t2", level: 9, moveIds: ["old-d"] },
    ],
  };
  const next = adaptTrainerMoves(
    state,
    "t1",
    { bestMoves: true },
    picker,
    row => row.locked === true,
  );
  assert.deepEqual(
    next.rows.map(row => row.moveIds[0]),
    ["old-a", "m-b", "m-c", "old-d"],
  );
  assert.deepEqual(calls, [
    ["b", ["a"]],
    ["c", ["a", "b"]],
  ]);
});

test("ace berry: the marked or highest-level Pokémon of each trainer, unless it has an item", async () => {
  const { withAceBerry } = await import("../scripts/encounter/encounter-difficulty-steps.mjs");
  const rows = [
    { id: "a", trainerId: "t1", level: 7 },
    { id: "b", trainerId: "t1", level: 9 },
    { id: "c", trainerId: "t2", level: 4 },
    { id: "d", trainerId: "t2", level: 5, ace: true },
    { id: "e", trainerId: "t3", level: 8, itemId: "charcoal", itemResolved: true },
    { id: "f", level: 10 },
  ];
  const items = Object.fromEntries(withAceBerry(rows).map(row => [row.id, row.itemId ?? null]));
  assert.deepEqual(items, {
    a: null,
    b: "sitrus-berry",
    c: null,
    d: "oran-berry",
    e: "charcoal",
    f: null,
  });
});

test("wild steps add one more of the weakest Pokémon, or a level to all", () => {
  const wild = {
    trainers: [],
    rows: [
      { id: "a", level: 7, quantity: 1 },
      { id: "b", level: 4, quantity: 2 },
    ],
    boosts: {},
  };
  const ratio = state => state.rows.reduce((sum, r) => sum + r.level * r.quantity, 0);
  const wildMeasure = state => ({
    ratio: ratio(state),
    tier: { id: ratio(state) >= 25 ? "hard" : "easy", label: "x" },
  });
  const [more, levels] = previewSteps(wild, tools, wildMeasure, WILD_STEPS);
  assert.equal(more.state.rows.find(r => r.id === "b").quantity, 3);
  assert.deepEqual(
    levels.state.rows.map(r => r.level),
    [8, 5],
  );
  assert.equal(wild.rows[1].quantity, 2, "previews work on a copy");
  const climb = climbToNextTier(wild, tools, wildMeasure, { steps: WILD_STEPS });
  assert.equal(climb.tier.id, "hard");
  assert.ok(climb.steps.every(step => WILD_STEPS.includes(step)));
});

test("at the top tier there is nothing to climb to", () => {
  const top = state => ({
    ratio: state.rows.reduce((sum, r) => sum + r.level, 0),
    tier: { id: "extreme", label: "Extrema" },
  });
  assert.equal(climbToNextTier(base(), tools, top), null);
});

test("a climb lists only the rows it changed or added", () => {
  const before = [
    { id: "r1", pokemonId: "1", level: 5, quantity: 1 },
    { id: "r2", pokemonId: "2", level: 6, quantity: 2 },
  ];
  const after = [
    { id: "r1", pokemonId: "1", level: 5, quantity: 1 },
    { id: "r2", pokemonId: "2", level: 7, quantity: 3 },
    { id: "r3", pokemonId: "3", level: 6, quantity: 1 },
  ];
  assert.deepEqual(describeClimbChanges(before, after), [
    {
      pokemonId: "2",
      added: false,
      from: { level: 6, quantity: 2 },
      to: { level: 7, quantity: 3 },
    },
    { pokemonId: "3", added: true, from: null, to: { level: 6, quantity: 1 } },
  ]);
});
