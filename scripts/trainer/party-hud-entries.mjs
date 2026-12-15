/**
 * What the party HUD shows and offers, kept free of Foundry so it can be tested.
 */

/** "fainted" at 0 PS, otherwise the PC's tones: "low" up to a fifth, "mid" up to half, "high" above. */
export function hpTone(value, max) {
  if (!(max > 0)) {
    return "high";
  }
  if (value <= 0) {
    return "fainted";
  }
  const ratio = value / max;
  if (ratio <= 0.2) {
    return "low";
  }
  return ratio <= 0.5 ? "mid" : "high";
}

/** Bar width in percent, whole and between 0 and 100. */
export function barPercent(value, max) {
  if (!(max > 0)) {
    return 0;
  }
  return Math.round(Math.min(100, Math.max(0, (value / max) * 100)));
}

/**
 * The right-click menu of one party member. `active` holds the deployed UUIDs in field order, `party` the whole party,
 * `fainted(uuid)` says who cannot enter the field. A deployed Pokémon can be recalled or switched for any able one in
 * reserve; one in reserve can be deployed while a field slot is free, or switched in for each deployed one.
 */
export function partyHudActions({ uuid, active, party, maxActive, fainted }) {
  if (active.includes(uuid)) {
    const bench = party.filter(each => !active.includes(each) && !fainted(each));
    return [
      { action: "recall" },
      ...bench.map(incoming => ({ action: "switch", outgoing: uuid, incoming })),
    ];
  }
  if (!party.includes(uuid) || fainted(uuid)) {
    return [];
  }
  const deploy = active.length < maxActive ? [{ action: "deploy" }] : [];
  return [...deploy, ...active.map(outgoing => ({ action: "switch", outgoing, incoming: uuid }))];
}
