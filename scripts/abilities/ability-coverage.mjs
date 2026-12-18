// Coverage status of every Pokémon Ability in data/normalized/abilities.json (deprecated ones left out).
// automated: engines lists the files that implement it; note says what is still left to the GM.
// pending: module groups the Abilities that share the work still to do. manual: reason it stays with the GM.
export const ABILITY_COVERAGE = Object.freeze({
  adaptability: {
    status: "automated",
    engines: ["reroll-ability-engine"],
    note: "Always keeps the higher total.",
  },
  aftermath: { status: "automated", engines: ["event-ability-engine"] },
  "air-lock": { status: "automated", engines: ["battlefield-service"] },
  analytic: { status: "automated", engines: ["attack-ability-engine"] },
  "anger-point": { status: "automated", engines: ["attack-ability-engine", "damage-engine"] },
  "anger-shell": { status: "automated", engines: ["hp-threshold-ability-engine"] },
  anticipation: { status: "manual", reason: "Outside battle or narrative." },
  "arena-trap": {
    status: "manual",
    reason: "Positioning, movement or switching that the GM runs.",
  },
  "armor-tail": {
    status: "automated",
    engines: ["aura-ability-engine"],
    note: "Armor Tail stops bonus action Moves (Dazzling only reminds); Screen Cleaner stops screens.",
  },
  "aroma-veil": {
    status: "automated",
    engines: ["aura-ability-engine"],
    note: "Ally veils: a failed WIS save passes, or the status is not applied.",
  },
  "as-one": { status: "automated", engines: ["event-ability-engine", "berry-eating"] },
  "aura-break": {
    status: "automated",
    engines: ["aura-ability-engine"],
    note: "Damage auras: dice, flat bonuses, doubled or halved damage, or none from allies.",
  },
  "bad-dreams": { status: "automated", engines: ["event-ability-engine"] },
  "ball-fetch": { status: "manual", reason: "Outside battle or narrative." },
  battery: {
    status: "automated",
    engines: ["aura-ability-engine"],
    note: "Damage auras: dice, flat bonuses, doubled or halved damage, or none from allies.",
  },
  "battle-armor": {
    status: "automated",
    engines: ["passive-ability-engine"],
    note: "Only when every target of the damage roll has it.",
  },
  "beads-of-ruin": {
    status: "automated",
    engines: ["aura-ability-engine"],
    note: "-4 to that score for everyone else in the combat, while the holder fights.",
  },
  "beast-boost": { status: "automated", engines: ["event-ability-engine"] },
  berserk: { status: "automated", engines: ["berserk-runtime", "damage-engine"] },
  "big-pecks": { status: "automated", engines: ["event-ability-engine"] },
  blaze: { status: "automated", engines: ["stab-ability-runtime", "damage-engine"] },
  bulletproof: { status: "automated", engines: ["passive-ability-engine"] },
  "cheek-pouch": {
    status: "automated",
    engines: ["berry-healing"],
    note: "Applied to the berry's healing roll.",
  },
  "chilling-neigh": { status: "automated", engines: ["event-ability-engine"] },
  chlorophyll: { status: "automated", engines: ["event-ability-engine"] },
  "clear-body": { status: "automated", engines: ["event-ability-engine"] },
  "cloud-nine": { status: "automated", engines: ["battlefield-service"] },
  "color-change": {
    status: "automated",
    engines: ["form-ability-engine"],
    note: "Its type follows the Move it uses or the damage that hit it, during the combat.",
  },
  comatose: { status: "automated", engines: ["status-runtime"] },
  commander: { status: "manual", reason: "Positioning, movement or switching that the GM runs." },
  competitive: { status: "automated", engines: ["passive-ability-engine"] },
  "compound-eyes": { status: "automated", engines: ["passive-ability-engine"] },
  contrary: { status: "automated", engines: ["event-ability-engine"] },
  corrosion: {
    status: "automated",
    engines: ["turn-engine"],
    note: "Only the poisoning; the secondary-type damage rule is manual.",
  },
  costar: {
    status: "automated",
    engines: ["aura-ability-engine"],
    note: "Attack auras: a bonus, advantage or 1d4 from Pokémon in the same combat (short ranges measure the tokens).",
  },
  "cotton-down": {
    status: "manual",
    reason: "Positioning, movement or switching that the GM runs.",
  },
  "cud-chew": {
    status: "automated",
    engines: ["berry-ability-engine"],
    note: "At the end of its turn, after eating a berry.",
  },
  "curious-medicine": {
    status: "automated",
    engines: ["active-ability-service"],
    note: "Removes every Move stat change to ability scores, AC or attack; uses equal its INT mod per long rest.",
  },
  "cursed-body": { status: "automated", engines: ["reactive-hit-ability-engine"] },
  "cute-charm": {
    status: "automated",
    engines: ["active-ability-service"],
    note: "Only attacks against the holder.",
  },
  damp: { status: "automated", engines: ["passive-ability-engine"] },
  dancer: {
    status: "manual",
    reason: "Changes another creature's Ability or Moves; the GM adjusts the sheets.",
  },
  "dark-aura": {
    status: "automated",
    engines: ["aura-ability-engine"],
    note: "Damage auras: dice, flat bonuses, doubled or halved damage, or none from allies.",
  },
  "dauntless-shield": { status: "automated", engines: ["passive-ability-engine"] },
  dazzling: {
    status: "automated",
    engines: ["aura-ability-engine"],
    note: "Armor Tail stops bonus action Moves (Dazzling only reminds); Screen Cleaner stops screens.",
  },
  defeatist: { status: "automated", engines: ["attack-ability-engine"] },
  defiant: { status: "automated", engines: ["passive-ability-engine"] },
  "desolate-land": {
    status: "automated",
    engines: ["battlefield-service", "rider-ability-engine"],
  },
  disguise: {
    status: "automated",
    engines: ["form-ability-engine"],
    note: "Forms by damage, Moves, a hurt ally or each turn.",
  },
  download: {
    status: "automated",
    engines: ["active-ability-service"],
    note: "Switched on with the chosen type; its next Move damage roll deals it.",
  },
  "dragons-maw": {
    status: "automated",
    engines: ["reroll-ability-engine"],
    note: "Always keeps the higher total.",
  },
  drifter: { status: "manual", reason: "Outside battle or narrative." },
  drizzle: {
    status: "automated",
    engines: ["battlefield-service"],
    note: "Not indoors; a tie goes to the highest DEX.",
  },
  drought: {
    status: "automated",
    engines: ["battlefield-service"],
    note: "Not indoors; a tie goes to the highest DEX.",
  },
  "dry-skin": { status: "automated", engines: ["battlefield-service"] },
  "early-bird": { status: "automated", engines: ["turn-engine"] },
  "earth-eater": { status: "automated", engines: ["passive-ability-engine"] },
  "effect-spore": { status: "automated", engines: ["reactive-hit-ability-engine"] },
  "electric-surge": {
    status: "manual",
    reason:
      "Using the Terrain Move as a bonus action is the player's choice; the Move then sets the terrain.",
  },
  electromorphosis: {
    status: "automated",
    engines: ["rider-ability-engine", "event-ability-engine"],
    note: "Charged when hit; spent on its next Electric Move.",
  },
  "embody-aspect-cornerstone": {
    status: "automated",
    engines: ["form-ability-engine"],
    note: "Types from the held Plate or Memory; Embody Aspect raises its score to 23.",
  },
  "embody-aspect-heartflame": {
    status: "automated",
    engines: ["form-ability-engine"],
    note: "Types from the held Plate or Memory; Embody Aspect raises its score to 23.",
  },
  "embody-aspect-teal": {
    status: "automated",
    engines: ["form-ability-engine"],
    note: "Types from the held Plate or Memory; Embody Aspect raises its score to 23.",
  },
  "embody-aspect-wellspring": {
    status: "automated",
    engines: ["form-ability-engine"],
    note: "Types from the held Plate or Memory; Embody Aspect raises its score to 23.",
  },
  "emergency-exit": {
    status: "automated",
    engines: ["event-ability-engine"],
    note: "A chat notice; the switch is made by hand.",
  },
  "fairy-aura": {
    status: "automated",
    engines: ["aura-ability-engine"],
    note: "Damage auras: dice, flat bonuses, doubled or halved damage, or none from allies.",
  },
  filter: {
    status: "automated",
    engines: ["reroll-ability-engine"],
    note: "Rolled against the targets marked when the damage is rolled.",
  },
  "flame-body": {
    status: "automated",
    engines: ["reactive-hit-ability-engine"],
    note: "The dim light is not automated.",
  },
  "flare-boost": { status: "automated", engines: ["passive-ability-engine"] },
  "flash-fire": {
    status: "automated",
    engines: ["passive-ability-engine"],
    note: "Doubling the STAB of the next Fire Move is not automated.",
  },
  "flower-gift": { status: "automated", engines: ["rider-ability-engine"] },
  "flower-veil": {
    status: "automated",
    engines: ["aura-ability-engine"],
    note: "Ally veils: a failed WIS save passes, or the status is not applied.",
  },
  fluffy: { status: "automated", engines: ["passive-ability-engine"] },
  forecast: {
    status: "automated",
    engines: ["battlefield-service"],
    note: "The GM's client changes the types; they come back when the combat ends.",
  },
  forewarn: { status: "manual", reason: "Outside battle or narrative." },
  "friend-guard": {
    status: "automated",
    engines: ["active-ability-service"],
    note: "The 15 ft range is not checked.",
  },
  frisk: { status: "manual", reason: "Outside battle or narrative." },
  "full-metal-body": { status: "automated", engines: ["event-ability-engine"] },
  "fur-coat": { status: "automated", engines: ["active-ability-service"] },
  "gale-wings": { status: "automated", engines: ["passive-ability-engine"] },
  galvanize: { status: "automated", engines: ["rider-ability-engine"] },
  gluttony: {
    status: "automated",
    engines: ["berry-ability-engine"],
    note: "Eats the held berry when it falls below half its HP.",
  },
  "good-as-gold": { status: "automated", engines: ["status-runtime"] },
  gooey: { status: "automated", engines: ["reactive-hit-ability-engine"] },
  "gorilla-tactics": {
    status: "automated",
    engines: ["rider-ability-engine", "event-ability-engine"],
    note: "The first Move it rolls damage with after entering is the chosen one.",
  },
  "grass-pelt": { status: "automated", engines: ["event-ability-engine"] },
  "grassy-surge": {
    status: "manual",
    reason:
      "Using the Terrain Move as a bonus action is the player's choice; the Move then sets the terrain.",
  },
  "grim-neigh": { status: "automated", engines: ["event-ability-engine"] },
  "guard-dog": { status: "manual", reason: "Positioning, movement or switching that the GM runs." },
  "gulp-missile": {
    status: "manual",
    reason: "Positioning, movement or switching that the GM runs.",
  },
  guts: {
    status: "automated",
    engines: ["damage-engine"],
    note: "A burn no longer reduces its damage.",
  },
  "hadron-engine": {
    status: "automated",
    engines: ["passive-ability-engine"],
    note: "Changing the weather or terrain as a bonus action is done from the combat tracker.",
  },
  harvest: {
    status: "automated",
    engines: ["berry-ability-engine"],
    note: "At the end of its turn, after eating a berry.",
  },
  healer: {
    status: "automated",
    engines: ["active-ability-service"],
    note: "At will on the targeted creature within 5 ft; the action is not tracked.",
  },
  heatproof: { status: "automated", engines: ["status-runtime", "passive-ability-engine"] },
  "heavy-metal": { status: "automated", engines: ["active-ability-service"] },
  "honey-gather": { status: "manual", reason: "Outside battle or narrative." },
  hospitality: { status: "automated", engines: ["event-ability-engine"] },
  "huge-power": { status: "automated", engines: ["active-ability-service"] },
  "hunger-switch": {
    status: "automated",
    engines: ["form-ability-engine"],
    note: "Forms by damage, Moves, a hurt ally or each turn.",
  },
  hustle: { status: "automated", engines: ["rider-ability-engine"] },
  hydration: { status: "automated", engines: ["event-ability-engine"] },
  "hyper-cutter": { status: "automated", engines: ["event-ability-engine"] },
  "ice-body": { status: "automated", engines: ["battlefield-service"] },
  "ice-face": {
    status: "automated",
    engines: ["form-ability-engine"],
    note: "Forms by damage, Moves, a hurt ally or each turn.",
  },
  "ice-scales": { status: "automated", engines: ["rider-ability-engine"] },
  illuminate: { status: "manual", reason: "Outside battle or narrative." },
  illusion: {
    status: "automated",
    engines: ["illusion-ability-service"],
    note: "Offered at will when it is deployed; its token and chat messages show the Pokémon it copies.",
  },
  immunity: { status: "automated", engines: ["status-runtime"] },
  imposter: {
    status: "manual",
    reason: "Changes another creature's Ability or Moves; the GM adjusts the sheets.",
  },
  infiltrator: {
    status: "manual",
    reason:
      "Interacts with rules the module does not model (Protect, screens, redirection, held item theft).",
  },
  "innards-out": { status: "automated", engines: ["event-ability-engine"] },
  "inner-focus": { status: "automated", engines: ["status-runtime"] },
  insomnia: { status: "automated", engines: ["status-runtime"] },
  intimidate: {
    status: "automated",
    engines: ["active-ability-service"],
    note: "Only attacks against the holder.",
  },
  "intrepid-sword": { status: "automated", engines: ["passive-ability-engine"] },
  "iron-barbs": { status: "automated", engines: ["reactive-hit-ability-engine"] },
  "iron-fist": {
    status: "automated",
    engines: ["reroll-ability-engine"],
    note: "Always keeps the higher total.",
  },
  justified: { status: "automated", engines: ["passive-ability-engine"] },
  "keen-eye": {
    status: "manual",
    reason:
      "Interacts with rules the module does not model (Protect, screens, redirection, held item theft).",
  },
  klutz: { status: "manual", reason: "Outside battle or narrative." },
  "leaf-guard": { status: "automated", engines: ["event-ability-engine"] },
  levitate: {
    status: "automated",
    engines: ["passive-ability-engine"],
    note: "Only damage; status Ground Moves still affect it.",
  },
  libero: {
    status: "automated",
    engines: ["form-ability-engine"],
    note: "Its type follows the Move it uses or the damage that hit it, during the combat.",
  },
  "light-metal": {
    status: "automated",
    engines: ["active-ability-service"],
    note: "Only attacks against the holder.",
  },
  "lightning-rod": {
    status: "manual",
    reason: "The GM redirects the target and halves the damage.",
  },
  limber: { status: "automated", engines: ["status-runtime"] },
  "lingering-aroma": {
    status: "manual",
    reason: "Changes another creature's Ability or Moves; the GM adjusts the sheets.",
  },
  "liquid-ooze": { status: "automated", engines: ["event-ability-engine"] },
  "liquid-voice": { status: "automated", engines: ["rider-ability-engine"] },
  "long-reach": {
    status: "manual",
    reason: "Positioning, movement or switching that the GM runs.",
  },
  "magic-bounce": {
    status: "automated",
    engines: ["active-ability-service"],
    note: "Switched on from the sheet: double MOVE on the next damage roll, disadvantage on the next status save, or the next status bounced.",
  },
  "magic-guard": {
    status: "automated",
    engines: ["save-outcome-engine"],
    note: "A successful save against half damage takes none.",
  },
  magician: {
    status: "manual",
    reason:
      "Interacts with rules the module does not model (Protect, screens, redirection, held item theft).",
  },
  "magma-armor": { status: "automated", engines: ["status-runtime"] },
  "magnet-pull": {
    status: "manual",
    reason: "Positioning, movement or switching that the GM runs.",
  },
  "marvel-scale": { status: "automated", engines: ["event-ability-engine"] },
  "mega-launcher": { status: "automated", engines: ["passive-ability-engine"] },
  merciless: { status: "automated", engines: ["rider-ability-engine"] },
  mimicry: {
    status: "automated",
    engines: ["battlefield-service"],
    note: "The GM's client changes the types; they come back when the combat ends.",
  },
  "minds-eye": {
    status: "automated",
    engines: ["passive-ability-engine", "rider-ability-engine"],
    note: "Cancels the disadvantage of other Abilities only.",
  },
  minus: {
    status: "automated",
    engines: ["aura-ability-engine"],
    note: "Attack auras: a bonus, advantage or 1d4 from Pokémon in the same combat (short ranges measure the tokens).",
  },
  "mirror-armor": {
    status: "automated",
    engines: ["event-ability-engine"],
    note: "Stat drops bounce back, stat rises are copied, being hit poisons those within 5 ft.",
  },
  "misty-surge": {
    status: "manual",
    reason:
      "Using the Terrain Move as a bonus action is the player's choice; the Move then sets the terrain.",
  },
  "mold-breaker": {
    status: "manual",
    reason:
      "Interacts with rules the module does not model (Protect, screens, redirection, held item theft).",
  },
  moody: { status: "automated", engines: ["event-ability-engine"] },
  "motor-drive": { status: "automated", engines: ["event-ability-engine"] },
  moxie: { status: "automated", engines: ["event-ability-engine"] },
  multiscale: {
    status: "automated",
    engines: ["passive-ability-engine"],
    note: "Halves any damage taken at full HP.",
  },
  multitype: {
    status: "automated",
    engines: ["form-ability-engine"],
    note: "Types from the held Plate or Memory; Embody Aspect raises its score to 23.",
  },
  mummy: {
    status: "manual",
    reason: "Changes another creature's Ability or Moves; the GM adjusts the sheets.",
  },
  "mycelium-might": {
    status: "automated",
    engines: ["active-ability-service"],
    note: "Switched on from the sheet: double MOVE on the next damage roll, disadvantage on the next status save, or the next status bounced.",
  },
  "natural-cure": { status: "automated", engines: ["event-ability-engine"] },
  neuroforce: {
    status: "automated",
    engines: ["reroll-ability-engine"],
    note: "Always keeps the higher total.",
  },
  "neutralizing-gas": {
    status: "automated",
    engines: ["status-runtime"],
    note: "Other Pokémon in the combat lose their Abilities, except form changes.",
  },
  "no-guard": { status: "automated", engines: ["passive-ability-engine"] },
  normalize: { status: "automated", engines: ["rider-ability-engine"] },
  oblivious: { status: "automated", engines: ["event-ability-engine"] },
  opportunist: {
    status: "automated",
    engines: ["event-ability-engine"],
    note: "Stat drops bounce back, stat rises are copied, being hit poisons those within 5 ft.",
  },
  "orichalcum-pulse": {
    status: "automated",
    engines: ["passive-ability-engine"],
    note: "Changing the weather or terrain as a bonus action is done from the combat tracker.",
  },
  overcoat: {
    status: "automated",
    engines: ["battlefield-service"],
    note: "Only weather damage; Weather Ball is manual.",
  },
  overgrow: { status: "automated", engines: ["stab-ability-runtime", "damage-engine"] },
  "own-tempo": { status: "automated", engines: ["status-runtime"] },
  "paper-thin": {
    status: "manual",
    reason:
      "Interacts with rules the module does not model (Protect, screens, redirection, held item theft).",
  },
  "pastel-veil": {
    status: "automated",
    engines: ["status-runtime"],
    note: "Only the holder; allies are not protected.",
  },
  "perish-body": {
    status: "manual",
    reason: "Changes another creature's Ability or Moves; the GM adjusts the sheets.",
  },
  pickpocket: {
    status: "manual",
    reason:
      "Interacts with rules the module does not model (Protect, screens, redirection, held item theft).",
  },
  pickup: { status: "manual", reason: "Outside battle or narrative." },
  pixilate: { status: "automated", engines: ["rider-ability-engine"] },
  plus: {
    status: "automated",
    engines: ["aura-ability-engine"],
    note: "Attack auras: a bonus, advantage or 1d4 from Pokémon in the same combat (short ranges measure the tokens).",
  },
  "poison-heal": {
    status: "automated",
    engines: ["passive-ability-engine", "turn-engine"],
    note: "Poisoned attacks still have disadvantage if dnd5e applies it.",
  },
  "poison-point": { status: "automated", engines: ["reactive-hit-ability-engine"] },
  "poison-puppeteer": {
    status: "automated",
    engines: ["event-ability-engine"],
    note: "The CHA save to break the charm is manual.",
  },
  "poison-touch": { status: "automated", engines: ["offensive-hit-ability-engine"] },
  "power-construct-10": {
    status: "automated",
    engines: ["form-ability-engine"],
    note: "Forms by HP: an effect with the form's stats (and types), kept until it changes back or until a rest.",
  },
  "power-construct-100": {
    status: "automated",
    engines: ["form-ability-engine"],
    note: "Forms by HP: an effect with the form's stats (and types), kept until it changes back or until a rest.",
  },
  "power-construct-50": {
    status: "automated",
    engines: ["form-ability-engine"],
    note: "Forms by HP: an effect with the form's stats (and types), kept until it changes back or until a rest.",
  },
  "power-of-alchemy": {
    status: "automated",
    engines: ["event-ability-engine", "status-runtime"],
    note: "When switched in for an ally with 0 HP.",
  },
  "power-spot": {
    status: "automated",
    engines: ["aura-ability-engine"],
    note: "Damage auras: dice, flat bonuses, doubled or halved damage, or none from allies.",
  },
  prankster: { status: "manual", reason: "Positioning, movement or switching that the GM runs." },
  pressure: {
    status: "manual",
    reason: "Changes another creature's Ability or Moves; the GM adjusts the sheets.",
  },
  "primordial-sea": {
    status: "automated",
    engines: ["battlefield-service", "rider-ability-engine"],
  },
  "prism-armor": {
    status: "automated",
    engines: ["reroll-ability-engine"],
    note: "Only when every target of the damage roll has it.",
  },
  "propeller-tail": {
    status: "manual",
    reason:
      "Interacts with rules the module does not model (Protect, screens, redirection, held item theft).",
  },
  protean: {
    status: "automated",
    engines: ["form-ability-engine"],
    note: "Its type follows the Move it uses or the damage that hit it, during the combat.",
  },
  protosynthesis: {
    status: "automated",
    engines: ["rider-ability-engine"],
    note: "The score cap of 22 is up to the builder.",
  },
  "psychic-surge": {
    status: "manual",
    reason:
      "Using the Terrain Move as a bonus action is the player's choice; the Move then sets the terrain.",
  },
  "punk-rock": {
    status: "automated",
    engines: ["passive-ability-engine"],
    note: "Only the resistance; the STAB on its own sound Moves is not automated.",
  },
  "pure-power": { status: "automated", engines: ["active-ability-service"] },
  "purifying-salt": { status: "automated", engines: ["status-runtime", "passive-ability-engine"] },
  "quark-drive": {
    status: "automated",
    engines: ["rider-ability-engine"],
    note: "The score cap of 22 is up to the builder.",
  },
  "queenly-majesty": {
    status: "automated",
    engines: ["aura-ability-engine"],
    note: "Armor Tail stops bonus action Moves (Dazzling only reminds); Screen Cleaner stops screens.",
  },
  "quick-draw": { status: "automated", engines: ["rider-ability-engine"] },
  "quick-feet": { status: "automated", engines: ["event-ability-engine"] },
  "rain-dish": { status: "automated", engines: ["battlefield-service"] },
  rattled: { status: "automated", engines: ["passive-ability-engine"] },
  receiver: {
    status: "automated",
    engines: ["event-ability-engine", "status-runtime"],
    note: "When switched in for an ally with 0 HP.",
  },
  reckless: { status: "automated", engines: ["rider-ability-engine"] },
  refrigerate: { status: "automated", engines: ["rider-ability-engine"] },
  regenerator: { status: "automated", engines: ["event-ability-engine"] },
  ripen: {
    status: "automated",
    engines: ["berry-healing"],
    note: "Applied to the berry's healing roll.",
  },
  rivalry: { status: "automated", engines: ["passive-ability-engine"] },
  "rks-system": {
    status: "automated",
    engines: ["form-ability-engine"],
    note: "Types from the held Plate or Memory; Embody Aspect raises its score to 23.",
  },
  "rock-head": { status: "automated", engines: ["damage-engine"] },
  "rocky-payload": {
    status: "automated",
    engines: ["reroll-ability-engine"],
    note: "Always keeps the higher total.",
  },
  "rough-skin": { status: "automated", engines: ["reactive-hit-ability-engine"] },
  "run-away": { status: "manual", reason: "Positioning, movement or switching that the GM runs." },
  "sand-force": { status: "automated", engines: ["battlefield-service", "rider-ability-engine"] },
  "sand-rush": { status: "automated", engines: ["event-ability-engine"] },
  "sand-spit": { status: "automated", engines: ["event-ability-engine"] },
  "sand-stream": {
    status: "automated",
    engines: ["battlefield-service"],
    note: "Not indoors; a tie goes to the highest DEX.",
  },
  "sand-veil": { status: "automated", engines: ["event-ability-engine"] },
  "sap-sipper": { status: "automated", engines: ["passive-ability-engine"] },
  schooling: {
    status: "automated",
    engines: ["form-ability-engine"],
    note: "Forms by HP: an effect with the form's stats (and types), kept until it changes back or until a rest.",
  },
  scrappy: { status: "automated", engines: ["rider-ability-engine"] },
  "screen-cleaner": {
    status: "automated",
    engines: ["aura-ability-engine"],
    note: "Armor Tail stops bonus action Moves (Dazzling only reminds); Screen Cleaner stops screens.",
  },
  "seed-sower": { status: "automated", engines: ["event-ability-engine"] },
  "serene-grace": {
    status: "manual",
    reason:
      "Interacts with rules the module does not model (Protect, screens, redirection, held item theft).",
  },
  "shadow-shield": {
    status: "automated",
    engines: ["passive-ability-engine"],
    note: "Halves any damage taken at full HP.",
  },
  "shadow-tag": {
    status: "manual",
    reason: "Positioning, movement or switching that the GM runs.",
  },
  sharpness: { status: "automated", engines: ["rider-ability-engine"] },
  "shed-skin": { status: "automated", engines: ["turn-engine"] },
  "sheer-force": {
    status: "automated",
    engines: ["rider-ability-engine", "event-ability-engine"],
    note: "Damaging Moves with a status or stat change for others; self effects stay.",
  },
  "shell-armor": {
    status: "automated",
    engines: ["passive-ability-engine"],
    note: "Only when every target of the damage roll has it.",
  },
  "shield-dust": {
    status: "automated",
    engines: ["active-ability-service"],
    note: "Blocks the next status from any source.",
  },
  "shields-down": {
    status: "automated",
    engines: ["form-ability-engine"],
    note: "Forms by HP: an effect with the form's stats (and types), kept until it changes back or until a rest.",
  },
  simple: {
    status: "automated",
    engines: ["active-ability-service"],
    note: "Switched on from the sheet: double MOVE on the next damage roll, disadvantage on the next status save, or the next status bounced.",
  },
  "skill-link": {
    status: "automated",
    engines: ["rider-ability-engine"],
    note: "Chat notice on a combo hit; the d4 chain itself is rolled by hand.",
  },
  "slow-start": {
    status: "automated",
    engines: ["passive-ability-engine"],
    note: "Only the disadvantage; the halved speed is manual.",
  },
  "slush-rush": { status: "automated", engines: ["event-ability-engine"] },
  sniper: { status: "automated", engines: ["rider-ability-engine"] },
  "snow-cloak": { status: "automated", engines: ["event-ability-engine"] },
  "snow-warning": {
    status: "automated",
    engines: ["battlefield-service"],
    note: "Not indoors; a tie goes to the highest DEX.",
  },
  "solar-power": { status: "automated", engines: ["rider-ability-engine"] },
  "solid-rock": {
    status: "automated",
    engines: ["passive-ability-engine"],
    note: "Only when every target of the damage roll has it.",
  },
  "soul-heart": { status: "automated", engines: ["event-ability-engine"] },
  soundproof: { status: "automated", engines: ["passive-ability-engine"] },
  "speed-boost": { status: "manual", reason: "Depends on the environment (DM discretion)." },
  stakeout: {
    status: "automated",
    engines: ["rider-ability-engine"],
    note: "Double damage to the Pokémon an opponent switched in, until the round after.",
  },
  stall: { status: "manual", reason: "Positioning, movement or switching that the GM runs." },
  stalwart: {
    status: "manual",
    reason:
      "Interacts with rules the module does not model (Protect, screens, redirection, held item theft).",
  },
  stamina: { status: "automated", engines: ["event-ability-engine"] },
  "stance-change": {
    status: "automated",
    engines: ["form-ability-engine"],
    note: "Forms by damage, Moves, a hurt ally or each turn.",
  },
  static: { status: "automated", engines: ["reactive-hit-ability-engine"] },
  steadfast: { status: "automated", engines: ["active-ability-service"] },
  "steam-engine": { status: "automated", engines: ["event-ability-engine"] },
  steelworker: { status: "automated", engines: ["passive-ability-engine"] },
  "steely-spirit": {
    status: "automated",
    engines: ["aura-ability-engine"],
    note: "Damage auras: dice, flat bonuses, doubled or halved damage, or none from allies.",
  },
  stench: { status: "automated", engines: ["reactive-hit-ability-engine"] },
  "sticky-hold": {
    status: "automated",
    engines: ["move-riders"],
    note: "Against Covet, Thief and Knock Off; Trick and Switcheroo aren't automated yet.",
  },
  "storm-drain": { status: "manual", reason: "The GM redirects the target and halves the damage." },
  "strong-jaw": {
    status: "automated",
    engines: ["reroll-ability-engine"],
    note: "Always keeps the higher total.",
  },
  sturdy: {
    status: "automated",
    engines: ["reroll-ability-engine"],
    note: "Rolled against the targets marked when the damage is rolled.",
  },
  "suction-cups": {
    status: "manual",
    reason: "Positioning, movement or switching that the GM runs.",
  },
  "super-luck": { status: "automated", engines: ["passive-ability-engine"] },
  "supersweet-syrup": {
    status: "automated",
    engines: ["aura-ability-engine"],
    note: "Attack auras: a bonus, advantage or 1d4 from Pokémon in the same combat (short ranges measure the tokens).",
  },
  "supreme-overlord": { status: "automated", engines: ["passive-ability-engine"] },
  "surge-surfer": {
    status: "automated",
    engines: ["event-ability-engine"],
    note: "Doubled for the whole Electric Terrain.",
  },
  swarm: { status: "automated", engines: ["stab-ability-runtime", "damage-engine"] },
  "sweet-veil": {
    status: "automated",
    engines: ["aura-ability-engine"],
    note: "Ally veils: a failed WIS save passes, or the status is not applied.",
  },
  "swift-swim": { status: "automated", engines: ["event-ability-engine"] },
  "sword-of-ruin": {
    status: "automated",
    engines: ["aura-ability-engine"],
    note: "-4 to that score for everyone else in the combat, while the holder fights.",
  },
  symbiosis: {
    status: "manual",
    reason:
      "Interacts with rules the module does not model (Protect, screens, redirection, held item theft).",
  },
  synchronize: { status: "automated", engines: ["event-ability-engine"] },
  "tablets-of-ruin": {
    status: "automated",
    engines: ["aura-ability-engine"],
    note: "-4 to that score for everyone else in the combat, while the holder fights.",
  },
  "tangled-feet": { status: "automated", engines: ["passive-ability-engine"] },
  "tangling-hair": {
    status: "manual",
    reason: "Positioning, movement or switching that the GM runs.",
  },
  technician: {
    status: "automated",
    engines: ["reroll-ability-engine"],
    note: "Always keeps the higher total.",
  },
  telepathy: {
    status: "automated",
    engines: ["aura-ability-engine"],
    note: "Damage auras: dice, flat bonuses, doubled or halved damage, or none from allies.",
  },
  "tera-shell": {
    status: "automated",
    engines: ["passive-ability-engine"],
    note: "Halves the damage like Multiscale, even against a type it already resists.",
  },
  "tera-shift": { status: "manual", reason: "The player picks the form or the moment to change." },
  "teraform-zero": {
    status: "automated",
    engines: ["battlefield-service"],
    note: "No weather or terrain while it fights.",
  },
  teravolt: {
    status: "manual",
    reason:
      "Interacts with rules the module does not model (Protect, screens, redirection, held item theft).",
  },
  "thermal-exchange": {
    status: "automated",
    engines: ["status-runtime", "passive-ability-engine"],
  },
  "thick-fat": { status: "automated", engines: ["passive-ability-engine"] },
  "tinted-lens": { status: "automated", engines: ["rider-ability-engine"] },
  torrent: { status: "automated", engines: ["stab-ability-runtime", "damage-engine"] },
  "tough-claws": { status: "automated", engines: ["rider-ability-engine"] },
  "toxic-boost": { status: "automated", engines: ["passive-ability-engine"] },
  "toxic-chain": {
    status: "automated",
    engines: ["event-ability-engine"],
    note: "Badly Poisoned is applied as Poisoned.",
  },
  "toxic-debris": {
    status: "automated",
    engines: ["event-ability-engine"],
    note: "Stat drops bounce back, stat rises are copied, being hit poisons those within 5 ft.",
  },
  trace: {
    status: "manual",
    reason: "Changes another creature's Ability or Moves; the GM adjusts the sheets.",
  },
  transformer: { status: "manual", reason: "The player picks the form or the moment to change." },
  transistor: {
    status: "automated",
    engines: ["reroll-ability-engine"],
    note: "Always keeps the higher total.",
  },
  triage: {
    status: "manual",
    reason:
      "Interacts with rules the module does not model (Protect, screens, redirection, held item theft).",
  },
  truant: { status: "automated", engines: ["rider-ability-engine"] },
  turboblaze: {
    status: "manual",
    reason:
      "Interacts with rules the module does not model (Protect, screens, redirection, held item theft).",
  },
  unaware: {
    status: "automated",
    engines: ["passive-ability-engine"],
    note: "Its attacks add back the AC the target gained in battle.",
  },
  unburden: { status: "automated", engines: ["event-ability-engine"] },
  unnerve: {
    status: "automated",
    engines: ["berry-eating"],
    note: "Opponents in the same combat cannot eat berries.",
  },
  "unseen-fist": {
    status: "manual",
    reason:
      "Interacts with rules the module does not model (Protect, screens, redirection, held item theft).",
  },
  "vessel-of-ruin": {
    status: "automated",
    engines: ["aura-ability-engine"],
    note: "-4 to that score for everyone else in the combat, while the holder fights.",
  },
  "victory-star": {
    status: "automated",
    engines: ["aura-ability-engine"],
    note: "Attack auras: a bonus, advantage or 1d4 from Pokémon in the same combat (short ranges measure the tokens).",
  },
  "vital-spirit": { status: "automated", engines: ["status-runtime"] },
  "volt-absorb": { status: "automated", engines: ["passive-ability-engine"] },
  "wandering-spirit": {
    status: "manual",
    reason: "Changes another creature's Ability or Moves; the GM adjusts the sheets.",
  },
  "water-absorb": { status: "automated", engines: ["passive-ability-engine"] },
  "water-bubble": { status: "automated", engines: ["status-runtime", "passive-ability-engine"] },
  "water-compaction": { status: "automated", engines: ["rider-ability-engine"] },
  "water-veil": { status: "automated", engines: ["status-runtime"] },
  "weak-armor": { status: "automated", engines: ["event-ability-engine"] },
  "well-baked-body": {
    status: "automated",
    engines: ["passive-ability-engine"],
    note: "The +2 AC is not automated.",
  },
  "white-smoke": { status: "automated", engines: ["event-ability-engine"] },
  "wimp-out": {
    status: "automated",
    engines: ["event-ability-engine"],
    note: "A chat notice; the switch is made by hand.",
  },
  "wind-power": {
    status: "automated",
    engines: ["rider-ability-engine", "event-ability-engine"],
    note: "Charged when hit; spent on its next Electric Move.",
  },
  "wind-rider": {
    status: "automated",
    engines: ["passive-ability-engine"],
    note: "Only the damage; movement with the wind is not automated.",
  },
  "wonder-guard": {
    status: "manual",
    reason:
      "Interacts with rules the module does not model (Protect, screens, redirection, held item theft).",
  },
  "wonder-skin": {
    status: "automated",
    engines: ["event-ability-engine"],
    note: "A failed save is rolled again, keeping the higher.",
  },
  "zen-mode": {
    status: "automated",
    engines: ["form-ability-engine"],
    note: "Forms by HP: an effect with the form's stats (and types), kept until it changes back or until a rest.",
  },
  "zen-mode-galarian": {
    status: "automated",
    engines: ["form-ability-engine"],
    note: "Forms by HP: an effect with the form's stats (and types), kept until it changes back or until a rest.",
  },
  "zero-to-hero": {
    status: "automated",
    engines: ["form-ability-engine"],
    note: "Forms by damage, Moves, a hurt ally or each turn.",
  },
});

// What each pending module still needs.
export const ABILITY_MODULES = Object.freeze({
  "rest-reactions":
    "Once per rest, at the player's choice (a reaction prompt like the trainer reactions).",
  "damage-riders":
    "Change the damage dice or the MOVE modifier of some Moves, or react to the damage taken.",
  "type-change": "Change the type of the Moves used, or ignore type immunities and resistances.",
  "on-faint": "Trigger when a creature faints.",
  "battle-flow": "Trigger on switching, at the start or end of turns, on initiative or on rests.",
  "status-riders": "Inflict, share or change the effect of statuses.",
  "stat-protection": "Block or reverse the stat changes of Moves.",
  auras: "Need allies or enemies within a range.",
  forms: "Form changes with their own stats.",
});
