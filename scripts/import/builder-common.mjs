import { escapeHtml } from "../core/html.mjs";

export const MODULE_ID = "poke5e-local";

export const BUILDER_VERSION = "0.18.23";

export const ABILITY_IDS = ["str", "dex", "con", "int", "wis", "cha"];

export const POKEMON_DAMAGE_TYPES = new Set([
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
]);

export function abilityScoreModifier(score) {
  return Math.floor(
    (Number(score ?? 10) - 10) / 2
  );
}

export function isPokemonDamageType(value) {
  return POKEMON_DAMAGE_TYPES.has(
    normalizeType(value)
  );
}

export function abilityModifier(
  pokemon,
  ability
) {
  const score =
    Number(
      pokemon.combat
        ?.attributes
        ?.[ability] ??
      10
    );

  return Math.floor(
    (score - 10) /
    2
  );
}

export function normalizeAbilityId(
  value
) {
  const id =
    String(
      value ?? ""
    )
      .trim()
      .toLowerCase();

  return ABILITY_IDS.includes(
    id
  )
    ? id
    : null;
}

export function localized(
  value,
  language,
  fallback = ""
) {
  return contentText(
    localizedContent(value, language, fallback)
  );
}

export function localizedContent(
  value,
  language,
  fallback = ""
) {
  if (typeof value === "string" || Array.isArray(value)) {
    return value;
  }

  if (value && typeof value === "object") {
    return value[language] ?? value.en ?? value.es ?? fallback;
  }

  return fallback;
}

function contentText(value) {
  if (typeof value === "string") {
    return value;
  }

  if (Array.isArray(value)) {
    return value.map(contentText).filter(Boolean).join("\n\n");
  }

  if (value?.type === "table") {
    return [value.headers, ...(value.rows ?? [])]
      .filter(Array.isArray)
      .map(row => row.map(contentText).join(" | "))
      .join("\n");
  }

  return "";
}

export function toHtml(
  value
) {
  if (Array.isArray(value)) {
    return value.map(toHtml).join("");
  }

  if (value?.type === "table") {
    const cells = (row, tag) =>
      row.map(cell => `<${tag}>${escapeHtml(contentText(cell))}</${tag}>`).join("");
    const headers = Array.isArray(value.headers)
      ? `<thead><tr>${cells(value.headers, 'th')}</tr></thead>`
      : "";
    const rows = (value.rows ?? [])
      .filter(Array.isArray)
      .map(row => `<tr>${cells(row, 'td')}</tr>`)
      .join("");

    return `<table>${headers}<tbody>${rows}</tbody></table>`;
  }

  const text = contentText(value);

  if (!text.trim()) {
    return "";
  }

  return text
    .split(
      /\n{2,}/
    )
    .map(
      paragraph =>
        `<p>${
          escapeHtml(
            paragraph
          ).replace(
            /\n/g,
            "<br>"
          )
        }</p>`
    )
    .join("");
}

export function resolveModuleAsset(
  value
) {
  if (!value) {
    return null;
  }

  let path =
    String(value)
      .replace(
        /\\/g,
        "/"
      )
      .replace(
        /^\/+/,
        ""
      );

  path =
    path.replace(
      /^assets\//i,
      ""
    );

  return (
    `modules/${MODULE_ID}/assets/${path}`
  );
}

export function normalizeType(
  value
) {
  return String(
    value ?? ""
  )
    .trim()
    .toLowerCase();
}

export function normalizeStringArray(
  value
) {
  if (
    !Array.isArray(value)
  ) {
    return [];
  }

  return unique(
    value
      .map(
        entry =>
          String(entry)
            .trim()
            .toLowerCase()
      )
      .filter(Boolean)
  );
}

export function emptyDamagePart() {
  return {
    number: null,
    denomination: null,
    bonus: "",
    types: [],

    custom: {
      enabled: false,
      formula: ""
    },

    scaling: {
      mode: "",
      number: 1,
      formula: ""
    }
  };
}

export function stableId(
  prefix,
  value
) {
  const safe =
    String(
      value ?? ""
    )
      .normalize("NFKD")
      .replace(
        /[^A-Za-z0-9]/g,
        ""
      )
      .slice(
        0,
        13
      );

  return (
    `${prefix}${safe}`
      .padEnd(
        16,
        "0"
      )
      .slice(
        0,
        16
      )
  );
}

export function unique(
  values
) {
  return [
    ...new Set(values)
  ];
}

export function positiveInteger(
  value,
  fallback = 0
) {
  const numeric =
    Number(value);

  if (
    !Number.isFinite(
      numeric
    )
  ) {
    return fallback;
  }

  return Math.max(
    0,
    Math.trunc(
      numeric
    )
  );
}

export function nonNegativeNumber(
  value,
  fallback = 0
) {
  const numeric =
    Number(value);

  return Number.isFinite(
    numeric
  )
    ? Math.max(
        0,
        numeric
      )
    : fallback;
}
