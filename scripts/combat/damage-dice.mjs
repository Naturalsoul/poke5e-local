// Huge Power, Pure Power: the dice of the next damage roll are doubled.
export function doubleDamageDice(roll) {
  for (const term of roll.terms ?? []) {
    if (typeof term.faces !== "number" || typeof term.number !== "number") {
      continue;
    }
    term.options.baseNumber = (term.options.baseNumber ?? term.number) * 2;
    term.number *= 2;
  }
  roll.resetFormula?.();
}
