# Mapa de los Moves: dónde va cada cambio

Ayuda memoria para automatizar Moves sin volver a explorar el código. Léelo antes de cada tanda y actualízalo al
cerrarla (la tabla de pendientes y el registro de tandas del final). Si un Move cae en un motor que ya existe,
basta con leer la parte de este archivo que corresponde y la sección de ese motor, no el archivo entero.

Estado al 2026-12-18 (1.33.0): 524 automatizados, 106 solo daño, 103 manuales, 97 pendientes.

## Receta de una tanda

1. Elige los Moves con la consulta de uso en la mesa (abajo) y agrúpalos por motor según este mapa.
2. Lee el texto de cada Move: `data/normalized/moves.json` (`description.en`, `duration`, `save`, `attack`).
3. Implementa en el motor que dice la tabla. Un motor nuevo es un archivo en `scripts/moves/<motor>.mjs` con
   `register<Motor>()`, registrado en `scripts/main.mjs` junto a `registerHazeMove()`.
4. Cambia el Move en `scripts/moves/move-coverage.mjs`: `status: "automated"`, `engines: [...]` (cada nombre debe
   ser un archivo `scripts/**/<motor>.mjs`; lo comprueba `tests/move-coverage.test.mjs`) y una `note` con lo que
   queda en manos del GM.
5. Prueba en `tests/<tema>.test.mjs` (mocks en `tests/helpers/foundry-mocks.mjs`; el de Haze/Revenge sirve de
   plantilla para tarjetas de uso y fichas en el canvas).
6. Flujo del CLAUDE.md: versión + CHANGELOG, `npm run format`, `npm test`, `npm run lint`, revisión, graphify, commit.
7. Actualiza este archivo: saca los Moves de "Pendientes" y agrega la línea de la tanda al registro.

Consultas que ahorran lectura:

```bash
# Pendientes, con su nota
node -e 'import("./scripts/moves/move-coverage.mjs").then(m=>Object.entries(m.MOVE_COVERAGE).filter(([,v])=>v.status==="pending").forEach(([k,v])=>console.log(k,"|",v.note??"")))'
# Texto de un Move
node -e 'const m=require("./data/normalized/moves.json");const x=(Array.isArray(m)?m:m.moves).find(e=>e.id==="spite");console.log(x.duration,x.save,x.description.en.join(" "))'
```

Uso en la mesa (en Foundry, consola del navegador): cuenta los Moves pendientes que conocen los Pokémon de
jugadores (`a.hasPlayerOwner`) y de NPC, leyendo `item.getFlag("poke5e-local","sourceId")` de cada actor con
`getFlag("poke5e-local","kind") === "pokemon"`.

## Dónde va cada tipo de efecto

