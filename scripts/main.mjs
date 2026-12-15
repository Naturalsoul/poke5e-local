import { registerPokemonBondService } from "./pokemon/pokemon-bond-service.mjs";
import { registerPokemonPc, togglePokemonPc } from "./pokemon/pokemon-pc.mjs";
import { registerPokedex, togglePokedex } from "./pokemon/pokedex.mjs";
import { registerMoveAnimations } from "./moves/move-animations.mjs";
import { registerEncounterXpSettings } from "./encounter/encounter-xp-service.mjs";
import { registerSheetDesign } from "./ui/ui-theme.mjs";
import { registerPokemonSheetDesign } from "./pokemon/pokemon-sheet-pc.mjs";
import { registerTrainerSheetDesign } from "./trainer/trainer-sheet-design.mjs";
import { registerTrainerBag, toggleTrainerBag } from "./trainer/trainer-bag.mjs";
import { registerBattleHotbar, useBattleHotbarMacro } from "./ui/battle-hotbar.mjs";
import { registerPassiveAbilityEngine } from "./abilities/passive-ability-engine.mjs";
import { registerActiveAbilityService } from "./abilities/active-ability-service.mjs";
import { registerIllusionAbilityService } from "./abilities/illusion-ability-service.mjs";
import { registerDeployInitiativePrompt } from "./pokemon/deploy-initiative-prompt.mjs";
import { registerRerollAbilityEngine } from "./abilities/reroll-ability-engine.mjs";
import { registerBerryAbilityEngine } from "./abilities/berry-ability-engine.mjs";
import { registerRiderAbilityEngine } from "./abilities/rider-ability-engine.mjs";
import { registerEventAbilityEngine } from "./abilities/event-ability-engine.mjs";
import { registerSelfStatusMoves } from "./moves/self-status-moves.mjs";
import { registerConditionRiders } from "./combat/condition-riders.mjs";
import { registerMoveRiders } from "./moves/move-riders.mjs";
import { registerLingeringAreaMoves } from "./moves/lingering-area-moves.mjs";
import { registerStatusFieldMoves } from "./moves/status-field-moves.mjs";
import { registerSleepMoves } from "./moves/sleep-moves.mjs";
import { registerReactionMoveReminders } from "./moves/reaction-move-reminders.mjs";
import { registerBattlefieldService } from "./combat/battlefield-service.mjs";
import { registerRivalTrainerPanel } from "./encounter/rival-trainer-panel.mjs";
import { registerBattlefieldEffects } from "./combat/battlefield-effects.mjs";
import { registerAuraAbilityEngine } from "./abilities/aura-ability-engine.mjs";
import { registerFormAbilityEngine } from "./abilities/form-ability-engine.mjs";
import { registerPokemonAbilityIcons } from "./abilities/pokemon-ability-icons.mjs";
import { registerTrainerCombatReactions } from "./trainer/trainer-combat-reactions.mjs";
import { registerTrainerReactionService } from "./trainer/trainer-reaction-service.mjs";
import { registerTrainerPathActions } from "./trainer/trainer-path-actions.mjs";
import {
  Poke5eImporter,
  loadDatabase,
  migrateLegacyPokemonGender,
  migratePokemonHoverMovement,
  migratePokemonSpeciesSizes,
  SPECIES_SIZES_SETTING
} from "./import/importer.mjs";

import {
  PokemonEncounterPlanner
} from "./encounter/encounter-planner.mjs";

import {
  registerPokemonDamageTypes
} from "./pokemon/types.mjs";

import {
  registerPokemonStatuses
} from "./combat/status-effects.mjs";

import {
  registerPokemonTurnEngine
} from "./combat/turn-engine.mjs";

import {
  registerMoveRequirementEngine
} from "./moves/move-requirement-engine.mjs";

import {
  registerDynamicDamageEngine
} from "./combat/dynamic-damage-engine.mjs";

import {
  registerPokemonDamageEngine
} from "./combat/damage-engine.mjs";

import { registerHeldItemEngine } from "./items/held-item-engine.mjs";

import {
  registerPokemonNatureEngine
} from "./pokemon/nature-engine.mjs";

import {
  registerPokemonGenderEngine
} from "./pokemon/gender-engine.mjs";

