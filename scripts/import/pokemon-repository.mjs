import { buildCompositePokemonDatabase } from "../fakemon/fakemon-catalog-service.mjs";
import { fakemonRepository } from "../fakemon/fakemon-repository.mjs";
import { MODULE_ID, compareNumericLike, comparePokemon } from "./import-common.mjs";

const DATA_ROOT = `modules/${MODULE_ID}/data/normalized`;

const DATA_PATHS = {
  pokemon:
    `${DATA_ROOT}/pokemon.json`,

  moves:
    `${DATA_ROOT}/moves.json`,

  abilities:
    `${DATA_ROOT}/abilities.json`,

  evolutions:
    `${DATA_ROOT}/evolutions.json`,

  items:
    `${DATA_ROOT}/items.json`
};

/* ============================================================
 * REPOSITORY
 * ============================================================ */

class PokemonRepository {
  #loadPromise = null;
  #pokemon = [];
  #moves = [];
  #abilities = [];
  #evolutions = [];
  #items = [];
  #pokemonById = new Map();
  #abilityById = new Map();

  async load() {
    if (!this.#loadPromise) {
      this.#loadPromise = this.#loadData().catch(error => {
        this.#loadPromise = null;
        throw error;
      });
    }

    await this.#loadPromise;
    return this;
  }

  get pokemon() {
    return this.#pokemon;
  }

  get moves() {
    return this.#moves;
  }

  get abilities() {
    return this.#abilities;
  }

  get evolutions() {
    return this.#evolutions;
  }

  get items() {
    return this.#items;
  }

  getPokemon(id) {
    return this.#pokemonById.get(String(id)) ?? null;
  }

  getAbility(id) {
    return this.#abilityById.get(
      String(id)
    ) ?? null;
  }

  get srValues() {
    return [
      ...new Set(
        this.#pokemon
          .map(entry => entry.sr)
          .filter(value => value != null)
      )
    ]
      .sort(compareNumericLike)
      .map(String);
  }

  async #loadData() {
    const [
      pokemonData,
      movesData,
      abilitiesData,
      evolutionsData,
      itemsData
    ] = await Promise.all([
      loadJson(
        DATA_PATHS.pokemon
      ),

      loadJson(
        DATA_PATHS.moves
      ),

      loadJson(
        DATA_PATHS.abilities
      ),

      loadJson(
        DATA_PATHS.evolutions
      ),

      loadJson(
        DATA_PATHS.items
      )
    ]);


    this.#pokemon =
      extractCollection(
        pokemonData,
        [
          "pokemon",
          "items"
        ]
      )
        .filter(
          entry =>
            entry?.id
        )
        .sort(
          comparePokemon
        );


    this.#moves =
      extractCollection(
        movesData,
        [
          "moves",
          "items"
        ]
      );


    this.#abilities =
      extractCollection(
        abilitiesData,
        [
          "abilities",
          "items"
        ]
      );


    this.#evolutions =
      extractCollection(
        evolutionsData,
        [
          "evolutions",
          "items"
        ]
      );

    this.#items =
      extractCollection(
        itemsData,
        [
          "items"
        ]
      );


    this.#pokemonById =
      new Map(
        this.#pokemon.map(
          entry => [
            String(
              entry.id
            ),
            entry
          ]
        )
      );


    this.#abilityById =
      new Map(
        this.#abilities
          .filter(
            entry =>
              entry?.id
          )
          .map(
            entry => [
              String(
                entry.id
              ),
              entry
            ]
          )
      );


    console.log(
      `[${MODULE_ID}] Datos cargados: ` +
      `${this.#pokemon.length} Pokémon, ` +
      `${this.#moves.length} moves, ` +
      `${this.#abilities.length} abilities, ` +
      `${this.#evolutions.length} evolutions, ` +
      `${this.#items.length} items.`
    );
  }
}

/* ============================================================
 * SINGLETONS
 * ============================================================ */

export const repository =
  new PokemonRepository();

/* ============================================================
 * PUBLIC API
 * ============================================================ */

export async function loadDatabase() {
  await Promise.all([
    repository.load(),
    fakemonRepository.load()
  ]);

  return buildCompositePokemonDatabase({
    official: {
      pokemon:
        repository.pokemon,

      moves:
        repository.moves,

      abilities:
        repository.abilities,

      evolutions:
        repository.evolutions,

      items:
        repository.items
    },

    fakemonStore:
      fakemonRepository.snapshot()
  });
}

export async function resolvePokemonDefinition(
  idOrPokemon
) {
  if (
    idOrPokemon &&
    typeof idOrPokemon ===
      "object"
  ) {
    return idOrPokemon;
  }

  const id =
    String(
      idOrPokemon ??
        ""
    ).trim();

  if (!id) {
    return null;
  }

  const database =
    await loadDatabase();

  return (
    database.pokemon.find(
      pokemon =>
        String(
          pokemon?.id ??
            ""
        ) === id
    ) ??
    null
  );
}

/* ============================================================
 * DATA LOADING
 * ============================================================ */

async function loadJson(
  path
) {
  const version =
    game.modules.get(
      MODULE_ID
    )?.version ??
    Date.now();

  const response =
    await fetch(
      `${path}?v=${encodeURIComponent(version)}`,
      {
        cache: "no-store"
      }
    );

  if (!response.ok) {
    throw new Error(
      `No se pudo cargar ${path}: HTTP ${response.status}`
    );
  }

  return response.json();
}

function extractCollection(
  data,
  keys
) {
  if (
    Array.isArray(data)
  ) {
    return data;
  }

  for (const key of keys) {
    if (
      Array.isArray(
        data?.[key]
      )
    ) {
      return data[key];
    }
  }

  if (
    data &&
    typeof data ===
    "object"
  ) {
    return Object
      .values(data)
      .filter(
        value =>
          value &&
          typeof value ===
          "object"
      );
  }

  return [];
}
