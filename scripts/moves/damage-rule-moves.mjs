import { originatingMoveItem } from "../combat/damage-engine.mjs";

/*
 * Moves that change how their damage lands
 *
 * - False Swipe: a hit that would make the target faint leaves it at 1 HP;
 * - Sonic Boom: always 16 (8 on a successful save), with no resistance, vulnerability, bonus or
 *   reduction; immunity still prevents it;
 * - Light Screen, Reflect and Aurora Veil halve the ranged, melee or any damage their user takes;
 *   Brick Break and Psychic Fangs go through them, and Psychic Fangs ends Aurora Veil.
 */

const MODULE_ID = "poke5e-local";
const SONIC_BOOM_DAMAGE = 16;
const NOT_DAMAGE = new Set(["temphp", "maximum", "healing"]);
const SCREENS = { "light-screen": "ranged", reflect: "melee", "aurora-veil": "any" };
const IGNORES_SCREENS = new Set(["brick-break", "psychic-fangs"]);

const moveId = options => {
  const item = originatingMoveItem(options);
  return item?.getFlag?.(MODULE_ID, "kind") === "move" ? item.getFlag(MODULE_ID, "sourceId") : null;
};

// "melee" or "ranged" for an attack, null for a save or no Move.
function attackScope(options) {
  const message = options?.originatingMessage;
  const activity =
    message?.getOriginatingMessage?.()?.getAssociatedActivity?.() ??
    message?.getAssociatedActivity?.();
  return activity?.type === "attack" ? (activity.attack?.type?.value ?? null) : null;
}

const screens = actor =>
  Array.from(actor?.effects ?? []).filter(
    effect =>
      !effect.disabled &&
      effect.getFlag?.(MODULE_ID, "kind") === "pokemon-modifier" &&
      SCREENS[effect.getFlag(MODULE_ID, "sourceMove")],
  );

function halveForScreens(actor, counted, damages, options) {
  const scope = attackScope(options);
  const covered = screens(actor).some(effect => {
    const covers = SCREENS[effect.getFlag(MODULE_ID, "sourceMove")];
    return covers === "any" || covers === scope;
  });
  if (!covered) {
    return;
  }
  for (const damage of counted) {
    const halved = Math.trunc(damage.value / 2);
    damages.amount -= damage.value - halved;
    damage.value = halved;
  }
}

// dnd5e.calculateDamage: the last word on the amount, after resistances and modifications.
export function onCalculateDamage(actor, damages, options) {
  const id = moveId(options);
  const counted = damages.filter(damage => !NOT_DAMAGE.has(damage.type) && damage.value > 0);
  if (!counted.length) {
    return;
  }
  if (id !== "sonic-boom") {
    if (!IGNORES_SCREENS.has(id)) {
      halveForScreens(actor, counted, damages, options);
    }
    return;
  }
  const immune = counted.some(
    damage => damage.active?.type?.immunity || damage.active?.all?.immunity,
  );
  const value = immune ? 0 : Math.trunc(SONIC_BOOM_DAMAGE * (options.multiplier ?? 1));
  counted.forEach((damage, index) => {
    damage.value = index === 0 ? value : 0;
  });
  damages.amount = value;
}

// dnd5e.preApplyDamage: False Swipe holds back at 1 HP; Psychic Fangs breaks Aurora Veil.
export function onPreApplyDamage(actor, _amount, updates, options) {
  const current = Number(actor?.system?.attributes?.hp?.value);
  if (moveId(options) === "psychic-fangs") {
    for (const veil of screens(actor).filter(
      effect => effect.getFlag(MODULE_ID, "sourceMove") === "aurora-veil",
    )) {
      void veil.delete();
    }
  }
  if (
    moveId(options) === "false-swipe" &&
    current > 0 &&
    Number(updates["system.attributes.hp.value"]) < 1
  ) {
    updates["system.attributes.hp.value"] = 1;
  }
}

let registered = false;

export function registerDamageRuleMoves() {
  if (registered) {
    return;
  }
  registered = true;
  Hooks.on("dnd5e.calculateDamage", onCalculateDamage);
  Hooks.on("dnd5e.preApplyDamage", onPreApplyDamage);
}