import {
  registerPokemonShinyEngine
} from "./pokemon/shiny-engine.mjs";

import {
  registerPokemonHpThresholdAbilityEngine
} from "./abilities/hp-threshold-ability-engine.mjs";

import {
  registerPokemonSelfDamageEngine
} from "./combat/self-damage-engine.mjs";

import {
  registerPokemonForcedRecoilEngine
} from "./moves/forced-recoil-engine.mjs";

import {
  registerAttackOutcomeEngine
} from "./combat/attack-outcome-engine.mjs";

import {
  registerPokemonAttackStatusEngine
} from "./combat/attack-status-engine.mjs";

import {
  registerPokemonAttackAbilityEngine
} from "./abilities/attack-ability-engine.mjs";

import {
  registerPokemonFlinchEngine
} from "./combat/flinch-engine.mjs";

import {
  registerPokemonReactiveHitAbilityEngine
} from "./abilities/reactive-hit-ability-engine.mjs";

import {
  registerPokemonOffensiveHitAbilityEngine
} from "./abilities/offensive-hit-ability-engine.mjs";

import {
  registerPokemonModifierEngine
} from "./combat/modifier-engine.mjs";
import { registerMoveModifierAutomation } from "./combat/modifier-automation.mjs";
import { registerCombatEndRecovery } from "./pokemon/pokemon-recovery-service.mjs";
import { registerMoveCoverageNotice } from "./moves/move-coverage-notice.mjs";
import { registerEncounterReward } from "./encounter/encounter-xp-reward.mjs";
import { registerChatHtmlGuard } from "./core/html.mjs";
import { registerCaptureService } from "./items/capture-service.mjs";
import { registerDeployAnimation } from "./pokemon/deploy-animation.mjs";
import { registerPartyHud } from "./trainer/party-hud.mjs";

import {
  registerPokemonTargetedModifierEngine
} from "./combat/targeted-modifier-engine.mjs";

import {
  registerPokemonPeriodicEngine
} from "./combat/periodic-engine.mjs";

import {
  registerMultiTargetEngine
} from "./moves/multi-target-engine.mjs";

import {
  registerSaveOutcomeEngine
} from "./combat/save-outcome-engine.mjs";

import {
  registerSaveResultEngine
} from "./combat/save-result-engine.mjs";

import {
  registerPokemonConfusionEngine
} from "./combat/confusion-engine.mjs";

import {
  registerFoundryRegressionRunner
} from "./regression/foundry-regression-runner.mjs";

import {
  registerPokemonCrySettings
} from "./pokemon/pokemon-cry-service.mjs";

import {
  registerTrainerFeatureEngine
} from "./trainer/trainer-feature-engine.mjs";

import {
  registerTrainerPathEffects
} from "./trainer/trainer-path-effects.mjs";

import {
  registerTrainerBattleFeedback
} from "./trainer/trainer-battle-feedback.mjs";

import {
  registerPokemonActorSheet
} from "./pokemon/pokemon-actor-sheet.mjs";

import {
  registerPokemonSheetUi
} from "./pokemon/pokemon-sheet-ui.mjs";

import {
  registerPokemonHeldItemTokenUi
} from "./items/pokemon-held-item-token-ui.mjs";

import {
  registerTrainerActorSheet
} from "./trainer/trainer-actor-sheet.mjs";

import {
  registerTrainerDirectoryUi
} from "./trainer/trainer-directory-ui.mjs";

import {
  registerTrainerSheetUi
} from "./trainer/trainer-sheet-ui.mjs";

import {
  registerPoke5eItemCatalogSettings,
  syncPoke5eItemCompendium
} from "./items/item-catalog-service.mjs";

import {
  registerPoke5eItemConsumptionService
} from "./items/item-consumption-service.mjs";

import {
  registerTrainerOwnershipService
} from "./trainer/trainer-ownership-service.mjs";

import {
  registerTrainerSwitchAuthorityService
} from "./trainer/trainer-switch-authority-service.mjs";

import {
  playBattleTransition,
  registerBattleTransitionService
} from "./ui/battle-transition-service.mjs";

import {
  changeSceneWithTransition,
  registerSceneTransitionService
} from "./ui/scene-transition-service.mjs";

