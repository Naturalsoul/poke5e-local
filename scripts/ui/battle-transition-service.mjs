import { escapeHtml } from "../core/html.mjs";

const MODULE_ID = "poke5e-local";

const SOCKET_CHANNEL = `module.${MODULE_ID}`;

const SOCKET_MESSAGE_TYPE = "battle-transition";

const OVERLAY_CLASS = "poke5e-battle-transition";

const VIDEO_CLASS = "poke5e-battle-transition__video";

const TRANSITIONS = Object.freeze({
  // Two bars cross the screen, as at the start of a gym leader battle in Gen 3. Drawn in CSS, no video.
  barras: {
    bars: true,

    fallbackDuration: 2600,
  },

  // The rival on top, facing left; the party below, facing right. Sprites from the Team Rocket hack ROM.
  "diana-vs-peloton-6": {
    bars: true,

    fallbackDuration: 3800,

    top: { tag: "Rival", label: "Diana", sprites: ["diana-oak"] },

    bottom: {
      label: "Team Rocket: Pelotón #6",
      sprites: ["khazul", "flinker", "syla", "seraphina"],
    },
  },

  // The Cónsul Selphy video's VS panels, redrawn in CSS: the rival's panel arrives split in two, Team Rocket's below, then VS.
  "diana-vs-peloton-6-panel": {
    bars: true,

    style: "vs",

    fallbackDuration: 4400,

    top: { label: "Diana", tag: "Laboratorio Oak", sprites: ["diana-oak"] },

    bottom: {
      label: "Pelotón #6",
      tag: "Equipo Rocket",
      sprites: ["khazul", "flinker", "syla", "seraphina"],
    },
  },

  "consul-selphy-vs-peloton-6": {
    src:
      "modules/poke5e-local/" + "assets/transitions/battles/" + "consul-selphy-vs-peloton-6.webm",

    fallbackDuration: 6000,
  },

  "peloton-7-vs-peloton-6": {
    src: "modules/poke5e-local/" + "assets/transitions/battles/" + "peloton-7-vs-peloton-6.webm",

    cacheVersion: "20260901-1",

    fallbackDuration: 6000,
  },
});

let registered = false;

let activeCleanup = null;

/* ============================================================
 * REGISTER
 * ============================================================ */

export function registerBattleTransitionService() {
  if (registered) {
    return;
  }

  registered = true;

  Hooks.once("ready", () => {
    // Sprites load ahead, so they are there when their bar slides in.
    for (const transition of Object.values(TRANSITIONS)) {
      for (const sprite of [transition.top, transition.bottom].flatMap(bar => bar?.sprites ?? [])) {
        new Image().src = spriteSource(sprite);
      }
    }

    game.socket.on(SOCKET_CHANNEL, payload => {
      if (payload?.type !== SOCKET_MESSAGE_TYPE) {
        return;
      }

      /*
       * El cliente que originó la transición
       * ya la reproduce localmente.
       *
       * Si el servidor devuelve el socket también
       * al emisor, evitamos reiniciar su vídeo.
       */

      if (payload.senderId === game.user.id) {
        return;
      }

      void receiveTransition(payload);
    });
  });
}

/* ============================================================
 * PUBLIC API
 * ============================================================ */

export async function playBattleTransition(transitionId) {
  if (!game.user.isGM) {
    ui.notifications.warn("Solo el GM puede iniciar una transición de combate.");

    return false;
  }

  const sceneId = canvas.scene?.id;

  if (!sceneId) {
    ui.notifications.warn("No hay una escena activa para reproducir la transición.");

    return false;
  }

  const transition = TRANSITIONS[transitionId];

  if (!transition) {
    ui.notifications.error(`Transición desconocida: ${transitionId}`);

    return false;
  }

  const payload = {
    type: SOCKET_MESSAGE_TYPE,

    transitionId,

    sceneId,

    senderId: game.user.id,
  };

  /*
   * Reproducción inmediata para el GM.
   */

  const localPlayback = receiveTransition(payload);

  /*
   * Reproducción para los demás clientes.
   */

  game.socket.emit(SOCKET_CHANNEL, payload);

  await localPlayback;

  return true;
}

/* ============================================================
 * RECEIVE
 * ============================================================ */

async function receiveTransition(payload) {
  const { transitionId, sceneId } = payload;

  if (canvas.scene?.id !== sceneId) {
    return false;
  }

  const transition = TRANSITIONS[transitionId];

  if (!transition) {
    console.warn(`[${MODULE_ID}] Transición desconocida: ${transitionId}`);

    return false;
  }

  return transition.bars ? playBars(transition) : playVideo(transition);
}

/* ============================================================
 * BARS OVERLAY
 * ============================================================ */

const SPRITE_ROOT = "modules/poke5e-local/assets/transitions/battles/sprites/";

const spriteSource = sprite => foundry.utils.getRoute(`${SPRITE_ROOT}${sprite}.png`);

function barMarkup(side, content) {
  if (!content) {
    return `<div class="poke5e-battle-bars__bar poke5e-battle-bars__bar--${side}"></div>`;
  }

  const plate = `<div class="poke5e-battle-bars__plate">${
    content.tag ? `<small>${escapeHtml(content.tag)}</small>` : ""
  }<span>${escapeHtml(content.label)}</span></div>`;

  const crew = `<div class="poke5e-battle-bars__crew">${content.sprites
    .map((sprite, index) => `<img src="${spriteSource(sprite)}" alt="" style="--i: ${index}">`)
    .join("")}</div>`;

  // Top: name on the left, rival on the right. Bottom: party on the left, name on the right.
  return `<div class="poke5e-battle-bars__bar poke5e-battle-bars__bar--${side}">${
    side === "top" ? plate + crew : crew + plate
  }</div>`;
}

