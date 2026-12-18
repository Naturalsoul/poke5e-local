import { originatingMoveItem } from "../combat/damage-engine.mjs";

/*
 * Moves that change how their damage lands
 *
 * - False Swipe: a hit that would make the target faint leaves it at 1 HP;
 * - Sonic Boom: always 16 (8 on a successful save), with no resistance, vulnerability, bonus or
 *   reduction; immunity still prevents it.
 */

const MODULE_ID = "poke5e-local";
const SONIC_BOOM_DAMAGE = 16;
const NOT_DAMAGE = new Set(["temphp", "maximum", "healing"]);

const moveId = options => {
  const item = originatingMoveItem(options);
  return item?.getFlag?.(MODULE_ID, "kind") === "move" ? item.getFlag(MODULE_ID, "sourceId") : null;
};

// dnd5e.calculateDamage: the last word on the amount, after resistances and modifications.
export function onCalculateDamage(_actor, damages, options) {
  if (moveId(options) !== "sonic-boom") {
    return;
  }
  const counted = damages.filter(damage => !NOT_DAMAGE.has(damage.type));
  if (!counted.length) {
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

// dnd5e.preApplyDamage: False Swipe holds back at 1 HP.
export function onPreApplyDamage(actor, _amount, updates, options) {
  const current = Number(actor?.system?.attributes?.hp?.value);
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