import {
  fakemonRepository,
  registerFakemonRepositorySettings
} from "./fakemon/fakemon-repository.mjs";

import {
  openFakemonStudio
} from "./fakemon/fakemon-studio.mjs";

import {
  ANIMATED_TOKEN_SETTING
} from "./pokemon/pokemon-token-media-service.mjs";

import {
  synchronizeAllPokemonShinyArtwork
} from "./pokemon/shiny-runtime.mjs";

const MODULE_ID =
  "poke5e-local";

const EXPECTED_SYSTEM =
  "dnd5e";

const EXPECTED_VERSION =
  "5.3.3";


/* ============================================================
 * DATABASE ACCESS
 * ============================================================ */

function getDatabase() {
  return loadDatabase();
}


/* ============================================================
 * INIT
 * ============================================================ */

Hooks.once(
  "init",
  () => {

    console.log(
      `[${MODULE_ID}] Inicializando Poke5e Local 0.18.8`
    );


    /*
     * Mantenemos la configuración
     * que ya tenías.
     */

    game.settings.register(
      MODULE_ID,
      "language",
      {

        name:
          "Poke5e - Idioma de importación",

        hint:
          "Idioma predeterminado para el importador Pokémon.",

        scope:
          "world",

        config:
          true,

        type:
          String,

        choices: {
          es: "Español",
          en: "English"
        },

        default:
          "es"
      }
    );

    game.settings.register(MODULE_ID, SPECIES_SIZES_SETTING, { scope: "world", config: false, type: String, default: "" });

    game.settings.register(
      MODULE_ID,
      ANIMATED_TOKEN_SETTING,
      {

        name:
          "Poke5e - Sprites animados",

        hint:
          "Usa sprites animados WebM para los Tokens Pokémon cuando estén disponibles. Los Pokémon sin animación continúan usando automáticamente su sprite estático.",

        scope:
          "world",

        config:
          true,

        type:
          Boolean,

        default:
          true,

        onChange:
          () => {

            if (
              !game.ready ||
              !game.user.isGM
            ) {

              return;
            }


            void synchronizeAllPokemonShinyArtwork({
              notify:
                true
            }).catch(
              error => {

                console.error(
                  `[${MODULE_ID}] Error cambiando el modo de sprites Pokémon.`,
                  error
                );


                ui.notifications.error(
                  "No se pudieron sincronizar todos los sprites Pokémon."
                );
              }
            );
          }
      }
    );

    registerFakemonRepositorySettings();
    registerPoke5eItemCatalogSettings();
    registerEncounterXpSettings();
    registerSheetDesign();
    registerPokemonSheetDesign();
    registerTrainerSheetDesign();
    registerPoke5eItemConsumptionService();
    registerBattleTransitionService();
    registerSceneTransitionService();

    const module =
      game.modules.get(
        MODULE_ID
      );


    if (module) {

      module.api = {
        ...(module.api ?? {}),

        syncItemCatalog:
          syncPoke5eItemCompendium,

        loadDatabase,
        migratePokemonHoverMovement,
        fakemonRepository,
        openFakemonStudio,
        playBattleTransition,
        changeScene:
          changeSceneWithTransition,
        useBattleHotbarMacro
      };
    }

    const language =
      game.settings.get(
        MODULE_ID,
        "language"
      );


    registerPokemonStatuses(

      language === "en"

        ? "en"

        : "es"
    );

    const configuredLanguage =
      game.settings.get(
        MODULE_ID,
        "language"
      );


    registerPokemonDamageTypes(
      configuredLanguage === "en"

        ? "en"

        : "es"
    );

    registerPokemonTurnEngine();
    registerMoveRequirementEngine();
    registerPokemonConfusionEngine();
    registerDynamicDamageEngine();
    registerPokemonDamageEngine();
    registerPokemonNatureEngine();
    registerPokemonShinyEngine();
    registerPokemonGenderEngine();
    registerPokemonHpThresholdAbilityEngine();
    registerPokemonSelfDamageEngine();
    registerPokemonForcedRecoilEngine();
    registerAttackOutcomeEngine();
    registerPokemonAttackStatusEngine();
    registerPokemonAttackAbilityEngine();
    registerPokemonFlinchEngine();
    registerPokemonReactiveHitAbilityEngine();
    registerPokemonOffensiveHitAbilityEngine();
    registerHeldItemEngine();
    registerPokemonModifierEngine();
    registerMoveModifierAutomation();
    registerMoveCoverageNotice();
    registerEncounterReward();
    registerChatHtmlGuard();
    registerPokemonTargetedModifierEngine();
    registerPokemonPeriodicEngine();
    registerCombatEndRecovery();
    registerMultiTargetEngine();
    registerSaveOutcomeEngine();
    registerSaveResultEngine();
    registerFoundryRegressionRunner();
    registerPokemonCrySettings();
    registerPartyHud();
    registerTrainerFeatureEngine();
    registerTrainerPathEffects();
    registerTrainerPathActions();
    registerTrainerReactionService();
    registerTrainerCombatReactions();
    registerPokemonBondService();
    registerPokemonPc();
    registerPokedex();
    registerTrainerBag();
    registerCaptureService();
    registerDeployAnimation();
    registerBattleHotbar();
    registerPassiveAbilityEngine();
    registerActiveAbilityService();
    registerIllusionAbilityService();
    registerDeployInitiativePrompt();
    registerRerollAbilityEngine();
    registerBerryAbilityEngine();
    registerRiderAbilityEngine();
        registerEventAbilityEngine();
        registerSelfStatusMoves();
    registerConditionRiders();
    registerMoveRiders();
    registerLingeringAreaMoves();
    registerStatusFieldMoves();
    registerSleepMoves();
    registerReactionMoveReminders();
    registerBattlefieldService();
    registerRivalTrainerPanel();
    registerBattlefieldEffects();
    registerMoveAnimations();
    registerAuraAbilityEngine();
    registerFormAbilityEngine();
    registerPokemonAbilityIcons();
    registerTrainerOwnershipService();
    registerTrainerSwitchAuthorityService();
    registerPokemonActorSheet();
    registerPokemonSheetUi();
    registerPokemonHeldItemTokenUi();
    registerTrainerActorSheet();
    registerTrainerDirectoryUi();
    registerTrainerSheetUi();
    registerTrainerBattleFeedback();
  }
);


