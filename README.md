# Poke5e Local

## Créditos

**Todo el contenido de juego de este módulo viene de [Pokémon 5e (poke5e.app)](https://poke5e.app).** Las reglas,
los Pokémon, los Moves, las Abilities, los objetos, los caminos de entrenador y los suplementos son trabajo de sus
autores, y el mérito es suyo. Este módulo solo los lleva a Foundry VTT y automatiza lo que se puede. Para las
reglas y las fichas, la referencia es siempre [poke5e.app](https://poke5e.app). Si te gusta jugar así, apoya y
consulta su trabajo allí.

También usa:
- [Foundry VTT](https://foundryvtt.com) y el sistema [D&D5e](https://github.com/foundryvtt/dnd5e), sobre los que corre;
- los sprites y los gritos de [Pokémon Showdown](https://play.pokemonshowdown.com);
- las animaciones gratuitas de [JB2A](https://jb2a.com) (licencia CC BY-NC-SA), reproducidas con
  [Sequencer](https://github.com/fantasycalendar/FoundryVTT-Sequencer);
- los sonidos de los Moves de la [Pokemon SFX Attack Moves Collection](https://bellblitzking.itch.io/pokemon-sound-collection),
  sacados de los juegos por BellBlitzKing (Gen 3 a 7) y Celebi MM8BDM (Gen 1 y 2), y, para los Moves de Gen 8 y 9,
  los del **Gen 9 Move Animation Project**, el pack de animaciones de la comunidad de
  [Pokémon Essentials](https://eeveeexpo.com).

**Es un proyecto de fans, sin fines de lucro.** Nació porque quería jugar Pokémon con D&D con mis amigos. No se
vende ni se cobra por él. Pokémon y sus nombres son marcas de Nintendo, Game Freak, Creatures Inc. y The Pokémon
Company; Dungeons & Dragons es de Wizards of the Coast. Este proyecto no está afiliado a ninguno de ellos ni
cuenta con su respaldo.

## Qué es

Módulo de Foundry VTT para jugar **Pokémon 5e** ([poke5e.app](https://poke5e.app)) sobre el sistema **D&D5e**.
Importa Pokémon, Moves, Abilities y objetos, da hojas propias a Pokémon y entrenadores, y automatiza la mayor
parte de las reglas de combate: tipos, STAB, estados, Abilities, rasgos de entrenador, capturas y más.

- **Versión:** 1.0.0
- **Requisitos:** Foundry VTT 13 (13.351 o superior) o 14 (probado en 14.365), y D&D5e 5.3.3 o superior.
- **Idiomas:** español e inglés (ajuste del módulo `language`).

Los cambios están en el [CHANGELOG](CHANGELOG.md).

## Capturas

**PC Pokémon:** las cajas de cada entrenador, con 8 cajas de 30 casillas. Los Pokémon se mueven entre cajas y party con
el ratón o el teclado.

![PC Pokémon con una caja abierta, la ficha de un Magnezone y la party del entrenador](assets/screenshots/pc.png)

**Hoja de Pokémon:** tipos, naturaleza, HP, EXP y estados arriba; más abajo, objeto, Ability, debilidades y Moves con sus PP.

![Parte superior de la hoja de un Dragonite shiny](assets/screenshots/pokemon.png)

![Parte inferior de la hoja de un Charmeleon, con su Ability, sus debilidades y sus Moves](assets/screenshots/pokemon-moves.png)

**Hoja de entrenador:** equipo, Pokémon en campo y rasgos de su camino.

![Hoja de entrenador con su party y los botones para desplegar](assets/screenshots/trainer.png)

**Importador:** busca entre todos los Pokémon y los crea con su nivel, Moves y Ability.

![Importador filtrando los Pokémon que contienen "char"](assets/screenshots/importer.png)

**Planificador de encuentros:** compón o genera un encuentro y mira su EXP y su dificultad antes de crearlo.

![Planificador de encuentros con varios Pokémon salvajes](assets/screenshots/planner.png)

**Fakemon Studio:** crea y edita especies propias.

![Fakemon Studio editando una especie](assets/screenshots/studio.png)

## Instalación

1. En la pantalla de inicio de Foundry, abre **Add-on Modules → Install Module** y pega en «Manifest URL»:
   `https://github.com/Naturalsoul/poke5e-local/releases/latest/download/module.json`.
   Foundry avisará de cada versión nueva desde ahí. También puedes copiar la carpeta `poke5e-local` en
   `Data/modules/` a mano.
2. Activa el módulo en un mundo de D&D5e.
3. Recarga el mundo. Al cargar, el módulo pone al día los Pokémon existentes (velocidad de vuelo estacionario y
   tamaño de la especie) y sincroniza el compendio de objetos.

### Módulos opcionales

| Módulo | Para qué |
|---|---|
| Dice So Nice | Los efectos que dependen de una tirada esperan a que el dado termine y el resultado se vea en el chat. |
| FXMaster | Clima visible (lluvia, nieve, sol, tormenta de arena). |
| Sequencer + JB2A (gratis) | Animación y sonido de cada Move al usarlo, y animación al crear un terreno. |

Sin ellos, el módulo funciona igual; solo se pierde la parte visual.

## Qué incluye

### Base de datos e importación
- **1151 Pokémon, 830 Moves, 330 Abilities y 458 objetos** normalizados en `data/normalized/`.
- **Importador Pokémon** (botón de Poké Ball en los controles de token, solo DM): crea Pokémon con su nivel, sus
  stats y Forcejeo. Los Moves y la Ability se agregan después.
- Catálogo de objetos sincronizado con un compendio y descripciones adaptadas.

### Pokémon
- Hoja propia: tipos y su tabla de debilidades, PP de cada Move, objeto equipado, Ability, estados y
  modificadores de stats.
- Subida de nivel, experiencia, evolución, aprendizaje de Moves, Centro Pokémon y descanso.
- **Barra de combate:** al seleccionar un Pokémon, la página 1 de la barra de macros muestra sus Moves (con los PP
  que quedan), su Ability activable y las acciones de su entrenador. Con un Pokémon salvaje, el DM ve sus Moves.

### Entrenadores
- Hoja de entrenador, equipo y PC, despliegue, retirada y cambio de Pokémon, y centro de mando.
- **Mochila** con el aspecto del PC. La hoja de entrenador tiene dos diseños, Pixel Base y Pixel Team Rocket, que el DM
  elige en la opción «Poke5e - Hoja de entrenador».
- **Todos los caminos de entrenador están automatizados** salvo Pokémon Breeder, que está aparcado (ver
  `tasks/backlog.md`). Incluye las reacciones de combate (Battle Die, Sabotage, Raise Your Defenses…).
- Suplemento de Bonds (básico) y el camino Commander.
- **Rango en el Team Rocket** bajo el nombre del entrenador ("TEAM ROCKET // RECLUTA"): el DM lo elige entre
  Recluta, Alto Rango Recluta, Ejecutivo, Administrador y Administrador Jefe; el jugador solo lo ve.
- Los entrenadores no entran en la iniciativa: las reglas de "su próximo turno" usan los turnos de sus Pokémon.
- **Captura:** lanzar una Poké Ball tira la captura, gasta la ball y mueve el Pokémon capturado al equipo o al PC.

### Combate automatizado
- **Daño:** efectividad de tipos, STAB, MOVE y LEVEL en las fórmulas, críticos, daño dinámico, drenaje,
  retroceso, autodaño, multiobjetivo y Struggle.
- **Estados:** Poisoned, Badly Poisoned, Burned, Frozen, Paralysis, Asleep, Confused y Flinched, con sus tiradas,
  inmunidades por tipo, el límite de un estado no volátil, el periodo de gracia y el fin de los volátiles al
  cambiar de Pokémon o terminar el combate.
- **Moves:** 425 de 830 están automatizados (`scripts/moves/move-coverage.mjs` lleva la cuenta de todos). Entre ellos:
  - modificadores de stats, de CA, de salvaciones, de velocidad y de modos de tirada;
  - estados al acertar, con natural N+ o por salvación fallida (o fallida por 5), y tablas d6 de estado;
  - daño que depende de un estado (Facade, Venoshock…) y Moves que cambian el estado de su usuario (Rest, Thrash…);
  - áreas que duran (Poison Gas, Smog, Sludge Bomb), Uproar, Safeguard, Sing, Yawn y Sleep Talk;
  - la familia Protect como reacción al recibir un golpe.
- **Abilities:** las 311 del registro `scripts/abilities/ability-coverage.mjs` están automatizadas (256) o marcadas como
  manuales con su motivo (55). Incluye auras, cambios de forma, bayas, clima, terreno y entorno.
- **Animaciones de Moves:** cada Move tiene una animación de JB2A según su tipo y su forma (proyectil, golpe,
  explosión alrededor, cono o línea, mejora o perjuicio). Los ataques la reproducen al verse la tirada y, si fallan,
  la desvían. Se apaga por jugador con el ajuste "Animaciones de Moves".
- **Sonidos de Moves:** cada Move suena con su propio sonido de los juegos junto a su animación: 671 de los juegos
  (sobre todo de Sol y Luna), 150 de Gen 8 y 9 del pack de Essentials; los 9 restantes suenan como un Move de su
  tipo, y Growl, Roar, Howl y los de voz usan el grito del Pokémon. Van por el canal de
  interfaz de Foundry, como los gritos, así que cada jugador regula su volumen con ese control, y cada uno puede
  silenciarlos solo para sí con el ajuste "Sonidos de Moves".
- **Clima y terreno** por combate, con su panel en el registro de combate.
- **Objetos equipados** y bayas.

Lo que un Move automatizado aún deja al DM está en la nota de su entrada en `scripts/moves/move-coverage.mjs`. Al usar
un Move pendiente o manual, su tarjeta avisa de que su efecto especial lo resuelve el DM; si está automatizado en
parte, lo dice también, y el DM ve además la nota (en inglés).

### Otras herramientas del DM
- **Planificador de encuentros:** encuentros salvajes y de entrenadores con aleatorizado y XP.
  - **Dificultad** (Fácil, Media, Difícil, Mortal) medida contra el grupo: uno por jugador, al nivel de su Pokémon
    más fuerte, detectado de sus entrenadores y editable. La base es la de D&D 5e, porque el combate de poke5e es el
    suyo: cada Pokémon pesa según su nivel y la cantidad en campo multiplica. En los combates de entrenador cuentan
    los equipos enteros, los Pokémon en campo de cada lado y **los tipos**, como en los juegos.
  - El generador salvaje busca una dificultad; el de entrenadores elige por **el rango del rival** (de ruta, Guay,
    Líder de Gimnasio, Alto Mando, Campeón o Pokémon Dominante): el rango fija el estilo y la dificultad a la que
    apunta, y cuántos Pokémon trae y saca a la vez se adapta al grupo (los jefes suman ayudantes del gimnasio solo si
    hace falta). Los niveles quedan cerca de los del grupo para no inflar la campaña; los rangos altos traen +1/+2 a
    las características, un Move súper eficaz contra el equipo de los jugadores y objetos o bayas.
  - **Ajustar paso a paso:** desde un Entrenador de ruta (Fácil), sube la dificultad sobre el mismo encuentro con
    "Subir a…" (los cambios más suaves primero; los niveles al final) o cambio a cambio, y "Bajar" deshace.
  - **Mejores Moves:** los rivales pueden llevar su mejor combinación de Moves de nivel y huevo, y después de MT,
    con cobertura súper eficaz; se ven en la composición antes de crear las hojas.
  - **Experiencia:** la regla de poke5e (200 × Nivel × SR por Pokémon derrotado, un quinto si se captura), dividida
    entre los Pokémon que participan. El power creep lo frena el tope de nivel por Entrenador.
  - **Obligatorios y opcionales:** cada encuentro puede ser opcional; cada ubicación resume su ruta (cuántos de cada
    tipo y cuánto avanzan).
  - **Recompensa:** "Publicar recompensa" marca los Pokémon que participaron y publica en el chat la XP de cada uno.
    Cada jugador pulsa "Recibir" en sus Pokémon y ve la barra de EXP llenarse (con sonido; si puede subir de nivel,
    destella y ofrece subir). Solo XP: el dinero y el botín los decide el DM.
  - **Avance:** cuánto de un nivel le da el encuentro al Pokémon más fuerte de los jugadores, con la XP dividida
    entre los Pokémon que participan, y cuántos encuentros así le faltan para subir. Opcional, la XP según
    diferencia de nivel de la Gen V (Configuración → Poke5e - Experiencia según la diferencia de nivel).
- **Tope de nivel:** los Pokémon de un Entrenador suben de nivel solo hasta el nivel del Entrenador (la XP de más se
  pierde) y el Entrenador controla Pokémon hasta su nivel (Guru: uno más). El SR solo cuenta para la XP y la captura.
- **Diseño de las hojas** (Configuración → Poke5e - Diseño de las hojas, por jugador): Team Rocket o D&D 5e.
- **Fakemon Studio:** crea Pokémon propios con asistente, evoluciones, Moves y copia de seguridad.
- Transiciones de batalla con sonido.

## API

Desde la consola, en `game.modules.get("poke5e-local").api`:

| Función | Qué hace |
|---|---|
| `loadDatabase()` | Carga la base de datos normalizada. |
| `syncItemCatalog()` | Sincroniza el compendio de objetos. |
| `migratePokemonHoverMovement()` | Repite la migración del vuelo estacionario. |
| `openFakemonStudio()` | Abre Fakemon Studio. |
| `playBattleTransition()` | Reproduce la transición de batalla. |
| `changeScene(scene)` | Cambia de escena con la transición. |

### Pruebas dentro de Foundry

`Poke5eRegression` prueba la integración real con D&D5e sobre actores, escenas y mensajes temporales, que borra
al terminar:

```js
(await Poke5eRegression.runSmoke()).summary;
(await Poke5eRegression.runFixtures()).summary;          // daño tipado y actores sintéticos
(await Poke5eRegression.runActivityFixtures()).summary;  // Attack → Damage → applyDamage (sin targets seleccionados)
(await Poke5eRegression.runSaveFixtures()).summary;
await Poke5eRegression.cleanupFixtures();                // si Foundry se cerró a mitad de una prueba
```

## Desarrollo

```bash
npm install
npm test                  # pruebas con node --test
npm run lint              # ESLint
npm run format            # Prettier sobre scripts/ y tests/
```

- `scripts/main.mjs` registra todo; cada motor (`*-engine.mjs`, `*-moves.mjs`) se registra con sus hooks.
- Las reglas viven en tablas (`MOVE_STATUS_EFFECTS` en `status-effects.mjs`, `ACTIVE_ABILITIES`…) y los motores
  las aplican.
- Los tests (`tests/`, 725 en este momento) usan los mocks de Foundry de `tests/helpers/foundry-mocks.mjs`.
- Los registros de cobertura (`move-coverage.mjs`, `ability-coverage.mjs`) tienen sus tests: un Move que un
  motor automatiza tiene que estar marcado como automatizado.
- Documentos de diseño: `SPEC-move-coverage.md`, `SPEC-stat-modifiers.md`, `CAPABILITY-MAP-moves.md`,
  `HELD_ITEMS.md`.
- `tasks/backlog.md` guarda el trabajo aparcado.
- `tools/build-move-sounds.py "<carpeta de la colección de BellBlitzKing>" "<carpeta del Gen 9 Move Animation Project>"`
  regenera `data/move-sounds.json` y `assets/audio/moves/` (necesita ffmpeg).

## Límites conocidos

- 208 Moves siguen pendientes: 140 de mecánicas especiales (Trick, Switcheroo…) y 68 de efectos de campo (Trick
  Room, Tailwind, Gravity, trampas y pantallas). Otros 91 quedan manuales a propósito y 106 son solo daño.
- El camino Pokémon Breeder y el suplemento de crianza no están (faltan grupos huevo y proporción de géneros).
- Varias reacciones se resuelven en el cliente de quien ataca, que necesita permisos sobre el defensor.
- Las automatizaciones están probadas con mocks; conviene probar en una partida antes de confiar en una nueva.
- **Foundry 14:** las plantillas pasan a ser Regions. Las animaciones de Moves ya lo tienen en cuenta; las áreas
  que duran (Poison Gas, Smog, Sludge Bomb) siguen usando las plantillas por la compatibilidad que v14 mantiene
  hasta la versión 16, y dan avisos de obsoleto en la consola.
- Algunos módulos opcionales de terceros aún no funcionan en Foundry 14 (por ejemplo, Weather FX); sus errores
  en la consola no vienen de este módulo.
