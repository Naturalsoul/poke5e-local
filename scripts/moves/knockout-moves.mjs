import { originatingMoveItem } from "../combat/damage-engine.mjs";
import { pokemonTypes } from "../combat/status-runtime.mjs";
import { endOfNextTurnFlags } from "../combat/turn-duration-runtime.mjs";
import { escapeHtml } from "../core/html.mjs";
import { byLanguage, getLanguage } from "../core/i18n.mjs";
import { resolveMoveAbility } from "../import/move-damage-builder.mjs";
import { messageRollShown } from "../ui/chat-roll-display.mjs";

/**
 * Knockout Moves and the Moves that react to one.
 * - Horn Drill, Guillotine, Sheer Cold, Fissure: their usage card rolls the d20 on the user's client; on a 20 the
 *   target's current HP is posted as a damage roll with dnd5e's apply buttons. A target 10 levels above the user, and
 *   a Flying target of Fissure, are named instead.
 * - Fell Stinger: when its damage makes the target faint, the user adds its Move modifier again to attacks and damage
 *   until the end of its next turn.
 * shortcut: Fissure's difficult terrain is the GM's; Fell Stinger's bonus also covers the rest of the current turn.
 */

const MODULE_ID = "poke5e-local";
const KNOCKOUTS = new Set(["horn-drill", "guillotine", "sheer-cold", "fissure"]);

const moveIdOf = item =>
  item?.getFlag?.(MODULE_ID, "kind") === "move" ? item.getFlag(MODULE_ID, "sourceId") : null;
const levelOf = actor => Math.max(1, Number(actor?.getFlag?.(MODULE_ID, "level")) || 1);
const hp = actor => actor?.system?.attributes?.hp ?? {};
const actorOf = uuid => {
  const found = uuid ? fromUuidSync(uuid, { strict: false }) : null;
  return found?.actor ?? found;
};

// Why a knockout can't land on this target, or null.
export function knockoutBlocked(moveId, user, target) {
  const language = getLanguage();
  if (levelOf(target) >= levelOf(user) + 10) {
    return byLanguage(language, "10 or more levels above", "10 niveles o más por encima");
  }
  if (moveId === "fissure" && pokemonTypes(target).includes("flying")) {
    return byLanguage(language, "Flying type", "tipo Volador");
  }
  return null;
}

// createChatMessage (the user who used it): roll the d20 and, on a 20, post the knockout.
export async function onCreateUsageMessage(message) {
  const item = message.type === "usage" ? message.getAssociatedItem?.() : null;
  const moveId = moveIdOf(item);
  if (!KNOCKOUTS.has(moveId) || message.author?.id !== game.user?.id) {
    return;
  }
  const language = getLanguage();
  const speaker = ChatMessage.implementation.getSpeaker({ actor: item.actor });
  const roll = await new Roll("1d20").evaluate();
  await messageRollShown(await roll.toMessage({ speaker, flavor: escapeHtml(item.name) }));
  const targets = (message.getFlag?.("dnd5e", "targets") ?? [])
    .map(target => actorOf(target.uuid))
    .filter(Boolean);
  if (roll.total !== 20) {
    return;
  }
  for (const target of targets) {
    const blocked = knockoutBlocked(moveId, item.actor, target);
    if (blocked) {
      await ChatMessage.implementation.create({
        speaker,
        content: `<p>${escapeHtml(item.name)}: ${escapeHtml(target.name)} — ${byLanguage(language, "no effect", "no tiene efecto")} (${blocked}).</p>`,
      });
      continue;
    }
    const total = (Number(hp(target).value) || 0) + (Number(hp(target).temp) || 0);
    const damage = await new CONFIG.Dice.DamageRoll(String(total), {}, {}).evaluate();
    await damage.toMessage({
      speaker,
      flavor: byLanguage(
        language,
        `${escapeHtml(item.name)}: ${escapeHtml(target.name)} faints`,
        `${escapeHtml(item.name)}: ${escapeHtml(target.name)} se debilita`,
      ),
      flags: { dnd5e: { roll: { type: "damage" } } },
    });
  }
}

// dnd5e.applyDamage (on the client that applied it): a faint from Fell Stinger powers up its user.
export async function onApplyDamage(target, amount, options) {
  const move = originatingMoveItem(options);
  const user = move?.actor;
  if (
    moveIdOf(move) !== "fell-stinger" ||
    !(Number(amount) > 0) ||
    Number(hp(target).value) > 0 ||
    !user?.isOwner
  ) {
    return;
  }
  const ability = resolveMoveAbility(move.getFlag(MODULE_ID, "moveDefinition") ?? {}, user);
  const mod = Number(user.system?.abilities?.[ability]?.mod) || 0;
  if (mod <= 0) {
    return;
  }
  const changes = ["mwak", "rwak", "msak", "rsak"].flatMap(key =>
    ["attack", "damage"].map(kind => ({
      key: `system.bonuses.${key}.${kind}`,
      mode: CONST.ACTIVE_EFFECT_MODES.ADD,
      value: String(mod),
      priority: 20,
    })),
  );
  await user.createEmbeddedDocuments("ActiveEffect", [
    {
      name: `${move.name} — +${mod}`,
      img: move.img,
      changes,
      duration: {},
      flags: {
        [MODULE_ID]: {
          kind: "pokemon-modifier",
          sourceMove: "fell-stinger",
          removeOnCombatEnd: true,
          ...endOfNextTurnFlags(),
        },
      },
    },
  ]);
}

let registered = false;

export function registerKnockoutMoves() {
  if (registered) {
    return;
  }
  registered = true;
  const logged = promise =>
    void promise.catch(error => console.error(`[${MODULE_ID}] knockout`, error));
  Hooks.on("createChatMessage", message => logged(onCreateUsageMessage(message)));
  Hooks.on("dnd5e.applyDamage", (actor, amount, options) =>
    logged(onApplyDamage(actor, amount, options)),
  );
}