function vsMarkup({ top, bottom }) {
  const title = ({ label, tag }) =>
    `<div class="poke5e-vs__title"><span>${escapeHtml(label)}</span><small>${escapeHtml(tag)}</small></div>`;

  const rival = `<div class="poke5e-vs__panel poke5e-vs__panel--rival">
      ${title(top)}
      <div class="poke5e-vs__emblem"></div>
      <img class="poke5e-vs__portrait" src="${spriteSource(top.sprites[0])}" alt="">
    </div>`;

  const crew = bottom.sprites.map(sprite => `<img src="${spriteSource(sprite)}" alt="">`).join("");

  // The rival's panel is drawn twice and cut in half: each half slides in from its own side.
  return `<div class="poke5e-vs__stage">
      <div class="poke5e-vs__rival">
        <div class="poke5e-vs__slice poke5e-vs__slice--upper">${rival}</div>
        <div class="poke5e-vs__slice poke5e-vs__slice--lower" aria-hidden="true">${rival}</div>
      </div>
      <div class="poke5e-vs__panel poke5e-vs__panel--rocket">
        <span class="poke5e-vs__logo">R</span>
        ${title(bottom)}
        <div class="poke5e-vs__crew">${crew}</div>
      </div>
      <div class="poke5e-vs__badge">VS</div>
    </div>`;
}

function playBars(transition) {
  activeCleanup?.();

  const overlay = document.createElement("div");

  const vs = transition.style === "vs";

  overlay.classList.add(OVERLAY_CLASS, vs ? "poke5e-vs" : "poke5e-battle-bars");

  overlay.style.setProperty("--poke5e-bars-duration", `${transition.fallbackDuration}ms`);

  overlay.innerHTML = vs
    ? vsMarkup(transition)
    : `<div class="poke5e-battle-bars__stage">
      ${barMarkup("top", transition.top)}
      <div class="poke5e-battle-bars__seam"></div>
      ${barMarkup("bottom", transition.bottom)}
    </div>`;

  document.body.append(overlay);

  return new Promise(resolve => {
    const finish = result => {
      window.clearTimeout(timer);

      overlay.remove();

      if (activeCleanup === cleanup) {
        activeCleanup = null;
      }

      resolve(result);
    };

    const cleanup = () => finish(false);

    const timer = window.setTimeout(() => finish(true), transition.fallbackDuration);

    activeCleanup = cleanup;
  });
}

/* ============================================================
 * VIDEO OVERLAY
 * ============================================================ */

function playVideo(transition) {
  activeCleanup?.();

  const overlay = document.createElement("div");

  overlay.classList.add(OVERLAY_CLASS);

  const video = document.createElement("video");

  video.classList.add(VIDEO_CLASS);

  /*
   * Muted debe configurarse también como defaultMuted.
   * Esto evita restricciones de autoplay en algunos
   * clientes Chromium.
   */

  video.muted = true;

  video.defaultMuted = true;

  video.playsInline = true;

  video.preload = "auto";

  video.controls = false;

  video.loop = false;

  const routedSource = foundry.utils.getRoute(transition.src);

  const source = transition.cacheVersion
    ? `${routedSource}?v=${encodeURIComponent(transition.cacheVersion)}`
    : routedSource;

  overlay.append(video);

  document.body.append(overlay);

  return new Promise(resolve => {
    let finished = false;

    let started = false;

    let fallbackTimer = null;

    const finish = result => {
      if (finished) {
        return;
      }

      finished = true;

      if (fallbackTimer !== null) {
        window.clearTimeout(fallbackTimer);
      }

      game.video.stop(video);

      video.removeAttribute("src");

      video.load();

      overlay.remove();

      if (activeCleanup === cleanup) {
        activeCleanup = null;
      }

      resolve(result);
    };

    const cleanup = () => finish(false);

    const startPlayback = async () => {
      if (started || finished) {
        return;
      }

      started = true;

      try {
        await game.video.play(video, {
          playing: true,

          loop: false,

          offset: 0,

          volume: 0,
        });
      } catch (error) {
        console.error(`[${MODULE_ID}] Error iniciando transición de combate.`, {
          error,

          src: source,

          readyState: video.readyState,

          networkState: video.networkState,

          mediaError: video.error,
        });

        finish(false);
      }
    };

    activeCleanup = cleanup;

    video.addEventListener("ended", () => finish(true), {
      once: true,
    });

    video.addEventListener(
      "error",
      () => {
        console.error(`[${MODULE_ID}] No se pudo cargar o decodificar la transición.`, {
          src: source,

          readyState: video.readyState,

          networkState: video.networkState,

          mediaError: video.error,

          webmSupport: video.canPlayType("video/webm"),
        });

        finish(false);
      },
      {
        once: true,
      },
    );

    video.addEventListener(
      "canplay",
      () => {
        void startPlayback();
      },
      {
        once: true,
      },
    );

    fallbackTimer = window.setTimeout(cleanup, transition.fallbackDuration);

    /*
     * Asignamos el src al final para que todos
     * los listeners estén registrados antes
     * de comenzar la carga.
     */

    video.src = source;

    video.load();

    /*
     * El recurso puede provenir inmediatamente
     * desde caché —como indica tu 304— y ya
     * encontrarse listo antes de canplay.
     */

    if (video.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA) {
      void startPlayback();
    }
  });
}
