import { pokemonAbilityIcon } from "../abilities/pokemon-ability-icons.mjs";
import { BUILDER_VERSION, MODULE_ID, localized, toHtml } from "./builder-common.mjs";

const DEFAULT_ABILITY_ICON = "icons/svg/aura.svg";

export function createAbilityItem(
  ability,
  language,
  {
    hiddenAbility = false
  } = {}
) {
  return {
    name:
      localized(
        ability.name,
        language,
        ability.id
      ),

    type: "feat",

    img:
      pokemonAbilityIcon(
        ability.id
      ) ??
      DEFAULT_ABILITY_ICON,

    system: {
      description: {
        value:
          toHtml(
            localized(
              ability.description,
              language
            )
          ),

        chat: ""
      },

      identifier:
        ability.id,

      source: {
        custom: "Poke5e"
      },

      type: {
        value: "monster",
        subtype: ""
      },

      requirements: null,
      properties: [],
      activities: {},

      uses: {
        spent: 0,
        max: "",
        recovery: []
      }
    },

    effects: [],

    flags: {
      [MODULE_ID]: {
        kind:
          "ability",

        sourceId:
          ability.id,

        hiddenAbility:
          Boolean(
            hiddenAbility
          ),

        deprecated:
          Boolean(
            ability.deprecated
          ),

        importManaged:
          false,

        catalog:
          "abilities",

        abilityDefinition:
          foundry.utils.deepClone(
            ability
          ),

        builderVersion:
          BUILDER_VERSION
      }
    }
  };
}
