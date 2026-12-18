import { isAuthority } from "../core/foundry-runtime.mjs";
import { escapeHtml } from "../core/html.mjs";
import { byLanguage, getLanguage } from "../core/i18n.mjs";

/**
 * Destiny Bond (its effect, on the target that failed the save, comes from modifier-effects and lasts while its
 * user concentrates): half of any damage its user takes (rounded down) also hits the bonded target, typeless.
 */

const MODULE_ID = "poke5e-local";

const bondsOf = (user, actors) =>
  actors.filter(actor =>
    Array.from(actor?.effects ?? []).some(
      effect =>
        !effect.disabled &&
        effect.getFlag?.(MODULE_ID, "kind") === "pokemon-modifier" &&
        effect.getFlag(MODULE_ID, "sourceMove") === "destiny-bond" &&
        effect.getFlag(MODULE_ID, "sourceActorUuid") === user.uuid,
    ),
  );
const sceneActors = () => [
  ...new Set((canvas?.tokens?.placeables ?? []).map(token => token.actor).filter(Boolean)),
];

// dnd5e.damageActor (every client; the active GM acts): the bonded targets take half, typeless.
export async function onDamageActor(user, changes, actors = sceneActors()) {
  const shared = Math.floor(-Number(changes?.total ?? 0) / 2);
  if (!isAuthority() || shared <= 0) {
    return;
  }
  for (const target of bondsOf(user, actors)) {
    if (target === user) {
      continue;
    }
    await target.applyDamage(shared);
    await ChatMessage.implementation.create({
      speaker: ChatMessage.implementation.getSpeaker({ actor: user }),
      content: `<div class="poke5e-turn-message">${byLanguage(
        getLanguage(),
        `Destiny Bond: <strong>${escapeHtml(target.name)}</strong> takes ${shared} damage.`,
        `Mismo Destino: <strong>${escapeHtml(target.name)}</strong> recibe ${shared} de daño.`,
      )}</div>`,
    });
  }
}

let registered = false;

export function registerDestinyBondMove() {
  if (registered) {
    return;
  }
  registered = true;
  Hooks.on("dnd5e.damageActor", (actor, changes) => {
    void onDamageActor(actor, changes).catch(error =>
      console.error(`[${MODULE_ID}] destiny bond`, error),
    );
  });
}
