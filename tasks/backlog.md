# Backlog

Work parked for later. `todo.md` is rewritten for each batch, so pending work lives here.

## Pokémon Breeder path and the Breeding supplement (parked 2026-10-19)

All other trainer paths are automated and merged into `master`. This one stayed out by the user's choice.

- Breeding data is still missing: egg groups and gender rates per species.
- After that, automate the Breeder path features. Use the same approach as Commander: a world setting for the
  supplement, then `missingPathRequirement` in `scripts/trainer/trainer-rules.mjs` unblocks the path ("breeding" is blocked
  today).

## Still manual (no system for them yet)

- Feats: Retention, Tireless (cost in Body), Evolution Expert, Epic Boon.
- Bonds: the starter's +2 when choosing Commander, "not lowered by losing a battle", and the Show Me tiers are up to
  the DM. The −1 Bond Level has no defined effect.
