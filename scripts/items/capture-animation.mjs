/*
 * Capture animation
 *
 * The ball on the battlefield, in two stages. The first starts the moment it is thrown: it flies
 * to the Pokémon, swallows it in a flash and sits rocking on the ground while the check is
 * rolled. The second waits for the result in chat: the ball bursts and the Pokémon is back, or
 * stars pop out of it and it fades away. Drawn on the canvas, on each client by itself; the
 * Pokémon is only hidden on screen, never in the scene.
 */

import { pokeBallSprite } from "../pokemon/pokemon-ball-service.mjs";
import {
  playTrainerBattleSfx,
  preloadTrainerBattleSfx,
} from "../trainer/trainer-battle-sfx-service.mjs";

// A ball left rocking when nobody rolls lets go of its Pokémon on its own.
const GIVE_UP_MS = 5 * 60 * 1000;
const FLIGHT_MS = 480;
const DROP_MS = 260;
// The ball fills 18 of its sprite's 30 pixels.
export const SPRITE_FILL = 18 / 30;
// Quiet on purpose: they play under the table's talk. Each client plays its own, in step with its own animation.
const CAPTURE_VOLUME = 0.06;
const WOBBLE_VOLUME = 0.04;
// The real games shake three times; past three rounds of three the ball rocks on in silence.
const WOBBLE_SOUNDS = 9;
const CAPTURE_SOUNDS = ["throw", "recall", "wobble", "deploy", "caught"];
const sound = (reason, volume = CAPTURE_VOLUME) =>
  void playTrainerBattleSfx(reason, { broadcast: false, volume });

const captures = new Map();
export const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
export const lerp = (from, to, t) => from + (to - from) * t;
export const easeOut = t => 1 - (1 - t) ** 3;

function tokenOf(sceneId, tokenId) {
  if (canvas?.scene?.id !== sceneId) {
    return null;
  }
  return canvas.tokens?.get(tokenId) ?? null;
}

// Tokens hidden on this screen. Foundry shows a token again each time it refreshes it, so the hiding is put back after.
const hiddenTokens = new WeakSet();
let keepingHidden = false;

function keepHidden(token) {
  if (!hiddenTokens.has(token)) {
    return;
  }
  token.renderable = false;
  if (token.mesh) {
    token.mesh.renderable = false;
  }
}

// Only on this screen: the token's image and its frame, bars and name.
export function setShown(token, shown) {
  if (!token || token.destroyed) {
    return;
  }
  if (!keepingHidden) {
    keepingHidden = true;
    Hooks.on("refreshToken", keepHidden);
  }
  if (shown) {
    hiddenTokens.delete(token);
  } else {
    hiddenTokens.add(token);
  }
  token.renderable = shown;
  if (token.mesh) {
    token.mesh.renderable = shown;
  }
}

export function animate(duration, step) {
  return new Promise(resolve => {
    const start = performance.now();
    const tick = () => {
      const t = Math.min(1, (performance.now() - start) / duration);
      step(t);
      if (t >= 1) {
        canvas.app.ticker.remove(tick);
        resolve();
      }
    };
    canvas.app.ticker.add(tick);
  });
}

export function flash(layer, { x, y }, radius, color = 0xffffff) {
  const ring = new globalThis.PIXI.Graphics();
  ring.beginFill(color, 1).drawCircle(0, 0, radius).endFill();
  ring.position.set(x, y);
  layer.addChild(ring);
  return animate(300, t => {
    ring.scale.set(lerp(0.3, 1.4, easeOut(t)));
    ring.alpha = 1 - t;
  }).then(() => ring.destroy());
}

/**
 * The ball's shadow on the ground: a dark oval under its bottom edge, a touch to the right as the light comes from the
 * top left. Soft-edged by stacking fainter, wider ovals (a blur filter does not draw on this layer).
 * In flight it stays on the ground under the ball, smaller and fainter the higher the ball goes.
 */
export function groundShadow(size) {
  const shadow = new globalThis.PIXI.Graphics();
  for (const spread of [1, 0.8, 0.6, 0.4]) {
    shadow
      .beginFill(0x000000, 0.22)
      .drawEllipse(0, 0, size * 0.5 * spread, size * 0.18 * spread)
      .endFill();
  }
  return shadow;
}

function placeShadow(capture, ground, lift = 0) {
  const { shadow, size } = capture;
  if (!shadow || shadow.destroyed) {
    return;
  }
  shadow.position.set(ground.x + size * 0.1, ground.y + size * 0.45);
  shadow.scale.set(1 - lift * 0.45);
  shadow.alpha = 1 - lift * 0.6;
}

