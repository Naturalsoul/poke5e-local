/* ============================================================
 * CAPTURE SERVICE
 *
 * Throwing a Poké Ball at a wild Pokémon, from the Bag (with the Pokémon targeted) or from a
 * double-click on its token (a button on the token HUD for the GM). The throw takes a ball from the Bag and posts a card; the player
 * rolls Animal Handling from it. The chat carries everything between clients: every client
 * plays the animation from the card and its roll, and only the active GM writes. The DC is
 * worked out on the GM's screen alone, so it never travels in a message.
 * ============================================================ */

import {
  cancelAllCaptures,
  cancelCapture,
  finishCapture,
  startCapture,
} from "./capture-animation.mjs";
import {
  captureBlock,
  captureDc,
  captureSucceeds,
  manualDiscount,
  MANUAL_BALLS,
} from "./capture-rules.mjs";
import { messageRollShown } from "../ui/chat-roll-display.mjs";
import { pokemonLevel } from "../encounter/encounter-difficulty.mjs";
import { escapeHtml } from "../core/html.mjs";
import { getLanguage } from "../core/i18n.mjs";
import {
  POKE_BALLS,
  pokeBallSprite,
  resolvePokeBall,
  setPokemonBall,
} from "../pokemon/pokemon-ball-service.mjs";
import { pcDisplayName } from "../pokemon/pokemon-pc-boxes.mjs";
import { canCurrentUserOperateTrainer } from "../trainer/trainer-ownership-service.mjs";
import {
  addPokemonToParty,
  assignPokemonToTrainer,
  getTrainerOwnedPokemon,
  getTrainerPartyState,
  getTrainerPokeslotLimit,
  isPokemonActive,
} from "../trainer/trainer-party-service.mjs";
import { getTrainerLevel, isTrainerActor } from "../trainer/trainer-service.mjs";

const MODULE_ID = "poke5e-local";
const CARD_FLAG = "capture";
const ROLL_FLAG = "captureRoll";
// How long stage two plays before the GM removes the caught Pokémon's token.
const ENDING_MS = 1400;
const ROLL_SHOWN_MS = 10000;

const LABELS = {
  es: {
    capture: "Capturar Pokémon",
    captureOf: name => `Capturar a ${name}`,
    noBalls: "No te quedan Poké Balls en la Mochila.",
    throws: (trainer, ball, pokemon) =>
      `<strong>${trainer}</strong> lanza una <strong>${ball}</strong> a <strong>${pokemon}</strong>.`,
    roll: "Trato con Animales",
    advantage: "con ventaja",
    rollFlavor: ball => `Captura con ${ball}: Trato con Animales`,
    waitingRoll: "Esperando la tirada…",
    waitingGm: "El GM está revisando la Poké Ball…",
    caught: name => `¡${name} ha sido capturado!`,
    escaped: name => `¡${name} se ha escapado!`,
    dc: "CD",
    sure: "Captura asegurada (Master Ball)",
    parts: {
      base: "base",
      sr: "SR",
      level: "nivel",
      half: "menos de la mitad de PG",
      tenth: "menos del 10 % de PG",
      ball: "Poké Ball",
    },
    manual: {
      "lure-ball": "¿Se lanzó pescando?",
      "dive-ball": "¿Se lanzó bajo el agua?",
      "dusk-ball": "¿Es de noche o está oscuro?",
      "timer-ball": "Turnos concentrando (máx. 10)",
    },
    applies: "Aplica",
    notApplies: "No aplica",
    confirm: "Confirmar",
    gmOnly: "Solo lo ve el GM",
    targetFirst: "Apunta (T) al Pokémon salvaje que quieres capturar.",
    oneTarget: "Apunta a un solo Pokémon salvaje.",
    noGm: "Hace falta un GM conectado para capturar.",
    blocked: {
      notWild: name => `${name} no es un Pokémon salvaje.`,
      fainted: name => `${name} está debilitado: no se puede capturar.`,
      level: name => `${name} tiene más nivel que tu entrenador: no se puede capturar.`,
    },
    failed: "No se pudo completar la captura. Revisa la consola (F12).",
  },
  en: {
    capture: "Capture Pokémon",
    captureOf: name => `Capture ${name}`,
    noBalls: "You have no Poké Balls left in your Bag.",
    throws: (trainer, ball, pokemon) =>
      `<strong>${trainer}</strong> throws a <strong>${ball}</strong> at <strong>${pokemon}</strong>.`,
    roll: "Animal Handling",
    advantage: "with advantage",
    rollFlavor: ball => `Capture with ${ball}: Animal Handling`,
    waitingRoll: "Waiting for the roll…",
    waitingGm: "The GM is checking the Poké Ball…",
    caught: name => `${name} was caught!`,
    escaped: name => `${name} broke free!`,
    dc: "DC",
    sure: "Sure catch (Master Ball)",
    parts: {
      base: "base",
      sr: "SR",
      level: "level",
      half: "below half HP",
      tenth: "below 10% HP",
      ball: "Poké Ball",
    },
    manual: {
      "lure-ball": "Thrown while fishing?",
      "dive-ball": "Thrown underwater?",
      "dusk-ball": "At night or in darkness?",
      "timer-ball": "Turns spent concentrating (max 10)",
    },
    applies: "Applies",
    notApplies: "Doesn't apply",
    confirm: "Confirm",
    gmOnly: "Only the GM sees this",
    targetFirst: "Target (T) the wild Pokémon you want to capture.",
    oneTarget: "Target a single wild Pokémon.",
    noGm: "A GM has to be online to capture.",
    blocked: {
      notWild: name => `${name} is not a wild Pokémon.`,
      fainted: name => `${name} has fainted and cannot be caught.`,
      level: name => `${name} is a higher level than your trainer and cannot be caught.`,
    },
    failed: "The capture could not be completed. Check the console (F12).",
  },
};

