import assert from "node:assert/strict";
import test from "node:test";

import { createHooks } from "./helpers/foundry-mocks.mjs";

const MODULE_ID = "poke5e-local";
const STATIC = `modules/${MODULE_ID}/assets/pokemon/bagon/sprite.png`;
const ANIMATED = `modules/${MODULE_ID}/assets/pokemon/bagon/sprite-animated.webm`;

function pokemonActor(flags) {
  const actor = {
    documentName: "Actor",
    name: "Bagon",
    isToken: false,
    img: `modules/${MODULE_ID}/assets/pokemon/bagon/main.png`,
    prototypeToken: { texture: { src: STATIC } },
    updates: [],
    getFlag: (scope, key) => (scope === MODULE_ID ? flags[key] : undefined),
    async update(data) {
      actor.updates.push(data);
      if (data["prototypeToken.texture.src"]) {
        actor.prototypeToken.texture.src = data["prototypeToken.texture.src"];
      }
    },
  };
  return actor;
}

test("a Pokémon actor created mid-session gets its animated token without a reload", async () => {
  const hooks = createHooks();
  globalThis.game = {
    user: { id: "gm", isGM: true },
    users: { activeGM: { id: "gm" } },
    modules: new Map([[MODULE_ID, { version: "test" }]]),
    settings: { register() {}, get: (scope, key) => key === "useAnimatedPokemonTokens" },
  };
  globalThis.canvas = { tokens: { placeables: [] } };
  globalThis.fetch = async () => ({
    ok: true,
    json: async () => ({
      entries: {
        bagon: {
          normal: {
            static: "assets/pokemon/bagon/sprite.png",
            animated: "assets/pokemon/bagon/sprite-animated.webm",
          },
        },
      },
    }),
  });

  const { registerPokemonShinyEngine } = await import("../scripts/pokemon/shiny-engine.mjs");
  registerPokemonShinyEngine();

  const bagon = pokemonActor({ kind: "pokemon", sourceId: "bagon", media: { token: STATIC } });
  const trainer = pokemonActor({ kind: "trainer" });
  for (const handler of hooks.handlers("createActor")) {
    handler(bagon);
    handler(trainer);
  }
  await new Promise(resolve => {
    setTimeout(resolve, 0);
  });

  assert.equal(bagon.prototypeToken.texture.src, ANIMATED);
  assert.deepEqual(trainer.updates, []);
});
