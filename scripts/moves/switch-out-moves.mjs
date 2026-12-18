import { escapeHtml } from "../core/html.mjs";
import { byLanguage, getLanguage } from "../core/i18n.mjs";
import { partyHudActions } from "../trainer/party-hud-entries.mjs";
import { runTrainerPokemonCommand } from "../trainer/trainer-command-actions.mjs";
import { getPokemonTrainerUuid, getTrainerPartyState } from "../trainer/trainer-party-service.mjs";
import { messageRollShown } from "../ui/chat-roll-display.mjs";

/**
 * U-turn and Volt Switch: once the attack is shown, the trainer gets a whispered card with one button per Pokémon
 * that can come in; clicking it switches as a free action, through the party HUD's same command.
 * shortcut: a rival's Pokémon (no trainer sheet) is switched by the GM from the rival panel.
 */

const MODULE_ID = "poke5e-local";
const FLAG = "switchOut";
export const SWITCH_OUT_MOVES = new Set(["u-turn", "volt-switch"]);

const moveIdOf = item =>
  item?.getFlag?.(MODULE_ID, "kind") === "move" ? item.getFlag(MODULE_ID, "sourceId") : null;
const actorOf = uuid => (uuid ? fromUuidSync(uuid, { strict: false }) : null);
const fainted = actor => {
  const { value = 0, max = 0 } = actor?.system?.attributes?.hp ?? {};
  return Number(max) > 0 && Number(value) <= 0;
};

// The Pokémon that can take the user's place: the bench, as the party HUD offers it.
export function benchFor(trainer, pokemon) {
  const state = getTrainerPartyState(trainer);
  return partyHudActions({
    uuid: pokemon.uuid,
    active: state.activePokemonUuids,
    party: state.pokemonUuids,
    maxActive: state.activePokemonUuids.length,
    fainted: uuid => fainted(actorOf(uuid)),
  })
    .filter(entry => entry.action === "switch")
    .map(entry => actorOf(entry.incoming))
    .filter(Boolean);
}

export function switchCardContent(pokemon, bench, language = getLanguage()) {
  const name = escapeHtml(pokemon.name);
  if (!bench.length) {
    return byLanguage(
      language,
      `<p><strong>${name}</strong> has no one to switch with.</p>`,
      `<p><strong>${name}</strong> no tiene con quién cambiarse.</p>`,
    );
  }
  const head = byLanguage(
    language,
    `<p><strong>${name}</strong> switches out (free action). Who comes in?</p>`,
    `<p><strong>${name}</strong> se retira (acción gratuita). ¿Quién entra?</p>`,
  );
  const buttons = bench
    .map(
      actor =>
        `<button type="button" data-switch-in="${escapeHtml(actor.uuid)}">${escapeHtml(actor.name)}</button>`,
    )
    .join("");
  return `${head}<div class="poke5e-switch-out">${buttons}</div>`;
}

// dnd5e.rollAttack (on the roller's client): after Dice So Nice shows the attack, offer the switch.
export async function onRollAttack(rolls, { subject } = {}) {
  const pokemon = subject?.item?.actor;
  const trainer = actorOf(getPokemonTrainerUuid(pokemon));
  if (
    !SWITCH_OUT_MOVES.has(moveIdOf(subject?.item)) ||
    !game.combat?.started ||
    !trainer ||
    !getTrainerPartyState(trainer).activePokemonUuids.includes(pokemon.uuid)
  ) {
    return;
  }
  await messageRollShown(rolls?.[0]?.parent);
  const owners = game.users.filter(
    user => user.isGM || trainer.testUserPermission?.(user, "OWNER"),
  );
  await ChatMessage.implementation.create({
    speaker: ChatMessage.implementation.getSpeaker({ actor: pokemon }),
    whisper: owners.map(user => user.id),
    content: `<div class="poke5e-turn-message">${switchCardContent(pokemon, benchFor(trainer, pokemon))}</div>`,
    flags: { [MODULE_ID]: { [FLAG]: { trainerUuid: trainer.uuid, outgoingUuid: pokemon.uuid } } },
  });
}

async function switchIn(message, incomingUuid) {
  const data = message.getFlag(MODULE_ID, FLAG);
  const trainer = actorOf(data?.trainerUuid);
  const outgoing = actorOf(data?.outgoingUuid);
  const incoming = actorOf(incomingUuid);
  if (!trainer || !outgoing || !incoming || data.done) {
    return;
  }
  await runTrainerPokemonCommand({ trainer, pokemon: incoming, action: "switch", outgoing });
  if (message.isOwner) {
    await message.setFlag(MODULE_ID, FLAG, { ...data, done: true });
  }
}

// dnd5e.renderChatMessage: the card's buttons switch once; afterwards they stay disabled.
export function onRenderChatMessage(message, html) {
  const data = message.getFlag?.(MODULE_ID, FLAG);
  if (!data) {
    return;
  }
  for (const button of html.querySelectorAll?.("[data-switch-in]") ?? []) {
    button.disabled = Boolean(data.done);
    button.addEventListener("click", () => {
      button.disabled = true;
      void switchIn(message, button.dataset.switchIn).catch(error => {
        button.disabled = false;
        console.error(`[${MODULE_ID}] switch out`, error);
        ui.notifications.error(error?.message ?? String(error));
      });
    });
  }
}

let registered = false;

export function registerSwitchOutMoves() {
  if (registered) {
    return;
  }
  registered = true;
  Hooks.on(
    "dnd5e.rollAttack",
    (rolls, data) =>
      void onRollAttack(rolls, data).catch(error =>
        console.error(`[${MODULE_ID}] switch out`, error),
      ),
  );
  Hooks.on("dnd5e.renderChatMessage", onRenderChatMessage);
}