const labels = () => LABELS[getLanguage()];
const gmAuthority = () =>
  game.user.isGM && (!game.users?.activeGM || game.users.activeGM.id === game.user.id);
const logged = promise =>
  promise.catch(error => {
    console.error(`[poke5e-local] capture`, error);
    ui.notifications.error(labels().failed);
  });

/* ============================================================
 * WHO, WHAT, WITH WHICH BALL
 * ============================================================ */

// Wild: a Pokémon with no trainer that is not one of an enemy trainer's team.
function isWildPokemon(actor) {
  if (
    actor?.getFlag?.(MODULE_ID, "kind") !== "pokemon" ||
    actor.getFlag(MODULE_ID, "trainerOwnerUuid")
  ) {
    return false;
  }
  const encounter = actor.getFlag(MODULE_ID, "encounter");
  return !encounter || encounter.type === "wild";
}

function targetView(actor) {
  const hp = actor.system?.attributes?.hp ?? {};
  return {
    wild: isWildPokemon(actor),
    level: pokemonLevel(actor),
    sr: actor.getFlag(MODULE_ID, "sr"),
    hp: { value: Number(hp.value) || 0, max: Number(hp.max) || 0 },
    statuses: [...(actor.statuses ?? [])],
    types: actor.getFlag(MODULE_ID, "types") ?? [],
    size: actor.system?.traits?.size,
    sourceId: actor.getFlag(MODULE_ID, "sourceId"),
  };
}

// Catalog items carry the id of what they are as their sourceId.
const ballIdOf = item => resolvePokeBall(item.getFlag(MODULE_ID, "sourceId"));
const isBall = item => item.getFlag?.(MODULE_ID, "itemType") === "pokeball";
const ballsOf = trainer =>
  trainer.items
    .filter(item => isBall(item) && Number(item.system.quantity) > 0)
    .sort((left, right) => left.name.localeCompare(right.name));

// The trainers this user throws for, players' own first, each with balls left.
function throwers() {
  const trainers = game.actors.filter(
    actor => isTrainerActor(actor) && canCurrentUserOperateTrainer(actor) && ballsOf(actor).length,
  );
  return trainers.sort(
    (left, right) =>
      Number(Boolean(right.hasPlayerOwner)) - Number(Boolean(left.hasPlayerOwner)) ||
      left.name.localeCompare(right.name),
  );
}

function captureContext(trainer, token) {
  const combat = game.combat;
  const party = getTrainerPartyState(trainer)
    .pokemonUuids.map(uuid => fromUuidSync(uuid, { strict: false }))
    .filter(Boolean);
  const active = party.find(pokemon => isPokemonActive(trainer, pokemon));
  return {
    firstRound: Boolean(
      combat?.started &&
      combat.round === 1 &&
      combat.combatants.some(each => each.tokenId === token.id),
    ),
    activeCharisma: Number(active?.system?.abilities?.cha?.mod) || 0,
    caughtSpecies: new Set(
      getTrainerOwnedPokemon(trainer).map(pokemon => pokemon.getFlag(MODULE_ID, "sourceId")),
    ),
  };
}