| Si el Move… | Motor (archivo) | Qué agregar | Ejemplo |
| --- | --- | --- | --- |
| Da un bonificador a quien lo usa (CA, ataque, ventaja, velocidad, stats) | `combat/modifier-effects.mjs` (1765 líneas: busca, no leas entero) | El id en `AUTOMATED_MODIFIER_MOVES` y su definición en `COMPACT_DEFINITIONS` con `selfBuff`, `concentrationBuff`, `untilNextTurn`, `charging`, `add(key, value)` | curse, iron-defense |
| Baja stats del objetivo con salvación o impacto | `combat/modifier-effects.mjs` + `combat/targeted-modifier-engine.mjs` | Definición dirigida en `COMPACT_DEFINITIONS` | mud-bomb, snarl |
| Deja un estado de Pokémon (quemado, dormido, confundido…) | `combat/status-effects.mjs` (1727 líneas) | Su definición de estado | astonish |
| Deja una condición de D&D (cegado, asustado, apresado, derribado) con salvación repetida | `combat/condition-riders.mjs` | Entrada en `CONDITION_RIDERS`: `condition`, `trigger`, `repeatSave`, `saveAtStart`, `rounds` | smokescreen, rock-tomb |
| Efecto puntual al impactar (robar objeto, quitar stats, quemar baya) | `moves/move-riders.mjs` (908 líneas) | Caso nuevo en el motor de riders | clear-smog, covet |
| Cambia cómo cae su daño, o protege del daño (pantallas, golpe que deja a 1 PS) | `moves/damage-rule-moves.mjs` | Regla en `onPreCalculateDamage` o `onPostUseActivity`; `ignore()` de `rider-ability-engine.mjs` | false-swipe, foresight |
| Daño que crece o cambia según la ronda o el uso previo | `combat/dynamic-damage-engine.mjs` (1448 líneas) | Caso en el motor | rollout, magnitude |
| Solo se puede usar si se cumple algo (terreno, primer turno, objetivo dormido) | `moves/move-requirement-engine.mjs` | Requisito en su tabla; primer turno: `FIRST_TURN_MOVES` y `hadTurn(combat, actor)` | steel-roller, first-impression |
| Impide usar Moves al objetivo | `moves/move-restriction-moves.mjs` (+ su efecto en modifier-effects) | Regla de bloqueo | disable, encore |
| Se carga un turno y se suelta al siguiente | `moves/charge-moves.mjs` | Entrada en `CHARGE_MOVES` (`advantage`, `untouchable`, `invisible`, `concentration`, `autoHit`) y el marcador en modifier-effects | dig, fly |
| Reacción que decide el jugador | `moves/reaction-move-reminders.mjs` | Entrada en `REACTION_MOVES` (`"melee"`, `"any"`, `"switch"`) | protect, pursuit |
| Cambia de Pokémon después del ataque | `moves/switch-out-moves.mjs` | El id en `SWITCH_OUT_MOVES` | u-turn |
| Afecta a todos los que estén a X pies al usarlo | `moves/haze-move.mjs` (`tokensWithin(user, radius)`) o un motor propio que lo importe | Motor que reacciona a la tarjeta de uso (`createChatMessage`, `isAuthority()`) | haze, water-sport |
| Ventaja para el usuario o su bando según la posición o el poder del Move | `moves/howl-move.mjs`, `moves/nasty-plot-move.mjs` | Marcador en modifier-effects y `dnd5e.preRollAttack` | howl, nasty-plot |
| Escudo de PS temporales que bloquea curas y estados | `moves/substitute-move.mjs` | Marcador con concentración | substitute |
| Hace difícil alcanzar al usuario (imagen, −X a ataques en su contra, inmune a un tipo de Move) | `moves/evasion-moves.mjs` | Marcador en modifier-effects y su regla (`modifierFrom(actor, id)`) | double-team, kinesis, magnet-rise |
| Cambia el tipo del usuario o del objetivo | `combat/modifier-effects.mjs` (`typeChanges`); `moves/type-change-moves.mjs` si hay que elegir o copiar el tipo | Override del flag `types` y de `traits.di/dr/dv` (v14 junta una lista entera en un solo valor: el primero va como override y el resto como add; una lista vacía, override `""` y subtract `""`) | soak, reflect-type, conversion |
| Mueve el objeto llevado (cambiar, dar, lanzar) | `moves/held-item-moves.mjs` con `items/pokemon-held-item-service.mjs` | Marcador en modifier-effects leído en `createActiveEffect` y borrado; copias antes de consumir | trick, bestow, fling |
| Copia, cambia, invierte o roba modificadores de stats | `moves/stat-change-moves.mjs` (`statChanges`: pokemon-modifier con número o rollModes) | Marcador leído en `createActiveEffect` | psych-up, heart-swap, topsy-turvy |
| Buff que se elige al usarlo y luego se acumula | `moves/bulk-up-move.mjs` | Marcador vacío más diálogo; la elección pasa al marcador nuevo vía `dnd5e.preUseActivity` | bulk-up |
| Resistencia o inmunidad a un tipo de daño | `moves/sport-moves.mjs` (escalón) o `abilities/passive-ability-engine.mjs` (`DEFENSES`) | Hook `dnd5e.preCalculateDamage` | water-sport |
| Zona que se queda en el campo (plantilla/Region) | `moves/lingering-area-moves.mjs` (en v14 lee `scene.regions` y `region.testPoint`; `scene.templates` arma copias sin forma) | Regla al inicio del turno dentro del área; `userTurns` la hace durar N turnos de su usuario; `stabBoost` suma `@prof` en `preRollDamage` | poison-gas, smog, rototiller |
| Clima o terreno | `combat/battlefield-service.mjs` | Moves de clima/terreno ya guardan en `flags.poke5e-local.battlefield` del Combat | hail, grassy-terrain |
| Bloquea estados en un área | `moves/status-field-moves.mjs` | Regla del campo | safeguard, uproar |
| Cura o cambia el estado propio | `moves/self-status-moves.mjs` | Caso en uso o fin de turno | refresh, rest |
| Daño periódico, atrapar | `combat/periodic-effects.mjs` | Definición periódica | bind, fire-spin |
| Retroceso, drenaje, daño a sí mismo | `moves/recoil-effects.mjs`, `moves/drain-effects.mjs`, `combat/self-damage-effects.mjs` | Su tabla | double-edge, absorb |
| Cura al final de sus turnos | `combat/turn-engine.mjs` (`processEndTurnHealing`) | `endTurnHealing: { formula, source }` en su definición de modifier-effects; la fórmula puede ser `@prof`, un número o dados | aqua-ring, ingrain |
| Bloquea efectos nuevos sobre un Pokémon (estados, bajadas de stats) | `preCreateActiveEffect` que devuelve `false`, como `moves/substitute-move.mjs` y `moves/mist-move.mjs` | Marcador en modifier-effects y su regla | substitute, mist |
| Cuenta finales de turno del usuario | `combatTurnChange(combat, previous)` con `isAuthority()`, como `moves/slack-off-move.mjs` | Contador en un flag del marcador | slack-off |
| Sueño | `moves/sleep-moves.mjs` | Caso | sing, snore |