function removeBall(capture) {
  capture.ball.destroy();
  capture.shadow?.destroy();
}

function star(size, color) {
  const points = [];
  for (let i = 0; i < 10; i += 1) {
    const angle = (Math.PI / 5) * i - Math.PI / 2;
    const reach = i % 2 ? size * 0.45 : size;
    points.push(Math.cos(angle) * reach, Math.sin(angle) * reach);
  }
  return new globalThis.PIXI.Graphics().beginFill(color, 1).drawPolygon(points).endFill();
}

// Bits flying out from `at` and fading: stars for a catch, shards of the shell for a burst.
export function scatter(layer, at, pieces, reach, duration) {
  const flying = pieces.map((piece, index) => {
    const angle = (Math.PI * 2 * index) / pieces.length + Math.random() * 0.4;
    piece.position.set(at.x, at.y);
    layer.addChild(piece);
    return {
      piece,
      angle,
      spin: (Math.random() - 0.5) * 6,
      reach: reach * (0.7 + Math.random() * 0.5),
    };
  });
  return animate(duration, t => {
    for (const { piece, angle, spin, reach: far } of flying) {
      piece.position.set(
        at.x + Math.cos(angle) * far * easeOut(t),
        at.y + Math.sin(angle) * far * easeOut(t) - 10 * Math.sin(t * Math.PI),
      );
      piece.rotation = spin * t;
      piece.alpha = 1 - t * t;
    }
  }).then(() => flying.forEach(({ piece }) => piece.destroy()));
}

/**
 * Stage one: `from` is where the ball leaves (the trainer's token, or above the Pokémon when the trainer is not on the
 * scene). The ball then rocks until finishCapture or cancelCapture.
 */
export async function startCapture(cardId, { sceneId, tokenId, ballId, from = null }) {
  const token = tokenOf(sceneId, tokenId);
  if (!token || captures.has(cardId) || reducedMotion()) {
    return;
  }
  const layer = canvas.interface;
  // The sprite covers the Pokémon, but never more than one square: past Medium the ball stays Medium.
  const box = Math.min(token.w, token.h, canvas.grid.size);
  const size = box * SPRITE_FILL;
  // Not awaited: Foundry holds sounds back until this tab's first click, and the ball must fly anyway.
  void preloadTrainerBattleSfx(CAPTURE_SOUNDS);
  const texture = await foundry.canvas.loadTexture(pokeBallSprite(ballId));
  if (!texture || token.destroyed) {
    return;
  }
  texture.baseTexture.scaleMode = globalThis.PIXI.SCALE_MODES.NEAREST;
  const ball = new globalThis.PIXI.Sprite(texture);
  ball.anchor.set(0.5);
  ball.width = ball.height = box;
  const base = ball.scale.x;
  const target = token.center;
  const start = from ?? {
    x: target.x - canvas.grid.size * 1.5,
    y: target.y - canvas.grid.size * 2.5,
  };
  ball.position.set(start.x, start.y);
  const shadow = groundShadow(size);
  layer.addChild(shadow, ball);
  let landed;
  const capture = {
    ball,
    shadow,
    size,
    box,
    token,
    base,
    landed: new Promise(resolve => {
      landed = resolve;
    }),
  };
  placeShadow(capture, start, 0.4);
  captures.set(cardId, capture);
  capture.timeout = setTimeout(() => cancelCapture(cardId), GIVE_UP_MS);
  sound("throw");

  const arc = Math.max(canvas.grid.size, Math.hypot(target.x - start.x, target.y - start.y) * 0.35);
  await animate(FLIGHT_MS, t => {
    if (ball.destroyed) {
      return;
    }
    const along = easeOut(t);
    const ground = { x: lerp(start.x, target.x, along), y: lerp(start.y, target.y, along) };
    ball.position.set(ground.x, ground.y - Math.sin(t * Math.PI) * arc);
    placeShadow(capture, ground, Math.sin(t * Math.PI));
    ball.rotation = t * Math.PI * 3;
    ball.scale.set(base * (1 + Math.sin(t * Math.PI) * 0.35));
  });
  if (captures.get(cardId) !== capture) {
    landed();
    return;
  }
  setShown(token, false);
  sound("recall");
  void flash(layer, target, box * 0.6);
  await animate(DROP_MS, t => {
    if (ball.destroyed) {
      return;
    }
    ball.rotation = 0;
    ball.scale.set(base * lerp(1.25, 1, easeOut(t)));
    placeShadow(capture, target, lerp(0.25, 0, easeOut(t)));
  });
  if (captures.get(cardId) === capture) {
    rock(cardId);
  }
  landed();
}

