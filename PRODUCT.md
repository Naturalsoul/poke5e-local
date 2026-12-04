# Product

poke5e-local: a Foundry VTT (v14) module for a dnd5e table playing the poke5e rules. It adds Pokémon actors, moves and trainer features, plus in-world tools such as the Pokédex and the PC Pokémon.

## Platform

web

## Stack

Foundry VTT v14 ApplicationV2 windows: plain ES modules under `scripts/` and CSS under `styles/`. No build step. The HTML is generated at runtime when a window opens.

## Users

A Spanish-speaking group playing a campaign: the players and their GM. Players run trainers, and each trainer has a party and stored Pokémon.

## Product Purpose

Run poke5e at the table with the rules automated and the Pokémon fantasy intact. Each in-world tool should feel like an object from the setting.

## Positioning

A home-table module, not a marketplace product. It fits the group's campaign practice, which counts above generic flexibility.

## Operating Context

- **PC Pokémon:** players use it during a session, between fights, to sort their party and boxes. It shows the deployed Pokémon. It writes real actor data, so a move must always be clear before it happens.
- **Pokédex:** players open it in the moment to look up a species.

## Capabilities and Constraints

- The PC must keep everything it does today:
  - full keyboard use, with Tab kept inside the window;
  - a drop preview with no dialog;
  - the box strip and box counts;
  - the mark on the deployed Pokémon;
  - party rules;
  - the empty-slot panel;
  - a different wallpaper for each box.
- Foundry listens for keys on `window`, so windows must stop keys from reaching the canvas.

## Brand Commitments

- The PC belongs to the same device family as the Pokédex: bezel, LEDs, grille, a dark screen.
- The PC follows the Team Rocket theme the way the Pokédex does, with subtle touches.
- The design is our own and inspired by the games. It never copies the exact interface of any game.
- Labels are in Spanish.

## Evidence on Hand

- `styles/pokedex.css` holds the reference device style.
- `.impeccable/critique/` holds the critiques of the Pokédex and the PC.

## Product Principles

- An in-world object first, chrome second.
- Pixel type only for names, numbers, tabs and chips. Prose goes in Signika.
- Never surprise a player with a change to their data.

## Accessibility & Inclusion

- Everything is usable with the keyboard, with visible focus.
- Text is readable at table distance.
- Colour is never the only signal.
