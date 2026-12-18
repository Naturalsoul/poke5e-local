import { applyPokemonStatus } from "../pokemon/pokemon-status-service.mjs";
import { isPokemonActor } from "../trainer/trainer-party-service.mjs";
import { moveModifier } from "../abilities/rider-ability-engine.mjs";
import { subscribeAttackOutcome } from "../combat/attack-outcome-engine.mjs";
import { pokemonTypes } from "../combat/status-runtime.mjs";
import { publishRollBeforeDamage, trackRollDisplay } from "../ui/chat-roll-display.mjs";

/*
 * Areas that linger (the area is the Move's placed template)
 *
 * At the start of the turn of a Pokémon inside it:
 * - Poison Gas: a CON save, its damage on a fail or half on a success (table rule: as written the damage is always
 *   full), poisoned on a fail; it dissipates at the start of its user's next turn;
 * - Smog: a CON save, its damage on a fail or half on a success, poisoned on a fail by 5; it lasts while
 *   its user concentrates (dnd5e removes the template with the concentration);
 * - Sludge Bomb: on a hit, a 5 ft area around its target; a CON save or poisoned; it ends at the start
 *   of its user's next turn.
 * - Rototiller: nothing at the start of a turn; Grass Pokémon inside add their STAB (proficiency) again to the damage
 *   of their Grass Moves; it ends at the start of its user's third turn after it.
 * Entering the area during a turn is left to the GM.
 */

const MODULE_ID = "poke5e-local";

export const LINGERING_AREAS = Object.freeze({
  "poison-gas": { damage: "half-on-save", status: "poisoned", endsOnUserTurn: true },
  smog: { damage: "half-on-save", statusBy5: "poisoned" },
  "sludge-bomb": { status: "poisoned", endsOnUserTurn: true },
  rototiller: { stabBoost: true, userTurns: 3 },
});

const en = () => game.settings.get(MODULE_ID, "language") === "en";
const moveId = item =>
  item?.getFlag?.(MODULE_ID, "kind") === "move" ? item.getFlag(MODULE_ID, "sourceId") : null;
const templateItem = template => {
  const uuid = template?.getFlag?.("dnd5e", "item");
  return uuid ? fromUuidSync(uuid, { strict: false }) : null;
};

// v14 keeps placed templates as Regions (same flags); Scene#templates only rebuilds undrawn copies of them.
const areaDocuments = scene =>
  Array.from((game.release?.generation >= 14 ? scene?.regions : scene?.templates) ?? []);

// The scene's lingering areas (Regions in v14, templates before), with their Move and its user.
export function lingeringAreas(scene) {
  return areaDocuments(scene)
    .map(template => {
      const item = templateItem(template);
      const rule = LINGERING_AREAS[moveId(item)];
      return rule ? { template, item, rule, user: item.actor } : null;
    })
    .filter(Boolean);
}

export function tokenInArea(template, token) {
  if (!token?.center) {
    return false;
  }
  if (typeof template.testPoint === "function") {
    const { x, y } = token.center;
    return template.testPoint({ x, y, elevation: Number(token.document?.elevation ?? 0) });
  }
  const shape = template.object?.shape;
  if (!shape) {
    return false;
  }
  return shape.contains(token.center.x - template.x, token.center.y - template.y);
}

// The Move DC from its save activity, or 8 + proficiency + MOVE.
function moveDc(item) {
  const activity = Array.from(item.system?.activities ?? []).find(entry =>
    Number.isFinite(entry.save?.dc?.value),
  );
  return (
    activity?.save.dc.value ??
    8 + Number(item.actor?.system?.attributes?.prof ?? 2) + moveModifier(item.actor, item)
  );
}

async function areaSave(actor, item, dc) {
  const display = trackRollDisplay();
  const rolls = await actor.rollSavingThrow(
    { ability: "con", target: dc },
    { configure: false },
    {
      data: {
        flavor: `${item.name} — ${actor.name} (DC ${dc})`,
        flags: { [MODULE_ID]: display.flags },
      },
    },
  );
  const roll = rolls?.[0];
  if (!roll) {
    display.stop();
    return null;
  }
  await display.displayed();
  return Number(roll.total);
}

// The Move's damage formula at its user's level (data dice by level), plus MOVE.
function damageFormula(item) {
  const { damage } = item.getFlag(MODULE_ID, "moveDefinition") ?? {};
  const level = Number(item.actor?.getFlag?.(MODULE_ID, "level") ?? 1);
  const tier = Object.keys(damage?.dice ?? {})
    .map(Number)
    .filter(step => step <= level)
    .sort((a, b) => b - a)[0];
  const dice = damage?.dice?.[tier];
  return dice ? `${dice} + ${moveModifier(item.actor, item)}` : null;
}