// Three rocks, a pause, again: the Pokémon struggling inside.
function rock(cardId) {
  const capture = captures.get(cardId);
  if (!capture) {
    return;
  }
  const start = performance.now();
  const home = capture.ball.position.clone();
  let wobbles = 0;
  capture.tick = () => {
    const elapsed = (performance.now() - start) / 1000;
    const time = elapsed % 2.1;
    // One knock at the start of each rock, counted across rounds.
    const rocked = Math.floor(elapsed / 2.1) * 3 + (time < 1.5 ? Math.floor(time / 0.5) + 1 : 3);
    if (rocked > wobbles && wobbles < WOBBLE_SOUNDS) {
      wobbles = rocked;
      sound("wobble", WOBBLE_VOLUME);
    }
    const swing = time < 1.5 ? Math.sin((time / 0.5) * Math.PI * 2) * 0.32 : 0;
    capture.ball.rotation = swing;
    capture.ball.position.set(home.x + swing * capture.box * 0.08, home.y);
    // Rocking, the ball touches the ground off its centre: the shadow slides with it and narrows a little.
    placeShadow(capture, capture.ball.position, Math.abs(swing) * 0.25);
  };
  canvas.app.ticker.add(capture.tick);
}

function stopRocking(capture) {
  clearTimeout(capture.timeout);
  if (capture.tick) {
    canvas.app.ticker.remove(capture.tick);
  }
  capture.ball.rotation = 0;
}

// Stage two, once the result shows in chat. A client that missed stage one (it joined later) sees just the ending.
export async function finishCapture(cardId, success, { sceneId, tokenId, ballId }) {
  if (!captures.has(cardId)) {
    await startCapture(cardId, {
      sceneId,
      tokenId,
      ballId,
      from: tokenOf(sceneId, tokenId)?.center,
    });
  }
  const capture = captures.get(cardId);
  if (!capture) {
    return;
  }
  // The result can come in while the ball is still in the air: it lands first.
  await capture.landed;
  if (captures.get(cardId) !== capture) {
    return;
  }
  captures.delete(cardId);
  stopRocking(capture);
  const { ball, token, base, box } = capture;
  const at = { x: ball.position.x, y: ball.position.y };
  const layer = canvas.interface;
  if (success) {
    sound("wobble", WOBBLE_VOLUME);
    await animate(350, t => ball.scale.set(base * (1 + Math.sin(t * Math.PI) * 0.08)));
    const stars = Array.from({ length: 7 }, (_, index) =>
      star(box * 0.09, [0xffe066, 0xfff4b8, 0xffffff][index % 3]),
    );
    sound("caught");
    void scatter(layer, at, stars, box * 0.7, 900);
    await animate(900, t => {
      ball.alpha = 1 - t;
      if (!capture.shadow.destroyed) {
        capture.shadow.alpha = 1 - t;
      }
    });
    removeBall(capture);
    return;
  }
  await animate(220, t => {
    ball.rotation = Math.sin(t * Math.PI * 8) * 0.5;
  });
  const shards = Array.from({ length: 14 }, (_, index) =>
    new globalThis.PIXI.Graphics()
      .beginFill([0xdc2f26, 0xf2f0ea, 0x26262a][index % 3], 1)
      .drawPolygon([0, -6, 5, 4, -4, 3])
      .endFill(),
  );
  sound("deploy");
  void flash(layer, at, box * 0.75, 0xfff4d6);
  void scatter(layer, at, shards, box * 0.9, 650);
  removeBall(capture);
  setShown(token, true);
  if (token && !token.destroyed && token.mesh) {
    await animate(300, t => {
      token.mesh.alpha = t;
    });
    token.renderFlags?.set({ refreshVisibility: true });
  }
}

// The roll never came, the card was deleted or the canvas is going away: the Pokémon is back, the ball gone.
export function cancelCapture(cardId) {
  const capture = captures.get(cardId);
  if (!capture) {
    return;
  }
  captures.delete(cardId);
  stopRocking(capture);
  removeBall(capture);
  setShown(capture.token, true);
}

export function cancelAllCaptures() {
  for (const cardId of [...captures.keys()]) {
    cancelCapture(cardId);
  }
}