/* ============================================================
 * SCENE CONTROL BUTTON
 *
 * Botón visible únicamente para GM.
 * ============================================================ */

Hooks.on(
  "getSceneControlButtons",
  controls => {

    if (
      !controls.tokens
    ) {
      return;
    }


    controls.tokens.tools
      .poke5eImporter = {

        name:
          "poke5eImporter",

        title:
          "Importador Pokémon",

        icon:
          "poke5e-icon-pokeball",

        order:
          Object.keys(
            controls.tokens.tools
          ).length,

        button:
          true,

        visible:
          game.user.isGM,


        onChange:
          async () => {

            const existing =
              foundry.applications
                .instances
                .get(
                  "poke5e-importer"
                );


            /*
             * Si ya está abierto,
             * cerramos.
             */

            if (existing) {

              await existing.close();

              return;
            }


            try {

              const database =
                await getDatabase();


              const app =
                new Poke5eImporter(
                  database
                );


              await app.render({
                force: true
              });

            } catch (error) {

              console.error(
                `[${MODULE_ID}] Error cargando importador`,
                error
              );


              ui.notifications.error(
                "No se pudo abrir el Importador Pokémon."
              );
            }
          }
      };

      controls.tokens.tools
        .poke5eEncounterPlanner = {

          name:
            "poke5eEncounterPlanner",

          title:
            "Planificador de Encuentros Pokémon",

          icon:
            "poke5e-icon-ultraball",

          order:
            Object.keys(
              controls.tokens.tools
            ).length,

          button:
            true,

          visible:
            game.user.isGM,


          onChange:
            async () => {

              const existing =
                foundry.applications
                  .instances
                  .get(
                    "poke5e-encounter-planner"
                  );


              if (existing) {
                await existing.close();

                return;
              }


              try {
                const database =
                  await getDatabase();


                const app =
                  new PokemonEncounterPlanner(
                    database
                  );


                await app.render({
                  force:
                    true
                });

              } catch (
                error
              ) {
                console.error(
                  `[${MODULE_ID}] Error cargando Planificador de Encuentros`,
                  error
                );


                ui.notifications.error(
                  "No se pudo abrir el Planificador de Encuentros Pokémon."
                );
              }
            }
        };

      controls.tokens.tools
        .poke5eFakemonStudio = {

          name:
            "poke5eFakemonStudio",

          title:
            "Fakemon Studio",

          icon:
            "poke5e-icon-pokedex",

          order:
            Object.keys(
              controls.tokens.tools
            ).length,

          button:
            true,

          visible:
            game.user.isGM,

          onChange:
            () => {

              openFakemonStudio();
            }
        };

      controls.tokens.tools.poke5ePc = {
        name: "poke5ePc",
        title: "PC Pokémon",
        icon: "poke5e-icon-pc",
        order: Object.keys(controls.tokens.tools).length,
        button: true,
        visible: true,
        onChange: togglePokemonPc
      };

      controls.tokens.tools.poke5ePokedex = {
        name: "poke5ePokedex",
        title: "Pokédex",
        icon: "poke5e-icon-dex",
        order: Object.keys(controls.tokens.tools).length,
        button: true,
        visible: true,
        onChange: togglePokedex
      };

      controls.tokens.tools.poke5eBag = {
        name: "poke5eBag",
        title: game.settings.get("poke5e-local", "language") === "en" ? "Bag" : "Mochila",
        icon: "poke5e-icon-bag",
        order: Object.keys(controls.tokens.tools).length,
        button: true,
        visible: true,
        onChange: toggleTrainerBag
      };
  }
);


