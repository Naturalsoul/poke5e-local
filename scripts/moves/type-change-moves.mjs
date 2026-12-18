import { originatingMoveItem } from "../combat/damage-engine.mjs";
import { typeChanges } from "../combat/modifier-effects.mjs";
import { pokemonTypes } from "../combat/status-runtime.mjs";
import { escapeHtml } from "../core/html.mjs";
import { byLanguage, getLanguage } from "../core/i18n.mjs";
import { POKEMON_TYPE_IDS, calculatePokemonDefenses, pokemonTypeLabel } from "../pokemon/types.mjs";
import { lastUsage } from "./move-restriction-moves.mjs";

/**
 * Temporary type changes. The marker's changes override the types flag and dnd5e's immunities, resistances and
 * vulnerabilities, so the change ends with the effect and nothing has to be restored. Soak, Forest's Curse,
 * Trick-or-Treat and Magic Powder carry a fixed type (modifier-effects); Reflect Type copies its target's types as
 * its marker is made; Conversion and Conversion 2 ask their user for the type once the marker exists.
 * shortcut: Conversion 2 remembers the last Move that hit, not only those since its last turn; the GM checks.
 * shortcut: STAB is baked into the Move items, so a changed type only changes defences; reroll the Moves if needed.
 */

const MODULE_ID = "poke5e-local";
const LAST_HIT = "lastHitType";

const moveIdOf = item =>
  item?.getFlag?.(MODULE_ID, "kind") === "move" ? item.getFlag(MODULE_ID, "sourceId") : null;
const sourceMove = effect =>
  effect?.getFlag?.(MODULE_ID, "kind") === "pokemon-modifier"
    ? effect.getFlag(MODULE_ID, "sourceMove")
    : null;
const valid = type => POKEMON_TYPE_IDS.includes(type);

const labels = types => types.map(type => pokemonTypeLabel(type, getLanguage())).join(" / ");

// preCreateActiveEffect: Reflect Type takes on the types of the target on its usage card.
export function onPreCreateEffect(effect) {
  const actor = effect.parent;
  if (sourceMove(effect) !== "reflect-type" || actor?.documentName !== "Actor") {
    return undefined;
  }
  const uuid = lastUsage(actor, "reflect-type")?.message?.getFlag?.("dnd5e", "targets")?.[0]?.uuid;
  const found = uuid ? fromUuidSync(uuid, { strict: false }) : null;
  const types = pokemonTypes(found?.actor ?? found);
  if (!types.length) {
    ui.notifications.warn(
      byLanguage(
        getLanguage(),
        `${effect.name}: target a Pokémon to copy its type.`,
        `${effect.name}: apunta a un Pokémon para copiar su tipo.`,
      ),
    );
    return false;
  }
  effect.updateSource({ changes: typeChanges(types), name: `${effect.name}: ${labels(types)}` });
  return undefined;
}

// Conversion: the types of the Moves it knows. Conversion 2: the types that resist the last Move that hit it.
export function conversionChoices(actor, moveId) {
  if (moveId === "conversion") {
    const types = Array.from(actor?.items ?? []).map(item => item.getFlag?.(MODULE_ID, "moveType"));
    return [...new Set(types)].filter(valid);
  }
  const hit = actor?.getFlag?.(MODULE_ID, LAST_HIT);
  return valid(hit)
    ? POKEMON_TYPE_IDS.filter(type => calculatePokemonDefenses([type]).multipliers[hit] < 1)
    : [];
}

async function chooseType(effect, choices) {
  const options = choices
    .map(
      type =>
        `<option value="${type}">${escapeHtml(pokemonTypeLabel(type, getLanguage()))}</option>`,
    )
    .join("");
  const label = byLanguage(getLanguage(), "Type", "Tipo");
  const choice = await foundry.applications.api.DialogV2.prompt({
    window: { title: effect.name },
    content: `<label>${label} <select name="type">${options}</select></label>`,
    rejectClose: false,
    ok: { callback: (_event, button) => button.form.elements.type.value },
  });
  return choices.includes(choice) ? choice : null;
}

// createActiveEffect (on the client that made it): Conversion asks for the type; no type, no effect.
export async function onCreateEffect(effect, _options, userId) {
  const moveId = sourceMove(effect);
  if (userId !== game.user?.id || !["conversion", "conversion-2"].includes(moveId)) {
    return;
  }
  const choices = conversionChoices(effect.parent, moveId);
  const type = choices.length ? await chooseType(effect, choices) : null;
  if (!type) {
    if (!choices.length) {
      ui.notifications.warn(
        byLanguage(
          getLanguage(),
          `${effect.name}: no type to take on.`,
          `${effect.name}: no hay un tipo que tomar.`,
        ),
      );
    }
    await effect.delete();
    return;
  }
  await effect.update({ changes: typeChanges([type]), name: `${effect.name}: ${labels([type])}` });
}

// dnd5e.applyDamage (on the client that applied it): a Conversion 2 user remembers the type that hit it.
export async function onApplyDamage(actor, amount, options) {
  const type = originatingMoveItem(options)?.getFlag?.(MODULE_ID, "moveType");
  const knows = Array.from(actor?.items ?? []).some(item => moveIdOf(item) === "conversion-2");
  if (Number(amount) > 0 && valid(type) && knows) {
    await actor.setFlag(MODULE_ID, LAST_HIT, type);
  }
}

let registered = false;

export function registerTypeChangeMoves() {
  if (registered) {
    return;
  }
  registered = true;
  const logged = promise =>
    void promise.catch(error => console.error(`[${MODULE_ID}] type change`, error));
  Hooks.on("preCreateActiveEffect", onPreCreateEffect);
  Hooks.on("createActiveEffect", (effect, options, userId) =>
    logged(onCreateEffect(effect, options, userId)),
  );
  Hooks.on("dnd5e.applyDamage", (actor, amount, options) =>
    logged(onApplyDamage(actor, amount, options)),
  );
}
