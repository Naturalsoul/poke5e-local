# Poke5e Local

[![Última versión](https://img.shields.io/badge/dynamic/json.svg?url=https://github.com/Naturalsoul/poke5e-local/releases/latest/download/module.json&label=versi%C3%B3n&prefix=v&query=$.version&colorB=c0392b&style=for-the-badge)](https://github.com/Naturalsoul/poke5e-local/releases/latest)
[![Foundry mínimo](https://img.shields.io/badge/dynamic/json.svg?url=https://github.com/Naturalsoul/poke5e-local/releases/latest/download/module.json&label=Foundry%20m%C3%ADnimo&query=$.compatibility.minimum&colorB=e67e22&style=for-the-badge)](https://foundryvtt.com)
[![Foundry probado](https://img.shields.io/badge/dynamic/json.svg?url=https://github.com/Naturalsoul/poke5e-local/releases/latest/download/module.json&label=Foundry%20probado&query=$.compatibility.verified&colorB=27ae60&style=for-the-badge)](https://foundryvtt.com)
[![Descargas](https://img.shields.io/github/downloads/Naturalsoul/poke5e-local/latest/module.zip?label=descargas&color=2b82fc&style=for-the-badge)](https://github.com/Naturalsoul/poke5e-local/releases/latest)

Módulo de Foundry VTT para jugar **[Pokémon 5e](https://poke5e.app)** sobre el sistema **D&D5e**. Importa
Pokémon, Moves, Abilities y objetos, da hojas propias a Pokémon y entrenadores, y automatiza la mayor parte del
combate: tipos, STAB, estados, Abilities, rasgos de entrenador y capturas.

![Escena de combate con seis Pokémon en el mapa, Dragonite seleccionado, el HUD del equipo arriba y sus Moves en la barra de macros](assets/screenshots/hero.png)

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

## Contenido

- [Instalación](#instalación)
- [Primeros pasos](#primeros-pasos)
- [Qué incluye](#qué-incluye)
- [Ajustes del módulo](#ajustes-del-módulo)
- [Problemas frecuentes](#problemas-frecuentes)
- [Límites conocidos](#límites-conocidos)
- [Para desarrolladores](#para-desarrolladores)

## Instalación

**Requisitos:** Foundry VTT 13 (13.351 o superior) o 14 (probado en 14.365), y D&D5e 5.3.3 o superior.

1. En la pantalla de inicio de Foundry, abre **Add-on Modules → Install Module** y pega en «Manifest URL»:

   ```
   https://github.com/Naturalsoul/poke5e-local/releases/latest/download/module.json
   ```

   Foundry avisará de cada versión nueva desde ahí. También puedes descargar `module.zip` del
   [último Release](https://github.com/Naturalsoul/poke5e-local/releases/latest) y descomprimirlo en
   `Data/modules/poke5e-local/`.
2. Activa el módulo en un mundo de D&D5e.
3. Recarga el mundo. Al cargar, el módulo pone al día los Pokémon existentes y sincroniza el compendio de objetos.

### Módulos opcionales

| Módulo | Para qué |
|---|---|
| Dice So Nice | Los efectos que dependen de una tirada esperan a que el dado termine y el resultado se vea en el chat. |
| FXMaster | Clima visible (lluvia, nieve, sol, tormenta de arena). |
| Sequencer + JB2A (gratis) | Animación y sonido de cada Move al usarlo, y animación al crear un terreno. |

Sin ellos, el módulo funciona igual; solo se pierde la parte visual.

## Primeros pasos

1. **Crea los entrenadores.** En la pestaña de Actores, el DM pulsa «Crear Entrenador»: un asistente pide
   identidad, características, origen, especialización, habilidades y camino. «Gestionar Trainers», al lado,
   reparte party y PC de cada uno.
2. **Importa Pokémon.** En los controles de token, el botón «Importador Pokémon» (solo DM) busca entre todos los
   Pokémon y los crea con su nivel, sus stats y Forcejeo. Los Moves y la Ability se agregan después en su hoja.
3. **Dale cada Pokémon a su entrenador** desde «Gestionar Trainers». Después, el botón «Trainer» de la hoja del
   Pokémon abre la de su entrenador.
4. **Juega.** Los jugadores abren el PC, la Pokédex y la Mochila desde los controles de token, y ven su equipo en el
   HUD de arriba a la izquierda. Al seleccionar un Pokémon, la barra de macros muestra sus Moves.

## Qué incluye

### Hojas de Pokémon

Tipos y su tabla de debilidades, naturaleza, PS, EXP, estados, PP de cada Move, objeto equipado y Ability. El DM
elige entre tres diseños en «Poke5e - Hoja de Pokémon»:

| Pixel Team Rocket | Pixel Base | Clásica |
|---|---|---|
| ![Hoja Pixel Team Rocket de un Aron con sus Moves](assets/screenshots/pokemon.png) | ![Hoja Pixel Base del mismo Aron](assets/screenshots/pokemon-pixel-base.png) | ![Hoja clásica del mismo Aron con sus estadísticas](assets/screenshots/pokemon-classic.png) |

Subida de nivel, experiencia, evolución, aprendizaje de Moves, Centro Pokémon y descanso salen de la misma hoja.

### Entrenadores

![Hoja de entrenador Pixel Team Rocket con su party de cinco Pokémon y los botones para desplegar](assets/screenshots/trainer.png)

- Hoja con party, Pokémon en campo, despliegue, retirada y cambio. Tiene dos diseños, Pixel Team Rocket y
  [Pixel Base](assets/screenshots/trainer-pixel-base.png), que el DM elige en «Poke5e - Hoja de entrenador».
- **Todos los caminos de entrenador están automatizados** salvo Pokémon Breeder. Incluye las reacciones de
  combate (Battle Die, Sabotage, Raise Your Defenses…), el suplemento de Bonds (básico) y el camino Commander.
- **Rango en el Team Rocket** bajo el nombre ("TEAM ROCKET // RECLUTA"): el DM lo elige entre Recluta, Alto Rango
  Recluta, Ejecutivo, Administrador y Administrador Jefe; el jugador solo lo ve.
- Los entrenadores no entran en la iniciativa: las reglas de "su próximo turno" usan los turnos de sus Pokémon.
- **Captura:** lanzar una Poké Ball tira la captura, gasta la ball y manda el Pokémon capturado al equipo o al PC.

### PC Pokémon

8 cajas de 30 casillas por entrenador. Los Pokémon se mueven entre cajas y party con el ratón o el teclado.

![PC Pokémon con la primera caja abierta, la ficha de un Hitmonlee y el equipo del entrenador al lado](assets/screenshots/pc.png)

### Mochila

Los objetos del entrenador por bolsillo, con el monedero y la party abajo. Una baya o un objeto se le da a un
Pokémon arrastrándolo sobre él, y una Poké Ball se lanza desde su etiqueta.

![Mochila con los bolsillos de Poké Balls, Medicina, Bayas, Objetos y Equipo, y la Dusk Ball seleccionada](assets/screenshots/bag.png)

### Pokédex

Todas las especies con su búsqueda, orden y filtros. Cada entrada tiene datos, estadísticas, Abilities, Moves,
tipos y evoluciones, con su grito. El DM marca qué especies vio o capturó el grupo.

![Pokédex abierta en Charizard, con su descripción, regiones, biomas y grupos huevo](assets/screenshots/pokedex.png)

### HUD del equipo y barra de combate

- **HUD del equipo:** arriba a la izquierda, el entrenador y su party con PS y EXP. Clic abre la ficha; clic
  derecho despliega, cambia o retira. El DM ve el equipo del token seleccionado.
- **Barra de combate:** al seleccionar un Pokémon, la página 1 de la barra de macros muestra sus Moves (con los PP
  que quedan), su Ability activable y las acciones de su entrenador. Con un Pokémon salvaje, el DM ve sus Moves.

### Combate automatizado

- **Daño:** efectividad de tipos, STAB, MOVE y LEVEL en las fórmulas, críticos, daño dinámico, drenaje,
  retroceso, autodaño, multiobjetivo y Struggle.
- **Estados:** Poisoned, Badly Poisoned, Burned, Frozen, Paralysis, Asleep, Confused y Flinched, con sus tiradas,
  inmunidades por tipo, el límite de un estado no volátil, el periodo de gracia y el fin de los volátiles al
  cambiar de Pokémon o terminar el combate.
- **Moves:** 524 de 830 están automatizados (`scripts/moves/move-coverage.mjs` lleva la cuenta de todos). Entre ellos:
  - modificadores de stats, de CA, de salvaciones, de velocidad y de modos de tirada;
  - estados al acertar, con natural N+ o por salvación fallida (o fallida por 5), y tablas d6 de estado;
  - daño que depende de un estado (Facade, Venoshock…) y Moves que cambian el estado de su usuario (Rest, Thrash…);
  - áreas que duran (Poison Gas, Smog, Sludge Bomb, Rototiller), Uproar, Safeguard, Sing, Yawn y Sleep Talk;
  - cambios de tipo (Soak, Conversion…), objetos llevados (Trick, Fling…), KO con 20 natural (Horn Drill…) y
    cambios de stats que se copian, intercambian o roban (Psych Up, Heart Swap, Spectral Thief…);
  - la familia Protect como reacción al recibir un golpe.
- **Abilities:** las 311 del registro `scripts/abilities/ability-coverage.mjs` están automatizadas (256) o marcadas como
  manuales con su motivo (55). Incluye auras, cambios de forma, bayas, clima, terreno y entorno.
- **Animaciones y sonidos:** cada Move tiene una animación de JB2A según su tipo y su forma, y su propio sonido de los
  juegos. Los ataques la reproducen al verse la tirada y, si fallan, la desvían. Al acertar, el objetivo destella y
  retrocede; un crítico sacude la pantalla.
- **Clima y terreno** por combate, con su panel en el registro de combate.
- **Objetos equipados** y bayas.

Al usar un Move pendiente o manual, su tarjeta avisa de que su efecto especial lo resuelve el DM; si está
automatizado en parte, lo dice también, y el DM ve además la nota (en inglés).

### Herramientas del DM

**Importador:** busca por nombre, tipo o SR entre todas las especies y crea varias a la vez.

![Importador filtrando los Pokémon que contienen "char"](assets/screenshots/importer.png)

**Planificador de encuentros:** encuentros salvajes y de entrenadores, armados a mano o sorteados, con su
dificultad y su EXP antes de crearlos.

![Planificador con Gastly, Haunter y Misdreavus, la dificultad Fácil y la EXP de derrota y de captura](assets/screenshots/planner.png)

- **Dificultad** (Fácil, Media, Difícil, Mortal) medida contra el grupo, con la base de D&D 5e: cada Pokémon pesa
  según su nivel y la cantidad en campo multiplica. En los combates de entrenador cuentan los equipos enteros, los
  Pokémon en campo de cada lado y los tipos.
- **Rivales por rango:** de ruta, Guay, Líder de Gimnasio, Alto Mando, Campeón o Pokémon Dominante. El rango fija el
  estilo y la dificultad; cuántos Pokémon trae se adapta al grupo. Los rangos altos suman +1/+2 a las
  características, un Move súper eficaz contra el equipo de los jugadores, y objetos o bayas.
- **Ajustar paso a paso:** «Subir a…» endurece el mismo encuentro (los niveles al final) y «Bajar» deshace.
- **Experiencia:** la regla de poke5e (200 × Nivel × SR por Pokémon derrotado, un quinto si se captura), dividida
  entre los que participan. «Publicar recompensa» deja la XP de cada Pokémon en el chat y cada jugador la recibe
  con un botón.
- **Tope de nivel:** un Pokémon sube solo hasta el nivel de su entrenador (la XP de más se pierde) y el entrenador
  controla Pokémon hasta su nivel (Guru: uno más).

**Fakemon Studio:** crea Pokémon propios con asistente, evoluciones, Moves y copia de seguridad.

![Fakemon Studio editando a Maroghost, una especie Tierra y Fantasma](assets/screenshots/studio.png)

También hay transiciones de batalla con sonido al cambiar de escena.

## Ajustes del módulo

En **Configure Settings → Poke5e Local**. Los de alcance «Mundo» los cambia el DM; los de «Cliente», cada jugador
para sí.

| Ajuste | Alcance | Por defecto | Qué hace |
|---|---|---|---|
| Idioma de importación | Mundo | Español | Idioma del importador y de los textos del módulo (español o inglés). |
| Sprites animados | Mundo | Sí | Tokens con sprite animado cuando lo hay; si no, el estático. |
| Hoja de Pokémon | Mundo | Clásica | Clásica, Pixel Base o Pixel Team Rocket. |
| Hoja de entrenador | Mundo | Pixel Base | Pixel Base o Pixel Team Rocket. |
| Diseño de las hojas | Cliente | Team Rocket | Team Rocket o D&D 5e. |
| Experiencia según la diferencia de nivel | Mundo | No | Como en la quinta generación: vencer a Pokémon de menor nivel da menos EXP y a los de mayor nivel, más. |
| Repartir Experiencia: regla casera | Mundo | No | El Pokémon con Repartir Experiencia cuenta como un participante más al dividir la EXP. |
| Probabilidad Shiny | Mundo | 1 en 100 | Probabilidad al crear Pokémon salvajes. |
| Cries de Pokémon | Mundo | Sí | El grito del Pokémon al desplegarlo o cambiarlo. |
| Bonds | Mundo | No | Suplemento Bonds: Bond Level y Bond Points en cada Pokémon (lo necesita el camino Commander). |
| Efectos de clima y terreno | Mundo | Sí | Muestra clima y terreno con FXMaster y JB2A. |
| Transición al cambiar de escena | Mundo | Ninguna | La transición al activar o ver una escena; cada escena puede tener la suya. |
| Duración de la transición de escena | Mundo | 1400 ms | Lo que tarda en cerrarse, y otro tanto en abrirse. |
| HUD del equipo | Cliente | Sí | El equipo arriba a la izquierda; el DM ve el del token seleccionado. |
| Animaciones de Moves | Cliente | Sí | Animación de JB2A de cada Move. |
| Sonidos de Moves | Cliente | Sí | Van por el canal de interfaz de Foundry, como los gritos. |
| Impacto de los golpes | Cliente | Sí | Destello y retroceso al acertar; sacudida en los críticos. |

## Problemas frecuentes

**Los Moves no tienen animación ni sonido.** Hacen falta Sequencer y JB2A activos, y el ajuste «Animaciones de
Moves» encendido para ese jugador.

**No veo el clima.** El clima funciona sin FXMaster, pero solo se ve con él.

**Hay errores en la consola.** Algunos módulos de terceros aún no funcionan en Foundry 14 (por ejemplo, Weather
FX); sus errores no vienen de este módulo. En Foundry 14, las áreas que duran dan avisos de obsoleto (ver abajo).

**Encontré un error.** Ábrelo en [Issues](https://github.com/Naturalsoul/poke5e-local/issues) con la versión del
módulo, la de Foundry y lo que hiciste antes de que pasara.

## Límites conocidos

- 97 Moves siguen pendientes: 62 de mecánicas especiales (Dive, Sky Drop, Baton Pass…) y 35 de efectos de campo
  (Trick Room, Tailwind, Gravity…). Otros 103 quedan manuales a propósito y 106 son solo daño.
- El camino Pokémon Breeder y el suplemento de crianza no están.
- Varias reacciones se resuelven en el cliente de quien ataca, que necesita permisos sobre el defensor.
- Las automatizaciones están probadas con mocks; conviene probar en una partida antes de confiar en una nueva.
- **Foundry 14:** las plantillas pasan a ser Regions. Las animaciones de Moves y las áreas que duran ya leen las
  Regions; Sludge Bomb todavía crea su área como plantilla, con la compatibilidad que v14 mantiene hasta la
  versión 16, y da un aviso de obsoleto en la consola.

Los cambios de cada versión están en el [CHANGELOG](CHANGELOG.md).

## Para desarrolladores

### API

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

### Desarrollo

El código es `.mjs` sin compilar.

```bash
npm install
npm test                  # pruebas con node --test
npm run lint              # ESLint
npm run format            # Prettier sobre scripts/ y tests/
npm run package           # arma module.zip del commit actual para el Release
```

- `scripts/main.mjs` registra todo; cada motor (`*-engine.mjs`, `*-moves.mjs`) se registra con sus hooks.
- Las reglas viven en tablas (`MOVE_STATUS_EFFECTS` en `status-effects.mjs`, `ACTIVE_ABILITIES`…) y los motores
  las aplican.
- Los tests (`tests/`) usan los mocks de Foundry de `tests/helpers/foundry-mocks.mjs`.
- Los registros de cobertura (`move-coverage.mjs`, `ability-coverage.mjs`) tienen sus tests: un Move que un
  motor automatiza tiene que estar marcado como automatizado.
- Base de datos: 1151 Pokémon, 830 Moves, 330 Abilities y 458 objetos normalizados en `data/normalized/`.
- Documentos de diseño: `SPEC-move-coverage.md`, `SPEC-stat-modifiers.md`, `CAPABILITY-MAP-moves.md`,
  `HELD_ITEMS.md`. `tasks/backlog.md` guarda el trabajo aparcado.
- `tools/build-move-sounds.py "<carpeta de la colección de BellBlitzKing>" "<carpeta del Gen 9 Move Animation Project>"`
  regenera `data/move-sounds.json` y `assets/audio/moves/` (necesita ffmpeg).
- GitHub corre formato, lint y pruebas en cada push a `master` y en cada pull request. Al subir una etiqueta
  `vX.Y.Z`, arma `module.zip` y publica el Release con la entrada del CHANGELOG.