function dcFor(card) {
  const { trainerUuid, sceneId, tokenId, ballId } = card.getFlag(MODULE_ID, CARD_FLAG);
  const trainer = fromUuidSync(trainerUuid, { strict: false });
  const token = game.scenes.get(sceneId)?.tokens.get(tokenId);
  if (!trainer || !token?.actor) {
    return null;
  }
  const skill = id => trainer.system?.skills?.[id]?.total;
  return captureDc({
    ballId,
    target: targetView(token.actor),
    trainerLevel: getTrainerLevel(trainer) ?? 0,
    skills: { nat: skill("nat"), per: skill("per"), ath: skill("ath") },
    context: captureContext(trainer, token),
  });
}

/* ============================================================
 * THROW
 * ============================================================ */

// shortcut: the 60 ft range is not checked, the GM rules on it; measure from the trainer's token if it starts to matter.
async function throwBall(trainer, item, token) {
  const text = labels();
  const actor = token?.actor;
  if (!actor) {
    ui.notifications.warn(text.targetFirst);
    return;
  }
  if (!game.users.activeGM) {
    ui.notifications.warn(text.noGm);
    return;
  }
  const blocked = captureBlock({
    target: targetView(actor),
    trainerLevel: getTrainerLevel(trainer) ?? 0,
  });
  const name = pcDisplayName(actor.name);
  if (blocked) {
    ui.notifications.warn(text.blocked[blocked](name));
    return;
  }
  const quantity = Number(item.system.quantity);
  if (!(quantity > 0)) {
    ui.notifications.warn(text.noBalls);
    return;
  }
  const ballId = ballIdOf(item);
  await item.update({ "system.quantity": quantity - 1 });
  const { advantage } = captureDc({ ballId, target: targetView(actor), trainerLevel: 0 });
  await ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor: trainer }),
    content: `<div class="poke5e-capture"><img class="poke5e-capture__ball" src="${pokeBallSprite(ballId)}" alt="">
      <p class="poke5e-capture__text">${text.throws(escapeHtml(trainer.name), POKE_BALLS[ballId], escapeHtml(name))}</p>
      <div class="poke5e-capture__controls" data-capture-controls></div></div>`,
    flags: {
      [MODULE_ID]: {
        [CARD_FLAG]: {
          trainerUuid: trainer.uuid,
          sceneId: token.parent.id,
          tokenId: token.id,
          ballId,
          name,
          advantage,
          state: "thrown",
        },
      },
    },
  });
}

// From the Bag: the ball goes to the one wild Pokémon this user has targeted.
export async function throwFromBag(trainer, item) {
  const targets = [...(game.user.targets ?? [])];
  if (targets.length !== 1) {
    ui.notifications.warn(targets.length ? labels().oneTarget : labels().targetFirst);
    return;
  }
  await throwBall(trainer, item, targets[0].document);
}

export const isPokeBallItem = isBall;

/* ============================================================
 * THE CARD
 * ============================================================ */

const canRoll = (card, trainer) => card.isAuthor || trainer?.isOwner;

async function rollCapture(card) {
  const capture = card.getFlag(MODULE_ID, CARD_FLAG);
  const trainer = fromUuidSync(capture.trainerUuid, { strict: false });
  // One roll per throw: a second click, or a second person, finds it already in.
  if (!trainer || rollMessageOf(card)) {
    return;
  }
  // No target: dnd5e would print the DC, or pass and fail, on the roll's card.
  await trainer.rollSkill(
    { skill: "ani", advantage: capture.advantage },
    { configure: false },
    {
      rollMode: CONST.DICE_ROLL_MODES.PUBLIC,
      data: {
        flavor: labels().rollFlavor(POKE_BALLS[capture.ballId]),
        flags: { [MODULE_ID]: { [ROLL_FLAG]: card.id } },
      },
    },
  );
}

function dcMarkup(card) {
  const text = labels();
  const result = dcFor(card);
  if (!result) {
    return "";
  }
  const parts = result.parts
    .map(({ key, value }) => `${value < 0 ? "−" : "+"} ${Math.abs(value)} ${text.parts[key]}`)
    .join(" ");
  return `<p class="poke5e-capture__dc" title="${text.gmOnly}"><i class="fa-solid fa-eye-slash" aria-hidden="true"></i>
    ${result.auto ? text.sure : `<strong>${text.dc} ${result.dc}</strong> <span>${parts.replace(/^\+ /, "")}</span>`}</p>`;
}

