export const MODULE_ID = "poke5e-local";

export const POKEMON_TYPES = [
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
  "fairy"
];

export const TYPE_LABELS = {
  es: {
    normal: "Normal",
    fire: "Fuego",
    water: "Agua",
    electric: "Eléctrico",
    grass: "Planta",
    ice: "Hielo",
    fighting: "Lucha",
    poison: "Veneno",
    ground: "Tierra",
    flying: "Volador",
    psychic: "Psíquico",
    bug: "Bicho",
    rock: "Roca",
    ghost: "Fantasma",
    dragon: "Dragón",
    dark: "Siniestro",
    steel: "Acero",
    fairy: "Hada"
  },
  en: {
    normal: "Normal",
    fire: "Fire",
    water: "Water",
    electric: "Electric",
    grass: "Grass",
    ice: "Ice",
    fighting: "Fighting",
    poison: "Poison",
    ground: "Ground",
    flying: "Flying",
    psychic: "Psychic",
    bug: "Bug",
    rock: "Rock",
    ghost: "Ghost",
    dragon: "Dragon",
    dark: "Dark",
    steel: "Steel",
    fairy: "Fairy"
  }
};

export const TYPE_COLORS = {
  normal: "#A8A77A",
  fire: "#EE8130",
  water: "#6390F0",
  electric: "#F7D02C",
  grass: "#7AC74C",
  ice: "#96D9D6",
  fighting: "#C22E28",
  poison: "#A33EA1",
  ground: "#E2BF65",
  flying: "#A98FF3",
  psychic: "#F95587",
  bug: "#A6B91A",
  rock: "#B6A136",
  ghost: "#735797",
  dragon: "#6F35FC",
  dark: "#705746",
  steel: "#B7B7CE",
  fairy: "#D685AD"
};

export function isPoke5eActor(
  actor
) {
  return Boolean(
    getDocumentFlag(
      actor,
      "sourceId"
    )
  );
}

export function getDocumentFlag(
  document,
  key
) {
  if (
    typeof document?.getFlag ===
    "function"
  ) {
    return document.getFlag(
      MODULE_ID,
      key
    );
  }

  return document
    ?.flags
    ?.[MODULE_ID]
    ?.[key];
}

/* ============================================================
 * SETTINGS
 * ============================================================ */

export function getWorldLanguage() {
  try {
    return normalizeLanguage(
      game.settings.get(
        MODULE_ID,
        "language"
      )
    );
  } catch {
    return "es";
  }
}

export async function setWorldLanguage(
  language
) {
  try {
    await game.settings.set(
      MODULE_ID,
      "language",
      normalizeLanguage(
        language
      )
    );
  } catch (error) {
    console.debug(
      `[${MODULE_ID}] No se pudo guardar el idioma del mundo.`,
      error
    );
  }
}

/* ============================================================
 * STRING / VALUE HELPERS
 * ============================================================ */

export function localized(
  value,
  language,
  fallback = ""
) {
  if (
    typeof value ===
    "string"
  ) {
    return value;
  }

  if (
    Array.isArray(value)
  ) {
    return value
      .filter(Boolean)
      .join(" ");
  }

  if (
    value &&
    typeof value ===
    "object"
  ) {
    return String(
      value[language] ??
      value.en ??
      value.es ??
      fallback
    );
  }

  return String(
    fallback ??
    ""
  );
}

export function normalizeLanguage(
  value
) {
  return value === "en"
    ? "en"
    : "es";
}

export function normalizeType(
  value
) {
  return String(
    value ??
    "normal"
  )
    .trim()
    .toLowerCase();
}

export function normalizeSr(
  value
) {
  if (
    value == null ||
    value === ""
  ) {
    return "0";
  }

  const numeric =
    Number(value);

  return Number.isFinite(
    numeric
  )
    ? String(numeric)
    : String(value);
}

export function normalizeSearch(
  value
) {
  return String(
    value ??
    ""
  )
    .normalize("NFD")
    .replace(
      /[\u0300-\u036f]/g,
      ""
    )
    .trim()
    .toLowerCase();
}

export function comparePokemon(
  a,
  b
) {
  const dexA =
    finiteNumber(
      a?.dexNumber,
      Number.MAX_SAFE_INTEGER
    );

  const dexB =
    finiteNumber(
      b?.dexNumber,
      Number.MAX_SAFE_INTEGER
    );

  if (
    dexA !== dexB
  ) {
    return dexA - dexB;
  }

  return String(
    a?.id ??
    ""
  ).localeCompare(
    String(
      b?.id ??
      ""
    )
  );
}

export function compareNumericLike(
  a,
  b
) {
  const numberA =
    Number(a);

  const numberB =
    Number(b);

  if (
    Number.isFinite(numberA) &&
    Number.isFinite(numberB)
  ) {
    return (
      numberA -
      numberB
    );
  }

  return String(a)
    .localeCompare(
      String(b)
    );
}

export function finiteNumber(
  value,
  fallback = 0
) {
  const numeric =
    Number(value);

  return Number.isFinite(
    numeric
  )
    ? numeric
    : fallback;
}
