/* ============================================================
 * DRAFTS
 * ============================================================ */

export function createDefaultDraft(
  defaultAbilityId
) {

  return {
    id:
      "",

    name:
      "",

    dexNumber:
      0,

    description: {
      es:
        "",

      en:
        ""
    },

    types: [
      "normal"
    ],

    primaryType:
      "normal",

    size:
      "medium",

    sr:
      1,

    minimumLevel:
      1,

    biology: {
      eggGroups:
        [],

      genderRatio:
        "1:1"
    },

    combat: {
      ac:
        10,

      hp:
        10,

      hitDie:
        "d6",

      attributes: {
        str:
          10,

        dex:
          10,

        con:
          10,

        int:
          10,

        wis:
          10,

        cha:
          10
      },

      speed: [
        {
          type:
            "walking",

          value:
            30,

          unit:
            "ft"
        }
      ],

      skills:
        [],

      savingThrows:
        [],

      senses:
        []
    },

    abilities: [
      {
        id:
          defaultAbilityId,

        hidden:
          false
      }
    ],

    learnset: {
      level:
        [],

      eggMoveIds:
        [],

      tms:
        []
    },

    media: {
      portrait:
        null,

      token:
        null,

      tokenAnimated:
        null,

      portraitShiny:
        null,

      tokenShiny:
        null,

      tokenShinyAnimated:
        null
    },

    habitat: {
      biomes:
        [],

      nativeRegion:
        "",

      regions:
        []
    },

    evolutionRefs: {
      incoming:
        [],

      outgoing:
        []
    }
  };
}

export function createEditableDraft(
  species
) {

  const source =
    foundry.utils.deepClone(
      species
    );


  source.combat ??=
    {};

  source.combat.attributes ??=
    {};

  source.combat.speed ??=
    [];

  source.combat.skills ??=
    [];

  source.combat.savingThrows ??=
    [];

  source.combat.senses ??=
    [];

  source.abilities ??=
    [];

  source.learnset ??=
    {};

  source.learnset.level ??=
    [];

  source.learnset.eggMoveIds ??=
    [];

  source.learnset.tms ??=
    [];

  source.media ??=
    {};

  source.habitat ??=
    {};

  source.habitat.regions ??=
    [];

  source.habitat.biomes ??=
    [];

  source.biology ??=
    {};

  source.biology.eggGroups ??=
    [];


  source.levelMoves =
    source.learnset.level
      .flatMap(
        group =>
          (
            group.moveIds ??
            []
          ).map(
            moveId => ({
              level:
                group.level,

              moveId
            })
          )
      );


  return source;
}

/* ============================================================
 * REFERENCE VALIDATION
 * ============================================================ */

export function validateSpeciesReferences(
  species,
  database
) {

  const abilityIds =
    new Set(
      (
        database?.abilities ??
        []
      )
        .map(
          entry =>
            String(
              entry?.id ??
              ""
            )
        )
        .filter(
          Boolean
        )
    );


  const moveIds =
    new Set(
      (
        database?.moves ??
        []
      )
        .map(
          entry =>
            String(
              entry?.id ??
              ""
            )
        )
        .filter(
          Boolean
        )
    );


  for (
    const ability
    of species.abilities
  ) {

    if (
      !abilityIds.has(
        ability.id
      )
    ) {

      throw new Error(
        `${species.id}: Ability inexistente: ${ability.id}.`
      );
    }
  }


  const referencedMoveIds = [
    ...species.learnset.level
      .flatMap(
        group =>
          group.moveIds
      ),

    ...species.learnset
      .eggMoveIds,

    ...species.learnset.tms
      .map(
        tm =>
          tm.moveId
      )
  ];


  const missingMoveId =
    referencedMoveIds.find(
      moveId =>
        !moveIds.has(
          moveId
        )
    );


  if (
    missingMoveId
  ) {

    throw new Error(
      `${species.id}: Move inexistente: ${missingMoveId}.`
    );
  }
}

/* ============================================================
 * COLLECTION HELPERS
 * ============================================================ */

