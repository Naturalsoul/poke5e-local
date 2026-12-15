import { disguiseTokenSource } from "../abilities/illusion-ability-service.mjs";

/* ============================================================
 * SCENE
 * ============================================================ */

function resolveScene(
  scene
) {

  const resolved =
    scene ??
    canvas.scene;


  if (
    !canvas.ready ||
    !resolved
  ) {

    throw new Error(
      "No hay una Scene activa disponible."
    );
  }


  return resolved;
}


function assertActor(
  actor
) {

  if (
    actor?.documentName !==
    "Actor"
  ) {

    throw new Error(
      "Se requiere un Actor válido para gestionar Tokens."
    );
  }
}


function assertToken(
  token
) {

  if (
    token?.documentName !==
    "Token"
  ) {

    throw new Error(
      "Se requiere un Token válido."
    );
  }
}


/* ============================================================
 * TOKEN QUERY
 * ============================================================ */

export function findPokemonTokenDocuments(
  pokemon,
  scene = canvas.scene
) {

  assertActor(
    pokemon
  );


  if (!scene) {

    return [];
  }


  const tokens =
    scene.getEmbeddedCollection(
      "Token"
    );


  return [
    ...tokens
  ].filter(
    token =>
      token.actorId ===
        pokemon.id
      &&
      token.actorLink ===
        true
  );
}


/* ============================================================
 * POSITION
 * ============================================================ */

function normalizePosition(
  position
) {

  const x =
    Number(
      position?.x
    );

  const y =
    Number(
      position?.y
    );


  if (
    !Number.isFinite(x) ||
    !Number.isFinite(y)
  ) {

    throw new Error(
      "La posición de despliegue no es válida."
    );
  }


  return {
    x,
    y
  };
}


/* ============================================================
 * DEPLOY TOKEN
 * ============================================================ */

export async function deployPokemonToken(
  pokemon,
  {
    position,
    illusionModelId,
    scene = canvas.scene,
    // A rival trainer's Pokémon comes onto the field as the GM's foe.
    disposition = CONST.TOKEN_DISPOSITIONS.FRIENDLY
  } = {}
) {

  assertActor(
    pokemon
  );


  const targetScene =
    resolveScene(
      scene
    );


  /*
   * Si el Pokémon ya tiene Token en esta
   * Scene lo reutilizamos.
   */

  const existing =
    findPokemonTokenDocuments(
      pokemon,
      targetScene
    );


  if (
    existing.length
  ) {

    return {
      token:
        existing[0],

      created:
        false
    };
  }


  const {
    x,
    y
  } =
    normalizePosition(
      position
    );


  const tokenDocument =
    await pokemon.getTokenDocument(
      {
        x,
        y
      },
      {
        parent:
          targetScene
      }
    );


  const tokenSource =
    tokenDocument.toObject();


  /*
  * Los Tokens desplegados por un Trainer
  * representan Pokémon aliados.
  *
  * No dependemos únicamente del Prototype Token:
  * este servicio garantiza explícitamente el
  * contrato de un Pokémon desplegado por Trainer.
  */

  tokenSource.actorLink =
    true;

  tokenSource.disposition =
    disposition;


  /*
  * Dejamos que Foundry genere el nuevo ID.
  */

  delete tokenSource._id;


  await disguiseTokenSource(
    pokemon,
    tokenSource,
    illusionModelId,
    targetScene
  );


  const created =
    await targetScene
      .createEmbeddedDocuments(
        "Token",
        [
          tokenSource
        ]
      );


  const token =
    created[0] ??
    null;


  if (!token) {

    throw new Error(
      `No se pudo desplegar el Token de ${pokemon.name}.`
    );
  }


  return {
    token,
    created:
      true
  };
}


/* ============================================================
 * COMBATANT QUERY
 * ============================================================ */

function combatantsByTokens(
  tokens
) {

  const result =
    new Map();


  for (
    const combat
    of game.combats
  ) {

    const byId =
      new Map();


    for (
      const token
      of tokens
    ) {

      const combatants =
        combat.getCombatantsByToken(
          token
        );


      for (
        const combatant
        of combatants
      ) {

        if (
          combatant?.id
        ) {

          byId.set(
            combatant.id,
            combatant
          );
        }
      }
    }


    if (
      byId.size
    ) {

      result.set(
        combat,
        [
          ...byId.values()
        ]
      );
    }
  }


  return result;
}


/* ============================================================
 * REMOVE COMBATANTS
 * ============================================================ */

async function removeTokenCombatants(
  tokens
) {

  const grouped =
    combatantsByTokens(
      tokens
    );


  for (
    const [
      combat,
      combatants
    ]
    of grouped
  ) {

    const combatantIds =
      combatants
        .map(
          combatant =>
            combatant.id
        )
        .filter(Boolean);


    if (
      !combatantIds.length
    ) {

      continue;
    }


    await combat.deleteEmbeddedDocuments(
      "Combatant",
      combatantIds
    );
  }
}