function manualMarkup(ballId) {
  const text = labels();
  const question = text.manual[ballId];
  if (MANUAL_BALLS[ballId].perTurn) {
    return `<p class="poke5e-capture__question">${question}</p><div class="poke5e-capture__answer">
      <input type="number" min="0" max="10" value="0" data-capture-turns aria-label="${question}">
      <button type="button" data-capture-answer="turns">${text.confirm}</button></div>`;
  }
  return `<p class="poke5e-capture__question">${question}</p><div class="poke5e-capture__answer">
    <button type="button" data-capture-answer="yes">${text.applies} (−${MANUAL_BALLS[ballId].max})</button>
    <button type="button" data-capture-answer="no">${text.notApplies}</button></div>`;
}

function onRenderChatMessage(card, html) {
  const capture = card.getFlag?.(MODULE_ID, CARD_FLAG);
  const controls = capture && html.querySelector("[data-capture-controls]");
  if (!controls) {
    return;
  }
  const text = labels();
  const trainer = fromUuidSync(capture.trainerUuid, { strict: false });
  const gm = game.user.isGM && !["caught", "escaped"].includes(capture.state) ? dcMarkup(card) : "";
  let body = `<p class="poke5e-capture__status">${text.waitingRoll}</p>`;
  if (capture.state === "caught") {
    body = `<p class="poke5e-capture__result is-caught">${escapeHtml(text.caught(capture.name))}</p>`;
  }
  if (capture.state === "escaped") {
    body = `<p class="poke5e-capture__result is-escaped">${escapeHtml(text.escaped(capture.name))}</p>`;
  }
  // Only the active GM answers, so two GMs cannot both bring the Pokémon home.
  if (capture.state === "awaiting") {
    body = gmAuthority()
      ? manualMarkup(capture.ballId)
      : `<p class="poke5e-capture__status">${text.waitingGm}</p>`;
  }
  if (capture.state === "thrown" && canRoll(card, trainer) && !rollMessageOf(card)) {
    body = `<button type="button" class="poke5e-capture__roll" data-capture-roll><i class="fa-solid fa-dice-d20" aria-hidden="true"></i>
      ${text.roll}${capture.advantage ? ` <small>(${text.advantage})</small>` : ""}</button>`;
  }
  controls.innerHTML = gm + body;
}

// One listener for every copy of a card: the log, the chat notification and a popout. Listeners put on the rendered
// card are lost on the notification's copy.
function onCardClick(event) {
  const button = event.target.closest?.("[data-capture-roll], [data-capture-answer]");
  const card = button && game.messages.get(button.closest("[data-message-id]")?.dataset.messageId);
  if (!card?.getFlag(MODULE_ID, CARD_FLAG) || button.disabled) {
    return;
  }
  button.disabled = true;
  if ("captureRoll" in button.dataset) {
    void logged(rollCapture(card));
    return;
  }
  const { captureAnswer } = button.dataset;
  const turns = button.closest("[data-capture-controls]")?.querySelector("[data-capture-turns]");
  void logged(
    resolveCapture(
      card,
      captureAnswer === "turns" ? Number(turns?.value) : captureAnswer === "yes",
    ),
  );
}

/* ============================================================
 * RESOLUTION (active GM)
 * ============================================================ */

const rollMessageOf = card =>
  game.messages.find(message => message.getFlag(MODULE_ID, ROLL_FLAG) === card.id) ?? null;

// The roll is in and shown: a ball the GM has to rule on waits for that, the rest resolve now.
async function onCaptureRoll(rollMessage) {
  const card = game.messages.get(rollMessage.getFlag(MODULE_ID, ROLL_FLAG));
  const capture = card?.getFlag(MODULE_ID, CARD_FLAG);
  if (!capture || ["caught", "escaped"].includes(capture.state)) {
    return;
  }
  // A GM tab in the background pauses Dice So Nice: past a while the result goes in without waiting for the dice.
  await Promise.race([
    messageRollShown(rollMessage),
    new Promise(resolve => {
      setTimeout(resolve, ROLL_SHOWN_MS);
    }),
  ]);
  if (MANUAL_BALLS[capture.ballId]) {
    await card.setFlag(MODULE_ID, CARD_FLAG, { ...capture, state: "awaiting" });
    return;
  }
  await resolveCapture(card, null);
}

