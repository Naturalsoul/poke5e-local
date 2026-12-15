import { isPokemonActor } from "../trainer/trainer-party-service.mjs";
import { subscribeAttackOutcome } from "../combat/attack-outcome-engine.mjs";
import { messageRollShown } from "../ui/chat-roll-display.mjs";
import { hasPokemonStatus } from "../combat/status-runtime.mjs";

/* ============================================================
 * REACTION MOVE REMINDERS
 *
 * Every attack roll against a Pokémon that knows a Move it can answer with as a reaction
 * (Protect, Withdraw, Counter, Noble Roar…) whispers the list to its owners and the GM.
 * The player decides and applies the reaction by hand.
 * ============================================================ */

const MODULE_ID = "poke5e-local";
const SOCKET_CHANNEL = `module.${MODULE_ID}`;
const REMINDER = "reaction-move-reminder";

// Which attacks each Move answers: any, melee or ranged.
export const REACTION_MOVES = Object.freeze({
  attract: "any",
  "baby-doll-eyes": "any",
  "baneful-bunker": "any",
  captivate: "any",
  detect: "any",
  encore: "any",
  "kings-shield": "any",
  "me-first": "any",
  "noble-roar": "any",
  obstruct: "any",
  protect: "any",
  "quick-guard": "any",
  "shed-tail": "any",
  shelter: "any",
  spite: "any",
  torment: "any",
  withdraw: "any",
  comeuppance: "melee",
  counter: "melee",
  electrify: "melee",
  "metal-burst": "melee",
  reflect: "melee",
  revenge: "melee",
  "silk-trap": "melee",
  "spiky-shield": "melee",
  spore: "melee",
  "stun-spore": "melee",
  "sucker-punch": "melee",
  "upper-hand": "melee",
  "light-screen": "ranged",
  "mirror-coat": "ranged",
  thunderclap: "ranged",
});

const en = () => game.settings.get(MODULE_ID, "language") === "en";
const escape = value =>
  String(value ?? "").replace(/[&<>"']/g, character => `&#${character.charCodeAt(0)};`);
const moveId = item =>
  item?.getFlag?.(MODULE_ID, "kind") === "move" ? item.getFlag(MODULE_ID, "sourceId") : null;
const ppLeft = item =>
  !Number(item.system?.uses?.max) ||
  Number(item.system.uses.spent ?? 0) < Number(item.system.uses.max);
const actorFrom = uuid => {
  const document = uuid ? fromUuidSync(uuid, { strict: false }) : null;
  return document?.actor ?? document;
};

// Confused blocks reactions; Asleep, Frozen and the confusion turn lock add Incapacitated.
const cannotReact = pokemon =>
  pokemon?.statuses?.has?.("incapacitated") || hasPokemonStatus(pokemon, "confused");

// The Moves with PP left this Pokémon could react with against an attack of this kind ("melee", "ranged" or other).
export function reactionMovesFor(pokemon, attackKind) {
  if (cannotReact(pokemon)) {
    return [];
  }
  return Array.from(pokemon?.items ?? []).filter(item => {
    const answers = REACTION_MOVES[moveId(item)];
    return answers && ppLeft(item) && (answers === "any" || answers === attackKind);
  });
}

export function reminderContent(pokemon, attackName, moves) {
  const [who, what] = [pokemon.name, attackName].map(escape);
  const names = moves.map(move => `<strong>${escape(move.name)}</strong>`).join(", ");
  return en()
    ? `<p><strong>${who}</strong> is targeted by <strong>${what}</strong>.</p><p>It can react with: ${names}.</p>`
    : `<p><strong>${who}</strong> es objetivo de <strong>${what}</strong>.</p><p>Puede reaccionar con: ${names}.</p>`;
}

async function whisperReminder(pokemon, attackName, attackKind) {
  const moves = reactionMovesFor(pokemon, attackKind);
  if (!moves.length) {
    return;
  }
  await ChatMessage.implementation.create({
    speaker: ChatMessage.implementation.getSpeaker({ actor: pokemon }),
    whisper: game.users
      .filter(user => user.isGM || pokemon.testUserPermission(user, "OWNER"))
      .map(user => user.id),
    content: `<div class="poke5e-turn-message poke5e-reaction-reminder">${reminderContent(pokemon, attackName, moves)}</div>`,
  });
}

const attackKindOf = activity => activity?.attack?.type?.value ?? activity?.attack?.type ?? null;

export async function onAttackOutcome(outcome, context) {
  const pokemon = actorFrom(outcome?.targetActorUuid);
  const attackKind = attackKindOf(context?.activity);
  if (!isPokemonActor(pokemon) || !reactionMovesFor(pokemon, attackKind).length) {
    return;
  }
  await messageRollShown(context.roll?.parent);
  const attackName = context.activity?.item?.name ?? "";
  // A whisper is also shown to its author, so a player attacking someone else's Pokémon hands it to the GM.
  if (game.user.isGM || pokemon.isOwner) {
    await whisperReminder(pokemon, attackName, attackKind);
    return;
  }
  const gm = game.users.activeGM;
  if (gm) {
    game.socket.emit(SOCKET_CHANNEL, {
      type: REMINDER,
      targetGmId: gm.id,
      pokemonUuid: pokemon.uuid,
      attackName,
      attackKind,
    });
  }
}

// The active GM writes the whisper a player's attack asked for.
export async function onReminderRequest(payload) {
  if (payload?.type !== REMINDER || payload.targetGmId !== game.user.id) {
    return;
  }
  const pokemon = actorFrom(payload.pokemonUuid);
  if (isPokemonActor(pokemon)) {
    await whisperReminder(pokemon, String(payload.attackName ?? ""), payload.attackKind ?? null);
  }
}

let registered = false;

export function registerReactionMoveReminders() {
  if (registered) {
    return;
  }
  registered = true;
  subscribeAttackOutcome(onAttackOutcome);
  Hooks.once("ready", () =>
    game.socket.on(SOCKET_CHANNEL, payload => void onReminderRequest(payload)),
  );
}
