/* ============================================================
 * DEPLOY, RECALL AND SWITCH ANIMATION
 *
 * A trainer's Pokémon comes onto the battlefield in its Poké Ball and goes back into it, as the capture ball
 * does. Released: the ball flies from the trainer, lands, bursts open in a flash and the Pokémon grows out of
 * the light. Recalled: a red beam reaches it from the ball, it turns to red light, shrinks and streaks back
 * along the beam into the ball. A switch is both on one square: the recall first, then the release.
 * Drawn on the canvas, on each client by itself, from the token being created or deleted, so it plays the same
 * whoever deployed, recalled or switched; the token is only hidden on screen, never in the scene. The ball's sounds and
 * the Pokémon's cry play with it, on each client; one that does not see the animation hears them at once.
 * ============================================================ */

import {
  animate,
  easeOut,
  flash,
  groundShadow,
  lerp,
  reducedMotion,
  scatter,
  setShown,
  SPRITE_FILL,
} from "../items/capture-animation.mjs";
import { illusionModel } from "../abilities/illusion-ability-service.mjs";
import { getPokemonBall, pokeBallSprite } from "./pokemon-ball-service.mjs";
import { playPokemonCry } from "./pokemon-cry-service.mjs";
import { rivalTrainerKey } from "../encounter/rival-trainer.mjs";
import { playTrainerBattleSfx } from "../trainer/trainer-battle-sfx-service.mjs";
import { getPokemonTrainerUuid } from "../trainer/trainer-party-service.mjs";

const FLIGHT_MS = 480;
// In a switch the incoming ball leaves this long after the recall starts, as the outgoing Pokémon reaches its ball.
const SWITCH_DELAY_MS = 700;
// How long the incoming ball waits at most for the outgoing token to go.
const SWITCH_WAIT_MS = 3000;
// Without the animation, the cry follows the ball's sound after this long.
const CRY_DELAY_MS = 350;

const releasing = new Set();
// When a recall last started on each square ("x,y"): a ball landing there in a switch waits for it.
const recalls = new Map();
const squareOf = document => `${document.x},${document.y}`;
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
// A scene change can take the effects layer, and everything drawn on it, away mid-animation: then the frames stop touching it.
const play = (duration, parts, step) =>
  animate(duration, t => {
    if (!parts.some(part => part.destroyed)) {
      step(t);
    }
  });
const drop = (...parts) =>
  parts.forEach(part => {
    if (part && !part.destroyed) {
      part.destroy();
    }
  });

// Each client plays its own sounds, in step with its own animation: nothing is sent to the others.
const ballSound = reason => void playTrainerBattleSfx(reason, { broadcast: false });
const cry = actor =>
  void playPokemonCry(illusionModel(actor) ?? actor, { broadcast: false }).catch(error =>
    console.warn("[poke5e-local] cry", error),
  );

function trainerOf(actor) {
  const uuid = getPokemonTrainerUuid(actor);
  return uuid ? fromUuidSync(uuid, { strict: false }) : null;
}

// The trainer's token on this scene throws and catches; with none there, the ball comes from above the Pokémon.
function throwPoint(trainer, target) {
  const token = trainer?.getActiveTokens?.().find(each => each.scene === canvas.scene);
  return (
    token?.center ?? { x: target.x - canvas.grid.size * 1.5, y: target.y - canvas.grid.size * 2.5 }
  );
}

// Whose team a Pokémon is in: a player trainer's uuid, or a rival trainer's key.
const teamOf = actor => getPokemonTrainerUuid(actor) ?? rivalTrainerKey(actor);

// A trainer's Pokémon on the field: a player's token is always friendly, which a wild one being caught is not; a rival's is the GM's.
function isTrainersPokemon(document) {
  const playerTrainers =
    document.disposition === CONST.TOKEN_DISPOSITIONS.FRIENDLY &&
    Boolean(trainerOf(document.actor));
  return playerTrainers || Boolean(rivalTrainerKey(document.actor));
}

// A token the GM keeps hidden: the players neither see nor hear it come and go.
const unseen = document => document.hidden && !game.user.isGM;

// One this client sees: on the scene it looks at, not hidden by the GM.
function animates(document) {
  return (
    !reducedMotion() &&
    canvas.ready &&
    document.parent === canvas.scene &&
    !document.hidden &&
    isTrainersPokemon(document)
  );
}

async function ballSprite(actor, box) {
  const texture = await foundry.canvas.loadTexture(pokeBallSprite(getPokemonBall(actor)));
  if (!texture) {
    return null;
  }
  texture.baseTexture.scaleMode = globalThis.PIXI.SCALE_MODES.NEAREST;
  const ball = new globalThis.PIXI.Sprite(texture);
  ball.anchor.set(0.5);
  ball.width = ball.height = box;
  return ball;
}

/**
 * A stand-in for the Pokémon's picture, on the effects layer, where it can grow, shrink and glow red. `frozen` copies
 * the frame showing now: an animated token's video is destroyed with the token, and its picture would go with it.
 */