async function resolveCapture(card, answer) {
  const capture = card.getFlag(MODULE_ID, CARD_FLAG);
  const roll = rollMessageOf(card)?.rolls?.[0];
  const result = dcFor(card);
  if (!gmAuthority() || !roll || !result || ["caught", "escaped"].includes(capture.state)) {
    return;
  }
  const dc = result.dc - manualDiscount(capture.ballId, answer);
  const caught = captureSucceeds({ total: roll.total, dc, auto: result.auto });
  await card.setFlag(MODULE_ID, CARD_FLAG, { ...capture, state: caught ? "caught" : "escaped" });
  if (caught) {
    await new Promise(resolve => setTimeout(resolve, ENDING_MS));
    await bringHome(capture);
  }
}

/**
 * The caught Pokémon becomes the trainer's: a wild token stands for an encounter's shared actor, so the catch gets an
 * actor of its own, with its HP and statuses as they were. It leaves the encounter, or deleting the encounter would
 * take it too. Then the party if a Pokéslot is free, the PC if not; the Pokédex marks the species on its own.
 */
async function bringHome({ trainerUuid, sceneId, tokenId, ballId }) {
  const trainer = fromUuidSync(trainerUuid, { strict: false });
  const token = game.scenes.get(sceneId)?.tokens.get(tokenId);
  if (!trainer || !token?.actor) {
    return;
  }
  let pokemon = token.actor;
  if (token.actorLink) {
    await pokemon.unsetFlag(MODULE_ID, "encounter");
  } else {
    const data = token.actor.toObject();
    delete data._id;
    delete data.folder;
    delete data.flags?.[MODULE_ID]?.encounter;
    data.prototypeToken = { ...data.prototypeToken, actorLink: true };
    pokemon = await Actor.implementation.create(data);
  }
  await assignPokemonToTrainer(trainer, pokemon);
  if (getTrainerPartyState(trainer).pokemonUuids.length < getTrainerPokeslotLimit(trainer)) {
    await addPokemonToParty(trainer, pokemon);
  }
  await setPokemonBall(pokemon, ballId);
  await token.delete();
}

/* ============================================================
 * ANIMATION, ON EVERY CLIENT
 * ============================================================ */

function trainerTokenCenter(trainerUuid) {
  const trainer = fromUuidSync(trainerUuid, { strict: false });
  const token = trainer?.getActiveTokens?.().find(each => each.scene === canvas.scene);
  return token?.center ?? null;
}

function onCreateChatMessage(message) {
  const capture = message.getFlag?.(MODULE_ID, CARD_FLAG);
  if (capture?.state === "thrown") {
    void logged(
      startCapture(message.id, { ...capture, from: trainerTokenCenter(capture.trainerUuid) }),
    );
  }
  if (message.getFlag?.(MODULE_ID, ROLL_FLAG) && gmAuthority()) {
    void logged(onCaptureRoll(message));
  }
}

// The ending plays once this client has shown the roll too, whatever the GM's dice did.
function onUpdateChatMessage(card, changes) {
  const state = foundry.utils.getProperty(changes, `flags.${MODULE_ID}.${CARD_FLAG}.state`);
  if (state !== "caught" && state !== "escaped") {
    return;
  }
  const capture = card.getFlag(MODULE_ID, CARD_FLAG);
  const rollMessage = rollMessageOf(card);
  void logged(
    (rollMessage ? messageRollShown(rollMessage) : Promise.resolve()).then(() =>
      finishCapture(card.id, state === "caught", capture),
    ),
  );
}

/* ============================================================
 * THE CAPTURE MENU ON A WILD POKÉMON
 * ============================================================ */

let menu = null;

function closeMenu() {
  menu?.remove();
  menu = null;
}

/**
 * The menu at (x, y): first "Capture Pokémon", then the balls of each trainer this user throws for. A player cannot open
 * Foundry's token HUD on a Pokémon they do not own, so the menu is the module's own.
 */
