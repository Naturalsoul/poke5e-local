import { hasPokemonAbility } from "../combat/status-runtime.mjs";

// Shared by berry-ability-engine and pokemon-held-item-actions, which import each other's other parts.
const MODULE_ID = "poke5e-local";
export const EATEN_FLAG = "eatenBerry";
const UNNERVE = ["unnerve", "as-one"];

const tokenSide = actor => actor?.getActiveTokens?.()[0]?.document?.disposition ?? null;

// The opponent in the current combat whose Unnerve stops `pokemon` from eating berries.
export function unnervedBy(pokemon) {
  const side = tokenSide(pokemon);
  return (
    [...(game.combat?.combatants ?? [])]
      .map(combatant => combatant.actor)
      .find(
        actor =>
          actor &&
          actor !== pokemon &&
          UNNERVE.some(abilityId => hasPokemonAbility(actor, abilityId)) &&
          tokenSide(actor) !== side,
      ) ?? null
  );
}

// Harvest and Cud Chew need the berry that was eaten and when.
export async function rememberEatenBerry(pokemon, source) {
  if (
    !source ||
    !["harvest", "cud-chew"].some(abilityId => hasPokemonAbility(pokemon, abilityId))
  ) {
    return;
  }
  await pokemon.setFlag(MODULE_ID, EATEN_FLAG, { source, round: game.combat?.round ?? null });
}