function ghostOf(mesh, { frozen = false } = {}) {
  let texture = mesh.texture;
  if (frozen) {
    texture = globalThis.PIXI.RenderTexture.create({
      width: mesh.texture.width,
      height: mesh.texture.height,
    });
    const frame = new globalThis.PIXI.Sprite(mesh.texture);
    canvas.app.renderer.render(frame, { renderTexture: texture });
    frame.destroy();
  }
  const ghost = new globalThis.PIXI.Sprite(texture);
  ghost.anchor.copyFrom(mesh.anchor);
  ghost.position.copyFrom(mesh.position);
  ghost.scale.copyFrom(mesh.scale);
  ghost.rotation = mesh.rotation;
  return ghost;
}

function spark(size, color) {
  return new globalThis.PIXI.Graphics().beginFill(color, 1).drawCircle(0, 0, size).endFill();
}

/* ---------- Release ---------- */

// A trainer's other Pokémon on the very square this one lands on: the one it is switching with.
function isSwitchIn(token) {
  const { x, y, id } = token.document;
  const team = teamOf(token.actor);
  return (
    Boolean(team) &&
    canvas.tokens.placeables.some(
      other =>
        other.document.id !== id &&
        other.document.x === x &&
        other.document.y === y &&
        teamOf(other.actor) === team,
    )
  );
}

async function release(token) {
  const { actor } = token;
  setShown(token, false);
  // Switching in: the outgoing Pokémon may still be on the square. Its recall starts once its token goes, then this ball follows.
  for (let waited = 0; isSwitchIn(token) && waited < SWITCH_WAIT_MS; waited += 100) {
    await wait(100);
  }
  const recalled = recalls.get(squareOf(token.document));
  if (recalled) {
    await wait(Math.max(0, SWITCH_DELAY_MS - (performance.now() - recalled)));
  }
  const box = Math.min(token.w, token.h, canvas.grid.size);
  const ball = await ballSprite(actor, box);
  if (!ball || token.destroyed) {
    setShown(token, true);
    releaseSounds(actor);
    return;
  }
  const layer = canvas.interface;
  const target = token.center;
  const start = throwPoint(trainerOf(actor), target);
  const base = ball.scale.x;
  const shadow = groundShadow(box * SPRITE_FILL);
  layer.addChild(shadow, ball);
  const arc = Math.max(canvas.grid.size, Math.hypot(target.x - start.x, target.y - start.y) * 0.35);
  const ground = { x: start.x, y: start.y };
  const placeShadow = lift => {
    shadow.position.set(ground.x + box * 0.06, ground.y + box * 0.27);
    shadow.scale.set(1 - lift * 0.45);
    shadow.alpha = 1 - lift * 0.6;
  };
  await play(FLIGHT_MS, [ball, shadow], t => {
    const along = easeOut(t);
    ground.x = lerp(start.x, target.x, along);
    ground.y = lerp(start.y, target.y, along);
    ball.position.set(ground.x, ground.y - Math.sin(t * Math.PI) * arc);
    ball.rotation = t * Math.PI * 3;
    ball.scale.set(base * (1 + Math.sin(t * Math.PI) * 0.35));
    placeShadow(Math.sin(t * Math.PI));
  });
  // It touches down with a hop, then bursts open.
  await play(160, [ball, shadow], t => {
    ball.rotation = 0;
    ball.position.y = target.y - Math.sin(t * Math.PI) * box * 0.12;
    placeShadow(Math.sin(t * Math.PI) * 0.2);
  });
  if (token.destroyed) {
    drop(ball);
    drop(shadow);
    return;
  }
  const ghost = token.mesh ? ghostOf(token.mesh) : null;
  const full = ghost ? { x: ghost.scale.x, y: ghost.scale.y } : null;
  if (ghost) {
    ghost.scale.set(full.x * 0.15, full.y * 0.15);
    ghost.alpha = 0;
    layer.addChild(ghost);
  }
  ballSound("deploy");
  void flash(layer, target, box * 0.8);
  void scatter(
    layer,
    target,
    Array.from({ length: 10 }, (_, index) => spark(box * 0.035, index % 2 ? 0xffffff : 0xff8a80)),
    box * 0.75,
    520,
  );
  await play(320, [ball, shadow, ...(ghost ? [ghost] : [])], t => {
    const grow = easeOut(t);
    ball.scale.set(base * (1 + grow * 0.4));
    ball.alpha = 1 - t;
    shadow.alpha = 1 - t;
    if (ghost) {
      // A little past full size, then settling, as if it popped out.
      const size = lerp(0.15, 1, grow) + Math.sin(t * Math.PI) * 0.08;
      ghost.scale.set(full.x * size, full.y * size);
      ghost.alpha = Math.min(1, t * 2);
    }
  });
  cry(actor);
  drop(ball);
  drop(shadow);
  drop(ghost);
  if (!token.destroyed) {
    setShown(token, true);
    token.renderFlags?.set({ refreshVisibility: true });
  }
}