Datos útiles de dnd5e 5.3.3 para cualquier motor:

- `dnd5e.preUseActivity(activity, usage, dialog, message)`: `return false` bloquea; `usage.consume = false` no gasta
  PP; `usage.subsequentActions = false` no tira ataque ni daño.
- `dnd5e.preRollAttack` / `dnd5e.preRollDamage(config)`: `config.subject` es la actividad,
  `config.rolls[0].options.advantage` / `.disadvantage`, `config.rolls[0].parts`.
- `dnd5e.preCalculateDamage(actor, damages, options)`: corre antes de resistencias; `options.multiplier = 0`
  anula. Resistencias del actor: `system.traits.dr/dv/di.value` (Set).
- `dnd5e.applyDamage(actor, amount, options)` y `originatingMoveItem(options)` para saber qué Move pegó.
- Salvación resuelta de un Move: hook `poke5eSaveResolved({ actor, outcome, roll, move })` en el cliente que la
  tiró (`save-outcome-engine.mjs`); `outcome.failure`. Espera a Dice So Nice con `messageRollShown(roll.parent)`.
- Una tarjeta de daño cualquiera (`new CONFIG.Dice.DamageRoll(f).toMessage()`) trae los botones de aplicar del GM.
- Daño o curación de cualquier origen: `dnd5e.damageActor` / `dnd5e.healActor(actor, changes)` en todos los
  clientes; `changes.total` es negativo con daño. Actúa con `isAuthority()`.
- Duración de efectos: `duration: { rounds: N }`; Foundry v14 los borra al vencer.
- Lo que dependa de una tirada espera a Dice So Nice (`messageRollShown` / `waitFor3DAnimationByMessageID`).
- Cambios de Pokémon: `runTrainerPokemonCommand`, hook `poke5ePokemonSwitched`.

## Pendientes por destino

Orden de trabajo: primero los que conocen los Pokémon de jugadores (**J**), luego rivales y NPC (**N**, con
cuántos lo conocen), y al final los que nadie conoce. Los que la tabla marca "manual?" probablemente terminen
como `status: "manual"` con su nota.

### Jugadores primero

No queda ninguno: los de los Pokémon de jugadores están automatizados o son manuales.

### Rivales y NPC

No queda ninguno. Revisado en el mundo el 2026-12-18 (1.33.0): 863 actores con 4196 Moves, y ninguno está pendiente.
Si se importa un Pokémon con un Move pendiente, se suma aquí.

### Grupos para el resto (nadie los conoce todavía)

- **KO en 20 natural** (`knockout-moves`, hecho en 1.30.0).
- **El usuario se debilita** (`damage-rule-moves`, como `onSelfDestruct`): final-gambit, memento, explosion, healing-wish,
  lunar-dance.
- **Cambio de tipo** (`type-change-moves`, hecho en 1.29.0): queda double-shock (pierde su tipo Eléctrico).
- **Habilidades** (motor nuevo, usa `abilities/`): gastro-acid, simple-beam, entrainment, role-play, doodle,
  moongeist-beam, photon-geyser, sunsteel-strike.
- **Objetos** (`held-item-moves` + `pokemon-held-item-service`; trick, switcheroo, bestow y fling hechos en 1.31.0): recycle, teatime,
  embargo, poltergeist, magic-room.
- **Stats compartidos o cambiados** (`stat-change-moves` copia, cambia, invierte o roba modificadores desde 1.32.0):
  quedan power-split, power-swap y power-trick (puntajes de característica) y baton-pass.
