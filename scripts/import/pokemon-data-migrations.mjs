import { missingHoverMovementUpdate } from "./pokemon-stats-builder.mjs";
import { revisedSpeciesSize, revisedTokenSize } from "../pokemon/species-size-changes.mjs";
import { MODULE_ID, getDocumentFlag, isPoke5eActor } from "./import-common.mjs";
import { repository } from "./pokemon-repository.mjs";

export async function migratePokemonPrototypeTokens({
  notify = false
} = {}) {
  if (!game.user.isGM) {
    return {
      affected: 0,
      updated: 0,
      failed: 0
    };
  }

  const displayMode =
    CONST.TOKEN_DISPLAY_MODES.ALWAYS;

  const affectedActors =
    game.actors.filter(
      actor => {
        if (
          !isPoke5eActor(
            actor
          )
        ) {
          return false;
        }

        const expectedActorLink =
          Boolean(
            getDocumentFlag(
              actor,
              "trainerOwnerUuid"
            )
          );

        return (
          actor.prototypeToken
            ?.actorLink !==
              expectedActorLink ||
          actor.prototypeToken
            ?.displayName !==
              displayMode ||
          actor.prototypeToken
            ?.displayBars !==
              displayMode ||
          actor.prototypeToken
            ?.bar1
            ?.attribute !==
              "attributes.hp"
        );
      }
    );

  let updated = 0;
  let failed = 0;

  for (
    const actor
    of affectedActors
  ) {
    const expectedActorLink =
      Boolean(
        getDocumentFlag(
          actor,
          "trainerOwnerUuid"
        )
      );

    try {
      await actor.update({
        "prototypeToken.actorLink":
          expectedActorLink,

        "prototypeToken.displayName":
          displayMode,

        "prototypeToken.displayBars":
          displayMode,

        "prototypeToken.bar1.attribute":
          "attributes.hp"
      });

      updated += 1;
    } catch (error) {
      failed += 1;

      console.error(
        `[${MODULE_ID}] No se pudo actualizar el Prototype Token de ${actor.name}.`,
        error
      );
    }
  }

  if (
    notify &&
    affectedActors.length
  ) {
    const message =
      `Poke5e: ${updated} Prototype Token(s) actualizado(s)` +
      (
        failed
          ? ` · ${failed} error(es)`
          : ""
      );

    if (failed) {
      ui.notifications.warn(
        message
      );
    } else {
      ui.notifications.info(
        message
      );
    }
  }

  return {
    affected:
      affectedActors.length,

    updated,

    failed
  };
}

function missingHoverUpdate(actor) {
  const species = repository.getPokemon(String(getDocumentFlag(actor, "sourceId") ?? ""));
  return species ? missingHoverMovementUpdate(actor.system?.attributes?.movement, species.combat?.speed) : null;
}

export async function migratePokemonHoverMovement({ notify = false } = {}) {
  if (!game.user.isGM) {return { affected: 0 };}
  await repository.load();
  let affected = 0;
  const repair = async actor => {
    const update = getDocumentFlag(actor, "kind") === "pokemon" ? missingHoverUpdate(actor) : null;
    if (!update) {return;}
    await actor.update(update);
    affected += 1;
  };
  for (const actor of game.actors ?? []) {await repair(actor);}
  // Unlinked tokens follow their base actor, so this only catches deltas that override the movement.
  for (const scene of game.scenes ?? []) {
    for (const token of scene.tokens ?? []) {
      if (!token.actorLink && token.actor) {await repair(token.actor);}
    }
  }
  if (notify && affected) {
    ui.notifications.info(`Poke5e: velocidad de levitación reparada en ${affected} Pokémon.`);
  }
  return { affected };
}

function pokemonSourceId(actor) {
  return getDocumentFlag(actor, "kind") === "pokemon" ? String(getDocumentFlag(actor, "sourceId") ?? "") : "";
}

export const SPECIES_SIZES_SETTING = "speciesSizesRevision";

const SPECIES_SIZES_REVISION = "0.157.0";

async function resizeSpeciesActors(attempt) {
  let count = 0;
  for (const actor of game.actors ?? []) {
    const size = revisedSpeciesSize(pokemonSourceId(actor), actor.system?.traits?.size);
    // dnd5e resizes the prototype token along with the size.
    if (size && await attempt(() => actor.update({ "system.traits.size": size }), actor.name)) {count += 1;}
  }
  return count;
}

// Placed tokens keep their own width and height. A token whose delta overrides the size was set by hand.
async function resizeSpeciesTokens(attempt) {
  let count = 0;
  for (const scene of game.scenes ?? []) {
    for (const token of scene.tokens ?? []) {
      const actor = token.actor;
      const squares = actor && revisedTokenSize(pokemonSourceId(actor), actor.system?.traits?.size, token.width, token.height);
      if (squares && await attempt(() => token.update({ width: squares, height: squares }), token.name)) {count += 1;}
    }
  }
  return count;
}

// Runs once per world, so a GM who later sets a revised species back to its old size keeps it.
export async function migratePokemonSpeciesSizes({ notify = false } = {}) {
  if (!game.user.isGM || game.settings.get(MODULE_ID, SPECIES_SIZES_SETTING) === SPECIES_SIZES_REVISION) {
    return { actors: 0, tokens: 0, failed: 0 };
  }
  let failed = 0;
  const attempt = async (update, label) => {
    try {
      await update();
      return true;
    } catch (error) {
      failed += 1;
      console.error(`[${MODULE_ID}] No se pudo actualizar el tamaño de ${label}.`, error);
      return false;
    }
  };
  const actors = await resizeSpeciesActors(attempt);
  const tokens = await resizeSpeciesTokens(attempt);
  if (!failed) {await game.settings.set(MODULE_ID, SPECIES_SIZES_SETTING, SPECIES_SIZES_REVISION);}
  const message = `Poke5e: tamaño de especie actualizado en ${actors} Pokémon y ${tokens} tokens.`;
  if (notify && failed) {ui.notifications.warn(`${message} ${failed} no se pudieron actualizar; se reintentará al recargar.`);}
  else if (notify && (actors || tokens)) {ui.notifications.info(message);}
  return { actors, tokens, failed };
}
