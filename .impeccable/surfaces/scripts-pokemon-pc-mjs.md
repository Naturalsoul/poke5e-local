---
version: 1
slug: "scripts-pokemon-pc-mjs"
primary_target: "scripts/pokemon-pc.mjs"
related_targets: ["styles/pokemon-pc.css"]
---

# PC Pokémon

Scope: the PC Pokémon window (scripts/pokemon-pc.mjs, styles/pokemon-pc.css). Mode: Operate.
Audience: players during a session, between fights, sorting their party and boxes. Every move must be clear before it happens.
Constraints: keep everything it does today (keyboard, drop previews, box strip and counts, deployed mark, party rules, empty-slot panel, one wallpaper per box).

## Direction contract

THESIS: The PC is a Rocket storage terminal from the Pokédex family. Its black OLED screen puts the party on top as lit capsules, the box below, and the sheet at the side. It refuses the beige paper panels and the blue screen of the incumbent.
OWN-WORLD: The shell is black plastic with a red band (#c43d3d/#8d271f), brass trim (#c7af73), LEDs and a grille. The screen is pure black (#000) with scanlines. Text and sprites glow; ink is #efe8d8 and focus/selection is brass. The wallpaper of each box is a dim, glowing dot pattern. Pixel type (Jersey 25) is for names and numbers; prose is in Signika.
STORY: The player sees their party at a glance, picks a box and a Pokémon, takes it and drops it. Before dropping, they know where it goes and what changes.
FIRST VIEWPORT: The device header has the LEDs, the "ROCKET · SISTEMA DE ALMACENAJE" label and the grille. Inside the screen:
- a row of six party capsules (sprite, name, Nv., HP bar; the deployed one has a red border);
- the box header with arrows, "Caja n de N", the count and the strip;
- the 6×5 box over its wallpaper, with the sheet column (250px) on the right;
- the status line along the bottom.
FORM: Option 1 of 3 dealt (party rail on top). seed:6c6902da4b7c0abf. Translation: the brief pins the device shell. The operate rules apply inside the screen, where controls stay standard buttons and the grid.
FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
