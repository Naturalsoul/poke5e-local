export function clampInteger(value, min, max, fallback) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) {
    return fallback;
  }
  return Math.min(max, Math.max(min, Math.trunc(numeric)));
}

// Fraction of a damage or HP amount; rounds down unless mode is "ceil" or "round".
export function fractionalAmount(amount, fraction, mode) {
  const raw = Math.max(0, Number(amount)) * Math.max(0, Number(fraction));
  if (mode === "ceil") {
    return Math.ceil(raw);
  }
  if (mode === "round") {
    return Math.round(raw);
  }
  return Math.floor(raw);
}

// A typed entry: "25" sets the value, "+5" or "-5" changes it. Null when it is neither.
export function resolveNumberEntry(entry, current, min, max) {
  const match = String(entry ?? "")
    .replace(/\s+/g, "")
    .match(/^([+-]?)(\d+)$/);
  if (!match) {
    return null;
  }
  const amount = Number(match[2]);
  let next = amount;
  if (match[1] === "+") {
    next = current + amount;
  } else if (match[1] === "-") {
    next = current - amount;
  }
  return Math.min(max, Math.max(min, next));
}
