// Sizes revised in 0.157.0 to match how the table pictures each species: [old, new] in dnd5e keys.
// Tiny stops at 0.6 m; medium goes large from 1.8 m and 100 kg, or from 250 kg; the rest by hand.
export const SPECIES_SIZE_CHANGES = Object.freeze({
  charizard: ["med", "lg"],
  garchomp: ["med", "lg"],
  milotic: ["lg", "huge"],
  "alolan-golem": ["med", "lg"],
  "terapagos-stellar-form": ["tiny", "lg"],
  seviper: ["sm", "med"],
  pumpkaboo: ["med", "tiny"],
  gourgeist: ["med", "sm"],
  nidoking: ["med", "lg"],
  nidoqueen: ["med", "lg"],
  honchkrow: ["sm", "med"],
  ...Object.fromEntries(
    [
      "machop",
      "riolu",
      "gible",
      "magby",
      "volbeat",
      "snorunt",
      "quilladin",
      "fletchinder",
      "farfetchd",
      "galarian-farfetchd",
      "sirfetchd",
      "alolan-sandshrew",
      "galarian-darumaka",
    ].map(id => [id, ["tiny", "sm"]]),
  ),
  ...Object.fromEntries(
    [
      "mewtwo",
      "meganium",
      "scizor",
      "ursaring",
      "mantine",
      "kingdra",
      "regice",
      "registeel",
      "torterra",
      "hippowdon",
      "electivire",
      "scolipede",
      "jellicent",
      "haxorus",
      "hydreigon",
      "goodra",
      "avalugg",
      "bewear",
      "golisopod",
      "type-null",
      "silvally",
      "turtonator",
      "dracozolt",
      "arctovish",
      "regidrago",
      "revavroom",
      "clodsire",
      "kingambit",
      "iron-hands",
      "chien-pao",
      "roaring-moon",
      "golem",
      "glalie",
      "probopass",
      "gigalith",
      "goodra-hisui",
      "avalugg-hisui",
      "palossand",
      "skeledirge",
      "iron-thorns",
      "urshifu-single",
      "urshifu-rapid",
    ].map(id => [id, ["med", "lg"]]),
  ),
});

const TOKEN_SQUARES = { tiny: 0.5, sm: 1, med: 1, lg: 2, huge: 3, grg: 4 };

/** New dnd5e size for an actor of this species, or null when it was edited or already updated. */
export function revisedSpeciesSize(sourceId, currentSize) {
  const change = SPECIES_SIZE_CHANGES[sourceId];
  return change && currentSize === change[0] ? change[1] : null;
}

/** Width and height for a placed token still at its species' old footprint, or null. */
export function revisedTokenSize(sourceId, actorSize, tokenWidth, tokenHeight) {
  const change = SPECIES_SIZE_CHANGES[sourceId];
  if (!change || actorSize !== change[1]) {
    return null;
  }
  const [before, after] = [TOKEN_SQUARES[change[0]], TOKEN_SQUARES[change[1]]];
  return before !== after && tokenWidth === before && tokenHeight === before ? after : null;
}
