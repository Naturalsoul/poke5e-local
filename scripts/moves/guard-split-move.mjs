import { isAuthority } from "../core/foundry-runtime.mjs";

/**
 * Guard Split: its marker on the target that failed the save (modifier-effects) gives the user the AC that averages
 * both, rounded down, and takes it away when the marker ends.
 * shortcut: the average is taken once, when the marker lands; later AC changes on either side don't move it.
 */

const MODULE_ID = "poke5e-local";

const actorOf = uuid => {
  const found = uuid ? fromUuidSync(uuid, { strict: false }) : null;
  return found?.actor ?? found;
};

const guardSplitMarker = effect =>
  effect?.getFlag?.(MODULE_ID, "kind") === "pokemon-modifier" &&
  effect.getFlag(MODULE_ID, "sourceMove") === "guard-split";
const acOf = actor => Number(actor?.system?.attributes?.ac?.value) || 0;

// createActiveEffect (active GM): Guard Split's user takes the average of both ACs.
export async function onCreateEffect(effect) {
  const target = effect.parent;
  const user = actorOf(effect.getFlag?.(MODULE_ID, "sourceActorUuid"));
  if (!isAuthority() || !guardSplitMarker(effect) || !user || target?.documentName !== "Actor") {
    return;
  }
  const delta = Math.floor((acOf(user) + acOf(target)) / 2) - acOf(user);
  await user.createEmbeddedDocuments("ActiveEffect", [
    {
      name: `${effect.name} (${acOf(user) + delta})`,
      img: effect.img,
      changes: [
        {
          key: "system.attributes.ac.bonus",
          mode: CONST.ACTIVE_EFFECT_MODES.ADD,
          value: String(delta),
          priority: 20,
        },
      ],
      flags: { [MODULE_ID]: { guardSplitOf: effect.uuid, removeOnCombatEnd: true } },
    },
  ]);
}

// deleteActiveEffect (active GM): when the marker ends, so does the user's AC.
export async function onDeleteEffect(effect) {
  const user = actorOf(effect.getFlag?.(MODULE_ID, "sourceActorUuid"));
  if (!isAuthority() || !guardSplitMarker(effect) || !user) {
    return;
  }
  const ids = Array.from(user.effects ?? [])
    .filter(each => each.getFlag?.(MODULE_ID, "guardSplitOf") === effect.uuid)
    .map(each => each.id);
  if (ids.length) {
    await user.deleteEmbeddedDocuments("ActiveEffect", ids);
  }
}

let registered = false;

export function registerGuardSplitMove() {
  if (registered) {
    return;
  }
  registered = true;
  const logged = promise =>
    void promise.catch(error => console.error(`[${MODULE_ID}] guard split`, error));
  Hooks.on("createActiveEffect", effect => logged(onCreateEffect(effect)));
  Hooks.on("deleteActiveEffect", effect => logged(onDeleteEffect(effect)));
}