/* ---------- Recall ---------- */

async function recall({ ghost, center, box, actor, from }) {
  const layer = canvas.interface;
  const ball = await ballSprite(actor, box);
  if (!ball || !canvas.ready) {
    dropFrozen(ghost);
    ballSound("recall");
    return;
  }
  const base = ball.scale.x;
  const beam = new globalThis.PIXI.Graphics();
  const orb = spark(box * 0.14, 0xff4a3d);
  orb.position.set(center.x, center.y);
  orb.alpha = 0;
  ball.position.set(from.x, from.y);
  layer.addChild(ghost, beam, orb, ball);
  // The beam runs from the ball to `to`, red glow around a hot core.
  const drawBeam = (to, strength = 1) => {
    beam.clear();
    beam
      .lineStyle({ width: box * 0.18, color: 0xff3b30, alpha: 0.3 * strength, cap: "round" })
      .moveTo(from.x, from.y)
      .lineTo(to.x, to.y);
    beam
      .lineStyle({ width: box * 0.05, color: 0xffd6d0, alpha: strength, cap: "round" })
      .moveTo(from.x, from.y)
      .lineTo(to.x, to.y);
  };
  await play(160, [ball], t => ball.scale.set(base * easeOut(t)));
  await play(160, [beam], t =>
    drawBeam({ x: lerp(from.x, center.x, easeOut(t)), y: lerp(from.y, center.y, easeOut(t)) }),
  );
  // The beam reaches it: the Pokémon turns to red light and shrinks into it.
  ballSound("recall");
  ghost.tint = 0xff6a5c;
  const full = { x: ghost.scale.x, y: ghost.scale.y };
  await play(360, [ghost, orb], t => {
    const shrink = 1 - easeOut(t) * 0.92;
    ghost.scale.set(full.x * shrink, full.y * shrink);
    ghost.alpha = 1 - t * 0.6;
    orb.alpha = t;
    orb.scale.set(0.6 + t * 0.6);
  });
  dropFrozen(ghost);
  // The light streaks back along the beam, which goes out behind it.
  await play(200, [orb, beam], t => {
    const at = { x: lerp(center.x, from.x, easeOut(t)), y: lerp(center.y, from.y, easeOut(t)) };
    orb.position.set(at.x, at.y);
    drawBeam(at, 1 - t * 0.5);
  });
  drop(beam);
  drop(orb);
  void flash(layer, from, box * 0.45, 0xff8a80);
  await play(200, [ball], t => {
    ball.rotation = Math.sin(t * Math.PI * 4) * 0.35;
  });
  await play(220, [ball], t => {
    ball.alpha = 1 - t;
    ball.scale.set(base * (1 - t * 0.3));
  });
  drop(ball);
}

// The frozen frame is the ghost's own: it goes with it.
function dropFrozen(ghost) {
  if (!ghost.destroyed) {
    ghost.destroy({ texture: true, baseTexture: true });
  }
}

// What a client that does not see the release hears: the ball, then the cry.
function releaseSounds(actor) {
  ballSound("deploy");
  setTimeout(() => cry(actor), CRY_DELAY_MS);
}

/* ---------- Hooks ---------- */

function onCreateToken(document) {
  if (!isTrainersPokemon(document) || unseen(document)) {
    return;
  }
  if (!animates(document)) {
    releaseSounds(document.actor);
    return;
  }
  releasing.add(document.id);
  setTimeout(() => releasing.delete(document.id), 3000);
}

// The token's picture exists only once it is drawn: it is hidden then, before it is ever shown.
function onDrawToken(token) {
  if (releasing.delete(token.document.id)) {
    void release(token).catch(error => console.error("[poke5e-local] deploy animation", error));
  }
}

// Foundry announces the deletion while the token is still drawn: its picture is copied here, before it is destroyed.
function onDeleteToken(document) {
  if (!isTrainersPokemon(document) || unseen(document)) {
    return;
  }
  const token = document.object;
  if (!animates(document) || !token || token.destroyed || !token.mesh || !token.visible) {
    ballSound("recall");
    return;
  }
  // Already hidden on this screen by another animation, which takes care of it.
  if (!token.renderable || !token.mesh.renderable) {
    return;
  }
  const square = squareOf(document);
  const started = performance.now();
  recalls.set(square, started);
  setTimeout(() => {
    if (recalls.get(square) === started) {
      recalls.delete(square);
    }
  }, SWITCH_WAIT_MS);
  const center = token.center;
  const snapshot = {
    ghost: ghostOf(token.mesh, { frozen: true }),
    center,
    box: Math.min(token.w, token.h, canvas.grid.size),
    actor: document.actor,
    from: throwPoint(trainerOf(document.actor), center),
  };
  void recall(snapshot).catch(error => console.error("[poke5e-local] recall animation", error));
}

export function registerDeployAnimation() {
  Hooks.on("createToken", onCreateToken);
  Hooks.on("drawToken", onDrawToken);
  Hooks.on("deleteToken", onDeleteToken);
}
