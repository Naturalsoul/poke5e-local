import { actorFromUuid } from "../core/foundry-runtime.mjs";
import { escapeHtml } from "../core/html.mjs";
import { byLanguage, getLanguage } from "../core/i18n.mjs";
import { lastUsage } from "./move-restriction-moves.mjs";

/**
 * Moves that move stat changes: the Pokémon modifiers (pokemon-modifier effects) with a number in their changes or
 * a roll mode. Their markers come from modifier-effects and are dropped once read.
 * - Psych Up (on use): its user copies the stat changes of the target on its usage card.
 * - Heart Swap (failed save): user and target swap their stat changes.
 * - Topsy-Turvy (failed save): the target's stat changes turn around (+1 becomes -1, advantage disadvantage).
 * - Spectral Thief (on a hit): its user takes the target's positive stat changes.
 * shortcut: a stat change copied or moved keeps its time left but not its concentration; it ends on its own clock.
 */

const MODULE_ID = "poke5e-local";
const MARKERS = new Set(["psych-up", "heart-swap", "topsy-turvy", "spectral-thief"]);

const sourceMove = effect =>
  effect?.getFlag?.(MODULE_ID, "kind") === "pokemon-modifier"
    ? effect.getFlag(MODULE_ID, "sourceMove")
    : null;
const numbers = effect =>
  Array.from(effect.changes ?? [])
    .map(change => Number(change.value))
    .filter(value => Number.isFinite(value) && value !== 0);
const modes = effect => Object.values(effect.getFlag(MODULE_ID, "rollModes") ?? {}).map(Number);

// The actor's stat changes: active Pokémon modifiers with a number or a roll mode, never these markers.
export const statChanges = actor =>
  Array.from(actor?.effects ?? []).filter(
    effect =>
      !effect.disabled &&
      sourceMove(effect) &&
      !MARKERS.has(sourceMove(effect)) &&
      (numbers(effect).length || modes(effect).some(Boolean)),
  );

// Positive: what it adds outweighs what it takes away. Own attack modes count for the bearer, attacks against it not.
export function isPositive(effect) {
  const rolls = effect.getFlag(MODULE_ID, "rollModes") ?? {};
  const total =
    numbers(effect).reduce((sum, value) => sum + value, 0) +
    (Number(rolls.own) || 0) -
    (Number(rolls.against) || 0);
  return total > 0;
}

// The source of a copy on another actor: no id, no concentration link.
function copySource(effect) {
  const source = foundry.utils.deepClone(effect.toObject());
  delete source._id;
  if (source.flags?.dnd5e) {
    delete source.flags.dnd5e.dependentOn;
  }
  return source;
}

const flip = value => {
  const number = Number(value);
  return Number.isFinite(number) && number !== 0 ? String(-number) : value;
};
const flipped = changes =>
  Array.from(changes ?? []).map(change => ({ ...change, value: flip(change.value) }));

// Topsy-Turvy's update for one stat change.
export function turnedAround(effect) {
  const rolls = effect.getFlag(MODULE_ID, "rollModes");
  const base = effect.getFlag(MODULE_ID, "baseChanges");
  return {
    changes: flipped(effect.changes),
    ...(base ? { [`flags.${MODULE_ID}.baseChanges`]: flipped(base) } : {}),
    ...(rolls
      ? {
          [`flags.${MODULE_ID}.rollModes`]: Object.fromEntries(
            Object.entries(rolls).map(([key, value]) => [
              key,
              ["own", "against"].includes(key) ? -value : value,
            ]),
          ),
        }
      : {}),
  };
}

const ids = effects => effects.map(effect => effect.id);

async function copyOnto(actor, effects) {
  if (effects.length) {
    await actor.createEmbeddedDocuments("ActiveEffect", effects.map(copySource));
  }
}

// What each marker does between its user and its target.
export async function moveStatChanges(moveId, user, target) {
  if (moveId === "psych-up") {
    await copyOnto(user, statChanges(target));
  } else if (moveId === "spectral-thief") {
    const stolen = statChanges(target).filter(isPositive);
    await copyOnto(user, stolen);
    await target.deleteEmbeddedDocuments("ActiveEffect", ids(stolen));
  } else if (moveId === "heart-swap") {
    // Removed first: a copy whose stackKey is still on its new bearer is refused (modifier-automation).
    const mine = statChanges(user);
    const theirs = statChanges(target);
    const [mineSource, theirSource] = [mine.map(copySource), theirs.map(copySource)];
    await user.deleteEmbeddedDocuments("ActiveEffect", ids(mine));
    await target.deleteEmbeddedDocuments("ActiveEffect", ids(theirs));
    await user.createEmbeddedDocuments("ActiveEffect", theirSource);
    await target.createEmbeddedDocuments("ActiveEffect", mineSource);
  } else if (moveId === "topsy-turvy") {
    await target.updateEmbeddedDocuments(
      "ActiveEffect",
      statChanges(target).map(effect => ({ _id: effect.id, ...turnedAround(effect) })),
    );
  }
}

// Psych Up's marker is on its user, its target on its usage card; the others are on the target.
function participants(moveId, effect) {
  const parent = effect.parent;
  if (moveId !== "psych-up") {
    return { user: actorFromUuid(effect.getFlag(MODULE_ID, "sourceActorUuid")), target: parent };
  }
  const usage = lastUsage(parent, "psych-up")?.message;
  return { user: parent, target: actorFromUuid(usage?.getFlag?.("dnd5e", "targets")?.[0]?.uuid) };
}

// createActiveEffect (on the client that made it): Psych Up's marker is on its user, the others on the target.
export async function onCreateEffect(effect, _options, userId) {
  const moveId = sourceMove(effect);
  const parent = effect?.parent;
  if (userId !== game.user?.id || !MARKERS.has(moveId) || parent?.documentName !== "Actor") {
    return;
  }
  const { user, target } = participants(moveId, effect);
  await effect.delete();
  if (!user || !target || user === target) {
    return;
  }
  await moveStatChanges(moveId, user, target);
  await ChatMessage.implementation.create({
    speaker: ChatMessage.implementation.getSpeaker({ actor: user }),
    content: `<p>${escapeHtml(effect.name)}: ${byLanguage(getLanguage(), "stat changes of", "cambios de stats de")} ${escapeHtml(target.name)}.</p>`,
  });
}

let registered = false;

export function registerStatChangeMoves() {
  if (registered) {
    return;
  }
  registered = true;
  Hooks.on("createActiveEffect", (effect, options, userId) => {
    void onCreateEffect(effect, options, userId).catch(error =>
      console.error(`[${MODULE_ID}] stat change moves`, error),
    );
  });
}