export function groupLevelMoves(
  rows
) {

  const groups =
    new Map();


  for (
    const row
    of rows
  ) {

    const moveId =
      String(
        row.moveId ??
        ""
      ).trim();


    if (!moveId) {
      continue;
    }


    const numericLevel =
      Number(
        row.level
      );


    const level =
      Number.isFinite(
        numericLevel
      )
        ? Math.trunc(
            numericLevel
          )
        : row.level;


    const moveIds =
      groups.get(
        level
      ) ??
      [];


    if (
      !moveIds.includes(
        moveId
      )
    ) {

      moveIds.push(
        moveId
      );
    }


    groups.set(
      level,
      moveIds
    );
  }


  return [
    ...groups.entries()
  ].map(
    (
      [
        level,
        moveIds
      ]
    ) => ({
      level,
      moveIds
    })
  );
}

export function collectionForAction(
  draft,
  action
) {

  if (
    action ===
      "add-ability"
  ) {

    draft.abilities ??=
      [];

    return draft.abilities;
  }


  if (
    action ===
      "add-level-move"
  ) {

    draft.levelMoves ??=
      [];

    return draft.levelMoves;
  }

  if (
    action ===
      "add-egg-move"
  ) {

    draft.learnset ??=
      {};

    draft.learnset.eggMoveIds ??=
      [];

    return draft.learnset.eggMoveIds;
  }

  if (
    action ===
      "add-tm"
  ) {

    draft.learnset ??=
      {};

    draft.learnset.tms ??=
      [];

    return draft.learnset.tms;
  }


  if (
    action ===
      "add-speed"
  ) {

    draft.combat ??=
      {};

    draft.combat.speed ??=
      [];

    return draft.combat.speed;
  }


  draft.combat ??=
    {};

  draft.combat.senses ??=
    [];

  return draft.combat.senses;
}

export function collectionForRemoveAction(
  draft,
  action
) {

  const mapping = {
    "remove-ability":
      draft.abilities,

    "remove-level-move":
      draft.levelMoves,

    "remove-egg-move":
      draft.learnset?.eggMoveIds,

    "remove-tm":
      draft.learnset?.tms,

    "remove-speed":
      draft.combat?.speed,

    "remove-sense":
      draft.combat?.senses
  };


  return (
    mapping[
      action
    ] ??
    null
  );
}

export function readRows(
  root,
  role,
  mapper
) {

  return [
    ...root.querySelectorAll(
      `[data-role="${role}"]`
    )
  ].map(
    mapper
  );
}

export function readCheckedValues(
  root,
  role
) {

  return [
    ...root.querySelectorAll(
      `[data-role="${role}"]:checked`
    )
  ]
    .map(
      input =>
        String(
          input.value ??
          ""
        ).trim()
    )
    .filter(
      Boolean
    );
}

export function splitCsv(
  value
) {

  return String(
    value ??
    ""
  )
    .split(
      ","
    )
    .map(
      entry =>
        entry.trim()
    )
    .filter(
      Boolean
    );
}

export function uniqueStrings(
  values
) {

  return [
    ...new Set(
      (
        Array.isArray(
          values
        )
          ? values
          : []
      )
        .map(
          value =>
            String(
              value ??
              ""
            ).trim()
        )
        .filter(
          Boolean
        )
    )
  ];
}

export function emptyToNull(
  value
) {

  const text =
    String(
      value ??
      ""
    ).trim();


  return (
    text ||
    null
  );
}

export function nextCopyId(
  sourceId,
  customIds,
  allIds
) {

  const base =
    `${sourceId}-copy`;


  let candidate =
    base;


  let suffix =
    2;


  while (
    customIds.has(
      candidate
    ) ||
    allIds.has(
      candidate
    )
  ) {

    candidate =
      `${base}-${suffix}`;

    suffix +=
      1;
  }


  return candidate;
}

export function compareSpecies(
  left,
  right
) {

  return String(
    left?.name ??
    left?.id ??
    ""
  ).localeCompare(
    String(
      right?.name ??
      right?.id ??
      ""
    ),
    "es",
    {
      sensitivity:
        "base"
    }
  );
}

export function normalizeSearch(
  value
) {

  return String(
    value ??
    ""
  )
    .normalize(
      "NFD"
    )
    .replace(
      /[\u0300-\u036f]/g,
      ""
    )
    .trim()
    .toLowerCase();
}