/* ============================================================
 * READY
 * ============================================================ */

Hooks.once(
  "ready",
  async () => {

    if (
      !game.user.isGM
    ) {
      return;
    }


    if (
      game.system.id !==
      EXPECTED_SYSTEM
    ) {

      ui.notifications.error(
        "Poke5e Local requiere D&D5e."
      );

      return;
    }


    if (
      game.system.version !==
      EXPECTED_VERSION
    ) {

      ui.notifications.warn(
        `Poke5e Local fue validado con D&D5e ${EXPECTED_VERSION}. ` +
        `Versión actual: ${game.system.version}`
      );
    }

    try {
      await migratePokemonHoverMovement({ notify: true });
    } catch (error) {
      console.error(`[${MODULE_ID}] Error migrando velocidades de levitación.`, error);
    }

    try {
      await migratePokemonSpeciesSizes({ notify: true });
    } catch (error) {
      console.error(`[${MODULE_ID}] Error actualizando tamaños de especie.`, error);
    }

    // Without the gender ratio flag, gender-engine never rolls a gender for that Pokémon.
    try {
      await migrateLegacyPokemonGender({ notify: true });
    } catch (error) {
      console.error(`[${MODULE_ID}] Error migrando género Pokémon legacy.`, error);
    }

    try {

      await synchronizeAllPokemonShinyArtwork();

    } catch (error) {

      console.error(
        `[${MODULE_ID}] Error sincronizando sprites Pokémon al iniciar.`,
        error
      );
    }

    try {

      await syncPoke5eItemCompendium({
        notify:
          true
      });

    } catch (error) {

      console.error(
        `[${MODULE_ID}] Error sincronizando catálogo de Items Poke5e.`,
        error
      );


      ui.notifications.error(
        "No se pudo sincronizar el Compendium de Items Poke5e."
      );
    }

    /*
    * Limpiar colores antiguos de carpetas SR
    * creadas por Poke5e Local.
    */

    const srFolders =
      game.folders.filter(
        folder =>

          folder.type === "Actor" &&

          folder.getFlag(
            MODULE_ID,
            "kind"
          ) === "pokemon-sr" &&

          folder.color !== null
      );


    if (srFolders.length) {

      await Folder.updateDocuments(

        srFolders.map(
          folder => ({
            _id:
              folder.id,

            color:
              null
          })
        )
      );


      console.log(
        `[${MODULE_ID}] Colores eliminados de ${srFolders.length} carpetas SR.`
      );
    }


    console.log(
      `[${MODULE_ID}] Listo. Usa el botón Importador Pokémon en los controles de Tokens.`
    );
  }
);
