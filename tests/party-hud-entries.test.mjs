import assert from "node:assert/strict";
import test from "node:test";
import { barPercent, hpTone, partyHudActions } from "../scripts/trainer/party-hud-entries.mjs";

test("hp tones follow the PC and mark 0 PS as fainted", () => {
  assert.equal(hpTone(25, 25), "high");
  assert.equal(hpTone(12, 25), "mid");
  assert.equal(hpTone(5, 25), "low");
  assert.equal(hpTone(0, 25), "fainted");
  assert.equal(hpTone(3, 0), "high");
});

test("bar percent is whole and clamped", () => {
  assert.equal(barPercent(18, 25), 72);
  assert.equal(barPercent(30, 25), 100);
  assert.equal(barPercent(-2, 25), 0);
  assert.equal(barPercent(5, 0), 0);
});

const party = ["vulpix", "numel", "eevee", "pidgey"];
const fainted = uuid => uuid === "eevee";

test("a deployed Pokémon is recalled or switched for an able one in reserve", () => {
  assert.deepEqual(
    partyHudActions({ uuid: "vulpix", active: ["vulpix"], party, maxActive: 1, fainted }),
    [
      { action: "recall" },
      { action: "switch", outgoing: "vulpix", incoming: "numel" },
      { action: "switch", outgoing: "vulpix", incoming: "pidgey" },
    ],
  );
});

test("one in reserve is deployed while a slot is free, and switched in for each deployed one", () => {
  assert.deepEqual(
    partyHudActions({ uuid: "pidgey", active: ["vulpix"], party, maxActive: 2, fainted }),
    [{ action: "deploy" }, { action: "switch", outgoing: "vulpix", incoming: "pidgey" }],
  );
  assert.deepEqual(
    partyHudActions({ uuid: "pidgey", active: ["vulpix", "numel"], party, maxActive: 2, fainted }),
    [
      { action: "switch", outgoing: "vulpix", incoming: "pidgey" },
      { action: "switch", outgoing: "numel", incoming: "pidgey" },
    ],
  );
});

test("a fainted Pokémon in reserve offers nothing, but a fainted deployed one can still be recalled", () => {
  assert.deepEqual(
    partyHudActions({ uuid: "eevee", active: ["vulpix"], party, maxActive: 2, fainted }),
    [],
  );
  assert.deepEqual(
    partyHudActions({ uuid: "eevee", active: ["eevee"], party, maxActive: 1, fainted }),
    [
      { action: "recall" },
      { action: "switch", outgoing: "eevee", incoming: "vulpix" },
      { action: "switch", outgoing: "eevee", incoming: "numel" },
      { action: "switch", outgoing: "eevee", incoming: "pidgey" },
    ],
  );
});