function openMenu(token, { x, y }) {
  closeMenu();
  const trainers = throwers();
  const text = labels();
  const name = pcDisplayName(token.actor.name);
  menu = document.createElement("nav");
  menu.className = "poke5e-capture-menu";
  menu.setAttribute("aria-label", text.captureOf(name));
  menu.style.left = `${x}px`;
  menu.style.top = `${y}px`;
  menu.innerHTML = `<button type="button" class="poke5e-capture-menu__open" data-capture-open aria-expanded="false">
    <img src="${pokeBallSprite("poke-ball")}" alt=""> ${text.capture}</button>`;
  document.body.append(menu);
  const open = menu.querySelector("[data-capture-open]");
  open.focus();
  open.addEventListener("click", () => {
    if (!trainers.length) {
      ui.notifications.warn(text.noBalls);
      closeMenu();
      return;
    }
    open.setAttribute("aria-expanded", "true");
    const lists = trainers.map(
      trainer => `<section>${trainers.length > 1 ? `<h4>${escapeHtml(trainer.name)}</h4>` : ""}
      ${ballsOf(trainer)
        .map(
          item => `<button type="button" data-trainer="${escapeHtml(trainer.uuid)}" data-item="${item.id}">
        <img src="${pokeBallSprite(ballIdOf(item))}" alt=""> ${escapeHtml(item.name)} <span>×${Number(item.system.quantity)}</span></button>`,
        )
        .join("")}</section>`,
    );
    open.insertAdjacentHTML(
      "afterend",
      `<div class="poke5e-capture-menu__balls">${lists.join("")}</div>`,
    );
    menu.querySelector("[data-item]")?.focus();
  });
  menu.addEventListener("click", event => {
    const choice = event.target.closest("[data-item]");
    if (!choice) {
      return;
    }
    const trainer = fromUuidSync(choice.dataset.trainer);
    const item = trainer?.items.get(choice.dataset.item);
    closeMenu();
    if (item) {
      void logged(throwBall(trainer, item, token.document));
    }
  });
  menu.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      event.stopPropagation();
      closeMenu();
    }
  });
}

function wildTokenAt(point) {
  return (
    canvas.tokens.placeables.find(
      token =>
        token.visible && token.bounds?.contains(point.x, point.y) && isWildPokemon(token.actor),
    ) ?? null
  );
}

// A player's double left-click on a wild Pokémon: their right-click stays Foundry's, double right-click targets.
function listenForDoubleClick() {
  const view = canvas.app?.view;
  if (!view || view.dataset.poke5eCapture) {
    return;
  }
  view.dataset.poke5eCapture = "true";
  view.addEventListener("dblclick", event => {
    if (game.user.isGM) {
      return;
    }
    const token = wildTokenAt(
      canvas.canvasCoordinatesFromClient({ x: event.clientX, y: event.clientY }),
    );
    if (token) {
      openMenu(token, { x: event.clientX, y: event.clientY });
    }
  });
}

// The GM's right-click opens Foundry's token HUD: the capture comes as a button there.
function onRenderTokenHUD(hud, html) {
  const token = hud.object;
  if (!isWildPokemon(token?.actor)) {
    return;
  }
  const column = html.querySelector(".col.left");
  if (!column || column.querySelector("[data-poke5e-capture]")) {
    return;
  }
  const button = document.createElement("button");
  button.type = "button";
  button.className = "control-icon poke5e-capture-hud";
  button.dataset.poke5eCapture = "true";
  button.dataset.tooltip = labels().capture;
  button.setAttribute("aria-label", labels().capture);
  button.innerHTML = `<img src="${pokeBallSprite("poke-ball")}" alt="">`;
  button.addEventListener("click", event => {
    const box = event.currentTarget.getBoundingClientRect();
    hud.close();
    openMenu(token, { x: box.right + 8, y: box.top });
  });
  column.append(button);
}

export function registerCaptureService() {
  Hooks.on("dnd5e.renderChatMessage", onRenderChatMessage);
  Hooks.on("createChatMessage", onCreateChatMessage);
  Hooks.on("updateChatMessage", onUpdateChatMessage);
  Hooks.on("deleteChatMessage", message => cancelCapture(message.id));
  Hooks.on("renderTokenHUD", onRenderTokenHUD);
  Hooks.on("canvasReady", listenForDoubleClick);
  Hooks.on("canvasTearDown", () => {
    closeMenu();
    cancelAllCaptures();
  });
  document.addEventListener("click", onCardClick);
  document.addEventListener(
    "pointerdown",
    event => {
      if (menu && !menu.contains(event.target)) {
        closeMenu();
      }
    },
    true,
  );
}
