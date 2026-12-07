---
version: 1
slug: "scripts-trainer-bag-mjs"
primary_target: "scripts/trainer-bag.mjs"
related_targets: ["styles/trainer-bag.css"]
---

# Mochila del entrenador

Scope: the trainer's Bag window (scripts/trainer-bag.mjs, styles/trainer-bag.css). Mode: Operate.
Audience: players during a session, reaching for a ball, a potion or a berry mid-scene, and the GM checking a trainer's kit. Using, throwing or dropping changes real item data, so the chosen item and its action must be clear before the click.
Constraints: keep everything it does today (trainer picker for the GM, quantity −/+, Usar/Lanzar, Equipar, Dar a un Pokémon and its give mode with Esc, Abrir ficha, Tirar, Crear objeto in Equipo, drag an item onto a party Pokémon, held items shown and taken back from the party, all five coins editable, keyboard use with Tab kept in the window, RePág/AvPág).

## Direction contract

THESIS: The Bag is a Rocket roll-top pack unrolled on the table. All five pockets lie open side by side as sewn sleeves, each a short list, so nothing hides behind a tab. It refuses the PC's paper panels and box grid, which made the Bag read as a second PC.
OWN-WORLD: The ground is black Rocket canvas (#1b1d24/#2c2f39) with a dashed brass stitch (#c7af73). The rolled top is striped canvas with a red edge (#c43d3d/#8d271f) and a brass buckle. The trainer's name sits on a woven red label. The chosen item hangs on a cream luggage tag (#efe8d8) on a brass cord. The party is clipped as Poké Balls along a webbing strap. The money sits in a red coin purse. Jersey 25 is for names, counts, pocket titles and money; Signika is for descriptions and hints.
STORY: The player sees every pocket at once and picks an item from its row. The tag tells them what it does and how many they have, and its first button does the obvious thing (Lanzar for a ball, Usar for a potion). To hand an item over, they drag it onto a ball on the strap.
FIRST VIEWPORT: The roll along the top holds the woven trainer label (a picker for the GM), the buckle and the close button. Below it:
- five sleeves in columns (Poké Balls, Medicina, Bayas, Objetos, Equipo), each with a header that shows its count and rows with an icon, a name and a quantity; the sleeve in use has a red header, and a long sleeve scrolls inside itself;
- the luggage tag at the right with a large icon, the name, the quantity −/+, the description and the buttons;
- the strap along the bottom with six party balls (sprite, name, held item) and the coin purse with gold large and the other coins small;
- the status and hint line under the strap.
FORM: Option 7 of 7 grounded (THE ROLL), seed:3e542b90f17108f1. Translation: the world lends the canvas, stitch, buckle, tag and strap. Controls stay standard: list rows are buttons, the tag's actions are buttons, and the coins are number inputs.
FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