// shortcut: plain damage of the Move's type through dnd5e (resistances apply, Pokémon type effectiveness does not); route it through the damage engine if it matters.
export async function areaDamage(actor, item, half) {
  const formula = damageFormula(item);
  if (!formula) {
    return;
  }
  const roll = await new Roll(formula).evaluate();
  await publishRollBeforeDamage(roll, {
    speaker: ChatMessage.getSpeaker({ actor }),
    flavor: `${item.name} — ${actor.name}`,
  });
  const value = half ? Math.floor(roll.total / 2) : roll.total;
  const type =
    [item.getFlag(MODULE_ID, "moveDefinition")?.damage?.type ?? []].flat()[0] ?? "poison";
  if (value > 0) {
    await actor.applyDamage([{ value, type }]);
  }
}

export async function sufferArea(actor, { item, rule }) {
  const dc = moveDc(item);
  const total = await areaSave(actor, item, dc);
  if (total === null) {
    return;
  }
  const failed = total < dc;
  if (rule.damage === "half-on-save") {
    await areaDamage(actor, item, !failed);
  }
  const status = (failed && rule.status) || (dc - total >= 5 && rule.statusBy5);
  if (status) {
    await applyPokemonStatus(actor, status, { language: en() ? "en" : "es" });
  }
}

// At the start of its user's turn an area ends, or counts one more turn toward its userTurns.
async function countUserTurn({ template, rule }) {
  const turns = Number(template.getFlag?.(MODULE_ID, "userTurns") ?? 0) + 1;
  if (!rule.userTurns || turns >= rule.userTurns) {
    await template.delete();
  } else {
    await template.setFlag(MODULE_ID, "userTurns", turns);
  }
}

// dnd5e.preRollDamage: Rototiller doubles the STAB of a Grass Pokémon's Grass Move inside it.
const grassMove = item =>
  moveId(item) !== null &&
  (item.getFlag(MODULE_ID, "moveType") ?? item.getFlag(MODULE_ID, "moveDefinition")?.type) ===
    "grass";

export function onPreRollDamage(config) {
  const item = config?.subject?.item;
  const roll = config?.rolls?.[0];
  if (!roll || !grassMove(item) || !pokemonTypes(item.actor).includes("grass")) {
    return;
  }
  const token = item.actor.getActiveTokens?.()[0];
  const tilled = lingeringAreas(token?.scene).some(
    area => area.rule.stabBoost && tokenInArea(area.template, token),
  );
  if (tilled) {
    roll.parts = [...(roll.parts ?? []), "@prof"];
  }
}

// Called by the Turn Engine at the start of the Pokémon's turn.
export async function processLingeringAreasStartTurn(actor) {
  if (!isPokemonActor(actor)) {
    return;
  }
  const token = actor.getActiveTokens?.()[0];
  for (const area of lingeringAreas(token?.scene ?? canvas?.scene)) {
    if (area.user === actor && (area.rule.endsOnUserTurn || area.rule.userTurns)) {
      await countUserTurn(area);
    } else if (!area.rule.stabBoost && tokenInArea(area.template, token)) {
      await sufferArea(actor, area);
    }
  }
}

// Sludge Bomb: a 5 ft radius around the target it hits, beyond the target's own space.
async function onSludgeBombOutcome(outcome, context) {
  const item = context?.activity?.item;
  if (moveId(item) !== "sludge-bomb" || outcome.hit !== true) {
    return;
  }
  const target = fromUuidSync(outcome.targetActorUuid, { strict: false });
  const token = (target?.actor ?? target)?.getActiveTokens?.()[0];
  if (!token?.scene) {
    return;
  }
  const reach = (canvas.dimensions.distance * Number(token.document.width ?? 1)) / 2;
  await token.scene.createEmbeddedDocuments("MeasuredTemplate", [
    {
      t: "circle",
      x: token.center.x,
      y: token.center.y,
      distance: 5 + reach,
      fillColor: "#7b3fa0",
      flags: { dnd5e: { item: item.uuid } },
    },
  ]);
}

let registered = false;

export function registerLingeringAreaMoves() {
  if (registered) {
    return;
  }
  registered = true;
  subscribeAttackOutcome(onSludgeBombOutcome);
  Hooks.on("dnd5e.preRollDamage", onPreRollDamage);
}