- **Cargas** (`charge-moves`): dive, shadow-force, sky-attack, meteor-beam, razor-wind, beak-blast, vital-throw,
  sky-drop.
- **Protecciones y reacciones** (`reaction-move-reminders` / `damage-rule-moves`): crafty-shield, mat-block,
  silk-trap, shell-trap, burning-bulwark, magic-coat, powder, electrify, hold-hands, strength-sap, grudge; perforan
  protecciones: hyper-drill, mighty-cleave.
- **Zonas** (`lingering-area-moves`): corrosive-gas, diamond-storm, drum-beating, halo-song, magma-storm,
  springtide-storm, bleakwind-storm, ceaseless-edge, stone-axe.
- **Campo global** (`battlefield-service`): trick-room, tailwind, gravity, wonder-room, magic-room, ion-deluge,
  chilly-reception (clima + cambio).
- **Cambio forzado** (`switch-out-moves`): flip-turn, baton-pass, dragon-tail, circle-throw, chilly-reception.
- **Daño según contexto** (`dynamic-damage-engine`): avalanche, return, frustration, spit-up, swallow (con
  stockpile), torch-song, pay-day, make-it-rain, judgment, raging-bull, aura-wheel.
- **Manual probable**: after-you, instruct, transform, perish-song, order-up, tera-starstorm, spacial-rend,
  roar-of-time, defog, doom-desire, pledges (fire, grass, water), acupressure.

## Registro de tandas

| Versión | Moves | Dónde |
| --- | --- | --- |
| 1.14.0 | foresight, odor-sleuth, pursuit | damage-rule-moves, move-restriction-moves, reaction-move-reminders |
| 1.15.0 | dig, fly, phantom-force, focus-punch | charge-moves (nuevo) |
| 1.16.0 | u-turn, volt-switch | switch-out-moves (nuevo) |
| 1.17.0 | revenge, curse, haze | revenge-move, haze-move (nuevos), modifier-effects |
| 1.19.0 | water-sport, mud-sport, smokescreen | sport-moves (nuevo), condition-riders |
| 1.20.0 | first-impression, earthquake (spite manual) | move-requirement-engine (`hadTurn` en el Combat), condition-riders, charge-moves |
| 1.21.0 | bide, endeavor, self-destruct | bide-move (nuevo) + charge-moves, damage-rule-moves, hook `poke5eSaveResolved` |
| 1.22.0 | double-team, kinesis, magnet-rise | evasion-moves (nuevo) + marcadores en modifier-effects |
| 1.23.0 | nasty-plot, taunt, rage-powder (noble-roar, attract, beat-up manuales) | nasty-plot-move (nuevo), move-restriction-moves (`tauntingEffect`) |
| 1.24.0 | howl, substitute, feint (round, endure, wide-guard manuales) | howl-move y substitute-move (nuevos), `PIERCING` en reaction-move-reminders |
| 1.25.0 | ingrain, vital-throw, sky-attack, meteor-beam, razor-wind | charge-moves (`autoHit`), turn-engine (curación con dados en `endTurnHealing`) |
| 1.26.0 | mist, slack-off, spikes | mist-move y slack-off-move (nuevos), reaction-move-reminders (`"switch"` nombra al que entra) |
| 1.27.0 | destiny-bond (future-sight manual) | destiny-bond-move (nuevo, hook `dnd5e.damageActor`) |
| 1.28.0 | metal-burst (mirror-coat manual) | revenge-move (`RETALIATION`) |
| 1.29.0 | soak, forests-curse, trick-or-treat, magic-powder, reflect-type, conversion, conversion-2 | type-change-moves (nuevo) + `typeChanges` en modifier-effects |
| 1.30.0 | horn-drill, guillotine, sheer-cold, fissure, fell-stinger, guard-split (frustration, me-first, quick-guard manuales) | knockout-moves y guard-split-move (nuevos) |
| 1.31.0 | trick, switcheroo, bestow, fling | held-item-moves (nuevo) + `swapPokemonHeldItems` |
| 1.32.0 | psych-up, heart-swap, topsy-turvy, spectral-thief, bulk-up | stat-change-moves y bulk-up-move (nuevos); modifier-engine escala los cambios del efecto si la plantilla viene vacía |
| 1.33.0 | rototiller; arreglo de zonas en v14 | lingering-area-moves lee Regions: Poison Gas, Smog y Sludge Bomb no detectaban fichas dentro |
