const MODULE_ID = "poke5e-local";

const SFX_ASSET_ROOT = `modules/${MODULE_ID}/assets/audio/sfx`;

const SFX_VOLUME = 0.1;

const SFX_PATHS = {
  deploy: `${SFX_ASSET_ROOT}/pokeball-deploy.mp3`,

  recall: `${SFX_ASSET_ROOT}/pokeball-recall.mp3`,

  throw: `${SFX_ASSET_ROOT}/pokeball-throw.ogg`,

  wobble: `${SFX_ASSET_ROOT}/pokeball-wobble.wav`,

  caught: `${SFX_ASSET_ROOT}/pokeball-caught.ogg`,
};

export const preloadTrainerBattleSfx = reasons =>
  Promise.all(
    reasons.map(reason =>
      foundry.audio.AudioHelper.preloadSound(SFX_PATHS[reason]).catch(() => null),
    ),
  );

export async function playTrainerBattleSfx(reason, { broadcast = true, volume = SFX_VOLUME } = {}) {
  const src = SFX_PATHS[reason];

  if (!src) {
    return false;
  }

  try {
    await foundry.audio.AudioHelper.preloadSound(src);

    foundry.audio.AudioHelper.play(
      {
        src,

        autoplay: true,

        loop: false,

        channel: "interface",

        volume,
      },

      broadcast,
    );

    return true;
  } catch {
    /*
     * Un archivo de audio ausente
     * nunca debe bloquear una acción
     * Trainer.
     */

    return false;
  }
}
