/* ============================================================
 * DEPLOY INITIATIVE PROMPT
 *
 * A Pokémon deployed while a combat waits to start gets a card whispered to its owners and the GM,
 * with a button that rolls its initiative and adds it to that combat.
 * ============================================================ */

const MODULE_ID = "poke5e-local";
const FLAG = "deployInitiative";

const TEXT = {
  ready: {
    en: "<strong>{name}</strong> is on the field. Roll its initiative for the upcoming battle.",
    es: "<strong>{name}</strong> está en el campo. Tira su iniciativa para el combate que va a empezar.",
  },
  roll: { en: "Roll initiative", es: "Tirar iniciativa" },
  otherCombat: {
    en: "That combat is no longer the active one.",
    es: "Ese combate ya no es el activo.",
  },
};

const text = key => TEXT[key][game.settings.get(MODULE_ID, "language") === "en" ? "en" : "es"];
const escape = value =>
  String(value ?? "").replace(/[&<>"']/g, character => `&#${character.charCodeAt(0)};`);

// Fires on the client that deployed, after the token exists. A switch keeps the outgoing combatant, so only "deploy".
export async function promptDeployInitiative({ incoming, reason }) {
  const combat = game.combat;
  // The party dialog can mark a Pokémon active without a token, and initiative needs one.
  if (reason !== "deploy" || !combat || combat.started || !incoming?.getActiveTokens?.().length) {
    return;
  }
  await ChatMessage.implementation.create({
    speaker: ChatMessage.implementation.getSpeaker({ actor: incoming }),
    whisper: game.users
      .filter(user => incoming.testUserPermission(user, "OWNER"))
      .map(user => user.id),
    flags: { [MODULE_ID]: { [FLAG]: { actorUuid: incoming.uuid, combatId: combat.id } } },
    content: `<div class="poke5e-turn-message"><p>${text("ready").replace("{name}", escape(incoming.name))}</p>
      <button type="button" data-action="poke5e-deploy-initiative">
        <i class="fa-solid fa-dice-d20" aria-hidden="true"></i> ${escape(text("roll"))}
      </button></div>`,
  });
}

function onRenderChatMessage(message, html) {
  const data = message.getFlag?.(MODULE_ID, FLAG);
  const button = data && html.querySelector('[data-action="poke5e-deploy-initiative"]');
  if (!button) {
    return;
  }
  const actor = fromUuidSync(data.actorUuid, { strict: false });
  const rolled = () =>
    game.combats
      ?.get(data.combatId)
      ?.combatants.some(combatant => combatant.actor === actor && combatant.initiative !== null);
  button.disabled = !actor?.isOwner || rolled();
  button.addEventListener("click", async () => {
    if (game.combat?.id !== data.combatId) {
      ui.notifications.warn(text("otherCombat"));
      return;
    }
    button.disabled = true;
    try {
      await actor.rollInitiativeDialog();
    } catch (error) {
      ui.notifications.warn(error.message);
    }
    button.disabled = rolled();
  });
}

export function registerDeployInitiativePrompt() {
  Hooks.on(
    "poke5ePokemonSwitched",
    event =>
      void promptDeployInitiative(event).catch(error =>
        console.error(`[${MODULE_ID}] deploy initiative`, error),
      ),
  );
  Hooks.on("dnd5e.renderChatMessage", onRenderChatMessage);
}