const COMBATANT_IMAGE_EXTENSIONS =
  new Set([
    "avif",
    "jpg",
    "jpeg",
    "png",
    "svg",
    "webp"
  ]);


function isValidCombatantImage(
  source
) {

  if (
    typeof source !== "string" ||
    !source.trim()
  ) {

    return false;
  }


  const cleanSource =
    source
      .split(/[?#]/u)[0]
      .toLowerCase();


  const extension =
    cleanSource
      .split(".")
      .pop();


  return COMBATANT_IMAGE_EXTENSIONS.has(
    extension
  );
}


function resolveCombatantImage(
  token,
  pokemon
) {

  const tokenImage =
    token.texture?.src;


  if (
    isValidCombatantImage(
      tokenImage
    )
  ) {

    return tokenImage;
  }


  const actorImage =
    pokemon.img;


  if (
    isValidCombatantImage(
      actorImage
    )
  ) {

    return actorImage;
  }


  return null;
}

/* ============================================================
 * TRANSFER COMBATANTS
 *
 * Mantiene:
 * - Combatant ID
 * - initiative
 * - posición dentro del encuentro
 *
 * Cambia:
 * - Actor representado
 * - Token representado
 * ============================================================ */

export async function transferPokemonTokenCombatants(
  outgoingPokemon,
  incomingPokemon,
  incomingToken,
  {
    scene = canvas.scene
  } = {}
) {

  assertActor(
    outgoingPokemon
  );

  assertActor(
    incomingPokemon
  );

  assertToken(
    incomingToken
  );


  const targetScene =
    resolveScene(
      scene
    );


  const outgoingTokens =
    findPokemonTokenDocuments(
      outgoingPokemon,
      targetScene
    );


  if (
    !outgoingTokens.length
  ) {

    return 0;
  }


  const grouped =
    combatantsByTokens(
      outgoingTokens
    );


  let transferred = 0;


  for (
    const [
      combat,
      combatants
    ]
    of grouped
  ) {

    const combatantImage =
      resolveCombatantImage(
        incomingToken,
        incomingPokemon
      );


    const updates =
      combatants.map(
        combatant => {

          const update = {

            _id:
              combatant.id,

            actorId:
              incomingPokemon.id,

            tokenId:
              incomingToken.id,

            sceneId:
              targetScene.id,

            name:
              incomingToken.name ??
              incomingPokemon.name,

            defeated:
              false
          };


          if (combatantImage) {

            update.img =
              combatantImage;
          }


          return update;
        }
      );


    await combat.updateEmbeddedDocuments(
      "Combatant",
      updates
    );


    transferred +=
      updates.length;
  }


  return transferred;
}

/* ============================================================
 * DELETE SINGLE TOKEN
 * ============================================================ */

export async function deletePokemonTokenDocument(
  token,
  {
    scene = null,
    removeCombatants = true
  } = {}
) {

  assertToken(
    token
  );


  const targetScene =
    resolveScene(
      scene ??
      token.parent ??
      canvas.scene
    );


  if (
    token.parent?.id &&
    token.parent.id !==
      targetScene.id
  ) {

    throw new Error(
      "El Token no pertenece a la Scene indicada."
    );
  }


  if (
    removeCombatants
  ) {

    await removeTokenCombatants([
      token
    ]);
  }


  return targetScene
    .deleteEmbeddedDocuments(
      "Token",
      [
        token.id
      ]
    );
}

/* ============================================================
 * DELETE TOKENS
 * ============================================================ */

export async function deletePokemonTokens(
  pokemon,
  {
    scene = canvas.scene,
    removeCombatants = true
  } = {}
) {

  assertActor(
    pokemon
  );


  const targetScene =
    resolveScene(
      scene
    );


  const tokens =
    findPokemonTokenDocuments(
      pokemon,
      targetScene
    );


  if (
    !tokens.length
  ) {

    return [];
  }


  if (
    removeCombatants
  ) {

    await removeTokenCombatants(
      tokens
    );
  }


  const tokenIds =
    tokens
      .map(
        token =>
          token.id
      )
      .filter(Boolean);


  return targetScene
    .deleteEmbeddedDocuments(
      "Token",
      tokenIds
    );
}


/* ============================================================
 * RECALL TOKEN
 * ============================================================ */

export async function recallPokemonTokens(
  pokemon,
  {
    scene = canvas.scene
  } = {}
) {

  return deletePokemonTokens(
    pokemon,
    {
      scene,

      removeCombatants:
        true
    }
  );
}