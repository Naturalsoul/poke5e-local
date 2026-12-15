import { calculatePokemonDefenses } from "../pokemon/types.mjs";

// Solo contratos explícitos de data/normalized/items.json (Pokémon 5e).
export const HELD_ITEM_DAMAGE_TYPES = Object.freeze({
  "black-belt": "fighting",
  "black-glasses": "dark",
  charcoal: "fire",
  "dragon-fang": "dragon",
  "fairy-feather": "fairy",
  "hard-stone": "rock",
  magnet: "electric",
  "metal-coat": "steel",
  "miracle-seed": "grass",
  "mystic-water": "water",
  "never-melt-ice": "ice",
  "poison-barb": "poison",
  "sharp-beak": "flying",
  "silk-scarf": "normal",
  "silver-powder": "bug",
  "soft-sand": "ground",
  "spell-tag": "ghost",
  "twisted-spoon": "psychic",
  "odd-incense": "psychic",
  "rock-incense": "rock",
  "rose-incense": "grass",
  "sea-incense": "water",
  "wave-incense": "water",
});

export const TYPE_GEMS = Object.freeze(
  Object.fromEntries(
    [
      "normal",
      "fire",
      "water",
      "electric",
      "grass",
      "ice",
      "fighting",
      "poison",
      "ground",
      "flying",
      "psychic",
      "bug",
      "rock",
      "ghost",
      "dragon",
      "dark",
      "steel",
      "fairy",
    ].map(type => [`${type}-gem`, type]),
  ),
);

// Lista de movimientos de puñetazo; Sucker Punch no pertenece a esta categoría.
// https://bulbapedia.bulbagarden.net/wiki/Iron_Fist_(Ability)#Affected_moves
export const PUNCHING_MOVE_IDS = Object.freeze([
  "bullet-punch",
  "comet-punch",
  "dizzy-punch",
  "double-iron-bash",
  "double-shock",
  "drain-punch",
  "dynamic-punch",
  "fire-punch",
  "focus-punch",
  "hammer-arm",
  "headlong-rush",
  "ice-hammer",
  "ice-punch",
  "jet-punch",
  "mach-punch",
  "mega-punch",
  "meteor-mash",
  "plasma-fists",
  "power-up-punch",
  "rage-fist",
  "shadow-punch",
  "sky-uppercut",
  "surging-strikes",
  "thunder-punch",
  "wicked-blow",
]);

const THICK_CLUB_SPECIES = Object.freeze(["cubone", "marowak", "alolan-marowak"]);
const GRISEOUS_ORB_SPECIES = Object.freeze(["giratina-altered-forme", "giratina-origin-forme"]);

// moveModifier: MOVE del movimiento, o null si su daño no lo usa; stab: bono STAB si es elegible.
export function heldItemDamageBonus(
  sourceId,
  { type, scope, proficiency, moveId, moveModifier = 0, stab = 0, speciesId, metronome = 0 },
) {
  const bonus = Math.max(0, Number(proficiency) || 0);
  if (sourceId === "metronome") {
    return Math.max(0, Number(metronome) || 0);
  }
  if (sourceId === "choice-band") {
    return Math.max(0, Number(moveModifier) || 0);
  }
  if (sourceId === "light-ball") {
    return speciesId === "pikachu" && moveModifier !== null ? 1 : 0;
  }
  if (
    (sourceId === "thick-club" && THICK_CLUB_SPECIES.includes(speciesId)) ||
    (sourceId === "griseous-orb" &&
      GRISEOUS_ORB_SPECIES.includes(speciesId) &&
      ["dragon", "ghost"].includes(type))
  ) {
    return Math.max(0, Number(stab) || 0);
  }
  if (TYPE_GEMS[sourceId] === type && type) {
    return bonus * 2;
  }
  if (HELD_ITEM_DAMAGE_TYPES[sourceId] === type && type) {
    return bonus;
  }
  if (sourceId === "muscle-band" && scope === "melee") {
    return bonus;
  }
  if (sourceId === "wise-glasses" && scope === "ranged") {
    return bonus;
  }
  if (sourceId === "punching-glove" && PUNCHING_MOVE_IDS.includes(moveId)) {
    return bonus;
  }
  return sourceId === "life-orb" ? bonus : 0;
}

export function heldItemCriticalRange(sourceId, speciesId) {
  if (sourceId === "scope-lens") {
    return 1;
  }
  if (sourceId === "lucky-punch" && speciesId === "chansey") {
    return 1;
  }
  if (sourceId === "leek" && ["farfetchd", "galarian-farfetchd", "sirfetchd"].includes(speciesId)) {
    return 2;
  }
  return 0;
}

const METRONOME_MAX_BONUS = 3;

// Una racha cuenta los turnos (rondas) seguidos en que el mismo movimiento hizo daño en el mismo combate.
function continues(record, { moveId, combatId, round }) {
  return (
    record?.moveId === moveId &&
    record.combatId === combatId &&
    Number.isInteger(record.round) &&
    (record.round === round || record.round === round - 1)
  );
}

// Bono de Metronome para una tirada: +1 por cada turno seguido anterior a este, hasta +3.
export function metronomeBonus(record, use) {
  if (!use.combatId || !continues(record, use)) {
    return 0;
  }
  const previousTurns = record.round === use.round ? record.streak - 1 : record.streak;
  return Math.min(METRONOME_MAX_BONUS, Math.max(0, previousTurns));
}

// Registro tras infligir daño; varias tiradas en el mismo turno no alargan la racha.
export function nextMetronomeRecord(record, use) {
  if (!use.combatId) {
    return null;
  }
  let streak = 1;
  if (continues(record, use)) {
    streak = record.round === use.round ? record.streak : record.streak + 1;
  }
  return { moveId: use.moveId, combatId: use.combatId, round: use.round, streak };
}

// Ring Target: cada tipo que da inmunidad pasa a neutral y se aplica solo el resto de tipos.
export function ringTargetMultipliers(types) {
  const all = calculatePokemonDefenses(types).multipliers;
  const result = {};
  for (const [attackingType, multiplier] of Object.entries(all)) {
    if (multiplier !== 0) {
      continue;
    }
    const remaining = types.filter(
      type => calculatePokemonDefenses([type]).multipliers[attackingType] !== 0,
    );
    result[attackingType] = calculatePokemonDefenses(remaining).multipliers[attackingType];
  }
  return result;
}
