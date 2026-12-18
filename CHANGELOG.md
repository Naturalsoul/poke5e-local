# Changelog

Los cambios del módulo por versión, de la más reciente a la más antigua. La versión es la de `module.json`:
se sube el número **menor** (1.0.0 → 1.1.0) cuando se añade algo, el de **parche** (1.0.0 → 1.0.1) cuando solo se
corrige algo, y el **mayor** (1.0.0 → 2.0.0) solo si un cambio obliga a rehacer o migrar a mano los mundos existentes.

## [1.33.0] — 2026-12-18

- **Las zonas de Poison Gas, Smog y Sludge Bomb vuelven a funcionar en Foundry v14:** al inicio del turno ahora sí
  detectan a los Pokémon que están dentro (antes no le hacían nada a nadie).
- **Rototiller se aplica solo:** los Pokémon de tipo Planta que estén dentro de su área suman otra vez su STAB al
  daño de sus Moves de tipo Planta. La zona desaparece al inicio del tercer turno de quien la usó.

## [1.32.0] — 2026-12-18

- **Psych Up, Heart Swap, Topsy-Turvy, Spectral Thief y Bulk Up se aplican solos:** Psych Up copia los cambios de
  stats del objetivo; Heart Swap los intercambia y Topsy-Turvy los invierte si el objetivo falla la salvación;
  Spectral Thief, al impactar, le quita los positivos. Bulk Up pregunta una vez si suma a los ataques o a la CA, y
  cada uso siguiente agrega +1 más a lo mismo, hasta +5.

## [1.31.0] — 2026-12-18

- **Trick, Switcheroo, Bestow y Fling se aplican solos:** Trick (al impactar) y Switcheroo (si fallan la salvación)
  cambian el objeto del usuario por el del objetivo; Switcheroo necesita que el objetivo lleve uno y Sticky Hold lo
  impide. Bestow, con el botón de su tarjeta, le pasa el objeto a un aliado que no lleve nada. Fling lanza el objeto
  llevado, que se pierde, y deja una tirada de daño siniestro igual a su precio / 100 (más el bono de competencia si el
  usuario es Siniestro) para aplicarla si impacta.

## [1.30.0] — 2026-12-18

- **Horn Drill, Guillotine, Sheer Cold, Fissure, Fell Stinger y Guard Split se aplican solos:** los cuatro primeros
  tiran el d20 al usarse y, con un 20, dejan en el chat el daño que debilita al objetivo para aplicarlo; si el
  objetivo está 10 niveles o más por encima (o es Volador, con Fissure), lo dice en vez de eso. Si Fell Stinger
  debilita al objetivo, su usuario suma otra vez su modificador del Move a ataques y daño hasta el final de su
  próximo turno. Guard Split le da al usuario el promedio de su CA y la del objetivo que falla la salvación mientras
  dure la concentración. Frustration, Me First y Quick Guard quedan como manuales.

## [1.29.0] — 2026-12-18

- **Los Moves que cambian el tipo se aplican solos:** Soak, Forest's Curse, Trick-or-Treat y Magic Powder dejan al
  objetivo que falla la salvación con las debilidades y resistencias de Agua, Planta, Fantasma o Psíquico (tres rondas;
  Magic Powder, un minuto). Reflect Type copia el tipo del objetivo mientras dure la concentración. Conversion pregunta
  cuál de los tipos de sus Moves tomar, y Conversion 2, qué tipo que resista el último Move que lo golpeó; los dos
  duran hasta el inicio de su próximo turno. Al terminar el efecto vuelve su tipo de siempre. El STAB de sus Moves no
  cambia.

## [1.28.0] — 2026-12-18

- **Metal Burst se aplica solo:** igual que Revenge, recuerda el daño del último golpe cuerpo a cuerpo de un Move,
  ataca con desventaja y, cuando se ve el ataque, deja en el chat una tirada con ese daño como acero (como máximo
  5 × su nivel) para aplicarla si impacta. Mirror Coat queda como manual: ya aparece en el aviso de reacciones contra
  ataques a distancia.

## [1.27.0] — 2026-12-18

- **Destiny Bond se aplica solo:** si el objetivo falla la salvación de SAB, mientras quien lo usa se concentre, la
  mitad del daño que recibe (redondeada hacia abajo) también le llega al objetivo, sin tipo, con una línea en el
  chat. Future Sight queda como manual: el jugador decide cuándo atacar en las tres rondas siguientes.

## [1.26.0] — 2026-12-18

- **Mist, Slack Off y Spikes se aplican solos:** Mist se pone con el botón de la tarjeta en el objetivo elegido y,
  mientras dura, bloquea las bajadas de stats nuevas que vengan de otros. Slack Off deja incapacitado a quien lo usa
  y, al final de su segundo turno después de ese, recupera la mitad de sus PS máximos. Spikes se suma al aviso de
  cambio de Pokémon, que ahora también dice quién entra; el ataque lo tira el jugador.

## [1.25.0] — 2026-12-18

- **Ingrain, Vital Throw, Sky Attack, Meteor Beam y Razor Wind se aplican solos:** Ingrain deja la velocidad en 0
  y, al final de cada uno de los tres turnos, cura su dado según el nivel + CON con Dice So Nice. Sky Attack, Meteor
  Beam y Razor Wind se cargan un turno con concentración y se sueltan al siguiente sin gastar PP; mientras carga,
  Razor Wind da +2 a la CA. Vital Throw espera un turno y al soltarlo no tira ataque: acierta solo y se tira el daño
  desde la tarjeta.

## [1.24.0] — 2026-12-18

- **Howl, Substitute y Feint se aplican solos:** hasta el final de su próximo turno, Howl da ventaja en los ataques
  cuerpo a cuerpo de su bando contra quien esté a 5 pies del que aulló. Substitute pasa un cuarto de los PS actuales
  a PS temporales como escudo; mientras dure, no se puede curar y no recibe estados nuevos de otros, y cuando el
  escudo llega a 0 termina la concentración. Contra Feint, el aviso de reacciones ya no ofrece Protect ni Detect.
  Round, Endure y Wide Guard quedan como manuales.

## [1.23.0] — 2026-12-18

- **Nasty Plot, Taunt y Rage Powder se aplican solos:** mientras Nasty Plot dura, los Moves de SAB, INT o CAR de
  quien lo usa atacan con ventaja, y las salvaciones de SAB, INT o CAR contra ellos van con desventaja. Quien falla
  la salvación de Taunt o Rage Powder solo puede usar Moves con daño, y si apunta a alguien, tiene que ser a quien se
  lo hizo; el Move bloqueado avisa y no gasta PP. Noble Roar, Attract y Beat Up quedan como manuales.

## [1.22.0] — 2026-12-18

- **Double Team, Kinesis y Magnet Rise se aplican solos:** con Double Team, cada vez que un Move con tirada de daño
  apunta al Pokémon, se tira un d4 (después de que se ve el daño); con 3 o 4 la imagen recibe el golpe, el daño queda
  en 0 y la imagen desaparece. Quien tenga visión verdadera, o un Pokémon apresado o sujeto, no tira. Kinesis le da
  +20 a la velocidad y −2 a los ataques a distancia en su contra. Magnet Rise hace que los Moves de Tierra no le
  hagan daño mientras se concentra.

## [1.21.0] — 2026-12-18

- **Bide, Endeavor y Self-Destruct se aplican solos:** Bide se carga un turno, suma el daño que recibe mientras
  espera y, al soltarlo, deja en el chat una tirada con el doble de ese daño para aplicarla si impacta. Endeavor no
  se puede usar en la primera ronda, y si el objetivo falla la salvación de SAB, sus PS bajan hasta los de quien lo
  usa (como máximo 5 × su nivel). Self-Destruct debilita a quien lo usa al instante, y si tenía menos de la mitad de
  sus PS, el daño de la explosión se reduce a la mitad.

## [1.20.0] — 2026-12-18

- **First Impression y Earthquake se aplican solos:** First Impression solo se puede usar en el primer turno desde que
  el Pokémon entró al combate (al entrar con un cambio vuelve a contar); después avisa y no gasta PP. Earthquake
  derriba a quien falle la salvación de FUE y hace el doble de daño a un Pokémon bajo tierra con Dig; el que vuela
  con Fly sigue sin recibir daño. Spite queda manual: su aviso de reacción ya llegaba, y el d4 de PP lo resuelve la
  mesa.

## [1.19.0] — 2026-12-18

- **Water Sport, Mud Sport y Smokescreen se aplican solos:** Water Sport (Fuego) y Mud Sport (Eléctrico) cubren a
  quien lo usa y a sus aliados a 5 pies durante 1 minuto: el daño de ese tipo baja un escalón (normal pasa a
  resistencia, resistencia a inmunidad y vulnerabilidad a normal), y en el chat queda a quién cubre. Smokescreen
  ciega a quien falle la salvación de CON, que la repite al empezar cada uno de sus turnos.

## [1.18.0] — 2026-12-18

- **La captura suena:** la Poké Ball suena al lanzarla, cuando el Pokémon entra, en cada vaivén (las tres
  primeras rondas), al escaparse y con las estrellas de la captura. Suenan bajito, solo en cada pantalla y al ritmo de su
  animación; quien tenga activado reducir movimiento no ve la animación ni oye los sonidos.

## [1.17.0] — 2026-12-18

- **Revenge, Curse y Haze se aplican solos:** cuando un Pokémon que conoce Revenge recibe daño de un Move cuerpo a
  cuerpo, le llega el aviso de reacción, y su Revenge se tira con desventaja y devuelve ese mismo daño como Lucha
  (hasta 5 × su nivel). Curse, en un Pokémon que no es Fantasma, le da +2 FUE y CON y −4 DES mientras se concentra.
  Haze quita los cambios de stats y efectos como Leech Seed, Focus Energy o Disable a todos los que estén a 30 pies,
  incluido quien lo usa, y lo anota en el chat.

## [1.16.0] — 2026-12-18

- **U-turn y Volt Switch ofrecen el cambio:** cuando el ataque aparece en el chat, al entrenador (y al GM) le llega
  una tarjeta privada con un botón por cada Pokémon del equipo que puede entrar. Al pulsarlo se hace el cambio como
  acción gratuita, igual que desde el HUD del equipo.

## [1.15.0] — 2026-12-18

- **Dig, Fly, Phantom Force y Focus Punch se cargan un turno y se sueltan al siguiente:** al usarlos en combate
  no se tira nada ese turno. En tu próximo turno los vuelves a usar sin gastar PP (o usas el botón de la tarjeta),
  y el ataque sale con ventaja. Bajo tierra o en el aire no recibes daño de Moves; Dig pierde la ventaja contra un
  objetivo con Tremorsense; con Phantom Force quedas invisible y su golpe no se puede bloquear con Protect ni
  Detect. Focus Punch solo se suelta si mantuviste la concentración, y la termina al tirar el daño.

## [1.14.0] — 2026-12-18

- **Foresight, Odor Sleuth y Pursuit se aplican solos:** con Foresight, el siguiente Move de tipo Fantasma, Normal o
  Lucha que uses ignora las inmunidades de tipo del objetivo. Odor Sleuth hace lo mismo con todos esos Moves mientras
  dure tu concentración, y además su objetivo pierde la CA que le dieron sus Moves y no puede usar Moves que la suban.
  Cuando un Pokémon se retira del combate, los rivales que conocen Pursuit reciben un aviso para reaccionar.

## [1.13.0] — 2026-12-18

- **Bug Bite, Pluck, Covet, Thief y Knock Off actúan sobre el objeto equipado:** al acertar, Bug Bite y Pluck se
  comen la baya del objetivo (su efecto lo aplica el GM); Covet le quita el objeto si el usuario no lleva ninguno, y
  Thief hace lo mismo si además el objetivo falla la salvación de DES; Knock Off deja al objetivo sin su objeto hasta
  que termina el combate. Si el objeto era un préstamo del entrenador, sale también de su mochila. Sticky Hold
  impide que lo roben o lo boten.
- **Incinerate ya no deja de vuelta una baya prestada,** y los Moves con modificadores que dependen del nivel
  (Withdraw, Meditate…) toman el nivel del Pokémon al prepararse en fichas antiguas.

## [1.12.0] — 2026-12-18

- **Disable, Encore e Imprison bloquean Moves solos:** si el objetivo falla la salvación, Disable le bloquea el
  último Move que usó mientras dure tu concentración; Encore lo deja usar solo ese Move hasta el final de su próximo
  turno; e Imprison le bloquea, con concentración, los Moves que también conoces tú. Al intentar usar un Move
  bloqueado sale un aviso y no se usa.

## [1.11.0] — 2026-12-18

- **Harden y Withdraw se aplican solos:** con Harden, cada vez que se tira daño contra el Pokémon hasta su próximo
  turno, se tira su reducción (1d4 + CON, que sube con el nivel) después de Dice So Nice, y se resta de ese daño.
  Brick Break la atraviesa. Withdraw sube la CA en +2 (+3 desde el nivel 10) hasta el próximo turno del usuario.

## [1.10.0] — 2026-12-18

- **Light Screen, Reflect y Aurora Veil reducen el daño solos:** Light Screen reduce a la mitad el daño de los
  ataques a distancia y Reflect el de los cuerpo a cuerpo, hasta el próximo turno del usuario; si se usan como
  reacción antes de aplicar el daño, también cubren el golpe que las provocó. Aurora Veil reduce a la mitad todo el
  daño durante 3 rondas con concentración, y solo se puede usar con granizo o nieve. Brick Break y Psychic Fangs las
  atraviesan, y Psychic Fangs además rompe Aurora Veil.

## [1.9.0] — 2026-12-18

- **False Swipe y Sonic Boom aplican su daño como dice el texto:** False Swipe deja en 1 PG a un objetivo que iba a
  debilitar. Sonic Boom hace siempre 16 de daño (8 si pasa la salvación), sin resistencias, debilidades, bonos ni
  reducciones; la inmunidad sí lo detiene.

## [1.8.0] — 2026-12-18

- **Los Moves que agotan al usuario no se pueden repetir en su turno siguiente:** Hyper Beam, Giga Impact, Blood
  Moon, Gigaton Hammer, Meteor Assault, Prismatic Laser, Frenzy Plant, Rock Wrecker, Blast Burn e Hydro Cannon quedan
  bloqueados durante el próximo turno del Pokémon que los usó, y se pueden volver a usar después. Solo en combate.
- **Los bloqueos de Moves terminan con el combate:** el de Cursed Body ya no pasa al combate siguiente.

## [1.7.0] — 2026-12-18

- **Rapid Spin, Mortal Spin, Spin Out y Telekinesis se aplican solos:** Rapid Spin y Mortal Spin liberan al usuario
  de Leech Seed, de las ataduras y de lo que lo tenga apresado o inmovilizado. Spin Out deja al usuario con desventaja
  en salvaciones de DES y la velocidad a la mitad hasta su próximo turno. Telekinesis apresa e inmoviliza 3 rondas si
  el objetivo falla la salvación de CON; si el usuario pierde la concentración, el GM borra el efecto.

## [1.6.0] — 2026-12-18

- **Cuatro Moves que inmovilizan se aplican solos:** Sticky Web y Anchor Shot al impactar, Rock Tomb si falla la
  salvación de FUE. Al empezar cada turno, el objetivo tira FUE contra la CD del Move y se libera si la pasa. Spider
  Web inmoviliza 1 minuto al impactar; liberarse cuesta una acción, así que el GM borra el efecto. Mientras duran,
  Anchor Shot y Spider Web impiden cambiar o retirar al Pokémon.

## [1.5.0] — 2026-12-18

- **Cuatro Moves que frenan al objetivo se aplican solos:** String Shot (−10 ft por impacto, acumulable, 1 minuto),
  Toxic Thread (−10 ft por impacto, acumulable, y envenena), Electroweb (−5 ft al impactar) y Cotton Spore (−10 ft
  durante 1 minuto si falla la salvación de CON). Quedar apresado con velocidad 0 y quitarse los hilos o la red
  sigue a cargo del GM: se borra el efecto.

## [1.4.8] — 2026-12-18

- **Nada cambia en la mesa:** se quitaron los comentarios decorativos con líneas de `=` del código; sus títulos
  quedaron como comentarios simples.

## [1.4.7] — 2026-12-18

- **El rasgo de origen del entrenador dice lo mismo que antes:** los textos de cada región quedaron en una tabla
  en vez de una cadena de condiciones.

## [1.4.6] — 2026-12-18

- **Crear o subir de nivel un entrenador da el mismo resultado que antes:** se ordenó por dentro cómo se calculan
  sus características y habilidades y cómo se guarda su progresión.

## [1.4.5] — 2026-12-18

- **La prueba de salvaciones del autodiagnóstico funciona igual que antes:** se ordenó por dentro cómo prepara
  el atacante y el objetivo temporales, tira las dos salvaciones y limpia lo que creó.

## [1.4.4] — 2026-12-18

- **El daño extra de los Moves se calcula igual que antes:** se ordenó por dentro cómo se suman Tail Glow, Calm Mind,
  Charge Beam y los Moves que cambian sus dados o su tipo antes de tirar el daño.

## [1.4.3] — 2026-12-18

- **Leech Seed y los atrapamientos se aplican igual que antes:** se ordenó por dentro cómo el botón pone el efecto en el
  objetivo, y hay una prueba nueva de que Leech Seed siembra a una sola criatura por atacante.

## [1.4.2] — 2026-12-18

- **La nieta de Oak se llama Dalia en sus transiciones**: las placas de las dos transiciones de su combate dicen "Dalia" en vez de "Diana", como en el hackrom.

## [1.4.1] — 2026-12-17

- **Diana es la nieta de Oak en sus transiciones**: el sprite de Diana ahora es el de la nieta de Oak del combate en el laboratorio (Dalia en el hackrom), de vestido verde y pelo largo. Antes salía una dominguera que en el hackrom también se llama Diana.

## [1.4.0] — 2026-12-17

- **Transición VS de Diana, al estilo del video de Cónsul Selphy**: `playBattleTransition("diana-vs-peloton-6-panel")` arma en CSS, sin video, los paneles inclinados del video. Arriba va el panel verde de Diana con su sprite y "Laboratorio Oak", que llega partido en dos franjas desde lados opuestos. Abajo, el panel rojo de "Pelotón #6 · Equipo Rocket" con la R y las siluetas de la party. Luego cae el "VS" con un destello y todo se desvanece a los 4,4 segundos.

## [1.3.0] — 2026-12-17

- **Transición Diana contra el Pelotón #6**: `playBattleTransition("diana-vs-peloton-6")` muestra arriba a la rival Diana con su sprite del hackrom y abajo "Team Rocket: Pelotón #6" con los sprites de Khazul, Flinker, Syla y Seraphina. Las barras cambian a verde y rojo Rocket, y al chocar destellan en la unión, sacuden la pantalla y las cruza un brillo. La transición `"barras"` también toma los colores nuevos.

## [1.2.0] — 2026-12-17

- **Transición de batalla con barras**: `game.modules.get("poke5e-local").api.playBattleTransition("barras")` cruza la pantalla de todos con una barra amarilla desde la izquierda y una rosada desde la derecha, como al empezar un combate contra un líder en la 3.ª generación. Sin fundido en blanco: dura unos 2,5 segundos y desaparece.

## [1.1.21] — 2026-12-15

- **Las condiciones de evolución de un Fakemon se revisan igual que antes:** la comprobación de cada condición (nivel,
  género, Move, tipo, Item y Loyalty) se ordenó por dentro, con una prueba nueva para sus avisos.

## [1.1.20] — 2026-12-15

- **La ventana de evolución funciona igual que antes:** se ordenó por dentro cómo se actualizan los puntos, el sacrificio
  y el botón Evolucionar, y cada clic en + o − ya no actualiza la ventana dos veces.

## [1.1.19] — 2026-12-15

- **Leech Seed funciona igual que antes:** se ordenó por dentro el daño y la curación de cada turno, y hay pruebas nuevas
  para cuando quien sembró tiene los PS casi llenos, está debilitado o ya no existe.

## [1.1.18] — 2026-12-15

- **Nada cambia para quien juega:** se ordenó por dentro la prueba de salvaciones del autodiagnóstico del módulo,
  que ahora separa la salvación, su resultado y el daño.

## [1.1.17] — 2026-12-15

- **Los detalles técnicos de la ficha de Pokémon ya no se cierran solos:** si el GM los deja abiertos y cambian los PS
  u otro dato, siguen abiertos hasta que los cierre o cierre la ficha.

## [1.1.16] — 2026-12-15

- **La ficha de Pokémon se ve y funciona igual que antes:** se ordenó por dentro en secciones (cabecera, combate,
  Ability, afinidades y Moves), y la de combate y la de Ability ahora tienen pruebas propias.

## [1.1.15] — 2026-12-15

- **Subir de nivel a un entrenador funciona igual que antes:** se ordenó por dentro la lectura de lo que eliges
  en esa ventana (HP, Specialization, Path, feat) y ahora tiene pruebas propias.

## [1.1.14] — 2026-12-15

- **El asistente de Fakemon cuenta bien los pasos:** al diseñar una evolución decía "Paso 5/6" y luego "Paso 7/7".
  Ahora son siete desde el principio, y la ventana de requisitos también muestra su número y su barra.

## [1.1.13] — 2026-12-15

- **Asistente de Fakemon más ordenado por dentro:** cada paso va en su propia función y hay pruebas automáticas de
  avanzar, volver y cancelar. Las ventanas y el borrador que crea son los mismos de antes.

## [1.1.12] — 2026-12-15

- **Editor de Fakemon Studio más ordenado por dentro:** cada sección del formulario se arma en su propia función y
  tiene pruebas automáticas. La ventana se ve y funciona igual que antes.

## [1.1.11] — 2026-12-15

- **La prueba de salvaciones ya no se cuelga:** `Poke5eRegression.runSaveFixtures()` quedaba esperando una plantilla
  cuando elegía un Move de área, y dejaba actores y un token de prueba en el mundo. Ahora termina sola y los borra;
  si se corta a medias, `cleanupFixtures()` también quita el token.
- **Estilos sin uso fuera:** se quitaron 34 clases que ninguna ventana usaba. Todo se ve igual que antes.

## [1.1.10] — 2026-12-15

- **Subida de nivel del entrenador más ordenada por dentro:** cada elección que pide un nivel se revisa en su propio
  paso y hay más pruebas automáticas. Los entrenadores suben igual que antes.

## [1.1.9] — 2026-12-15

- **Los entrenadores vuelven a caminar:** tenían velocidad 0 (10 con Ranger) y ahora parten de 30 pies, con los
  ajustes de su camino y su origen. Los entrenadores que ya existen se corrigen al abrir el mundo; una velocidad
  escrita a mano se respeta.

## [1.1.8] — 2026-12-15

- **Una subida de entrenador que falla ya no se salta un nivel:** si algo fallaba a mitad de la subida, el entrenador
  podía quedar en el nivel nuevo sin lo que había elegido, y al reintentar pasaba al siguiente. Ahora vuelve a como
  estaba y se puede repetir.

## [1.1.7] — 2026-12-15

- **Progresión de entrenador más ordenada por dentro:** la función que aplica origen, camino, atributos y HP del
  entrenador quedó dividida en pasos, y la subida de nivel tiene pruebas automáticas. Los resultados son los de antes.

## [1.1.6] — 2026-12-15

- **Importador de Pokémon más ordenado por dentro:** la función que crea y actualiza las fichas quedó dividida en
  pasos y tiene pruebas automáticas. Importa igual que antes.

## [1.1.5] — 2026-12-15

- **Una subida de nivel que falla ya no queda a medias:** si algo fallaba durante la subida de un Pokémon, podía
  quedar en el nivel nuevo con los HP del anterior y sin Forcejeo. Ahora vuelve a como estaba y se puede repetir.

## [1.1.4] — 2026-12-15

- **Subida de nivel de Pokémon más ordenada por dentro:** la función principal quedó dividida en pasos. Sube de
  nivel igual que antes.

## [1.1.3] — 2026-12-15

- **Una evolución que falla ya no regala atributos:** si una evolución se interrumpía y se deshacía, el Pokémon
  volvía a su especie anterior pero guardaba por dentro los atributos de la forma evolucionada, y los recibía en
  la siguiente subida de nivel. Ahora vuelve exactamente a como estaba.
- La subida de nivel y la evolución tienen pruebas automáticas de principio a fin.

## [1.1.2] — 2026-12-15

- **Publicación automática:** GitHub corre las pruebas en cada subida a `master` y, al subir una etiqueta de
  versión, arma `module.zip` y publica el Release con estas notas. No cambia nada dentro de Foundry.

## [1.1.1] — 2026-12-14

- **README nuevo:** capturas actuales de las hojas en sus tres diseños, la Mochila, la Pokédex, el PC, el
  importador, el planificador y Fakemon Studio; primeros pasos, la tabla de ajustes del módulo y problemas
  frecuentes. No cambia nada dentro de Foundry.

## [1.1.0] — 2026-12-14

- **Instalación desde Foundry:** el módulo se instala y se actualiza con la URL del manifiesto
  `https://github.com/Naturalsoul/poke5e-local/releases/latest/download/module.json`, sin copiar carpetas a mano.
  Cada versión publica en GitHub su `module.json` y un `module.zip` que arma `npm run package`.

## [1.0.0] — 2026-12-14

Primera versión estable: el módulo alcanza para jugar una campaña completa de Pokémon 5e en Foundry. No trae
cambios de juego respecto de la 0.161.7; resume lo que hay.

- **Pokémon:** importador con los 1151 Pokémon, hoja propia con tipos, PP, objeto, Ability y estados, y subida de
  nivel, evolución y aprendizaje de Moves.
- **Entrenadores:** hoja Pixel en dos diseños, PC, Mochila, despliegue y cambio de Pokémon, capturas y todos los
  caminos de entrenador menos Pokémon Breeder.
- **Combate:** tipos, STAB, críticos, estados, clima y terreno automáticos. 425 de los 830 Moves están automatizados
  y 91 quedan manuales a propósito. De las 311 Abilities, 256 están automatizadas y 55 son manuales con su motivo.
  Cada Move tiene animación y sonido.
- **Herramientas del DM:** planificador de encuentros con dificultad, rivales por rango y recompensa de XP en el chat,
  Fakemon Studio y Pokédex.
- **Pendiente:** 208 Moves (140 de mecánicas especiales y 68 de efectos de campo) y el camino Pokémon Breeder. Su
  tarjeta avisa cuando el DM tiene que resolver el efecto.
- **Desde esta versión,** un cambio que altere cómo se guardan los datos de Pokémon o entrenadores trae su migración,
  para que los mundos existentes sigan funcionando al actualizar.

## [0.161.7] — 2026-12-14

- **Código formateado con Prettier, sin cambios de comportamiento:** los `.mjs` de `scripts/` y `tests/` pasan por Prettier (ancho 100, flechas sin paréntesis, fin de línea según el archivo). `scripts/` baja de 207.285 a 131.064 líneas, y `fakemon-studio.mjs` de 3433 a 1855. Los 373 archivos tienen el mismo árbol de sintaxis y los mismos comentarios que antes; solo cambian espacios, saltos de línea, comillas de claves y paréntesis sobrantes. Nuevos comandos: `npm run format` y `npm run format:check`.

## [0.161.6] — 2026-12-14

- **Fakemon Studio: cinco métodos salen de la clase, sin cambios visibles:** la lectura del formulario de especie, los diálogos de backup y de plantilla oficial, la comprobación de ID al guardar y la búsqueda de Moves en el catálogo pasan a `fakemon-studio-form.mjs` como funciones que reciben lo que antes leían de la ventana. `fakemon-studio.mjs` baja de 4149 a 3433 líneas. Los cuerpos quedan iguales token por token, y en Foundry validar, agregar un Move y abrir ambos diálogos dan el mismo resultado que antes en las 4 especies del mundo.

## [0.161.5] — 2026-12-14

- **Fuera el registro del importador que nunca se usaba:** `registerPokemonImporter` y sus alias no se llamaban desde ninguna parte desde la primera versión, así que su botón, su API y la migración de Prototype Tokens nunca corrían. Se borran junto con `openPokemonImporter` y `migratePokemonPrototypeTokens`; los 811 Pokémon del mundo ya tienen el token bien configurado. El botón «Importador Pokémon» de los controles de escena lo pone `main.mjs` y sigue igual.

## [0.161.4] — 2026-12-14

- **Fakemon Studio en cuatro archivos, sin cambios visibles:** `fakemon-studio.mjs` (7194 líneas) queda con la clase de la ventana (4149). Salen `fakemon-studio-drafts.mjs` (borradores y validación de referencias), `fakemon-studio-markup.mjs` (lista, pestañas, plantillas y respaldos) y `fakemon-studio-editor-markup.mjs` (el editor y sus campos). Las 46 declaraciones se movieron tal cual.

## [0.161.3] — 2026-12-14

- **Hoja Pokémon dividida en cinco archivos, sin cambios visibles:** `pokemon-sheet-ui.mjs` (6284 líneas) queda con el armado de la hoja, el refresco y el scroll (1438). Salen `pokemon-sheet-data.mjs` (textos y lectura de datos del Actor), `pokemon-sheet-identity-markup.mjs` (objeto, naturaleza, shiny, nombre, género, tipos), `pokemon-sheet-stats-markup.mjs` (estadísticas, habilidades de tirada, concentración, estados, debilidades) y `pokemon-sheet-moves-markup.mjs`. Las 82 declaraciones se movieron tal cual y el HTML de 12 hojas sale idéntico al de antes.

## [0.161.2] — 2026-12-14

- **Builder dividido en ocho archivos, sin cambios en la partida:** `builder.mjs` (5231 líneas) queda con las funciones públicas y el armado del Actor (1130). Salen `builder-common.mjs`, `pokemon-stats-builder.mjs` (PV, características, habilidades de tirada, movimiento, defensas), `ability-item-builder.mjs`, `move-item-builder.mjs`, `move-activity-builder.mjs`, `move-target-builder.mjs` y `move-damage-builder.mjs`. Las 116 declaraciones se movieron tal cual. En Foundry, los 830 Moves (3 niveles × 2 idiomas), las 330 Habilidades y 116 especies salen idénticos con el builder anterior y el nuevo.

## [0.161.1] — 2026-12-14

- **Importador dividido en seis archivos, sin cambios en la partida:** `importer.mjs` (4519 líneas) queda con la ventana del importador (1504). El resto pasa a `import-common.mjs` (constantes de tipos, idioma y utilidades), `pokemon-repository.mjs` (datos y `loadDatabase`), `pokemon-import-service.mjs` (importar y reconstruir Pokémon, carpetas), `pokemon-actor-sync.mjs` (actualizar un Actor conservando PV, objetos y estado) y `pokemon-data-migrations.mjs` (tokens, levitación, tamaños). Las 83 declaraciones se movieron tal cual, comprobado por script; sin ciclos de imports.

## [0.161.0] — 2026-12-14

- **Fuera las migraciones antiguas del importador:** se borran la reparación de ítems con fórmulas de daño inválidas, la migración Shiny de Pokémon de Entrenador y la migración de género, junto con el botón «Reparar datos antiguos» y sus llamadas al cargar el mundo. Los 811 Pokémon del mundo ya tenían su proporción de género. También sale el alias `migratePokemonLinkedPrototypeTokens`. La migración de tokens, la de levitación y la de tamaños de especie siguen igual. El importador baja de 5780 a 4519 líneas.

## [0.160.9] — 2026-12-14

- **Pestaña Opciones del planificador dividida, sin cambios visibles:** `renderOptionsPanel` (344 líneas) queda en un marco de 48 y llama a `renderRerollOptions`, `renderItemOptions` y `renderAbilityOptions`, una por grupo. El HTML sale idéntico en 512 estados.

## [0.160.8] — 2026-12-14

- **Sin ternarios anidados, sin cambios en la partida:** los 61 casos se reescriben y la regla `no-nested-ternary` vuelve a ser error. Los 35 textos que dependían del idioma dentro de otra condición usan `byLanguage(language, en, es)` de `core/i18n.mjs`, con los textos copiados tal cual por un script y comprobados contra el árbol de sintaxis original. Los demás pasan a `if`, a `[...].find(Array.isArray)` o a una constante previa. El HTML del planificador sale idéntico en 512 estados, incluido el arquetipo mixto.

## [0.160.7] — 2026-12-14

- **Exports sin uso eliminados, sin cambios en la partida:** se borran 6 funciones que nadie llamaba (`listEncounterAbilities`, `downloadFakemonBackup`, `getFakemonArchetype`, `canCurrentUserModifyPokemonTypes`, `listShinyRules`, `movePokemonOutOfTrainerFolders`) y 48 constantes, funciones y clases que solo usa su propio archivo dejan de exportarse.

## [0.160.6] — 2026-12-14

- **`scripts/` ordenado en carpetas, sin cambios en la partida:** los 240 archivos pasan a `abilities/`, `combat/`, `core/`, `encounter/`, `fakemon/`, `import/`, `items/`, `moves/`, `pokemon/`, `regression/`, `trainer/` y `ui/`. `main.mjs` sigue en `scripts/`. Los imports, las pruebas y las rutas del README, las SPEC y `tasks/` apuntan a la ubicación nueva; las pruebas de cobertura encuentran cada motor por su nombre de archivo.

## [0.160.5] — 2026-12-14

- **Sin imports circulares en el módulo, sin cambios en la partida:** `doubleDamageDice` (Huge Power, Pure Power) pasa a `damage-dice.mjs`, y Unnerve, As One y el recuerdo de la baya comida (para Harvest y Cud Chew) pasan a `berry-eating.mjs`. Con eso se rompen los dos últimos ciclos: habilidades activas ↔ riders, y bayas ↔ objetos equipados.

## [0.160.4] — 2026-12-14

- **Servicios de entrenador sin imports circulares, sin cambios en la partida:** `isPokemonActor` pasa a su propio módulo, `pokemon-actor.mjs`, y `trainer-party-service` la sigue exportando, así que nadie más cambia. Con eso se rompen dos ciclos: el de carpetas, equipo y entrenador, y el de equipo y permisos.

## [0.160.3] — 2026-12-14

- **Planificador de encuentros reordenado por dentro, sin cambios en la partida:** la función de 1.350 líneas que dibuja su cuerpo se divide en siete bloques con nombre: pestañas, biblioteca, cabecera, tarjetas y los paneles Generador, Composición y Opciones. El HTML que produce es idéntico byte a byte: se comparó la versión vieja y la nueva en 512 combinaciones de tipo, pestaña, vista, fase de combate y datos.

## [0.160.2] — 2026-12-14

- **Hoja del Pokémon reordenada por dentro, sin cambios en la partida:** la función de 1.189 líneas que atendía todos los botones y campos de la hoja pasa a ser una tabla de acciones con una función corta por botón (15) y por campo (10). El código de cada acción se movió tal cual; las pruebas de la hoja pasan sin cambios.

## [0.160.1] — 2026-12-14

- **Pruebas de la hoja del Pokémon, sin cambios en la partida:** 13 pruebas fijan cómo responden hoy sus botones y campos: el permiso del dueño, el HP (botones y campo con +N / -N), las tiradas de característica, el panel técnico, la espera mientras la hoja está ocupada, la vuelta al valor guardado cuando algo falla y las teclas Enter y Escape. La cobertura de `pokemon-sheet-actions.mjs` sube del 16 % al 47 %. Sirven de red para dividir ese archivo sin cambiar su comportamiento.

## [0.160.0] — 2026-12-14

- **Se retira la hoja clásica de entrenador:** todos los entrenadores usan la hoja Pixel (Pixel Base o Pixel Team Rocket). El ajuste «Hoja de entrenador» ya no ofrece «Clásica» y por defecto es Pixel Base. En los mundos que la tenían elegida, al cargar, el GM pasa a ver Pixel Base y los entrenadores existentes se cambian solos a la hoja Pixel. Hasta que el GM entre al mundo por primera vez tras actualizar, un jugador que abra su entrenador ve la hoja normal de dnd5e.
- **Menos CSS:** `trainer.css` baja de unas 10.200 a 4.550 líneas al quitar los estilos que solo usaba la hoja clásica. El resto de reglas no cambia.

## [0.159.2] — 2026-12-14

- **Limpieza interna, sin cambios en la partida:** ESLint deja de revisar las copias de trabajo de `.claude/`, se quitan dos variables sin usar en una prueba y la dependencia npm `ffmpeg`, que no se usaba (el script de sprites animados llama al programa `ffmpeg` directamente).

## [0.159.1] — 2026-12-10

- **Ring Target respeta las habilidades:** si una habilidad como Levitate o una absorción anulaba el daño de un tipo al que el portador también es inmune por tipo, Ring Target lo devolvía entero. Ahora guarda el daño después de que actúen las habilidades y Guard.

## [0.159.0] — 2026-12-10

- **Metronome:** si el portador usa el mismo movimiento de daño en rondas seguidas del mismo combate y hace daño, suma +1 al daño por cada ronda seguida, hasta +3. La racha se corta al usar otro movimiento con daño, al fallar o no hacer daño, al saltarse una ronda o al acabar el combate. Varios golpes en la misma ronda no la alargan. Fuera de combate no hace nada.
- **Ring Target:** el portador pierde las inmunidades que le dan sus tipos. Un Fantasma/Normal recibe daño Lucha ×2, por la debilidad del tipo Normal, en vez de nada. El tipo del Pokémon no cambia.

## [0.158.0] — 2026-12-10

- **Toxic Orb:** al final de su turno deja al portador Gravemente envenenado, igual que Flame Orb con Quemado. Respeta las inmunidades y la exclusividad de estados.
- **Eviolite:** si la especie del portador aún puede evolucionar, cada daño que recibe baja en 3. La curación no cambia. Aparece como efecto en la hoja del Pokémon; en una forma final no hace nada. No impide evolucionar: eso sigue siendo manual.
- **Choice Band:** suma otra vez el modificador MOVE al daño de los movimientos que lo usan, una vez por movimiento. Al usar un movimiento, el chat recuerda que el Pokémon solo puede usar ese hasta el final de su siguiente turno; el bloqueo no se aplica solo. Un MOVE negativo no se duplica.
- **Light Ball:** Pikachu suma +1 a sus tiradas de ataque de movimientos y al daño de los que usan MOVE. La CD de salvación sigue siendo manual.
- **Thick Club y Griseous Orb:** duplican el STAB de Cubone, Marowak y Marowak de Alola, y el de los movimientos Dragón y Fantasma de Giratina en sus dos formas.

## [0.157.0] — 2026-12-10

- **Tamaños de especie revisados:** 66 especies cambian de tamaño para parecerse a como las imagina la mesa. Pasan a grande Charizard, Garchomp, Hydreigon, Ursaring, Nidoking, Nidoqueen, Golem, Torterra, Avalugg, Mewtwo y las demás de tamaño mediano que miden 1,8 m y pesan 100 kg o más, o pesan 250 kg o más. Milotic pasa a enorme, como Gyarados. Terapagos en su forma astral deja de ser diminuto y pasa a grande. Los diminutos que miden 0,7 m y pesan 10 kg o más pasan a pequeño: Machop, Riolu, Gible, Farfetch'd y otros nueve. Seviper y Honchkrow pasan a mediano. Pumpkaboo es diminuto y Gourgeist pequeño; antes caían en mediano.
- **Los Pokémon ya importados también cambian:** la primera vez que el GM carga el mundo se actualizan los Pokémon que aún tienen el tamaño antiguo de su especie, con su token prototipo y los tokens ya colocados en escena. No se tocan los tamaños ni los tokens cambiados a mano, ni los Pokémon guardados en compendios. Si algo falla, se reintenta al recargar.

## [0.156.0] — 2026-12-10

- **Al quedar debilitado, el Pokémon pierde sus efectos temporales:** al llegar a 0 PG se le quitan los estados (también Quemado, Envenenado o Dormido), las subidas y bajadas de stats, los efectos periódicos, las condiciones de Moves, los bloqueos y los bonos de Cheerleader y Spirit. Su concentración termina, así que un Bind que mantenía suelta al rival. Raging Fury ya no confunde al Pokémon si su concentración acaba por un KO o un cambio. La naturaleza, las habilidades, el objeto equipado, Inconsciente, Muerto y el agotamiento se quedan. Un efecto con el flag `persistsOnFaint` también se queda. Los efectos que el GM crea a mano solo se quitan si son condiciones de combate (Derribado, Asustado, Aturdido…).

## [0.155.3] — 2026-12-10

- **Sprite animado al capturar o importar:** un Pokémon capturado o recién importado tenía el sprite quieto hasta recargar el mundo. Al capturar a Bagon, su token salía de la Poké Ball sin animar. Ahora el sprite animado se pone al crear el Pokémon.

## [0.155.2] — 2026-12-10

- **El susurro de reacciones calla si el Pokémon no puede reaccionar:** un Pokémon Confundido, Dormido, Congelado o con el turno bloqueado por la Confusión ya no recibe la lista de reacciones, que el módulo después no le dejaba usar.

## [0.155.1] — 2026-12-10

- **El resultado de la tirada sale aunque el chat esté cerrado:** con la pestaña Combate abierta, el GM veía el d8 de la Confusión pero no la línea con lo que significa, y el Struggle del 1 o 2, el bloqueo del 3 y la cuenta de las tres rondas no llegaban hasta abrir el chat. Pasaba igual con Parálisis, Dormido y el daño de Quemado o Envenenado. Ahora se espera solo a que Dice So Nice termine de mostrar el dado.

## [0.155.0] — 2026-12-10

- **Susurro de reacciones:** cada tirada de ataque contra un Pokémon que conoce un Move de reacción con PP (Protect, Withdraw, Counter, Noble Roar, Spore…) susurra la lista a sus dueños y al GM, con un marco dorado. Solo salen los que sirven contra ese ataque: Counter o Reflect contra cuerpo a cuerpo, Mirror Coat o Light Screen contra distancia. Si ataca un jugador, el susurro lo escribe el GM para que el atacante no vea las reacciones del rival.
- **Protect ya no pregunta:** Protect, Detect, Obstruct, Baneful Bunker, King's Shield y Spiky Shield dejan de abrir la ventana «¿Usar?» y de convertir el golpe en fallo solos. Salen en el susurro y el jugador los aplica a mano, con sus PP, la tirada de d20 > 15 desde el segundo uso y sus efectos contra el atacante.

## [0.154.0] — 2026-12-10

- **Textos más claros:** «Región de los Pokémon» en lugar de «Región del pool», «el rival gana el 20 %» en los rangos, «Elegir los Moves de nuevo» en Opciones, y el estado vacío explica que «Sortear» usa los filtros de su pestaña.
- **EXP por Pokémon:** las columnas «EXP derrota» y «EXP captura» de cada fila dicen «c/u», porque son por unidad.
- **«Bandland» era «Badland»:** el bioma mal escrito en los datos sale y sortea como Badland, igual que en la Pokédex.
- **Resumen del lugar más legible:** al pie de la biblioteca dice para quién se mide (sin repetir su nivel), los obligatorios y opcionales en una línea y el nivel al que se llega con todos.
- **Grupo con marco:** la pestaña Grupo usa el mismo marco y encabezado que Sortear y Opciones.
- **La Poké Ball de la fila abre la ficha:** ahora forma parte del botón del nombre, en lugar de parecer un botón que no hace nada.
- **Teclado en la búsqueda:** Enter añade el Pokémon cuando solo hay un resultado, y las flechas bajan y suben por los resultados.
- **Foco solo con teclado:** al hacer clic en una pestaña o un botón ya no queda el recuadro de foco; con Tab sigue viéndose.

## [0.153.0] — 2026-12-10

- **Lugares con sitio:** la lista de lugares de la biblioteca ocupa el hueco libre del menú (unos 7 lugares a la vista en lugar de 3 y medio) y se encoge en ventanas bajas sin que el menú tenga que desplazarse. Los nombres largos se cortan con «…» y ya no aparece desplazamiento horizontal.
- **Menú estrecho en orden:** con la ventana estrecha, los lugares pasan a una fila de botones que se desplaza de lado, y debajo van el encuentro y Cargar, Nuevo y Eliminar en una línea.
- **«Abierto:» al pie de la biblioteca:** el aviso de qué encuentro está abierto («Abierto: un encuentro nuevo» o «Abierto: Ruta 3 — Domador») baja al final de la biblioteca; arriba parecía la etiqueta del buscador.

## [0.152.0] — 2026-12-10

- **«Sortear entrenadores» avisa:** si ya hay entrenadores, debajo del botón dice que el sorteo los reemplaza a ellos y sus equipos, y que se puede deshacer.
- **«Publicar en el chat» espera a que marques a alguien:** con ningún Pokémon marcado el botón está apagado, así no sale una tarjeta vacía.
- **Derrotados y capturados avisan al recortarse:** si escribes más de los que hay, el planificador lo corrige y te dice a cuánto lo dejó.
- **Pokémon añadidos al nivel del grupo:** el que añades desde la búsqueda entra al nivel del grupo (o al mínimo de su especie, si es mayor), no a Nv 1.
- **«Subir a…» más claro:** el diálogo pone los pasos en una línea («2 veces» en lugar de «×2»), qué Pokémon cambian y cómo (nivel, cantidad, nuevos) y en qué dificultad y EXP queda el encuentro.

## [0.151.0] — 2026-12-10

- **Cabecera siempre a la vista:** el nombre, Guardar o Crear y Deshacer se quedan arriba al bajar por la lista, también con la ficha de un Pokémon abierta y en ventanas estrechas (ahí Deshacer y Rehacer muestran solo el icono).
- **Dificultad y EXP en la cabecera:** cuando las tarjetas quedan fuera de la vista, la cabecera muestra la dificultad y la EXP de derrota, y cambian al editar un nivel o una cantidad a mano.
- **«Tras el combate» en orden:** la cabecera ya no se parte en tres filas; «Sin guardar» va junto a los botones y el aviso «Marca derrotados o capturados…» se va en cuanto marcas uno.
- **Deshacer no se mueve:** Deshacer y Rehacer aparecen juntos y el que no puede actuar se ve apagado, así que pulsar dos veces en el mismo sitio deshace dos veces.
- **Botón principal en dorado:** Crear encuentro, Guardar cambios y Publicar recompensa (tras el combate) pasan a dorado; el rojo queda para borrar y los avisos. Apagado, el botón se ve neutro.

## [0.150.0] — 2026-12-10

- **Pestaña Grupo:** jugadores, nivel del grupo, Pokémon por jugador y los que participan, con «Detectar grupo», en su propia pestaña. Debajo, cada entrenador de los jugadores con los Pokémon que se leyeron. El menú muestra cuántos jugadores hay, y Sortear dice para qué grupo sortea, con un botón para cambiarlo.
- **Biblioteca por lugar:** los lugares salen en una lista con cuántos encuentros guarda cada uno; al elegir uno, el desplegable de debajo muestra sus encuentros.
- **Estados vacíos:** un encuentro sin Pokémon ofrece «Sortear» ahí mismo, la biblioteca sin encuentros guardados explica dónde aparecerán, y Grupo avisa cuando no hay entrenadores de jugadores con Pokémon.
- **Pasos al día:** al cambiar un nivel, una cantidad o el grupo a mano, los porcentajes de los pasos de dificultad se recalculan solos sin mover el cursor del campo.
- **Corregido:** en Extrema, la dificultad más alta, ya no aparece «Subir a Extrema» con decenas de cambios que no la suben.

## [0.149.0] — 2026-12-10

- **Menos inglés fijo:** la descripción de cada arquetipo de Entrenador sale siempre en español, y el aviso del sorteo dice «No se crea ningún actor hasta guardar el encuentro». Los tipos, los biomas y los nombres de arquetipo siguen el idioma del módulo, como los Moves y los objetos.
- **«Obligatorio» es un interruptor:** el texto no cambia; el interruptor encendido marca que el encuentro hace falta para avanzar, y apagado, que es opcional.
- **«Subir a…» más claro:** el diálogo ya no cuenta cambios que la lista agrupa (×3 es el mismo paso tres veces), y «Aplicar» es el botón destacado.
- **Unidades:** los pasos dicen «+5 % fuerza», y los pesos de objetos explican que son relativos entre categorías.
- **Contraste:** el aviso rojo de «Avance» se lee mejor sobre la tarjeta (5,6:1, antes 3,7:1).

## [0.148.0] — 2026-12-10

- **«Sortear otra vez» en Composición:** vuelve a sortear con los filtros de la pestaña Sortear sin salir de la lista. Los Pokémon bloqueados se quedan y se puede deshacer.
- **Niveles del sorteo según el grupo:** al abrir el planificador, el rango de niveles de los salvajes va de dos por debajo del nivel del grupo hasta ese nivel, en vez de 1–5.
- **Pasos de dificultad en salvajes:** «+1 Pokémon» (uno más del de nivel más bajo), «+1 nivel a todos» y «Subir a…», igual que en los combates de entrenador.
- **El aviso de sorteo se queda en la tarjeta:** si los filtros no llegan a la dificultad pedida, se ve bajo «Dificultad» hasta que cambias el encuentro, en vez de un aviso que desaparece.
- **Avance con el tope de nivel:** si el Pokémon más fuerte del grupo llega al nivel de su Entrenador, «Avance» dice «Tope Nv. 11» y, al pasar el ratón, cuánta XP se pierde. El resumen de la ruta cuenta igual.
- **Más espacio:** con la ventana ancha, el nombre y los botones quedan fijos arriba al desplazarte. Nivel y Cantidad son más estrechos en la vista Detallada, y los desplegables de la biblioteca ya no cortan su texto.

## [0.147.0] — 2026-12-10

- **«Sin guardar» a la vista:** junto al nombre aparece la etiqueta «Sin guardar» cuando el encuentro tiene cambios que no se han guardado con «Crear encuentro» o «Guardar cambios». En un encuentro cargado, «Guardar cambios» espera a que cambies algo.
- **Por qué un botón no responde:** bajo los botones de la cabecera se lee el motivo («Añade Pokémon para crear el encuentro», «Asigna un entrenador…», «Sin cambios que guardar», «Marca derrotados o capturados para publicar la recompensa»), sin pasar el ratón.
- **«Al crear» en vez de «En la escena»:** la tarjeta cuenta lo que se colocará al crear el encuentro, no lo que ya hay en la escena.
- **Eliminar dice qué borra:** «Eliminar «Pelotón #7»», con el encuentro elegido en la lista, aunque no sea el que tienes cargado.

## [0.146.0] — 2026-12-10

- **Las teclas no se escapan a la escena:** si trabajas en el planificador y un redibujado o un diálogo te quita el foco, la ventana lo recupera. Una tecla que caiga en la página sigue yendo al planificador hasta que haces clic en otro sitio, así que Ctrl+Z ya no puede deshacer un movimiento de token.
- **La recompensa avisa si ya salió:** tras publicarla, el botón dice «Publicada · 21:40». Si la publicas otra vez, pide confirmación, porque los jugadores podrían cobrar la XP dos veces. Un encuentro sin nombre sale en el chat como «Encuentro sin nombre».

## [0.145.0] — 2026-12-09

- **Más sitio para la lista:** el tipo de encuentro y «Obligatorio» suben a la línea de la ubicación, así el nombre y sus botones caben en una línea. En ventanas estrechas las tres tarjetas pequeñas comparten fila. Tras el combate se ocultan los pasos de dificultad.
- **Atajos:** Ctrl+Z deshace y Ctrl+Y (o Ctrl+Mayús+Z) rehace, salvo cuando escribes en un campo.
- **Buscar en la biblioteca:** un buscador encima de Ubicación encuentra cualquier encuentro guardado por su nombre y lugar, y lo deja listo para Cargar.
- **Eliminar va aparte:** Cargar y Nuevo quedan juntos; Eliminar baja a su propia línea, en rojo.
- **Menos avisos encima de la cabecera:** sortear, regenerar un equipo o detectar el grupo ya no sacan un aviso que repite lo que se ve en la ventana.
- **Corregido:** un Pokémon con un Move de curación (u otro con daño sin tipo) ya no deja la ventana sin dibujar desde la 0.144.0. Su línea dice «de curación».
- **Detalles:** los dos botones de sortear tienen el mismo estilo; «Deshacer: …» enseña más texto antes de cortarse; los pasos sugeridos ya no cambian al deshacer; «Entrenador», el ejemplo de ubicación y la XP obtenida se leen con más contraste.

## [0.144.0] — 2026-12-09

- **La ficha se abre en las dos vistas:** pulsar el nombre de un Pokémon abre su ficha también en Detallada, no solo en Compacta.
- **Ficha más útil en la mesa:** la habilidad trae su texto, y cada Move va en su propia línea, sin cortarse, con lo que hace a ese nivel («Acción · cuerpo a cuerpo · ataque · 1d10 + MOV Normal»). Los Moves sin daño dicen la primera frase de su efecto, y al pasar el ratón se lee el texto entero.
- **Sin códigos internos:** bajo el nombre de cada Pokémon sale su número de Pokédex en vez del id interno.

## [0.143.0] — 2026-12-09

- **Una sola señal de dificultad:** la tarjeta Dificultad enseña el nivel (Fácil, Media…), sin el «Gana el rival ≈ %» al lado, que a veces lo contradecía. Esa probabilidad sigue en el detalle al pasar el ratón, como dato aparte.
- **Aviso de XP de más:** si un encuentro da al Pokémon más fuerte del grupo un nivel entero o más, el Avance sale en rojo y el detalle lo dice.
- **«Subir a…» enseña lo que va a hacer:** antes de aplicarlo, una ventana lista los cambios (con cuántas veces se repite cada uno) y pide confirmar.

## [0.142.0] — 2026-12-09

- **La recompensa paga lo que se derrotó:** «Publicar recompensa» reparte la XP de los Pokémon marcados como derrotados (y la de captura de los capturados) en «Tras el combate», no la del encuentro entero. Si el grupo huye tras derrotar a 1 de 3, cobra 1. El botón se activa al marcar el primero.
- **Deshacer también vale para lo hecho a mano:** cambiar un nivel o una cantidad, quitar un Pokémon o un Entrenador y añadir un Pokémon son pasos que se pueden deshacer («Deshacer: quitar Wimpod», «Deshacer: nivel de Cloyster»). Antes, la papelera borraba todo el historial.
- **Cerrar el planificador avisa** si el encuentro tiene cambios sin guardar, como ya hacían Cargar y Nuevo.

## [0.141.0] — 2026-12-09

- **Se lee mejor:** «Crear encuentro», «Publicar recompensa» y los tipos Fuego, Agua y Psíquico tienen más contraste, y ningún texto del planificador baja de 12 px.
- **Los tipos salen en el idioma del módulo** (Agua, Fuego…), como el resto de catálogos, en vez de siempre en inglés.
- **Plurales de verdad:** «1 entrada», «3 entradas», «2 jugadores», sin «(s)».
- **Más claro qué está activo:** la vista y el momento elegidos (Compacta, Preparar, Tras el combate) se rellenan de verde; el borde de foco ya no se confunde con ellos. Las casillas sin marcar se ven.
- **Filas más limpias:** sin la franja gruesa de color a la izquierda.
- **Ventanas estrechas:** los botones Cargar, Eliminar y Nuevo ya no se salen del menú, y por debajo de ~760 px el menú ocupa dos líneas y el encuentro se ve enseguida.

## [0.140.0] — 2026-12-09

- **La ficha del Pokémon ya no aplasta la lista:** con la ficha abierta, las tarjetas de resumen se quedan en una franja de una línea (Grupo, Experiencia, En la escena) con la Dificultad y sus pasos debajo, y el Pokémon que pulsaste se queda a la vista.
- **Tras el combate manda «Publicar recompensa»:** pasa a ser el botón rojo de la derecha y «Crear encuentro» queda como secundario.

## [0.139.0] — 2026-12-09

- **No se pierde trabajo por un clic:** «Cargar» y «Nuevo» avisan si el encuentro tiene cambios sin guardar con «Crear encuentro», y dejan cancelar.
- **Deshacer dice qué deshace** («Deshacer: +1 nivel a todos», «Deshacer: sorteo de Pokémon»). Si después marcaste derrotados o capturados, pregunta antes de quitarlos. Lo deshecho se puede **Rehacer** mientras no cambies nada más.
- **La dificultad se lee de un vistazo:** en un combate de Entrenador la tarjeta muestra el nivel (Fácil, Media…) y al lado la probabilidad de que gane el rival.
- **Menos chips:** «Subir a …» y los tres pasos que menos suben la dificultad; el resto, en «Más pasos». Los porcentajes ya no cambian solos al cambiar de vista o abrir la ficha.

## [0.138.0] — 2026-12-09

- **Ficha del Pokémon a la derecha:** en la vista Compacta, al pulsar el nombre de un Pokémon se abre su ficha al lado de la lista: retrato, número de la Pokédex, CA, PG base, características, velocidades, y la Habilidad, el Objeto y los Moves que lleva. Se cierra con la ×. En una ventana estrecha los datos se abren dentro de la propia fila.
- **Se ve qué cambió:** tras un sorteo o un paso de dificultad, los Pokémon tocados llevan la etiqueta «Nuevo» o «Cambió», igual que el Entrenador o la mejora del rival que haya cambiado. Deshacer quita las etiquetas. El primer sorteo de un encuentro vacío no marca nada.
- El nombre del encuentro no se encoge en la cabecera: si falta sitio, los botones bajan a otra línea. Las tarjetas de resumen y la tabla se pliegan según el sitio que les queda con la ficha abierta.

## [0.137.0] — 2026-12-09

- **La dificultad se ajusta desde su tarjeta:** en un encuentro de Entrenador, los pasos para subirla salen como chips pequeños bajo «Dificultad», con lo que suma cada uno (+12 %…). Primero va «Subir a …», que encadena los cambios más suaves. Solo aparecen los pasos que sirven para ese encuentro, y ya no hay que ir a Sortear para usarlos.
- **La vista Compacta es una tabla:** un Pokémon por línea, con nombre, tipos y candado a la izquierda y Nivel, Cantidad y EXP en columnas. Los nombres de las columnas van una sola vez arriba de cada lista. En una ventana estrecha cada fila vuelve a llevar sus etiquetas.

## [0.136.0] — 2026-12-09

- **El planificador pasa a ser una consola:** un menú a la izquierda con Composición, Sortear y Opciones, y debajo la biblioteca de encuentros guardados (ubicación, encuentro, Cargar, Eliminar, Nuevo y el resumen de la ruta).
- **El nombre se edita en la cabecera:** el nombre del encuentro va grande arriba y ya no se corta; la ubicación va en la ruta de arriba («Biblioteca / …»). Al lado quedan el tipo, Obligatorio/Opcional, Deshacer, Publicar recompensa y Crear encuentro.
- **Cuatro tarjetas de resumen** sustituyen a la barra de abajo: Grupo (jugadores, nivel y Pokémon por jugador o los que participan), Dificultad en un chip pequeño, Experiencia y lo que se pondrá en la escena.
- En una ventana estrecha el menú se coloca encima del encuentro.

## [0.135.0] — 2026-12-08

- **Tres pestañas en el planificador:** Composición, Sortear y Opciones. «Sortear» junta lo que antes eran Generador y Entrenadores: el sorteo, la lista de entrenadores y los pasos de dificultad.
- **Tras sortear se ve el resultado:** sortear un encuentro, los entrenadores o el equipo de uno lleva a Composición. Allí aparece «Deshacer» mientras haya algo que deshacer.
- **Estrategia junto a los equipos:** la pestaña «Estrategia de encuentro» desaparece. El plan susurrado al crear el encuentro sale plegado, como «Estrategia susurrada», encima de los equipos en Composición, y solo si existe.

## [0.134.0] — 2026-12-08

- **Preparar / Tras el combate en el planificador:** un interruptor junto a Detallada/Compacta. En «Preparar» cada Pokémon enseña solo nivel, cantidad y su XP. «Tras el combate» añade Derrotados, Capturados, la XP obtenida y el botón «Publicar recompensa».
- **Filas más limpias:** en un combate contra entrenadores ya no salen la XP ni la casilla de captura, y cada Pokémon deja de repetir el nombre de su entrenador (ya lo dice la cabecera del grupo). La vista Compacta es de verdad una franja por Pokémon; Habilidad, Objeto y Moves se ven en Detallada.
- **Biomas en español:** Abismo, Playa, Cueva, Mar polar… cuando el idioma del módulo es español; en inglés siguen en inglés, igual que los arquetipos.
- **Más textos en español:** «Objeto equipado», «habilidades ocultas», «habilidad activa» y «próximo sorteo» en lugar de «Held Item», «Hidden Abilities», «Ability activa» y «reroll».

## [0.133.0] — 2026-12-08

- **Planificador de encuentros más despejado:** fuera las cabeceras de adorno («Encounter Studio», «Encounter Workspace», «Diseño del encuentro») y los subtítulos. El botón Obligatorio/Opcional pasa a la fila de las pestañas y la barra de resumen ocupa una sola línea, así que la composición tiene más espacio. La ventana se llama «Planificador de encuentros».
- **Teclado dentro del planificador:** Tab da la vuelta dentro de la ventana y las flechas, W o E ya no mueven el mapa mientras se escribe o se navega en él. Esc sigue cerrando la ventana.
- **Sortear frente a crear:** lo que tira dados para el borrador se llama «Sortear» («Sortear encuentro», «Sortear entrenadores», «Volver a sortear» el equipo de un entrenador). El botón que crea los Actors dice «Crear encuentro», o «Guardar cambios» si el encuentro ya existe, y no se puede pulsar mientras quede algún Pokémon sin entrenador.
- **Deshacer un sorteo:** «Bajar» pasa a llamarse «Deshacer» y ahora también revierte un sorteo, no solo los pasos de dificultad. En los encuentros salvajes aparece junto a «Sortear encuentro».

## [0.132.1] — 2026-12-08

- **Esc en el buscador del panel de rivales:** si hay texto, Esc solo lo borra y el panel sigue abierto. Fuera del buscador, Esc cierra el panel como siempre.

## [0.132.0] — 2026-12-08

- **Cada rival con su ball:** los Pokémon de los entrenadores rivales ya no salen todos de una Poké Ball. A cada uno le toca una al azar, siempre la misma para ese Pokémon y en todas las pantallas, sin escribir nada en el mundo:
  - Según su nivel: a nivel bajo sobre todo Poké Ball, a nivel medio Super Ball y a nivel alto Ultra Ball. De vez en cuando, una especial: Premier, Lujo, Sana, Amigo, Amor, Rapid, Turno, Acopio, Nivel o Nido (esta solo hasta nivel 10).
  - Más o menos uno de cada tres sale de una ball de su tipo: Buceo, Cebo y Malla (Agua), Malla y Competición (Bicho), Ocaso (Siniestro y Fantasma), Peso (Roca y Acero), Luna (Hada) y Rapid/Veloz (Eléctrico y Volador).
  - El arquetipo del entrenador tira hacia las suyas: Pescador, Nadador y Marinero a Buceo y Cebo; Cazabichos a Malla y Competición; Ace Trainer y Veterano a Ultra Ball; Joven a Poké Ball; los Rocket a Lujo y Ultra Ball.
  - Ningún rival lanza Master Ball, Safari Ball ni Ensueño Ball.

## [0.131.0] — 2026-12-08

- **Panel de rivales más rápido de usar:** abre directamente en el lugar de la escena o del combate (por ejemplo, Ruta a Lavanda) y muestra sus encuentros como botones, en vez de un desplegable con todos. Un selector de lugar lleva a otro sitio o a los **Recientes** (los últimos encuentros que usaste en este navegador), y el buscador encuentra por lugar, encuentro o nombre de entrenador, sin importar tildes ni mayúsculas.
- **Se desplaza:** con muchos entrenadores, el buscador queda fijo arriba y la lista baja con la rueda; ya no se corta nada.
- **Tarjetas más compactas:** cada entrenador tiene una sola lista, con los Pokémon en campo arriba y marcados en rojo, y unos puntos que dicen cuántos tiene en campo de los que puede sacar. Los PS se leen en número, el nivel va aparte del nombre y "Desplegar" no grita hasta que pasas por encima. "Retirar" queda separado de "Cambiar".
- **Equipos derrotados plegados:** un entrenador con todo el equipo debilitado queda en una línea "Derrotado" que se puede abrir. Cualquier tarjeta se pliega con un clic en su nombre.
- **Teclado:** escribir en el panel ya no mueve el mapa, Tab da la vuelta dentro de la ventana y Esc cancela un cambio a medias. Los errores dicen qué acción falló.

## [0.130.0] — 2026-12-08

- **Los rivales también sacan su Poké Ball:** los Pokémon de un entrenador rival (de un encuentro de entrenador) salen de su ball y vuelven a ella con la misma animación que los de los jugadores, también al arrastrarlos a mano. Si el GM los coloca ocultos, los jugadores no oyen ni la ball ni el grito.
- **Panel de rivales (solo GM):** botón "Rivales" en el registro de combate. Eliges el encuentro (abre en el que ya tiene Pokémon en la escena) y ves cada entrenador con su equipo, separado en campo y reserva, con los PS. Desde ahí: **Desplegar** (clic en el mapa para colocarlo, hasta el límite en campo del entrenador), **Retirar** y **Cambiar** (el que entra ocupa su casilla y conserva su turno en el combate).
- Los Pokémon que despliega el panel quedan vinculados a su actor: si se retiran y vuelven a salir, conservan sus PS y estados. Al entrar y salir se aplican las habilidades y efectos de cambio, como con los de los jugadores.

## [0.129.0] — 2026-12-07

- **Prestado no es gastado:** un objeto que lleva un Pokémon ya no aparece como un 0 en gris. En su fila sale el Pokémon que lo lleva, y en la etiqueta el botón principal es "Guardar en la mochila" (si ese Pokémon aún lo lleva).
- **Lo gastado, al final:** en cada bolsillo van primero los objetos que quedan; los que están a 0 (gastados o prestados) bajan al final.
- **"Desechar" en vez de "Tirar":** en español, "tirar" una Poké Ball sonaba a lanzarla. El botón que borra el objeto ahora se llama "Desechar".
- **Pantallas pequeñas:** por debajo de 960 px de ancho, el interior de la mochila se desplaza y la correa, la party y el monedero quedan siempre a mano. Los nombres largos ya no se parten a mitad de palabra: en una funda estrecha se escriben más pequeños.
- **Teclado:** Intro sobre un objeto o un Pokémon lleva a los botones de su etiqueta (sin pulsarlos), y Tab ya no se detiene en las listas de cada bolsillo.
- La palabra "Mochila" de la etiqueta del entrenador se lee mejor.

## [0.128.0] — 2026-12-07

- **La Mochila es una mochila:** deja de parecerse al PC y pasa a ser una mochila Rocket de cierre enrollable, desplegada sobre la mesa. Arriba van el borde enrollado con la hebilla y una etiqueta tejida con el nombre del entrenador; el GM elige ahí de quién es la mochila.
- **Todos los bolsillos a la vista:** Poké Balls, Medicina, Bayas, Objetos y Equipo están abiertos a la vez, cada uno como una funda cosida con su lista (icono, nombre y cantidad). Ya no hay pestañas que abrir, y una funda muy llena se desplaza por dentro. "Crear objeto" está al pie de la funda de Equipo.
- **Etiqueta de equipaje:** el objeto elegido cuelga a la derecha en una etiqueta con su dibujo, la cantidad (− / +), el texto y los botones. El primero es lo obvio (Lanzar una Poké Ball, Usar una poción) y ocupa todo el ancho.
- **Correa y monedero:** la party va enganchada a la correa de abajo; cada Pokémon asoma de su Poké Ball y lleva al lado el objeto que tiene equipado. Arrastra una baya u objeto encima para dárselo; con "Dar a un Pokémon" se marcan todos los que pueden recibirlo. El dinero va en un monedero rojo, con el oro en grande.
- **Teclado:** las flechas recorren cada funda y saltan a la de al lado; RePág y AvPág cambian de funda. Tab ya no se escapa de la ventana y las teclas no mueven el mapa.
- **Se despliega y se enrolla:** al abrirla, la mochila se desenrolla hacia abajo y la etiqueta se balancea en su cordón; al cerrarla se enrolla de nuevo. Sin animación si el sistema pide reducir el movimiento. La ventana no tiene marco: se arrastra desde el borde enrollado o desde la correa.

## [0.127.1] — 2026-12-07

- **Animaciones de la Pokédex más fluidas:** el barrido de la pantalla, la tapa al plegar y el aparato al posarse o retirarse ya no avanzan a saltos; se deslizan tan suaves como en el PC y cargan menos el navegador. La Poké Ball y las luces siguen encendiéndose de golpe, como lámparas, y la línea de escaneo ya no espera quieta arriba antes de bajar.

## [0.127.0] — 2026-12-07

- **La Pokédex se enciende como un aparato:** al abrirla se posa sobre la mesa, la Poké Ball de la bisagra destella en rojo, las tres luces se encienden una tras otra y una línea de escaneo dibuja la pantalla de arriba abajo. Antes solo parpadeaba la ventana entera.
- **Y se apaga:** el botón de apagado (o cerrarla de cualquier forma) borra la pantalla a negro desde arriba, apaga las luces de abajo arriba, oscurece la Poké Ball y la retira de la mesa. Antes desaparecía de golpe.
- **Plegar como una tapa:** al minimizarla, la pantalla se va a negro y se cierra hacia arriba antes de encoger la carcasa; al restaurarla, la tapa se abre y la pantalla vuelve a escanearse. Todo se mueve a saltos, como un sprite, y nada se anima si el sistema pide reducir el movimiento.

## [0.126.0] — 2026-12-07

- **Mover el marco del equipo:** arrastra el marco (desde el retrato, una cápsula o la bandeja) y suéltalo donde quieras; se queda ahí en este navegador aunque recargues. Un clic sin arrastrar sigue abriendo la ficha. Con el teclado, Alt + flechas lo mueve. Para devolverlo arriba a la izquierda, clic derecho en el retrato y "Devolver a su sitio". Si la ventana se hace más pequeña, el marco no se queda fuera de la pantalla.

## [0.125.1] — 2026-12-07

- **Los nombres caben en su cápsula:** un nombre largo empujaba el nivel y la PE fuera del cristal. Ahora pasa a una segunda línea y el nivel y la PE se quedan dentro.
- **El mapa responde junto al marco:** en pantallas anchas, una franja invisible a la derecha del marco no dejaba hacer clic ni arrastrar tokens. Ahora solo el retrato, las cápsulas y la bandeja recogen el ratón.
- **La reserva se reconoce de un vistazo:** cada Pokémon de la reserva asoma de su Poké Ball con su sprite, y su barra de PS es más gruesa. Al pasar el ratón, su cápsula sale siempre en el mismo sitio, bajo el borde izquierdo de la bandeja, y recuerda el clic derecho.
- **Menú más limpio:** con el menú abierto ya no asoma la cápsula de la reserva por debajo, y al cerrarlo con Esc tras abrirlo con el ratón no se queda ninguna cápsula fija sobre el mapa. "Entrar por X" pasa a llamarse "Sustituir a X".
- **Ayudas de Foundry:** el retrato y las cápsulas muestran su ayuda con el tooltip de Foundry (el nombre del entrenador completo, y qué hace cada clic) en lugar del aviso del navegador. La barra de PE es un poco más gruesa.

## [0.125.0] — 2026-12-07

- **El equipo fuera de la hoja:** arriba a la izquierda, junto a la lista de escenas, aparece el marco de tu entrenador: su retrato con nombre y nivel, sus Pokémon desplegados en cápsulas con sprite animado, PS y PE, y los de reserva como sus Poké Balls con una barra de PS. Al pasar el ratón por una bola se ve su cápsula con PS y PE. Un Pokémon debilitado sale en gris y lo dice. Las barras se actualizan solas.
- **Desplegar, cambiar y retirar desde el marco:** clic derecho en un Pokémon abre sus acciones. Uno desplegado se puede retirar o cambiar por cualquiera de la reserva que no esté debilitado; uno de reserva se puede desplegar si hay hueco en el formato de combate de la hoja (individual o doble) o entrar por uno de los desplegados. Usa los mismos permisos, la misma elección de casilla en el mapa y la misma autoridad del GM que la hoja. Clic izquierdo abre la ficha. También funciona con el teclado (Tab, Mayús+F10 o la tecla de menú, flechas y Esc).
- **Quién lo ve:** cada jugador ve el de su personaje asignado (o el primer entrenador que controla). El GM ve el del token que tenga seleccionado, sea el entrenador o uno de sus Pokémon. Cada uno lo puede ocultar en Configurar ajustes, "Poke5e - HUD del equipo".

## [0.124.2] — 2026-12-07

- **El Pokémon se queda hasta que el rayo lo recoge:** al retirarlo o cambiarlo, el Pokémon desaparecía de golpe (con los sprites animados, su imagen se iba con el token). Ahora se ve el fotograma en que estaba, se vuelve rojo, se encoge y vuelve por el rayo a la bola.
- **Sonidos al ritmo de la animación:** el sonido de la Poké Ball suena cuando la bola se abre, el grito del Pokémon cuando sale de la luz y el de retirada cuando el rayo lo alcanza. En un cambio se oyen en ese orden. Cada jugador los oye con su propia animación; quien no la ve (otra escena, token oculto o "reducir movimiento") los oye al momento, como antes.

## [0.124.1] — 2026-12-07

- **Retirar y cambiar con la Poké Ball:** la animación de retirar no se veía (Foundry 14 avisa del borrado del token antes de quitar su imagen, y la animación llegaba tarde). Ahora el rayo rojo lleva al Pokémon de vuelta a su bola al retirarlo y en los cambios. En un cambio, la bola del que entra sale justo cuando el que sale llega a la suya.

## [0.124.0] — 2026-12-07

- **Desplegar, cambiar y retirar con la Poké Ball:** al desplegar un Pokémon, su Poké Ball vuela desde el entrenador (o desde arriba si el entrenador no está en la escena), toca el suelo, se abre con un destello y el Pokémon sale de la luz. Al retirarlo, un rayo rojo sale de la bola, el Pokémon se vuelve luz roja, se encoge y vuelve por el rayo a la bola. En un cambio se ven las dos cosas en la misma casilla: primero vuelve el que sale y luego sale el que entra. Usa la bola en la que se capturó cada Pokémon. Todos lo ven en su pantalla; los Pokémon salvajes y los tokens ocultos no se animan, y con "reducir movimiento" no hay animación.

## [0.123.0] — 2026-12-05

- **El PC se enciende y se apaga:** al abrirlo, el aparato y la unidad del equipo se asientan sobre la mesa, el piloto rojo parpadea hasta quedar encendido, una línea de luz abre la pantalla desde el centro y las bolas del equipo se iluminan una tras otra. Al cerrarlo (con el botón de apagado, Esc o la macro), la pantalla se cierra sobre una línea que se encoge hasta un punto, el piloto se apaga y el aparato desaparece. Con "reducir movimiento" activado en el sistema, se abre y se cierra sin animación.

## [0.122.0] — 2026-12-05

- **Atajos siempre a la vista en el PC:** la línea de abajo muestra a la derecha las teclas que sirven en ese momento (y otras mientras llevas un Pokémon). A la izquierda dice qué tienes bajo el cursor o qué pasaría al soltar.
- **Menos Tab en el PC:** la caja y el equipo son una parada cada uno, y la tira de cajas otra (se recorre con las flechas). Los botones de minimizar y apagar quedan al final.
- **Botones del PC más grandes:** minimizar y apagar miden más y están más separados. Solo el de apagar es rojo. Minimizado, la franja dice de qué entrenador es el PC.
- **Pokémon desplegados:** la ficha explica que pueden cambiar de puesto en el equipo pero no ir a una caja. Seleccionados, conservan el marco azul dentro del rojo.
- **Caja vacía:** se ven sus 30 casillas y la selección ya no salta al equipo.
- **Poké Ball del GM:** con las flechas del teclado se elige sin guardar; se guarda con Enter o al salir del desplegable. Los jugadores leen "Capturado en una Great Ball".
- **Detalles:** PS y PE en español, la estrella shiny se lee mejor, los nombres largos del equipo pasan a dos líneas en vez de cortarse y la selección ya no tiene halo.

## [0.121.0] — 2026-12-05

- **Pokédex sin ventana:** como el PC, la Pokédex ya no va dentro de una ventana de Foundry. Sobre la mesa queda solo el aparato. Se mueve arrastrando la carcasa negra que rodea la pantalla, y se sigue redimensionando desde la esquina inferior derecha.
- **Botones de la Pokédex:** arriba, en el borde derecho, hay un botón para apagarla y, debajo, otro para minimizarla. Minimizada, queda solo la parte superior de la carcasa con esos botones; el mismo botón la restaura a su tamaño.

## [0.120.0] — 2026-12-05

- **Minimizar el PC:** junto al botón de encendido hay un botón para minimizarlo. Minimizado, del PC queda solo su franja superior, que se puede seguir arrastrando. El mismo botón lo restaura.

## [0.119.0] — 2026-12-05

- **PC sin ventana:** el PC ya no va dentro de una ventana de Foundry con fondo negro. Sobre la mesa quedan solo el aparato y la unidad del equipo. Se mueve arrastrando la franja superior del aparato y se apaga con el botón de encendido en su extremo derecho, o con Esc. El espacio libre alrededor deja pasar los clics al mapa.

## [0.118.0] — 2026-12-05

- **PC en pixel art:** cada Pokémon del PC descansa en el sprite pixel art de su Poké Ball, el mismo de la captura y la Mochila, nítido y llenando su hueco hasta el borde. La sombra sigue el contorno de la bola. Se quitaron las bolas renderizadas.

## [0.117.1] — 2026-12-05

- **Menú de captura para jugadores:** ahora se abre con doble clic izquierdo sobre el Pokémon salvaje, no con clic derecho. Así el clic derecho y el doble clic derecho para apuntar funcionan como siempre en Foundry. El GM sigue usando el botón del HUD del token.

## [0.117.0] — 2026-12-05

- **Captura en pixel art:** la Poké Ball que se lanza, la de la tarjeta del chat y las del menú de captura usan ahora el sprite pixel art del objeto, nítido a cualquier tamaño. El PC sigue mostrando sus bolas renderizadas.
- **Tamaño de la Poké Ball:** la bola lanzada cubre al Pokémon hasta un máximo de una casilla. Contra un Pokémon mayor que Mediano no crece más allá de una bola de tamaño Mediano, y los destellos, estrellas y fragmentos van a su escala.

## [0.116.0] — 2026-12-05

- **Capturar Pokémon:** un entrenador lanza una Poké Ball a un Pokémon salvaje con la regla de poke5e. Es una prueba de Trato con Animales contra CD 10 + SR + nivel, que baja 5 si el Pokémon tiene menos de la mitad de los PG y otros 5 si tiene menos del 10 %. Cada Poké Ball aplica su propio modificador. Si el Pokémon está envenenado, inmovilizado, dormido, quemado, confuso, paralizado o congelado, la tirada va con ventaja.
- **Dos formas de lanzar:** con clic derecho sobre el token salvaje (Capturar Pokémon y luego qué Poké Ball) o con el botón **Lanzar** de la Mochila, apuntando antes al Pokémon. El GM tiene el mismo menú en un botón del HUD del token.
- **La tarjeta:** al lanzar se gasta una Poké Ball de la Mochila y aparece una tarjeta en el chat con el botón de Trato con Animales, que tira el jugador. Solo el GM ve la CD y su desglose. Con Cebo, Buceo, Ocaso y Turno, el GM confirma en la tarjeta si se aplica su modificador. El botón funciona también desde la notificación emergente del chat. La captura se resuelve en el cliente del GM activo; si su pestaña está en segundo plano, se resuelve igual a los 10 s de la tirada sin esperar a Dice So Nice.
- **Animación en dos etapas:**
  - al lanzar, la Poké Ball vuela hasta el Pokémon, lo encierra con un destello y queda balanceándose mientras se resuelve la tirada. Proyecta su sombra en el suelo, que se achica y se aclara mientras está en el aire;
  - cuando Dice So Nice muestra el resultado, la Poké Ball suelta estrellitas y se desvanece si lo captura, o explota y el Pokémon vuelve a aparecer si falla.
- **Al capturar:** el Pokémon pasa al entrenador con sus PG y estados del momento, al equipo si hay un Pokéslot libre o al PC si no, guardado en la Poké Ball con que se capturó. Su especie queda marcada en la Pokédex. No se puede capturar a un Pokémon debilitado, a uno de más nivel que el entrenador ni a uno que ya tenga dueño.

## [0.115.0] — 2026-12-05

- **La Poké Ball de cada Pokémon:** cada Pokémon de la bandeja aparece en la Poké Ball en que fue capturado. Hay 24 Poké Balls renderizadas en 3D, una por cada Poké Ball del módulo: Super Ball, Ultra Ball, Master Ball, Ocaso, Lujo y las demás.
- **Selector para el GM:** en el panel del Pokémon elegido, el GM elige su Poké Ball en un desplegable y el cambio se guarda en el Pokémon. Los jugadores ven cuál es, pero no pueden cambiarla. Un Pokémon sin Poké Ball asignada aparece en una Poké Ball normal.

## [0.114.0] — 2026-12-05

- **Poké Balls que llenan su hueco:** cada Poké Ball de la bandeja es más grande y ocupa casi todo su hueco. Del hueco solo asoma el borde en relieve a su alrededor, y la bandeja mantiene su tamaño.

## [0.113.0] — 2026-12-05

- **Poké Balls realistas:** las Poké Balls de la bandeja ya no son degradados planos, sino un render 3D propio de una Poké Ball barnizada vista desde arriba. Tienen el brillo nítido de la luz, el reflejo suave de una ventana en el barniz, la banda de goma hundida con sus biseles y el botón abombado en su anillo. El render se puede rehacer con `tools/render-pc-ball.py`.

## [0.112.0] — 2026-12-05

- **La bandeja vista desde arriba:** el lateral de la party se ve en planta, como si miraras la mesa desde arriba. La placa tiene los cantos biselados, más claros del lado de la luz y más oscuros del otro, y ya no va girada, así los nombres se leen rectos.
- **Poké Balls en planta:** cada Poké Ball asoma desde un hueco redondo con el botón mirando hacia arriba. Tiene brillo, el borde en sombra y la banda hundida como una ranura, y proyecta su sombra dentro del hueco. Al pasar el ratón o elegirla, se acerca un poco a la vista; al soltarla en su hueco, cae y se asienta.

## [0.111.0] — 2026-12-05

- **La bandeja es un aparato aparte:** el marco Rocket solo guarda la pantalla. La bandeja de Poké Balls queda fuera, unida al PC por un tubo con anillas en cada extremo, y está algo girada hacia el jugador.
- **Todo tiene volumen:** la carcasa y la bandeja muestran su grosor y proyectan sombra, como objetos sobre una mesa. Las Poké Balls son esferas con brillo, sombra y la banda curvada, y descansan en huecos hundidos con su borde iluminado. Las luces de la bandeja son pequeñas cúpulas de cristal.
- **Fondo negro:** alrededor del PC y de la bandeja la ventana es negra, así los dos aparatos destacan.

## [0.110.0] — 2026-12-05

- **La party sale de la pantalla:** el equipo ya no es una fila en la pantalla del PC. Ahora son Poké Balls de verdad en una bandeja pegada al costado de la carcasa, cada una en su hueco con su luz y una placa con el nombre y la vida. La caja gana el espacio que ocupaba la fila.
- **Las luces de la bandeja:** azul en la Poké Ball elegida y roja en el Pokémon desplegado en la escena, que además lleva la placa en rojo con una flecha. Al pulsar una Poké Ball, la pantalla muestra a ese Pokémon.
- **Intercambio animado:** al pasar un Pokémon de la party a la caja o al revés, una chispa de luz viaja entre la Poké Ball y la pantalla y el Pokémon aparece en su sitio con un destello. Solo se anima cuando el cambio se ha guardado; con "reducir movimiento" el cambio es instantáneo.
- **Teclado:** desde la última columna de la caja, la flecha derecha entra en la bandeja; arriba y abajo recorren las Poké Balls y la flecha izquierda vuelve a la caja.

## [0.109.0] — 2026-12-04

- **El PC es una terminal de laboratorio Rocket:** la carcasa pasa a ser blanca perla con un bisel fino, una barra superior rayada al estilo de los primeros ordenadores de escritorio, la R grabada y un piloto rojo.
- **Pantalla clara retroiluminada:** la pantalla deja el negro y pasa a un cristal gris perla que brilla desde el centro y se apaga hacia los bordes, con un reflejo suave. Así pega con la carcasa blanca y cansa menos la vista.
- **Se siente como mirar una pantalla:** el cristal tiene una retícula fina de píxeles, bordes que se oscurecen, el grosor del cristal bajo el marco y un reflejo que se desplaza al mover el ratón, como la luz de la sala sobre una pantalla de verdad. Al abrir el PC, la pantalla se enciende desde una línea brillante. Quien tenga activado "reducir movimiento" en su sistema ve el reflejo quieto y sin encendido.
- **Un azul de laboratorio:** el cursor, el botón Mover, los niveles y las etiquetas usan un azul petróleo; el rojo queda para Rocket, el Pokémon desplegado y lo que no se puede hacer. La banda de cada caja lleva el color de su tipo con toda su fuerza.

## [0.108.0] — 2026-12-04

- **Cajas con tema:** cada caja tiene un tema de tipo (Agua, Planta, Fuego, Eléctrico, Psíquico, Hielo, Dragón, Fantasma… o Rocket) que pinta su fondo con un motivo propio: olas, hojas, llamas, rayos y demás. Las ocho cajas empiezan con temas distintos, y la tira de cajas enseña el color de cada una.
- **Nombre y banda:** el título de la caja es una banda con el color y el motivo de su tema. El lápiz de la banda abre un pequeño formulario para cambiar el nombre de la caja (hasta 16 letras) y su tema; el número de caja sigue debajo del nombre.
- **La caja se llena:** las casillas ocupan todo el ancho de la caja, sin el margen de antes.

## [0.107.0] — 2026-12-04

- **El PC es una terminal Rocket:** el PC Pokémon se ve como un aparato de la misma familia que la Pokédex: carcasa negra con la banda roja, filo de latón, luces y rejilla, y una pantalla negra tipo OLED donde solo brilla lo que está encendido.
- **El equipo, arriba y a la vista:** el equipo va en una fila de cápsulas encima de la caja, cada una con el nombre, el nivel y la barra de HP; el Pokémon desplegado tiene el borde rojo. Con las flechas se sube de la primera fila de la caja al equipo y se vuelve a bajar.
- **La ficha a la derecha:** el Pokémon elegido aparece en una columna al costado, iluminado con el color de su primer tipo.
- **Cada caja conserva su fondo:** los ocho fondos siguen, ahora dibujados en luz tenue sobre el negro para que los Pokémon sean lo más brillante de la pantalla.
- La Mochila no cambia: sigue con el aspecto de antes.

## [0.106.0] — 2026-12-04

- **El PC no suelta el teclado:** Tab recorre los controles de la ventana en lugar de seleccionar tokens del mapa (y con ello cambiar la barra de macros), y las letras pulsadas dentro del PC ya no activan los atajos de Foundry. Esc sigue cerrando la ventana cuando no se sujeta a nadie.
- **El Pokémon desplegado se ve:** su casilla del equipo lleva marco y esquina rojos, el lector de pantalla lo anuncia, y en la ficha "Desplegado" aparece como una etiqueta roja.
- **Antes de soltar, el PC dice qué pasará:** mientras sujetas a un Pokémon, las casillas a las que no puede ir aparecen rayadas en rojo, y la línea de texto dice qué haría soltarlo en la casilla señalada ("Soltar aquí: Pikachu ↔ Eevee") o por qué no se puede.
- **Las cajas a la vista:** la cabecera dice cuántos Pokémon hay en la caja abierta (12/30) y debajo hay una tira con todas las cajas, rellenas las que tienen a alguien, para saltar a cualquiera con un clic. Al pasar el ratón por una casilla, la línea de texto dice su nombre y nivel.
- **Ficha de casilla vacía:** al pasar por una casilla vacía, la ficha mantiene la plataforma y dice dónde está ("Caja 1 · fila 5, columna 1") en lugar de quedarse en una sola línea.
- **Texto legible y ayuda completa:** la pista, el objeto, el lugar, los estados, la línea de texto, los mensajes y el selector de entrenador pasan a Signika; la ayuda explica flechas, Enter o arrastrar, Esc, doble clic y RePág/AvPág. En español, "Party" pasa a ser "Equipo". El nombre ya no arrastra "(Lvl. 10)".

## [0.105.1] — 2026-12-04

- **El grito de la Pokédex solo lo oye quien lo pulsa:** al tocar el retrato para escuchar el grito de una especie, suena únicamente para ese jugador, no para toda la mesa. Los gritos del combate y de la subida de experiencia siguen sonando para todos.

## [0.105.0] — 2026-12-04

- **La Pokédex no suelta el teclado:** cuando la ventana se redibuja porque otra persona hizo algo (una especie vista en combate, un Pokémon nuevo), el foco vuelve al mismo control: una pestaña bloqueada, un Move, una tarjeta de evolución o los botones de la lista vacía. Si ese control ya no existe, lo recoge la pantalla, así que Esc vuelve a la lista en lugar de cerrar la ventana y las letras no llegan al mapa. Los tooltips ya no se quedan pegados al cerrar la ayuda o la ventana.
- **Evoluciones ramificadas claras:** cuando una especie evoluciona en varias (Eevee), una sola flecha "desde Eevee" encabeza una rejilla de tarjetas, cada una con su condición debajo; ya no parece que una evolución lleve a la de al lado. La especie abierta se desplaza a la vista.
- **Texto legible:** la ayuda, los avisos, la línea de recuento, las condiciones de evolución, las etiquetas de los filtros y los desplegables pasan a Signika; la fuente pixel queda en nombres, números, pestañas y chips. Los chips de tipo de la lista suben a 13 px.
- **La lista del GM separa lo que el grupo no ha visto:** esas filas aparecen con el sprite atenuado, y el filtro Estado tiene la opción "No vistos" (solo para el GM).
- **Filtros activos a la vista:** con el panel de filtros plegado, cada filtro activo se muestra como un chip con su × para quitarlo; mientras la lista está filtrada o buscada, la barra de progreso se oculta junto con el recuento.

## [0.104.0] — 2026-12-04

- **Las condiciones de evolución siempre a la vista:** en la pestaña Evoluciones cada flecha dice qué hace falta para evolucionar (nivel, objeto, Move, hora…) aunque el grupo todavía no haya visto ni capturado esa especie; la especie sigue apareciendo como desconocida.

## [0.103.3] — 2026-12-04

- **La Pokédex se minimiza:** al minimizarla (doble clic en la cabecera) la ventana se reduce a su barra de título, en lugar de quedarse a tamaño completo y vacía.

## [0.103.2] — 2026-12-04

- **La Pokédex se desplaza con fluidez desde el primer momento:** los sprites de la lista se decodifican aparte, sin frenar el dibujo de la ventana; al desplazarse por primera vez la lista del GM pasa de unos 36 a unos 144 fotogramas por segundo.

## [0.103.1] — 2026-12-03

- **Prueba del Planificador de encuentros sin fallos al azar:** la prueba de los rangos con dificultad fija ya no mide al boss contra "Mortal", porque desde la 0.72.0 el boss apunta a su probabilidad de ganar; con 2 jugadores menos de 1 tirada de cada ~126 llegaba a Mortal y la prueba fallaba 1 vez de cada ~20. La prueba del boss del Planificador cubre ahora también a un grupo de 2 jugadores.

## [0.103.0] — 2026-12-03

- **La ficha se viste del tipo de la especie:** iconos, medidores y sellos toman el color de su primer tipo (naranja en Charizard, verde en Bulbasaur); los tipos oscuros se aclaran para que se lean sobre la pantalla negra.
- **Estadísticas como un aparato de medida:** CA, PG, dado de golpe, SR y nivel mínimo en indicadores grandes; las seis características como barras segmentadas que se cargan al abrir, con la marca "TS" en las tiradas de salvación en que es competente; debajo, velocidades y sentidos con su icono y las competencias en habilidades.
- **Datos con más que leer:** un medidor de tamaño, la proporción de machos y hembras en una barra (o "Sin género") y las regiones, biomas y grupos huevo como etiquetas, con la región de origen marcada.
- **Cada habilidad con su sello:** un rombo con estrella; el de la habilidad oculta, rojo y discontinuo, con la etiqueta "Oculta".

## [0.102.0] — 2026-12-03

- **Tab recorre los botones de la Pokédex:** antes no avanzaba desde un botón y además cambiaba la vista de la escena detrás de la ventana. Con la ayuda abierta, Tab se queda en su botón Cerrar.
- **El buscador ya no se encoge:** guarda sitio para un nombre (antes se quedaba en "Busc") y las cifras bajan a su propia línea, sobre la barra.
- **Una sola línea de progreso:** "73 capturados · 4 solo vistos · 6 % de la Pokédex"; con una búsqueda o un filtro, "Mostrando X de N" ocupa su lugar en vez de sumarse debajo.
- **Los textos largos se leen mejor:** las descripciones de especies, movimientos y habilidades van en una fuente de texto; la fuente pixel queda para nombres, números, pestañas y chips.
- **Las evoluciones sin ramas van de izquierda a derecha,** así una familia de tres etapas cabe sin desplazarse.

## [0.101.0] — 2026-12-03

- **Anterior y siguiente dicen dónde estás:** con la lista acotada por una búsqueda o un filtro, la ficha muestra "2/7" junto al nombre, y las flechas se apagan cuando no hay otra especie a la que ir.
- **Los tooltips ya no tapan el nombre:** las pestañas no llevan tooltip (ya muestran su nombre) y el del grito sale hacia abajo.
- **Se ve dónde está el teclado:** tras un clic en una parte vacía, la fila sobre la que actúan las flechas lleva un borde discontinuo.
- **Las cifras cuadran:** "Capturados 73 · Solo vistos 3 · de 1143 (6 %)"; un jugador ve "Mostrando 1 de 76 registrados". En la lista, un nombre solo visto es un tono más tenue que uno capturado.
- **Franja del GM:** "Visto" y "Capturado" pasan bajo el retrato como interruptores con su luz encendida o apagada, y al usarlos un aviso dice qué cambió para el grupo.
- **Datos clasificados:** en una especie solo vista, las demás pestañas siguen a la vista con candado, y la ficha lista lo que capturarla desbloquearía tras barras de censura con un sello "Datos clasificados".
- El tamaño pasa a la lista de datos junto a regiones, biomas y grupos huevo.

## [0.100.0] — 2026-12-03

- **La lista se maneja con el teclado desde cualquier sitio:** tras un clic en una parte vacía, las flechas, Inicio/Fin, escribir un nombre o teclear un número siguen moviendo la selección; al abrir la Pokédex el foco ya está en la especie elegida.
- **Buscar por número:** "25" o "#025" encuentra a Pikachu, además de buscar por nombre.
- **Cuando la búsqueda no encuentra nada lo explica:** un botón "Borrar búsqueda" junto a "Quitar filtros", y en la vista de jugador un aviso de que solo aparecen las especies registradas.
- **Cada fila muestra sus tipos** a la derecha, sin abrir la ficha.
- **Ayuda de atajos:** el botón "?" (o la tecla ?) abre una lista de atajos y la leyenda de las marcas (capturado, visto, sin registrar); Esc la cierra.
- **Menos saltos:** la línea "Mostrando X de N" guarda su sitio aunque no se vea, los tramos sin registrar son más bajos y los tooltips de pestañas y grito salen hacia arriba.

## [0.99.0] — 2026-12-03

- **La Pokédex recuerda dónde la dejaste:** al cerrarla y reabrirla vuelve a la misma especie, pestaña, búsqueda, filtros y orden.
- **El teclado ya no se escapa:** un clic en una parte vacía de la ventana deja el foco en la pantalla, así Esc vuelve a la lista en vez de cerrar la Pokédex, y las flechas y `/` siguen funcionando.
- **Las descripciones que los datos solo tienen en inglés lo dicen:** en español llevan una pequeña etiqueta "EN" y un tono más tenue, en lugar de pasar por una traducción.
- **Los tramos sin registrar cuadran:** cuentan números, no formas, y no repiten un número que la lista ya muestra (una forma regional comparte el de su especie).
- **Buscar es más directo:** mientras escribes, la especie que abrirá Enter lleva un borde dorado y "↵", y gana la primera cuyo nombre empieza por lo escrito ("char" → Charmander antes que Chimchar).
- **La lista es más densa:** filas más bajas y la marca de estado junto al nombre; al ordenar por tipo, el encabezado del tipo queda fijo arriba mientras pasan sus especies. Al abrir o cerrar los filtros, la especie elegida sigue a la vista.

## [0.98.0] — 2026-12-03

- **Las pestañas de la ficha siempre muestran su nombre:** seis pestañas iguales, con el icono sobre un nombre corto (Datos · Estad. · Hab. · Movs. · Tipos · Evol.). Ya no se ensancha la elegida ni se mueven las demás al cambiar.
- **La búsqueda lleva a los resultados:** Enter abre la primera especie que coincide y la flecha abajo baja a ella en la lista.
- **Consultar es más rápido:** el escaneo se ve solo al abrir una especie desde la lista; al cambiar de pestaña o pasar a la siguiente especie la página aparece al instante.
- **Los filtros del jugador ofrecen solo lo que el grupo ha registrado,** sin regiones ni biomas que no darían resultados ni adelantarían lo que hay en el mundo. El aviso sin resultados nombra la búsqueda o los filtros.
- **Más español en la ficha:** los objetos de evolución con su nombre de los juegos (Piedra Fuego, Revestimiento Metálico…) y las distancias en pies.
- **Detalles:** el nombre de la especie es un encabezado de segundo nivel, la descripción tiene más interlineado y el último filtro ya no se estira a lo ancho.

## [0.97.1] — 2026-12-03

- **Al ordenar la Pokédex por tipo, cada tipo lleva su encabezado,** así se ve dónde empieza cada grupo. Un encabezado se oculta si los filtros o la búsqueda dejan su grupo vacío.
- **Tocar el retrato avisa si no hay grito,** porque los gritos están desactivados o la especie no tiene archivo, en lugar de no hacer nada.

## [0.97.0] — 2026-12-03

- **Datos muestra dónde vive y cría cada especie:** sus regiones (la nativa primero), biomas y grupos huevo.
- **La lista se puede ordenar** por número (con los tramos sin registrar), por nombre o por tipo.
- **Atajos de teclado:** `/` lleva a la búsqueda desde cualquier parte de la Pokédex, y escribir un número sobre la lista salta a la especie más cercana (2, 5 → #025).
- **Tocar el retrato reproduce el grito de la especie,** si los gritos están activados y el archivo existe. Un altavoz en la esquina lo indica.

## [0.96.0] — 2026-12-03

- **La ficha de la Pokédex reparte mejor el espacio:** los costados del aparato son más estrechos y el retrato ocupa menos, así que la pantalla gana ancho.
- **Bajo el retrato, en todas las pestañas:** si la especie está capturada o solo vista, y sus tipos.
- **Las seis pestañas caben en una fila:** cada una lleva un icono, y cuando la página es estrecha las no elegidas muestran solo el icono (el nombre sigue en el tooltip y para lectores de pantalla).
- **La lista marca el estado de cada especie:** una Poké Ball si está capturada y un ojo si solo se ha visto.
- **La fila elegida es más discreta:** un borde rojo y un fondo tenue en lugar del bloque rojo entero.

## [0.95.0] — 2026-12-03

- **La lista de la Pokédex muestra el progreso del grupo:** "Capturados 73/1143 (6 %) · Vistos 73" y una barra dorada con lo capturado y, más tenue, lo visto sin capturar.
- **Las especies desconocidas ya no llenan la lista de "???":** para los jugadores, cada tramo seguido de especies sin registrar se resume en una fila, por ejemplo "#001–#006 · 6 sin registrar". Esas filas se ocultan al buscar o filtrar, y las flechas las saltan. El DM ve la lista completa como antes.
- **La ficha habla el idioma del módulo:** las características (FUE, DES…), el tamaño y las velocidades usan textos propios en lugar de los de dnd5e, que seguían el idioma de Foundry. Se agrega "Levitar", que antes salía como "hover".
- **Cada característica muestra su modificador** (14 → +2).

## [0.94.0] — 2026-12-03

- **Más pestañas en la ficha de la Pokédex:**
  - **Habilidades:** cada habilidad con su descripción, marcando las ocultas. Salen de la pestaña Estadísticas.
  - **Movimientos:** un selector entre Por nivel, MT y Huevo, con cuántos tiene cada lista. Cada movimiento muestra su nivel o número de MT, tipo y PP, y al abrirlo, qué hace, cómo mejora a niveles superiores, su uso, alcance y duración. Los movimientos huevo salen en orden alfabético. El uso, el alcance y la duración se muestran en español cuando el módulo está en español.
  - **Tipos:** a qué tipos es débil, cuáles resiste y a cuáles es inmune, como los aplica la mesa (una doble debilidad cuenta una vez).
- **Para los jugadores, una especie solo vista muestra únicamente la pestaña Datos,** con un aviso de que al capturarla verán el resto. Las demás pestañas aparecen cuando el grupo la captura. El DM sigue viendo todas.
- **Cada movimiento indica con qué característica se lanza:** abreviada en la fila (FUE/DES) y completa al abrirlo (Fuerza o Destreza), o Ninguna, Cualquiera o Varía según el movimiento.
- Las pestañas pasan a una segunda fila si la ventana es estrecha. Las flechas izquierda y derecha cambian de lista en el selector de movimientos.
- Si la Pokédex se redibuja mientras lees (por ejemplo, porque un jugador captura un Pokémon), la página conserva el desplazamiento y los movimientos abiertos.

## [0.93.0] — 2026-12-03

- **La pantalla de la Pokédex parece una pantalla OLED de verdad:** fondo negro puro en lugar del tablero rojo, bisel de vidrio negro brillante con luz en el borde superior, una rejilla de píxeles muy fina, el reflejo del vidrio en diagonal, sombra en los bordes y un leve brillo propio en el texto y en las líneas doradas. La rejilla y el reflejo no bloquean los clics.

## [0.92.0] — 2026-12-03

- **Los filtros de la Pokédex se muestran y ocultan con un botón "Filtros"** junto a la búsqueda, y empiezan ocultos. Con los filtros ocultos, el botón muestra cuántos hay activos, para que se note que la lista está filtrada.
- **Mejor experiencia de filtrado:** el contador indica "Mostrando N de M" mientras haya una búsqueda o un filtro; los filtros activos se resaltan; "Limpiar filtros" queda desactivado si no hay ninguno y también aparece en el aviso de lista vacía; Esc dentro de los filtros los oculta sin cerrar la ventana.

## [0.91.0] — 2026-12-03

- **Filtros en la lista de la Pokédex:** debajo de la búsqueda hay filtros por estado (vistos o capturados), región, bioma, grupo huevo y tipo, que se combinan entre sí y con la búsqueda por nombre, más un botón para limpiarlos. Una especie que el grupo no ha visto no aparece al filtrar por datos, para no revelar su tipo o su hábitat. Las flechas de la ficha recorren solo las especies que quedan en la lista.

## [0.90.1] — 2026-12-03

- **La Pokédex ya no lista las especies sin imagen,** que salían con una silueta vacía: los 12 Fakemon "unofficial" sin archivo (Aereon, Belseraph, Brawleon, Drakeon, Droideon, Eeveon, Minereon, Pesteon, Rookite, Specteon, Terreon y Toxeon). Tampoco aparecen en las líneas evolutivas, así que Eevee ya no muestra ramas hacia ellas. Una especie sin sprite de token pero con retrato (Zygarde 10%, un Fakemon del Fakemon Studio) sigue saliendo con el retrato.

## [0.90.0] — 2026-12-03

- **La pestaña Evoluciones de la Pokédex muestra un diagrama.** Va de arriba abajo, una fila por etapa, con una flecha y lo que hace falta para evolucionar: el nivel, el Move o el tipo de Move que debe saber, el objeto, el momento del día, el género, la lealtad, o el texto especial de las evoluciones raras. Cuando hay dos condiciones se unen con "+". Las ramas (Eevee, Wurmple…) van una al lado de otra, y si la etapa anterior tiene varias formas se indica desde cuál evoluciona. Un jugador ve "?" en lugar de la condición de una especie que el grupo aún no ha visto.
- **Cambiar de pestaña en la ficha ya no repite el escaneo del Pokémon:** solo aparece la página nueva. El escaneo se mantiene al abrir otra especie.
- **Las casillas de atributos y de habilidades tienen todas la misma altura,** también cuando una habilidad oculta tiene un nombre largo.

## [0.89.0] — 2026-12-03

- **La Pokédex es ahora un aparato del Team Rocket,** inspirado en la Pokédex horizontal de Hoenn de la sexta generación: carcasa negra con una banda roja y detalles dorados, una lente con forma de Poké Ball y la R a la izquierda, y luces y altavoz a la derecha.
- **La pantalla muestra la lista o la ficha, como en el juego.** Al elegir una especie se abre su ficha, con las pestañas Datos, Estadísticas y Evoluciones. Las flechas ‹ › (o ← →) pasan a la especie anterior o siguiente de la lista, también con un filtro de búsqueda activo. "Lista" (o Esc) vuelve a la lista en el mismo sitio.

## [0.88.0] — 2026-12-03

- **Las capturas de la Pokédex ya no se pierden.** Al evolucionar un Pokémon, la Pokédex marca como capturada la evolución y la especie anterior sigue capturada. Pasa lo mismo al liberarlo o borrarlo, al guardarlo en el PC o al cambiarlo a otro jugador. Las capturas las guarda el GM: con un GM conectado se guardan al momento, y al entrar el GM se guardan las de los Pokémon que los entrenadores ya tienen. Si un Pokémon evoluciona o se libera mientras no hay ningún GM conectado, la especie anterior no queda guardada. El GM puede quitar una captura guardada con "Quitar de capturados" cuando ningún entrenador tiene esa especie.
- **Los Pokémon de los entrenadores rivales del GM ya no cuentan como capturados.** Solo cuentan los entrenadores que tienen un jugador como dueño, y el entrenador "test" sigue fuera.
- **Los Pokémon que participan en un combate quedan como vistos,** sean salvajes, de un rival o del grupo. Se registran al empezar el combate y en cada turno. Un combatiente oculto no cuenta hasta que el GM lo muestra. Hace falta un GM conectado.

## [0.87.0] — 2026-12-03

- **El GM puede marcar una especie como capturada en la Pokédex,** con el botón "Marcar como capturado" de la ficha, junto a "Marcar como visto". Sirve para lo que el grupo capturó y ya no tiene, o para lo que se capturó fuera de Foundry. "Quitar de capturados" deshace la marca y la especie vuelve a vista o a "???", como estaba. Las especies que un entrenador tiene ahora no muestran botones: esa captura no se puede quitar a mano.

## [0.86.0] — 2026-12-03

- **La Pokédex tiene animaciones.** La pantalla se enciende al abrirla. Al elegir una especie, una línea roja la escanea mientras la silueta se llena de color, el sprite da un salto y la ficha se imprime de arriba abajo. El sprite de la especie elegida se mueve en la lista, la Poké Ball de las capturadas se sacude y la "R" parpadea de vez en cuando. Si el sistema pide reducir el movimiento, no hay animaciones.
- **Los Pokémon del entrenador "test" ya no cuentan como capturados en la Pokédex.** Si el GM marcó a mano una especie como vista, sigue vista.

## [0.85.0] — 2026-12-03

- **Pokédex nueva, con el diseño Pixel Team Rocket.** Se abre con el botón junto al PC y la Mochila en los controles de tokens, o desde la cabecera de la hoja Pixel del entrenador. Lista todas las especies, oficiales y Fakemon, con su sprite estático. Cada ficha muestra tipos, tamaño, descripción, atributos, CA, HP, velocidades, SR, nivel mínimo, habilidades y la línea evolutiva.
- **Los jugadores solo ven lo que el grupo ha visto o capturado.** El resto sale como "???". Una especie cuenta como capturada si algún entrenador tiene ahora un Pokémon de ella. El GM ve todas y marca a mano las especies vistas con el botón de la ficha.

## [0.84.0] — 2026-12-03

- **Al desplegar un Pokémon con un combate preparado pero sin empezar, llega un susurro con un botón "Tirar iniciativa".** Lo ven el GM y el entrenador del Pokémon. El botón tira la iniciativa del Pokémon y lo añade a ese combate. Si el combate ya empezó, o si el Pokémon entra por un cambio, no sale el susurro.

## [0.83.0] — 2026-12-02

- **Dormido, Paralizado y Congelado muestran el número que salió,** como ya lo hacía la Confusión: "Chequeo de Dormido (con 11 o más despierta): 7 — Snorlax continúa dormido." El mensaje sale cuando Dice So Nice termina de mostrar el dado. Congelado indica también la CD, y ahora espera la animación antes de resolver.

## [0.82.1] — 2026-12-02

- **Al cambiar o retirar un Pokémon se termina todo lo que solo dura en el campo,** igual que al terminar el combate: estados volátiles, concentraciones (Swords Dance, Substitute, un Bind sobre el rival…), modificadores de stats, condiciones de Moves y bloqueos de turno. Antes solo se quitaban los estados volátiles. Los estados no volátiles se mantienen hasta el Centro Pokémon, y los efectos periódicos (Leech Seed…) siguen su propia regla. Baton Pass sigue siendo manual: si se usa, el GM tiene que volver a poner los efectos en el Pokémon que entra.

## [0.82.0] — 2026-12-02

- **Cheerleader inspira a todos los Pokémon aliados,** como dice el rasgo: los Pokémon activos de todos los entrenadores de los jugadores, no solo los del Poké Mentor. Los rivales y los salvajes quedan fuera. El efecto en los Pokémon de otros jugadores lo pone el GM, así que hace falta un GM conectado. Sigue terminando en el siguiente turno de un Pokémon del Poké Mentor. Spirit sigue siendo solo para los Pokémon del Guru.

## [0.81.0] — 2026-12-02

- **El GM puede escribir los usos de Cheerleader que le quedan a un Poké Mentor,** en la misma casilla que los Skill Dice, junto a su botón en el panel del entrenador: un número, o +N / -N. Los jugadores no la ven.
- **Cheerleader y Spirit con daño ahora también suman a los Moves de salvación.** dnd5e solo añadía el bonus a los Moves con tirada de ataque; los que piden salvación y hacen daño se quedaban sin él.

## [0.80.1] — 2026-12-02

- **Los botones de rasgos de camino de la hoja del entrenador ya funcionan todos.** Battle Dice, Directed Strike, Dark Advantage, Body, Spirit, Pokéchef, Field Medic, Pokémon Tracker y Analyst no hacían nada desde la hoja; solo funcionaban desde la hotbar de batalla.

## [0.80.0] — 2026-12-02

- **El GM puede escribir cuántos Skill Dice le quedan a un Hobbyist,** en una casilla junto al botón "Skill Dice" del panel del entrenador: un número, o +N / -N, con el máximo como tope. Los jugadores no ven la casilla. Se siguen recuperando todos con un descanso largo.
- **Los Skill Dice pasan a d8 con Generalist (nivel 9),** como dice el rasgo. Antes seguían en d6 hasta Multitalented (nivel 15), que los sube a d10.

## [0.79.0] — 2026-12-02

- **Al usar Raciones Pokémon, la tarjeta del chat trae un botón "Tirar curación" de 3d6 + 6,** como la Super Potion. No cura sola: el jugador tira cuando quiere y aplica la curación al Pokémon. Las raciones que ya están en las mochilas reciben el botón al cargar el mundo, y Nurse y Tactician suman a esta tirada igual que a las pociones.

## [0.78.0] — 2026-12-02

- **Los PS se pueden escribir en la hoja del Pokémon, como la EXP.** Escribe un número para dejarlos en ese valor, o `+5` / `-5` para sumar o restar. Enter confirma y Esc deshace. Nunca bajan de 0 ni pasan del máximo. Los botones + y - siguen igual.

## [0.77.1] — 2026-12-02

- **Al terminar un combate, todos los Pokémon pierden lo que solo dura en batalla,** también los salvajes que no están vinculados a su actor. Se acaban las concentraciones, Confundido y Retroceso, los modificadores de Moves, las condiciones de Moves (Derribado, Asustado, Apresado, Mean Look…), Safeguard, los bloqueos de turno y lo que dura "hasta el final de su próximo turno". Antes Retroceso solo se quitaba a los combatientes, Confundido no se quitaba a los salvajes no vinculados, las concentraciones seguían activas y solo algunos modificadores se iban.
- **Los estados no volátiles** (Envenenado, Quemado, Paralizado, Dormido, Congelado), estar debilitado y el cansancio **siguen hasta el Centro Pokémon.** Los objetos equipados, las formas, las naturalezas y las Habilidades pasivas no cambian.
- Terminar la concentración de Outrage al acabar el combate ya no deja al Pokémon Confundido.
- El Centro Pokémon ahora también termina las concentraciones y quita las condiciones de combate que quedaran.

## [0.77.0] — 2026-12-02

- **Ilusión también puede copiar a un Pokémon del equipo del entrenador,** aunque no esté en la escena. Al desplegar a Zoroark o Zorua, la lista de formas suma los compañeros de su equipo, con el aspecto de su token prototipo. Si un compañero ya está en la escena, se ofrece como su token, y si ese token está oculto no se ofrece.

## [0.76.1] — 2026-11-21

- **En combates de Entrenador, el recuadro Dificultad muestra cuánto gana el rival** ("Rival gana 62 %") en vez de Fácil, Mortal o Extrema, que ya no distinguían los rangos especiales. La palabra sigue al pasar el ratón.
- **Cada rango sale cerca del centro de su objetivo.** Antes el generador se quedaba con el primer equipo dentro de la franja, así que el Entrenador Guay salía siempre entre 35 y 39 % en vez de cerca de 40. Comprobado con 25 tiradas por rango para un grupo de 4: cada promedio quedó a 1 punto de su objetivo.
- El selector de rango dice "gana el rival lo que elijas" para el boss, en vez de "Mortal".

## [0.76.0] — 2026-11-21

- **Cada rango de Entrenador apunta a cuánto gana el rival,** y el selector lo muestra: Veterano 20 %, Entrenador Guay 40 %, Rival 50 %, Líder de Gimnasio 60 %, Alto Mando 75 %, Campeón 80 % y Leyenda 90 %. El de ruta sigue siendo fácil y el boss conserva su selector. Estos rangos son para combates especiales con mejores recompensas; en las rutas el grupo debería ganar.
- **Rangos nuevos:** Entrenador Veterano y Leyenda. El Veterano y el Entrenador Guay ahora juegan con las Moves de equipo. El Líder de Gimnasio saca a lo más 2 Pokémon más que el grupo a la vez y el Alto Mando 1 más.
- **Una sola curva de victoria para todos los rangos,** ajustada con 640 encuentros simulados. Cuenta también cuántos niveles le saca el rival al grupo. El panel de pasos ahora dice "Gana el rival ≈ X %" para cualquier rango con objetivo.
- **Las simulaciones siguen una regla nueva:** un entrenador sin Pokémon en pie usa un objeto en uno de sus Pokémon o en el de un aliado al empezar cada ronda. Comprobado con encuentros nuevos para un grupo de 4: el rival ganó Veterano 22 %, Guay 37 %, Rival 53 %, Gimnasio 55 %, Alto Mando 74 %, Campeón 86 % y Leyenda 91 %. El boss gana algo más de lo pedido: 59 % con 50, 81 % con 70 y 94 % con 90.

## [0.75.0] — 2026-11-21

- **Los Pokémon de los Entrenadores rivales evolucionan según su nivel.** Un Totodile de nivel 15 sale como Feraligatr. Solo cuentan las evoluciones por nivel (y por género), y solo hacia especies que la tirada podía elegir, así que la región, el nivel y el tipo único de un gimnasio se mantienen. "Regenerar equipo" también evoluciona; los Pokémon bloqueados no cambian.
- **La dificultad cuenta la especie del rival:** un Pokémon de SR más alto que el promedio del grupo pesa más que uno del mismo nivel con SR más bajo.
- **El selector de victoria del boss se recalibró con los rasgos y las mochilas de los entrenadores del grupo.** Las simulaciones siguen la regla de acción del entrenador: usar un objeto en su Pokémon o en el de un aliado gasta la acción que comanda a su Pokémon, y las bayas equipadas actúan como reacción. Comprobado de vuelta con bosses nuevos: pedir 50, 60, 70, 80 y 90 % dio un boss que gana el 53, 61, 65, 76 y 91 % en promedio. Cada encuentro por separado varía unos 20 puntos alrededor de ese promedio.
- **Corrección:** Partners (Ranger nivel 9) sumaba la SAB del entrenador a los ataques contra los Pokémon de un Entrenador rival generado por el Encounter Planner, porque no tienen dueño jugador. Ahora solo se suma contra Pokémon salvajes.

## [0.74.1] — 2026-11-21

- **El selector de victoria del boss se recalibró con jugadores que juegan lo mejor posible:** eligen objetivo por amenaza, usan Moves de estado, cambian por emparejamiento y abren con el mejor Pokémon. Con la curva anterior un boss pedido al 60 o 70 % ganaba entre un 35 y un 45 % contra un grupo así; ahora queda a unos 5 puntos del pedido en promedio. Los rivales del boss salen algo más fuertes con el mismo porcentaje.
- **La opción 50 % del boss apunta de verdad al 50 %:** antes seguía la dificultad del rango y, contra un grupo que juega bien, el boss ganaba un 30 %.

## [0.74.0] — 2026-11-21

- **Los extras del rival se guardan con el encuentro:** características +N, cobertura súper eficaz, objetos garantizados, Moves de equipo y Moves de MT. Al reabrir un encuentro de Entrenadores vuelven marcados y la dificultad los cuenta; antes un boss Mortal reabierto marcaba Media. Los encuentros guardados antes de esta versión vuelven sin cambios en los extras.

## [0.73.0] — 2026-11-21

- **"En campo" y "Acciones" se guardan con el encuentro.** Al reabrir un encuentro de Entrenadores, cada Entrenador vuelve con sus Pokémon en campo y sus acciones, y la dificultad de la escalera los cuenta. Los encuentros guardados antes de esta versión vuelven con 1 y 1.
- **Nueva pestaña "Estrategia de encuentro"** en el Encounter Studio, para encuentros de Entrenadores. Muestra el plan táctico que se susurra al GM al generar, guardado con el encuentro para consultarlo en la sesión. Se guarda al generar o actualizar con "Moves de equipo" activado.

## [0.72.0] — 2026-11-21

- **Entrenador boss: "Gana el boss".** Con el rango Entrenador boss aparece un selector con la probabilidad de que el boss gane: 50 % (Mortal, como hasta ahora), 60, 70, 80 o 90 %. "Generar Entrenadores" busca el equipo, los Pokémon en campo y las acciones que dan esa probabilidad contra el grupo detectado.
- La probabilidad sale de 720 configuraciones de boss simuladas contra los Pokémon del grupo. Cambiar de Pokémon cuesta el turno y, si el Pokémon cae, el reemplazo entra en el momento gastando su reacción. Comprobado de vuelta: pedir 60 % da un boss que gana el 59 %, 70 % el 65 % y 90 % el 90 %.
- "Ajustar paso a paso" muestra "Gana el boss ≈ X %" junto a la dificultad actual de un boss.
- Si con el grupo no se llega a la probabilidad pedida, el aviso dice cuánto gana el boss que salió.

## [0.71.1] — 2026-11-21

- **Corrección:** "Regenerar equipo" en un Entrenador con más de 6 Pokémon (un boss) lo dejaba en 6. Ahora mantiene su tamaño.
- **Corrección:** el paso "+1 en campo" de la escalera de dificultad ya no pasa de 6 Pokémon en campo por Entrenador.
- La ayuda de "Acciones" dice que cada acción de más pesa algo más que otro Pokémon en campo (1.25).

## [0.71.0] — 2026-11-21

- **Nuevo rango: Entrenador boss.** Todo el grupo contra un solo Entrenador, como un jefe de D&D: de 6 a 12 Pokémon, hasta 6 en campo a la vez, cada uno en su propia iniciativa y con 1 a 3 acciones por turno. Apunta a Mortal: en los combates simulados el grupo gana la mitad de las veces y pierde un 85 % de sus PG.
- **Acciones por Entrenador:** cada Entrenador tiene un selector "Acciones" junto a "En campo". Cada acción de más pesa en la dificultad como 1.25 Pokémon en campo. Con más acciones o más Pokémon en campo, el boss pasa a Extrema.
- **Equipos de hasta 12 Pokémon** para los rivales (el tamaño de equipo y "Pokémon / Entrenador"). Los jugadores siguen con 6.
- **Susurro:** si los Pokémon de un Entrenador tienen más de una acción, el plan táctico lo dice: elige cada acción después de ver la anterior, y la acción adicional y la reacción siguen siendo una.

## [0.70.0] — 2026-11-21

- **Dificultad calibrada con combates simulados:** se simularon miles de combates de los Pokémon del grupo contra los rivales del planificador, con la economía de acción de poke5e, estados, bayas y cambios de Pokémon. Con eso:
  - Los Moves de equipo pesan ×1.45 en la dificultad en lugar de ×1.1: son lo que más sube un combate.
  - Cada rival en campo de más sobre los del grupo pesa más que antes (exponente 0.7 por encima de la paridad).
  - Nuevo nivel **Extrema** desde 3: el grupo gana menos de la mitad de las veces. Pone techo a Mortal, también en los encuentros salvajes: un Mortal ya no pasa de 3. Ningún rango lo busca y no aparece entre las dificultades de un encuentro salvaje.
  - En los combates simulados, cada rango cae donde dice: Ruta pierde un 9 % de PG, Entrenador Guay un 22 %, Líder de Gimnasio y Alto Mando cerca del 60 % (ganan más de 8 de cada 10) y Campeón un 84 % (gana menos de la mitad).
- **Tope de Pokémon en campo por rango:** en automático, todos los Entrenadores de un Líder de Gimnasio o del Alto Mando sacan a la vez como mucho tantos Pokémon como el grupo. El Campeón puede sacar 2 más. Si eliges el número a mano, se respeta.
- **Control:** su Move clave ahora inflige un estado de verdad (paralizar, dormir, quemar, envenenar, congelar o confundir). Ya no sale Snatch ni un Move que solo asusta.

## [0.69.2] — 2026-11-21

- **Corrección:** en poke5e, Intimidate no actúa al entrar: da desventaja a un ataque enemigo una vez por descanso corto. El susurro ya no lo pone de líder y dice que lo guarde para el ataque más fuerte contra su equipo. Las habilidades Surge tampoco cuentan como de entrada. Solo abren por habilidad los que traen clima (Drizzle, Drought, Sand Stream, Snow Warning).

## [0.69.1] — 2026-11-21

- **Corrección:** si un Entrenador saca todo su equipo a la vez, el susurro dice "Salen todos a la vez" en lugar de guardar al As para el final.

## [0.69.0] — 2026-11-21

- **El As:** el Pokémon más fuerte de cada Entrenador es su As. La composición lo muestra junto al plan, y el susurro lo marca y lo deja para el final.
- **Orden de salida:** el susurro dice quién sale primero (o quiénes salen juntos, según los Pokémon en campo), quién entra al caer alguno y que el As entra al final. Abre el que tiene una habilidad de entrada (Intimidate, Drizzle, Drought, Sand Stream, Snow Warning, los Surge) o Fake Out; si no hay, el Preparador o el Control.
- **Barredor:** un rol nuevo para el Pokémon con un Move que lo potencia (Swords Dance, Dragon Dance, Nasty Plot). Se potencia en su primer turno y después barre con su STAB. Los Moves que dan un penalizador al rival (Charm, Sand Attack) o que confunden (Swagger, Flatter) no cuentan.
- **Baya del As:** con "Objetos garantizados", el As de cada Entrenador lleva una Sitrus Berry (Oran Berry hasta nivel 5), salvo que ya lleve un objeto.
- **Move sorpresa:** si el As tiene un Move súper eficaz contra el grupo que no es de su tipo, el susurro lo marca para usarlo cuando el grupo no lo espere.
- **Objetivos:** el susurro dice a quién atacar: Atacantes, Barredor y As rematan al más herido; Control duerme o paraliza al más sano o al más peligroso. Con varios en campo, avisa que no gasten dos ataques en un Pokémon que uno solo ya deja KO.
- **Corrección:** con "Objetos garantizados", el objeto que muestra la composición era el que se sorteaba de nuevo al crear el encuentro. Ahora el Pokémon lleva el que se ve.

## [0.68.0] — 2026-11-21

- **Adaptar estrategia:** el plan de cada Entrenador tiene un botón que elige los Moves de equipo para los Pokémon que el GM puso a mano, sin volver a tirar el equipo. Las filas bloqueadas conservan sus Moves.
- **Cambios parciales:** con Moves de equipo activos, volver a tirar el equipo de un solo Entrenador, añadirle un Pokémon o cambiar el nivel de uno vuelve a repartir los roles de ese equipo. Los Pokémon bloqueados y los otros Entrenadores no cambian.
- **Objetos por tipo:** los objetos que potencian un tipo (Mystic Water, Charcoal, las Gemas, los Cristales Z, Black Sludge) solo van a un Pokémon de ese tipo, tanto en "Objetos garantizados" como al crear el encuentro.
- **Corrección:** al buscar y añadir un Pokémon, cada clic añadía una copia por cada vez que el planificador se había redibujado. Ahora añade uno.
- **Corrección:** el botón "Detectar grupo" ya no se corta con la ventana angosta.
- **Roles:** un Pokémon cuenta como Control si tiene un estado real (dormir, paralizar…) o dos Moves de apoyo, no solo por Sand Attack o Leer.

## [0.67.0] — 2026-11-21

- **Encounter Planner, Moves de equipo:** el paso "Mejores Moves" ahora se llama "Moves de equipo" y ya no elige solo el ataque con más daño. Cada Pokémon toma un rol en el equipo de su Entrenador: Atacante (STAB y cobertura), Preparador (pone un clima o terreno que potencie a su propio equipo, nunca uno que lo dañe, y suma un buff), Control (estados, debuffs, curación o Protect) o Presión (ataques con acción adicional o reacción, y trampas de entrada). Cada equipo pone un solo clima o terreno, intenta no repetir el mismo estado y reparte la cobertura contra las debilidades del grupo entre sus Pokémon. Ningún Pokémon lleva dos Moves de concentración. Los Moves con pocos PP o con un turno de carga o de recarga (Hyper Beam, Solar Beam, Overheat) pesan menos, y entre los mejores se elige uno al azar. Con "Moves de MT" las MT se suman a las opciones de cada rol. La composición muestra el rol junto a los Moves de cada Pokémon. Los encuentros ya creados conservan sus Moves hasta que se vuelven a tirar.
- **Moves de equipo en los extras:** se activan con su casilla junto a Cobertura y Objetos, y vienen activados en Líder de Gimnasio, Alto Mando y Campeón. Al generar Entrenadores con la casilla activa, los Moves se eligen enseguida. Al desactivarla, los Moves de las filas no bloqueadas se vuelven a elegir al crear el encuentro.
- **Plan táctico:** cada Entrenador muestra su plan en la composición (Preparador, Control, Presión y Atacante, con sus Pokémon). Al generar el combate, el GM recibe por susurro el plan con el Move clave de cada Pokémon y los tres tipos que más dañan al grupo.
- **Detectar grupo:** los tipos a los que es débil el grupo quedan ordenados por cuántos de sus Pokémon dañan, así la cobertura reparte primero los que más golpean.

## [0.66.0] — 2026-11-11

- **Transiciones de escena:** cada transición elige al azar el tipo de ball (Poké Ball, Super Ball, Ultra Ball, Master Ball u Honor Ball), y todos los jugadores ven la misma. Hay tres transiciones nuevas al estilo de GBA: franjas, espiral y mosaico, que terminan con la ball girando en el centro de la pantalla. También está la R del Team Rocket, que gira y crece sobre un fondo negro; "Aleatoria" no la elige, hay que escogerla a propósito. El selector de la escena ahora se llama "Transición de escena".

## [0.65.1] — 2026-11-11

- **Transiciones de escena:** "Ver escena" y "Traer jugadores a la escena" también muestran la Pokéball, no solo activar. Son más lentas (1,4 s para cerrarse y otro tanto para abrirse, ajustable en "Poke5e - Duración de la transición de escena") y ya no se traban mientras carga el mapa. Ya no tapan el chat ni el resto de la interfaz: las Pokéballs cubren todo el mapa, también detrás de la barra lateral, y la interfaz queda por encima. Al activar una escena con transición "Aleatoria", todos ven la misma.

## [0.65.0] — 2026-11-11

- **Transiciones de escena:** al activar una escena, todos ven una Pokéball que tapa la pantalla mientras carga el mapa nuevo y se abre cuando está listo. Hay tres: la Pokéball que crece, la lluvia de Pokéballs y la Pokéball que se cierra, o una al azar. Se elige una por defecto en los ajustes del módulo y cada escena puede cambiarla en su configuración ("Transición Pokéball"). "Ver escena" no la muestra. Para macros o Regions: `game.modules.get("poke5e-local").api.changeScene("Ciudad Carmín", "close")`. Quien tenga activado "reducir movimiento" en su sistema ve un fundido a negro.

## [0.64.1] — 2026-11-06

- **Mochila:** el dinero funciona como en la hoja de D&D 5e. Al escribir `+5` o `-5` y pulsar Enter, se suma o se resta; `5` o `=5` fija el valor. Nunca baja de cero.

## [0.64.0] — 2026-11-05

- **Poké Balls:** ya no capturan solas. Usar una gasta la ball y publica su tarjeta en el chat, sin pedir objetivo ni tirar nada. La tirada de captura y mover al Pokémon al equipo o al PC quedan en manos de la mesa.

## [0.63.2] — 2026-11-05

- **Hoja Pixel de entrenador:** los íconos de estado de los Pokémon ya no se ven gigantes en la tarjeta de combate.
- **Tipografía de las hojas Pixel, el PC y la Mochila:** Jersey 25 reemplaza a Pixelify Sans, con números más fáciles de leer (el 5 ya no parece una S). Va incluida en el módulo con su licencia OFL.

## [0.63.1] — 2026-11-05

- **PC y Mochila:** las dos ventanas se adaptan a pantallas pequeñas. Las casillas y el retrato se achican según el alto y el ancho disponibles, así que en una laptop se ve todo sin desplazarse. Por debajo de 800 px de ancho, la tarjeta y el almacenamiento se apilan en una sola columna con desplazamiento. En pantallas grandes se ven igual que antes.

## [0.63.0] — 2026-11-05

- **Habilidades:** Ilusión (Zorua, Zoroark) automatizada. Al lanzar o cambiar a uno de ellos, una ventana le pregunta a quien lo despliega si quiere usarla y qué Pokémon de la escena copiar. Su token sale con el nombre, la imagen y el tamaño de ese Pokémon, y el combat tracker, el chat, el retrato de las tarjetas, el aviso de despliegue y el grito también lo muestran; solo su dueño y el GM reciben el aviso del uso. Se puede usar sin límite de veces. Termina al recibir daño de un movimiento, al pasar una hora de tiempo del mundo o al retirarlo, y el token recupera su aspecto.

## [0.62.0] — 2026-11-05

- **Objetos:** 92 objetos nuevos en el catálogo, con su imagen del juego y reglas adaptadas a 5e: los que faltaban para evolucionar (Metal Alloy, los dos pergaminos de Kubfu, Leader's Crest y las manzanas de Applin), 18 gemas, 15 bayas, 21 mentas, Repel, Poké Doll, Fluffy Tail, PP Max, Rare Candy, Soothe Bell, Quick Powder y 22 objetos valiosos y fósiles, en su propia carpeta del compendio.
- **Gemas:** al tirar daño de un movimiento de su tipo suman el doble de la competencia y se consumen solas, también si el Pokémon las tenía prestadas del entrenador.
- **Quick Powder:** un Ditto que lo lleve gana 10 pies de velocidad. **Figy, Aguav e Iapapa** curan con el botón «Consumir baya».

## [0.61.0] — 2026-11-05

- **Objetos:** 38 objetos que mostraban el ícono por defecto ahora tienen su imagen del juego, entre ellos los caramelos, Tera Orb, Pokédex, Dynamax Band y los objetos de evolución de Sinistea y Poltchageist. También se actualizan las copias que ya estaban en fichas de actores o en el mundo, sin tocar las imágenes personalizadas.

## [0.60.0] — 2026-11-05

- **Mochila:** nuevo botón «Crear objeto» en el bolsillo Equipo, para quien es dueño del entrenador, también los jugadores. Se elige nombre y tipo (botín, equipo, arma, consumible o herramienta), y se abre la ficha del objeto para completarlo.

## [0.59.0] — 2026-11-05

- **PC y Mochila:** íconos propios en pixel art con una Poké Ball: un monitor para el PC y una mochila roja. Se ven en la barra de la escena, en el título de cada ventana y en los botones de la hoja Pixel.

## [0.58.1] — 2026-11-05

- **Mochila:** con muchos objetos las casillas ya no se pisan unas con otras, y cada clic selecciona el objeto correcto. La ventana mide lo mismo en todos los bolsillos.
- **Mochila:** cambiar una cantidad o equipar un objeto ya no devuelve la lista arriba del todo. Se sigue en la misma fila; al cambiar de bolsillo o de entrenador sí vuelve al inicio.
- **Mochila:** con varios entrenadores, la tarjeta del objeto llega hasta abajo, a la misma altura que la columna derecha.

## [0.58.0] — 2026-11-05

- **Hoja de entrenador, diseños Pixel:** nuevo botón del PC junto al de la Mochila.

## [0.57.0] — 2026-11-05

- **Hoja de entrenador, diseños Pixel:** las características pasan a la pestaña Detalles, bajo Idiomas, y la pestaña Pokémon gana espacio.
  El retrato es más alto y llena su marco, y ya no se muestran los dados de golpe.
- **Hoja de entrenador, diseños Pixel, chips:** los tipos de Pokémon usan los mismos colores que el PC y la hoja de Pokémon; antes salían sin color.
  Los chips de Detalles son rectos como el resto de la hoja, y las inmunidades se leen mejor.

## [0.56.0] — 2026-11-05

- **Hoja de entrenador:** se quitan la sección PC y el botón «Al PC», también en la hoja clásica. Esos movimientos se hacen ahora en la ventana del PC.
- **Hoja de entrenador, Pixel Team Rocket:** diseño más ordenado. Fondo liso, paneles con un solo borde, y el latón queda para lo que se puede pulsar. El rojo marca la pestaña activa y el nivel, y «Desplegar» solo se pone rojo al pasar el mouse. El rango cabe en una línea junto a su etiqueta, y desaparece el nivel repetido del entrenador en la pestaña Pokémon.

## [0.55.1] — 2026-11-05

- **Hoja de entrenador, diseños Pixel:** ya se puede arrastrar por toda la pantalla y abre con su ancho completo. Antes se quedaba pegada al borde izquierdo o se movía muy poco de lado.

## [0.55.0] — 2026-11-05

- **Mochila:** nueva ventana para los objetos del entrenador, con el aspecto del PC. Se abre desde los controles de token o
  desde la hoja Pixel. Tiene bolsillos de Poké Balls, Medicina, Bayas, Objetos y Equipo, y muestra el dinero y la party.
  Desde ella se usan, equipan y tiran objetos, se cambian cantidades y se dan objetos a un Pokémon o se recuperan.
  También funciona con la hoja clásica.
- **Hoja de entrenador, diseños Pixel:** nueva opción «Poke5e - Hoja de entrenador», que elige el DM para toda la mesa y
  recarga el mundo. Clásica sigue siendo la opción por defecto. Pixel Base y Pixel Team Rocket son una hoja nueva y más
  pequeña con las pestañas Pokémon, Detalles y Rasgos, y una lista de efectos en la barra lateral.
  No incluye Inventario, Hechizos, Biografía, Favoritos, Inspiración ni la barra de XP del entrenador.

## [0.54.0] — 2026-11-05

- **Hoja de Pokémon, Pixel Team Rocket:** nuevo diseño en «Poke5e - Hoja de Pokémon», igual a la hoja compacta pero de noche:
  negro, rojo y latón como la hoja de entrenador, con la R en la pared del escenario.
- **Hoja de Pokémon, Pixel Base:** la hoja «PC (compacta)» pasa a llamarse así.
- **Hoja de Pokémon, ajuste:** el diseño ahora lo elige el DM para toda la mesa, ya no cada jugador. Hay que volver a elegirlo una
  vez, porque arranca en «Clásica».

## [0.53.0] — 2026-11-05

- **Hoja de Pokémon, diseño PC:** nueva opción «Poke5e - Hoja de Pokémon», por jugador. La hoja «PC (compacta)» usa el papel,
  la tipografía y el escenario de la PC: una ficha fija con sprite, tipos, naturaleza, HP y EXP, y los demás paneles en las
  pestañas Combate, Estadísticas y Datos. La hoja clásica sigue igual y es la opción por defecto.

## [0.52.1] — 2026-11-05

- **README:** añade capturas de la PC, las hojas de Pokémon y entrenador, el importador, el planificador de encuentros y
  Fakemon Studio, en `assets/screenshots/`.

## [0.52.0] — 2026-11-05

- **PC Pokémon, EXP:** la ficha muestra una barra de EXP bajo la de HP, con la EXP total y la que pide el siguiente nivel.
  Al elegir un Pokémon se llena la barra de EXP; la de HP ya no se anima.
- **PC Pokémon, animaciones:** el salto y el llenado ya no se repiten cada vez que la ventana se redibuja con el mismo Pokémon
  elegido; solo salen al elegir otro.

## [0.51.0] — 2026-11-05

- **PC Pokémon, animaciones:** la pantalla se enciende al abrir, la caja se desliza al cambiar, el Pokémon elegido da un
  salto mientras se llena su barra de HP, y los sprites reaccionan al cursor, tiemblan al tomarlos y rebotan al soltarlos.
  Las estrellas de los shiny parpadean. Todo se mueve por pasos, como un sprite, y se apaga si el sistema pide reducir el
  movimiento.
- **PC Pokémon, ventana:** vuelven los iconos de ⋮ y × de la barra de título, que la tipografía pixelada había roto. El
  título usa la fuente de Foundry.

## [0.50.0] — 2026-11-05

- **PC Pokémon, cajas:** cada entrenador tiene 8 cajas de 30 casillas, cada una con su fondo. Si alguien tuviera más de 240
  Pokémon en el PC, aparecen las cajas que hagan falta.
- **PC Pokémon, tipografía:** la ventana usa Pixelify Sans, incluida en el módulo con su licencia OFL en
  `assets/fonts/pixelify-sans/`, así que no depende de internet.

## [0.49.1] — 2026-11-05

- **PC Pokémon, sprites:** el sprite de la vista previa ya no flota sobre la plataforma. Cada imagen deja un margen distinto
  bajo los pies, así que ahora se baja o se sube hasta tocarla.

## [0.49.0] — 2026-11-05

- **PC Pokémon, diseño:** la ventana es más ancha y parece la pantalla de un PC del juego: paneles de papel con contorno
  de tinta y esquinas rectas, un patrón distinto de fondo por caja, un escenario de hierba bajo el sprite, barra de HP de
  batalla, bandeja de party con la silueta de la Poké Ball en los Pokéslots vacíos y un cuadro de texto abajo.
- **PC Pokémon, tipos:** la vista previa muestra los tipos en chips de colores.
- **PC Pokémon, nombres:** ya no repite el nivel cuando el nombre del actor lo trae, como "Eevee (Lv. 6)".

## [0.48.0] — 2026-11-05

- **PC Pokémon, mover:** ya no es solo de lectura. Cada entrenador tiene varias cajas (las que usa, más una vacía) y un
  selector para cambiar de entrenador. Los Pokémon se mueven entre casillas, cajas y party, arrastrando con el ratón o
  con "Mover" y Enter; si la casilla está ocupada, intercambian lugar. No se puede pasar del límite de Pokéslots ni sacar
  de la party a un Pokémon desplegado. Las posiciones se guardan en el entrenador.
- **PC Pokémon, vista previa:** agrega HP, debilitado, estados, objeto equipado, shiny y si está desplegado.
- **PC Pokémon, aspecto:** cada caja tiene su fondo, las casillas muestran un cursor, y los debilitados y shiny se
  distinguen en la cuadrícula.

## [0.47.0] — 2026-11-05

- **PC Pokémon:** botón nuevo en los controles de Tokens, para GM y jugadores. Abre una ventana al estilo de las cajas de
  los juegos clásicos: una caja por entrenador (con páginas de 30 si no caben), la party abajo y una vista previa con
  sprite, nivel, tipos y "Abrir ficha". El GM ve todos los entrenadores y cada jugador solo los suyos. Es de solo lectura
  y usa los sprites estáticos. Con teclado: flechas para moverse, RePág/AvPág para cambiar de caja, Enter para abrir la ficha.

## [0.46.4] — 2026-11-05

- **Recompensa de XP:** al pulsar "Recibir" ya no vuelve a aparecer al final del chat una tarjeta de recompensa antigua
  del mismo Pokémon. Solo se refrescan las tarjetas cargadas en el chat; las antiguas muestran su estado al subir hasta
  ellas.

## [0.46.3] — 2026-10-29

- Los mensajes de los riders de Moves y de condiciones (Clear Smog, Incinerate, curas de estado, Purify, Salt Cure,
  salvaciones para librarse) llevan el mismo estilo que los demás mensajes automáticos del módulo.

## [0.46.2] — 2026-10-29

- **Mensajes del módulo en el chat:** los mensajes automáticos (estados, Habilidades, clima, objetos equipados) llevan
  una franja de color a la izquierda y un fondo suave, para distinguirlos de los mensajes de los jugadores. El texto
  mantiene el color del chat, así que se lee en modo claro y oscuro. Estilos nuevos en `styles/chat.css`.

## [0.46.1] — 2026-10-29

- **Mensajes de estados:** el chequeo de Confusión ahora dice qué número salió y qué significa
  (`Chequeo de Confusión: 3 — … no puede moverse ni realizar acciones este turno`), también con 1 y 2, que antes
  pasaban directo a Struggle sin explicarlo. Las tiradas de Dormido, Paralizado y Shed Skin dicen en su título qué
  número hace falta.

## [0.46.0] — 2026-10-29

- **Curación con clima y terreno:** Synthesis duplica sus dados con sol, Shore Up suma MOVE otra vez en tormenta de
  arena y Floral Healing en Terreno de Hierba.
- Synthesis, Shore Up y Floral Healing no traían su fórmula de curación en los datos; ahora la traen, con sus dados
  por nivel. Los Pokémon que ya los tenían deben volver a aprenderlos para que la ficha tire la curación.

## [0.45.0] — 2026-10-29

- **Moves con clima y terreno:** Solar Beam y Solar Blade (sol) y Electro Shot (lluvia) suman MOVE otra vez;
  Hydro Steam (sol) y Psyblade (Terreno Eléctrico) tiran con ventaja; Expanding Force suma 1d6 en Terreno Psíquico;
  Terrain Pulse toma el tipo del terreno; Misty Explosion hace la mitad si su usuario tiene menos de la mitad de PG y
  no está en Terreno Brumoso. Steel Roller e Ice Spinner quitan el terreno, y Steel Roller solo se puede usar con uno
  activo. El terreno solo cuenta para el usuario si está en el suelo.
- Grassy Glide y Rising Voltage quedan como manuales: mover la ficha y elegir los objetivos es cosa del jugador.

## [0.44.8] — 2026-10-29

- **Limpieza:** el HTML de la ventana del Encounter Planner (unas 1.400 líneas de `_renderHTML`) pasa a
  `renderPlannerContent` en `encounter-planner-markup.mjs`. La ventana solo calcula el grupo, los extras, los pasos
  y la dificultad, y se los pasa. El HTML que sale es el mismo y ahora tiene un test.

## [0.44.7] — 2026-10-29

- **Limpieza:** los listeners del Encounter Planner, que estaban todos en `_onRender` (unas 1.670 líneas), pasan a
  diez métodos, uno por sección del panel: pestañas, encuentros guardados, nombre y ubicación, tirada salvaje,
  grupo, tirada de Entrenadores, Entrenadores, filas de Pokémon, opciones de creación y acciones. El código se movió
  sin cambios.

## [0.44.6] — 2026-10-29

- **Limpieza:** las tiradas del Encounter Planner (encuentro salvaje, Entrenadores por rango, reroll de un equipo
  y las opciones para crear el encuentro) pasan a `encounter-planner-generation.mjs`, sin depender de la ventana y
  con tests. La ventana solo junta lo que eligió el GM, pide la tirada y avisa del resultado. Las tiradas no
  cambian.

## [0.44.5] — 2026-10-29

- **Limpieza:** el Encounter Planner se separa por tarea. `encounter-planner.mjs` queda solo con la ventana;
  los datos del encuentro van a `encounter-planner-data.mjs`, el HTML a `encounter-planner-markup.mjs` y el
  scroll y el foco a `encounter-planner-ui-state.mjs`. El código se movió sin cambios y ahora tiene tests.

## [0.44.4] — 2026-10-29

- **Limpieza:** 104 copias de helpers pasan a ser una sola cada una: el idioma (`i18n.mjs`), quién corre la
  automatización y cómo se encuentra el Actor de un UUID (`foundry-runtime.mjs`), los ids (`ids.mjs`), los
  redondeos de daño (`numbers.mjs`) y `assertPokemon`. Son unas 2.100 líneas menos.
- **Idioma:** si el ajuste de idioma aún no está registrado, todas las ventanas usan español. Antes algunas
  daban error.

## [0.44.3] — 2026-10-29

- **Desplegar Pokémon:** si tu rol de Foundry no puede crear Tokens, el aviso sale antes de elegir dónde
  desplegar, con el mismo mensaje que ya usaba Retirar. Antes Foundry rechazaba el Token con un error genérico.
- **Limpieza:** el lint queda sin errores. Se borran dos funciones que nunca se llamaban y parámetros sin uso, y
  los hooks devuelven `true` de forma explícita cuando dejan seguir la acción. El juego no cambia.

## [0.44.2] — 2026-10-28

- **Chat seguro:** antes de guardar un mensaje se le quita lo que podría ejecutar código (`<script>`, `<iframe>`,
  atributos `on…` y enlaces `javascript:`). Un nombre de Pokémon u objeto escrito con HTML ya no corre en el
  navegador de los demás. Los mensajes normales no cambian.
- **Recompensa de XP:** cada parte de la carta la recibe una sola persona: el dueño del Pokémon, o el GM solo si
  ningún jugador dueño está conectado. Antes, si el jugador y el GM pulsaban a la vez, la XP podía entrar dos veces.
- **Limpieza:** las 26 copias de `escapeHtml` pasan a ser una sola, en `scripts/html.mjs`.

## [0.44.1] — 2026-10-27

- **Tope de nivel:** un Pokémon al nivel de su Entrenador ya no gana XP (antes llenaba la barra hasta el nivel
  siguiente). Por debajo del tope, la XP llega justo hasta poder subir al nivel del Entrenador y el resto se pierde.
  La animación de la recompensa muestra solo la XP que de verdad entra y avisa de la pérdida.

## [0.44.0] — 2026-10-22

- **Derribado automático:**
  - Al fallar la salvación: Rock Slide, Surf, Waterfall, Syrup Bomb e Hydro Cannon.
  - Al acertar y fallar la salvación: Body Slam, Low Sweep y Thunderous Kick.
  - Con un natural alto: Headbutt e Icy Wind (18+), Grass Knot (19+).
  - Al acertar: Smack Down (solo cuenta contra criaturas elevadas; si no lo estaba, quítalo).
- **Spirit Shackle / Thousand Waves:** el objetivo no puede ser cambiado ni retirado mientras el usuario siga en
  combate (quita el efecto cuando salga).
- **Grass Knot:** dados dobles contra objetivos Grandes o mayores.
- Quedan manuales los empujones, cargas, intercambios y reacciones de este bloque; Trick, Switcheroo y Spectral
  Thief pasan a mecánicas especiales.

## [0.43.0] — 2026-10-22

- **Curación:**
  - **Milk Drink, Moonlight y Morning Sun** ya tienen su fórmula de curación (faltaba en los datos). Los Pokémon
    que ya los tienen deben volver a aprenderlos (o reimportarse) para que la tirada aparezca.
  - **Aromatherapy / Jungle Healing / Heal Bell:** al usarlos, curan los estados de los aliados a 10, 15 y 60 ft
    (el usuario incluido).
  - **Purify:** cura los estados de sus objetivos; si curó alguno, el usuario recupera el doble de su nivel en PG.
  - **Psychic Noise:** quien falla la salvación no puede recuperar PG hasta el final de su siguiente turno.
- Quedan manuales Wish, Roost, Revival Blessing, Pain Split, Pollen Puff, Heal Block y Snatch; Lunar Blessing pasa a
  efectos de campo.

## [0.42.0] — 2026-10-22

- **Payback:** daño doble si el objetivo le acertó desde su ataque anterior. **Bolt Beak / Fishious Rend:** MOVE doble
  si el objetivo no atacó en ese tiempo. Se lee del historial de ataques del chat, así que vale para todos los
  jugadores y sobrevive a recargar.
- **Charge Beam:** con un 10 natural o más y acierto, MOVE doble en sus Moves hasta el final de su siguiente turno.
- **Electro Ball:** si es más rápido que el objetivo, tira los dados del siguiente nivel (al máximo, dados dobles).
- **Laser Focus:** mientras concentra, su siguiente ataque es crítico.
- Cierre de **Extras de ataque:** Assurance, Echoed Voice, Fusion Bolt, Dragon Hammer, Glacial Lance, Lock-On, Mind
  Reader, Lucky Chant y Nature's Madness quedan manuales, con nota para el DM.

## [0.41.0] — 2026-10-22

- **Collision Course / Electro Drift:** +MOVE si el objetivo es vulnerable a su tipo.
- **Skitter Smack:** con ventaja, +Xd6 (X = la mitad de su nivel, redondeando hacia arriba).
- **Trump Card:** +MOVE por cada PP gastado antes de este uso.
- **Last Respects:** +2d6 por cada aliado debilitado en el combate, hasta 10d6.
- Quedan manuales Acrobatics, Present, Fiery Dance, Foul Play, Behemoth Bash, Behemoth Blade y Dynamax Cannon (con
  nota para el DM); Storm Throw y Flower Trick son solo daño.

## [0.40.0] — 2026-10-22

- **Chip Away, Sacred Sword, Secret Sword y Darkest Lariat:** ignoran la CA que el objetivo ganó en el combate
  (se suma al ataque, como hace Unaware).
- **Focus Energy:** mientras concentra, su rango de crítico se amplía en 2 (20 → 18, 19 → 17).
- **Tail Glow / Calm Mind:** mientras concentra, sus Moves de su tipo suman el STAB otra vez.

## [0.39.0] — 2026-10-22

- **Tipo de daño elegido solo** (se puede cambiar en el diálogo de daño):
  - **Multi-Attack / Revelation Dance:** el tipo principal del usuario.
  - **Techno Blast:** el del Drive que lleva (Burn → Fuego, Chill → Hielo, Douse → Agua, Shock → Eléctrico).
  - **Weather Ball:** con clima activo, su tipo (sol → Fuego, lluvia → Agua, tormenta de arena → Roca, granizo o
    nieve → Hielo) y dados dobles.
- **Flying Press** se elige en el diálogo; **Hidden Power, Natural Gift, Tera Blast y Draco Power** quedan manuales.

## [0.38.0] — 2026-10-22

- **Tamaño y características:**
  - **Body Press:** +MOVE si el usuario es al menos una talla mayor que el objetivo.
  - **Heat Crash / Heavy Slam:** +MOVE por cada talla que el usuario supere al objetivo.
  - **Gyro Ball:** dados dobles si la DES del usuario es menor que la del objetivo.
  - **Snipe Shot:** dados dobles si el ataque se tiró con ventaja.
  - **Lash Out:** con un estado o una estadística bajada, ataca con ventaja y suma +MOVE al daño.
- **Hold Back:** al aplicar su daño desde la tarjeta del chat, el objetivo se queda con 1 PG como mínimo.
- **Leaf Storm:** el usuario queda agotado: −MOVE al daño de sus ataques hasta el final de su siguiente turno.
- **Super Fang** queda manual (en un crítico, el jugador elige la mitad de la vida actual del objetivo).

## [0.37.0] — 2026-10-22

- **Daño según la batalla** (se añade a la tirada de daño):
  - **Stored Power / Power Trip:** +1 dado por cada mejora activa del usuario (cambios de estadística positivos).
  - **Punishment:** +1 dado por cada mejora activa del objetivo marcado.
  - **Stomping Tantrum:** dados dobles si el último ataque del usuario falló. **Temper Flare:** +1 dado.
  - **Fury Cutter / Ice Ball:** los dados se doblan cada ronda seguida que aciertan (x2, x4, x8 máximo); un fallo o
    saltarse una ronda lo reinicia.
  - **Power-Up Punch:** +1 dado por cada acierto seguido al mismo objetivo, hasta el doble de dados.
  - Los ataques recientes se recuerdan en el navegador de quien tira; si recarga, se olvidan.

## [0.36.2] — 2026-10-22

- **Golpes múltiples, manuales:** Arm Thrust, Bone Rush, Bullet Seed, Comet Punch, Double Slap, Fury Attack, Fury
  Swipes, Icicle Spear, Pin Missile, Rock Blast, Spike Cannon, Tail Slap, Water Shuriken y Barrage ya no sacan
  tarjeta ni botón: el jugador tira la cadena de d4 y su daño. Jump Kick, High Jump Kick y Supercell Slam siguen
  automáticos.

## [0.36.1] — 2026-10-22

- **Golpes múltiples con botón:** al acertar ya no se tira todo solo. Sale una tarjeta con el botón **Tirar d4**:
  con 3 o 4 hay otro golpe y otro botón, hasta cuatro; al fallar, la cadena termina y dice cuántos golpes extra
  hubo. Barrage trae el botón **Tirar proyectiles (1d4)**. El daño de los golpes extra ya no se lanza: lo tira el
  jugador. Solo el dueño del Pokémon (o el DM) puede pulsarlo, y cada botón sirve una vez.

## [0.36.0] — 2026-10-22

- **Golpes múltiples:** al acertar Arm Thrust, Bone Rush, Bullet Seed, Comet Punch, Double Slap, Fury Attack, Fury
  Swipes, Icicle Spear, Pin Missile, Rock Blast, Spike Cannon, Tail Slap o Water Shuriken, se tira la cadena de d4
  (cada 3 o 4 es otro golpe, hasta cuatro) y el daño extra sale en el chat como tirada de daño, lista para aplicar.
  Barrage tira 1d4 proyectiles (1d4 cada uno).
- **Jump Kick / High Jump Kick:** si fallan, el usuario recibe 1 de daño. **Supercell Slam:** recibe su competencia.

## [0.35.0] — 2026-10-22

- **Daño según los PG** (se añade a la tirada de daño antes de lanzarla; el objetivo es el que tengas marcado):
  - **Brine:** doble si el objetivo está por debajo del 50 %.
  - **Flail / Reversal:** doble por debajo del 50 % del usuario, triple al 10 % o menos.
  - **Hex:** MOVE doble si el objetivo tiene un estado.
  - **Wring Out:** MOVE doble si el objetivo tiene el 50 % o más.
  - **Hard Press:** + competencia si el objetivo tiene más del 50 %.
  - **Eruption:** STAB doble con la vida al máximo.
  - **Dragon Energy:** +1d6 por cada 20 PG actuales.
  - **Rage Fist:** +1 por cada 10 PG perdidos.
- **Water Spout** queda manual: por debajo del 50 % hay que dividir el daño total entre dos al aplicarlo.

## [0.34.0] — 2026-10-22

- **Crítico ampliado:** Slash, Night Slash, Razor Leaf, Karate Chop, Cross Chop, Crabhammer, Leaf Blade, Psycho Cut,
  Shadow Claw, Air Cutter, Aqua Cutter, Attack Order, Drill Peck, Drill Run, Ivy Cudgel, Seismic Toss, Blaze Kick,
  Hyper Fang y Esper Wing hacen crítico con 19–20; Fickle Beam con 17–20 y Frost Breath con 16–20. Si otra fuente
  (Super Luck) ya da un rango mayor, se queda el mayor.
- **Feint Attack:** siempre se tira con ventaja.
- **Movimientos que nunca fallan** (Aerial Ace, Aura Sphere, Magical Leaf, Magnet Bomb, Shadow Punch, Smart Strike,
  Shock Wave, Disarming Voice, Tachyon Cutter): ya se creaban sin tirada de ataque, solo con daño; ahora constan así.

## [0.33.0] — 2026-10-22

- **Thousand Arrows:** quien falla la salvación de DES queda derribado. Que alcance a voladores y que el derribado
  sea vulnerable a Tierra sigue siendo del DM.
- **Cierre de "Estados extra":** Belch, Octolock, Triple Arrows y Worry Seed quedan como manuales (dependen de una
  elección del jugador o de tiradas enfrentadas); Corrosive Gas pasa al bloque de efectos de campo.

## [0.32.0] — 2026-10-22

- **Más Moves de estado automatizados (tanda 3):**
  - **Mean Look:** al fallar la salvación de WIS, el objetivo no puede ser cambiado ni retirado durante 3 rondas
    (un Pokémon debilitado sí puede volver). Huir de un combate sigue siendo del DM.
  - **Salt Cure:** al fallar la salvación de DES, 1d4 de daño de roca al inicio de cada uno de sus turnos (el doble
    a tipos Agua y Acero) hasta que se le cure o salga del campo.
  - **Clear Smog:** al acertar, el objetivo pierde todos sus cambios de estadísticas.
  - **Incinerate:** al acertar, la baya que lleva el objetivo se reduce a cenizas.
  - **Eternabeam:** el usuario queda incapacitado hasta el final de su siguiente turno.

## [0.31.0] — 2026-10-22

- **Más Moves de estado automatizados (tanda 2):**
  - **Fire Lash:** al acertar y fallar la salvación de CON, los aliados suman +1 a sus ataques contra el objetivo
    (acumulable hasta +5), como Leer.
  - **Charm:** al fallar la salvación de WIS, el objetivo resta 2 a sus ataques, pero solo contra quien lo usó.
  - **V-create:** la CA del usuario baja 2 hasta el inicio de su siguiente turno.
  - **Glaciate:** cada impacto quita 5 ft de velocidad al objetivo durante el combate. Congelarlo al llegar a 0 y
    que se caliente (una acción) siguen siendo del DM.

## [0.30.0] — 2026-10-22

- **Moves que asustan, ciegan o apresan** (condiciones de D&D, no estados Pokémon):
  - **Glare, Scary Face y Roar** asustan al fallar la salvación de WIS. Al final de cada uno de sus turnos, el
    asustado repite la salvación contra la CD del Move y, si la supera, se le pasa (avisa en el chat). El
    desplazamiento forzado de Roar sigue siendo del DM.
  - **Flash** ciega hasta el final del siguiente turno de quien falla la salvación de CON.
  - **Crush Grip** (al acertar) y **Snap Trap** (al fallar la salvación) apresan.
  - **Constrict, Vice Grip y Jaw Lock** apresan como Bind, con su acción de continuar (daño automático mientras
    siga apresado). Escapar sigue siendo del DM: se quita el efecto.
  - Los Moves que ya están en las hojas reciben lo nuevo al iniciar el mundo.
- **Registro de cobertura al día:** Rain Dance, Sunny Day, Sandstorm, Hail, Snowscape y los terrenos Grassy, Misty y
  Psychic ya figuran como automatizados (con nota para el DM de lo que falta: el +1 CA de Snowscape y el bloqueo de
  acciones bonus de Psychic Terrain). Acid e Ice Shard son solo daño; Baby-Doll Eyes y Captivate quedan manuales
  (reacciones que elige el jugador).
## [0.29.1] — 2026-10-22

- **Impacto de los golpes normales más marcado:** el retroceso de un acierto no crítico casi se duplica y la
  congelación dura un poco más. El crítico no cambia.

## [0.29.0] — 2026-10-22

- **Impacto de los golpes (hit-stop):** cuando un ataque acierta, el objetivo destella en blanco y se congela un
  instante, retrocede alejándose del atacante y recibe un estallido del color del tipo del Move. Un crítico se
  congela más, empuja más lejos y además sacude la pantalla. Cada jugador puede apagarlo en sus ajustes
  ("Poke5e - Impacto de los golpes"). Los fallos no tienen impacto.

## [0.28.8] — 2026-10-22

- **Las animaciones y sonidos de los ataques esperan a Dice So Nice:** ya no se reproducen mientras ruedan los
  dados (delataban si el Move acertaba o fallaba). Salen cuando el resultado aparece en el chat.

## [0.28.7] — 2026-10-22

- **Aviso de automatización de los Moves solo para el DM:** el mensaje "Su efecto especial no está automatizado" /
  "Automatizado en parte" bajo las tarjetas de uso ya no lo ven los jugadores.

## [0.28.6] — 2026-10-22

- **Errores de permisos en los jugadores al dar un held item:** al arrastrar un objeto a un Pokémon (o quitárselo),
  el navegador de cada jugador conectado intentaba también asignarlo y mostraba "User … lacks permission to update
  Actor". Ahora solo lo hace quien hizo el cambio. Revisadas el resto de reacciones a cambios del mundo (tokens,
  actores, objetos, efectos, combate, chat y ajustes): ya actuaban solo en el DM o en quien hizo el cambio.

## [0.28.5] — 2026-10-22

- **Botones de tirada de los objetos, rehechos desde cero:** ahora van dentro de la tarjeta, escritos en su
  contenido al publicarla (como los botones propios de dnd5e), y el clic se atiende antes que cualquier otro código
  de la página. Las tarjetas antiguas reciben el botón al pintarse. Si la tarjeta no encuentra su tirada, avisa.

## [0.28.4] — 2026-10-22

- **Botones de tirada de las pociones** (y del resto de objetos con tirada): no respondían a ningún clic. Ahora el
  clic se atiende desde el documento y encuentra la tarjeta por su mensaje, como los demás botones del módulo, así
  que funciona para el autor, el dueño del personaje y el DM aunque el chat vuelva a pintar la tarjeta. Si la tirada
  falla (también al calcular Nurse o Tactician), avisa en vez de no hacer nada.

## [0.28.3] — 2026-10-22

- **Poison Gas: mitad de daño si se supera la salvación** (regla de mesa; el texto lo da siempre completo). Vale en
  la nube, al empezar el turno dentro (salvación de CON: completo y envenenado si falla, la mitad si la supera), y en
  la tarjeta de uso, que antes no aplicaba **ningún** daño a quien superaba la salvación. Las copias de Poison Gas
  que ya están en las hojas se corrigen solas al iniciar el mundo (el DM).
- **Animaciones de los Moves de apoyo:** Helping Hand, Coaching, Dragon Cheer, Safeguard, Tailwind y el resto de
  Moves de estado que ayudan a un aliado ya no muestran la calavera de maldición: un brillo de mejora sobre el
  aliado (o alrededor del usuario si es un área), y una curación en los que curan (Floral Healing, Milk Drink, Heal
  Bell, Aromatherapy, Purify, Revival Blessing).

## [0.28.2] — 2026-10-22

- Ventana de experiencia: "¡Murkrow puede subir al Nv. 9!" ya no repite el nivel del nombre ("Murkrow (Lv. 8)").

## [0.28.1] — 2026-10-22

- Recompensa: la tarjeta del chat sale a nombre de "Recompensa", no del personaje asignado al DM. La ventana de
  experiencia y el diálogo de publicar ya no repiten el nivel de los Pokémon llamados "Toxel (Lv. 5)", así que los
  nombres caben; en el diálogo, las casillas se ven (casilla nativa en dorado) y el campo de XP es más estrecho.

## [0.28.0] — 2026-10-22

- **Los jugadores reciben la experiencia.** Nuevo botón **"Publicar recompensa"** en el planificador: el DM marca
  los Pokémon que participaron (con la regla de Repartir Experiencia; cada parte se puede editar) y sale una tarjeta
  en el chat con la XP de cada uno. Cada jugador pulsa **"Recibir"** en sus Pokémon (el DM también puede, por un
  jugador ausente); queda anotado en el Pokémon, así que no se cobra dos veces, y la tarjeta muestra "Recibida" a
  todos.
- **Animación de la barra de EXP**, como en los juegos: se llena mientras el número cuenta, con un "tic" y, si el
  Pokémon puede subir de nivel, destella, suena una fanfarria y su grito, y ofrece "Subir de nivel". Al tope del
  Entrenador dice cuánta XP se pierde. Los sonidos se generan en el navegador (sin archivos) con el volumen de la
  interfaz; con "reducir movimiento" la barra salta al final.
- **Solo experiencia:** se quitan el dinero de los Entrenadores y el botín sugerido, que inventa el DM, y la "XP de
  recuperación" de los encuentros opcionales (no es de poke5e). Un encuentro opcional sigue contando aparte en el
  resumen de la ruta.

## [0.27.0] — 2026-10-22

- **Vuelve la experiencia de poke5e.** El planificador calcula siempre con la regla tal cual: 200 × Nivel × SR por
  Pokémon derrotado (un quinto si se captura), dividida entre los Pokémon que participan. Se quitan la regla de
  "ritmo" y sus dos ajustes (Experiencia de los encuentros, Encuentros de dificultad Media por nivel); el power creep
  lo frena ahora el tope de nivel por Entrenador. Siguen el escalado opcional por nivel (5.ª generación), la regla
  casera de Repartir Experiencia y el indicador de avance.
- **Fuera el botón "Repartir XP"** del planificador: los jugadores darán la experiencia a sus Pokémon (próxima
  versión).

## [0.26.0] — 2026-10-22

- **Tope de nivel por Entrenador** (regla de mesa contra el power creep). Un Pokémon con Entrenador solo sube de
  nivel hasta el nivel de su Entrenador: al llegar, la ficha y el centro de mando dicen "Al nivel de su
  Entrenador" y la subida de nivel se bloquea con un aviso. La XP que pase del umbral del nivel siguiente se pierde
  (la barra se queda llena y sube en cuanto sube el Entrenador). Los Pokémon salvajes y de rivales no tienen tope.
- **Control por nivel, no por SR.** El Entrenador puede desplegar o cambiar a Pokémon de hasta su nivel; si el
  Pokémon es de nivel mayor, se bloquea con un mensaje. La senda **Guru** pasa de "+1 al SR máximo" a controlar
  Pokémon de hasta 1 nivel más que el suyo. El SR máximo sale de la progresión del Entrenador: la hoja muestra
  **NV. MÁX.** en su lugar, igual que la creación y la subida de nivel del Entrenador, y "Mejora de Control" habla
  de nivel. El SR queda solo para la experiencia y la captura.

## [0.25.0] — 2026-10-21

- **Diseño de las hojas.** Nuevo ajuste "Poke5e - Diseño de las hojas" (Configuración, por jugador), pensado
  para cambiar el estilo si cambia el tono de la campaña. Dos diseños: **Team Rocket** (el de siempre: ficha de
  Pokémon en pizarra y hoja de Entrenador en rojo Rocket) y **D&D 5e**: la hoja de Entrenador vuelve al aspecto
  de la hoja de personaje de dnd5e (cabecera, barra lateral y pestañas) y los paneles del módulo (centro de
  mando, ficha de Pokémon, planificador, Fakemon Studio) toman sus colores: pergamino en el modo claro de
  Foundry y azul vaquero en el oscuro. Todo sigue funcionando igual en los dos; solo cambia el aspecto.
- Para que el modo claro se lea bien, 131 colores fijos pensados para fondos oscuros pasan a los colores comunes:
  fondos oscuros de botones y buscadores (Desplegar, acciones de movimiento, buscador del planificador), texto
  claro (PS de la party) y los verdes, azules, rojos y dorados pastel de los estados. En el diseño Team Rocket se
  ven casi igual. Nuevo color común `--poke5e-ui-on-accent` para el texto sobre botones rojos; el rango del Team
  Rocket se lee sobre la cabecera de dnd5e.

## [0.24.0] — 2026-10-21

- **Rango en el Team Rocket.** La línea bajo el nombre del entrenador ("TEAM ROCKET // RECLUTA") ya no es fija: el DM
  elige el rango en un desplegable de la propia línea (Recluta, Alto Rango Recluta, Ejecutivo, Administrador o
  Administrador Jefe), y el jugador solo ve el texto. El cambio se rechaza si no viene de un DM, aunque el jugador sea
  dueño del actor. Sin elegir, sigue siendo Recluta.

## [0.23.3] — 2026-10-21

- **Colores escritos a mano, a la base común.** En la ficha de Pokémon, la hoja de Entrenador y su gestor, el
  planificador y Fakemon Studio, 626 colores fijos (fondos, degradados, bordes, brillos rojos, crema y dorados) usan
  ahora los colores de `styles/theme.css`; los transparentes, con `color-mix()`. Se ve igual: los tonos que estaban
  a 1–6 unidades de un color común se igualan a él, y las ventanas de Entrenador conservan su paleta Rocket. Quedan
  como estaban las sombras y brillos neutros (negro y blanco), los colores de tipo y de PS, y los colores propios
  de algunos diálogos (el rojo de los diálogos de Entrenador, el morado de Fakemon Studio).

## [0.23.2] — 2026-10-21

- **Texto más legible.** Las ventanas usaban etiquetas de 6 a 11 px (los botones Check/Save, la naturaleza, los
  estados, la EXP del equipo, la potencia de los Moves…). Ahora el texto pequeño mide de 10 a 12 px: lo que era de
  6–7,5 px pasa a 10, el de 8 a 11, el de 9 a 11,5 y el de 10–11 a 12. Cada tamaño sale de una escala en
  `styles/theme.css` (`--poke5e-ui-text-*`), así que se ajusta en un solo sitio. Se mantiene la micro-etiqueta
  "MOD" de 4 px del modificador, que no cabría en su píldora.
- Con el texto más grande, el resumen inferior del planificador va siempre en su propia fila, con "Repartir XP" y
  "Generar" debajo, para que sus etiquetas se lean enteras; la estrella de la característica principal de la ficha
  de Pokémon vuelve a ser pequeña para no pisar el valor.
- En el gestor del Entrenador, el nombre de cada Pokémon con su nivel pasa a una segunda línea en vez de cortarse
  ("Megabyte (Lv.…").

## [0.23.1] — 2026-10-21

- **Base común de colores para los temas.** `styles/theme.css` reúne los colores de todas las ventanas (fondo,
  paneles, bordes, texto, acento…) y las paletas propias de la ficha de Pokémon, el planificador, Fakemon Studio, la
  hoja de Entrenador y su gestor apuntan a ella. Se ve igual que antes (las ventanas de Entrenador conservan sus
  colores Team Rocket; algunos tonos cambian en 1–4 unidades al unificarse). Es el paso previo a poder elegir un
  tema en la configuración.
- Se borra `styles/trainer.backup-pre-refactor.css` (11.000 líneas que no se cargaban).

## [0.23.0] — 2026-10-21

- **Aviso en la tarjeta de los Moves sin automatizar.** Al usar uno de los 421 Moves pendientes o los 19 manuales,
  su tarjeta dice "Su efecto especial no está automatizado: lo resuelve el DM". Los 99 automatizados en parte dicen
  "Automatizado en parte: el resto lo resuelve el DM", y el DM ve también la nota de qué falta (en inglés).
- **Estados en el chat.** Cuando un Pokémon recibe un estado, el chat lo dice ("Pikachu queda Envenenado"), venga
  de donde venga: Flame Orb, Baneful Bunker, el fin de Thrash o Petal Dance, Magic Bounce, Psycho Shift, la tarjeta
  del Move… Antes solo cambiaba el icono del token. No se repite con las Abilities de contacto ni con Outrage, que
  ya lo anunciaban, y Burned mantiene su recordatorio. Las curas que eran silenciosas también se anuncian: Refresh,
  Flame Wheel, Fusion Flare, Wake-Up Slap, Sparkling Aria, Take Heart y despertar por Uproar o Terreno Eléctrico.
- **Objetos equipados en el chat:** Life Orb (PG perdidos), Shell Bell (PG recuperados), Rocky Helmet, Sticky
  Barb (daño y cambio de portador), Focus Sash (aguanta con 1 PG) y Air Balloon (explota).
- **Corregido:** Black Sludge tiraba su 1d6 sin mostrarlo; ahora la tirada sale en el chat y el daño espera a
  Dice So Nice.
- **Corregido:** los botones de tirada de los objetos (por ejemplo, la curación de una Poción) no aparecían en el
  chat por un error de JavaScript.
- **Corregido:** `npm test` no encontraba los tests en Windows.

## [0.22.0] — 2026-10-20

- **Repartir XP: Repartir Experiencia sin XP de más.** Su portador, si no combatió, cuenta como un participante más
  (con la regla casera, solo entre los Pokémon de su Entrenador): la XP de los demás baja en lo que él recibe. Si
  combatió y se marca, recibe solo su parte normal, calculada desde cero.
- **Planificador: revisión visual.** El resumen inferior muestra cada etiqueta entera (arriba) y su valor (abajo),
  sin cortes; el pie ya no se encoge con un encuentro largo, así que "Repartir XP" y "Generar" siempre se ven; la
  tarjeta de Entrenador no se desborda; las mejoras del rival van en tres cajas parejas; los selectores de SR del
  generador salvaje tienen espacio. El diseño responde al ancho de la ventana del planificador (no al de la
  pantalla), los textos mínimos pasan de 6–7 px a 8 px, los controles muestran el foco del teclado y se respeta
  "reducir movimiento" del sistema.
- **Mejores Moves** para los rivales: en vez de 4 Moves al azar de su nivel, su mejor combinación entre los de
  nivel, huevo y (en un paso aparte) MT: su ataque STAB más fuerte, uno súper eficaz contra el equipo de los
  jugadores si puede, los más fuertes de otros tipos (uno por tipo) y uno de estado. Cada Move se valora por sus
  dados al nivel del Pokémon, STAB, área y si lo potencia una de sus mejores características; curar no es daño.
  En "Ajustar paso a paso" son dos pasos: "Mejores Moves" (nivel y huevo) y, después, "Moves de MT" (los más
  fuertes: Trueno, Hidrobomba o Terremoto a nivel 8). Los Moves se eligen al aplicar el paso (también la cobertura
  súper eficaz) y se ven ya en cada Pokémon de la composición; al crear las hojas se usan esos mismos, si la
  especie puede aprenderlos.
- **Ajustar paso a paso** (encuentros de Entrenador, bajo el generador): sobre el encuentro tal como está, sin
  regenerarlo. "Subir a <dificultad>" aplica los cambios más suaves hasta la siguiente dificultad y "Bajar" deshace
  el último. Cada cambio también se puede aplicar solo y muestra a qué dificultad lleva y cuánto suma: +1 Pokémon en
  campo, características +1/+2, cobertura súper eficaz, objetos garantizados, +1 Pokémon al equipo (de su
  arquetipo, al Entrenador con el equipo más corto), +1 Entrenador de apoyo (de ruta, del mismo arquetipo), y al final, porque inflan la campaña, el As +1
  nivel (al Entrenador con el As más bajo, así que rota) y +1 nivel a todos. Se parte de un Entrenador de ruta, que es Fácil.
  La composición lo refleja al momento: Pokémon y Entrenadores nuevos, niveles, "N en campo" en cada Entrenador,
  los objetos garantizados ya elegidos en cada Pokémon, y las mejoras que se aplican al crear las hojas
  (características y cobertura) como etiquetas sobre los Entrenadores.
- **Planificador de encuentros: dificultad.** poke5e no tiene tabla de dificultad y su SR no es un CR ("Pokémon del
  mismo nivel son igual de fuertes"). Como su combate es el de D&D 5e, la base es la de D&D:
  - cada Pokémon pesa según su nivel con la curva de D&D (el umbral Medio por personaje de la DMG), que coincide con
    PV × daño de poke5e (los dados de los Moves suben en 5, 10 y 17);
  - el grupo es un Pokémon por jugador, al nivel de su Pokémon más fuerte, y en los combates de entrenador su equipo
    entero. Se detecta de los entrenadores de los jugadores (su equipo o, si no tienen, todos sus Pokémon, con sus
    tipos y Moves) y se puede cambiar a mano, o volver a detectar;
  - un encuentro salvaje suma sus Pokémon y, si superan en número al grupo, se multiplica (2 contra 1 es ×1,5). Una
    pelea pareja es Media;
  - un combate de entrenador suma todos los Pokémon de todos los equipos, un 20 % más fuertes que los salvajes, por
    (Pokémon rivales en campo ÷ Pokémon de los jugadores en campo)^0,6: los multiplicadores de D&D en los dos
    sentidos (2 contra 1 ×1,5, 1 contra 4 ×0,43). Un combate parejo es Difícil;
  - **y por los tipos**, como en los juegos: cada Pokémon rival compara sus tipos con los del equipo de los
    jugadores, y los Moves de daño de ellos con sus tipos. La ventaja sube su peso hasta ×2 y la desventaja lo baja
    hasta ×0,5;
  - Fácil, Difícil y Mortal siguen las proporciones de D&D (½, 1½ y 2,2 veces Media).
- El resumen del encuentro muestra su dificultad con su color (Fácil verde, Media dorado, Difícil naranja, Mortal
  rojo) y, al pasar el ratón, la fuerza del encuentro, la del grupo y el factor de tipos.
- El generador salvaje tiene una franja "Dificultad y grupo": la dificultad buscada, los jugadores, su nivel y
  "Detectar grupo". Repite la tirada hasta que el encuentro caiga en ella y, si los filtros no lo permiten, deja el
  más cercano y avisa.
- **El generador de entrenadores elige por el rango del rival, como en los juegos,** y ya no pide niveles ni SR. El
  rango fija el estilo y la dificultad a la que apunta; cuántos Pokémon trae y saca a la vez se adapta al grupo,
  porque los juegos calibran un rival para un jugador y la mesa tiene varios. Los niveles quedan cerca de los del
  grupo (N) para no inflar una campaña que sube por XP:

  | Rango | Apunta a | Niveles | Ace del jefe | Extras |
  |---|---|---|---|---|
  | Entrenador de ruta | Fácil | N−3 a N−1 | — | — |
  | Entrenador Guay | Media | N−2 a N | — | +1, cobertura |
  | Líder de Gimnasio | Difícil | N−1 a N, de un tipo | N+1 | +1, cobertura, objetos |
  | Alto Mando | Difícil | N a N+1, de un tipo | N+1 | +2, cobertura, objetos |
  | Campeón | Mortal | N a N+1 | N+1 a N+2 | +2, cobertura, objetos |
  | Pokémon Dominante | Difícil | N−1 a N (aliados) | N+1 a N+2 | +2, objetos |

  En los rangos jefe, el rival empieza solo y suma ayudantes del gimnasio (con su mismo tipo) solo si solo no llega
  a su dificultad; el Ace es siempre del jefe. "Entrenadores", "Pokémon / Entrenador" y "En campo / Entrenador"
  pueden fijarse a mano, y los extras del rango se pueden cambiar. Si no llega, avisa. El arquetipo da el tema del
  equipo. Las especies se limitan al SR máximo de poke5e para un entrenador de ese nivel. Volver a tirar un equipo
  mantiene sus niveles.
- **Extras de los rivales**, que también cuentan en la dificultad:
  - "Características" +1 o +2 a todas las de los Pokémon creados (×1,1 / ×1,2), con su servicio de puntuaciones,
    así que PV y Moves se ajustan; al regenerar no se suma dos veces y quitarlo lo devuelve;
  - "Cobertura súper eficaz": un Move de daño súper eficaz contra algún Pokémon del equipo detectado de los
    jugadores, si lo aprende a su nivel (×1,1);
  - "Objetos garantizados": cada Pokémon sin objeto recibe un objeto equipado o una baya (×1,05).
  Los pesos son estimaciones, para ajustar en partida.
- Cada entrenador del encuentro tiene "En campo" (1 a 6) en su tarjeta: cuántos Pokémon saca a la vez el DM.
- **Experiencia contra el power creep, por defecto: "Ritmo: N encuentros Medios por nivel"** (8 por defecto, en la
  configuración del mundo). La regla de poke5e (200 × Nivel × SR por Pokémon derrotado) da casi un nivel por cada
  Pokémon de nivel parecido derrotado, y paga por SR, que poke5e dice que no mide la fuerza. Con el ritmo, la XP
  total del encuentro, dividida entre los Pokémon de los jugadores que participan y siguen en pie, da a cada uno
  1/N de nivel en una pelea Media a su nivel; cada rival aporta su parte de la fuerza del encuentro (las peleas más
  difíciles dan más) sin mirar el SR. Con 8 y un grupo de nivel 10, un rival parejo da 2.500 XP en vez de 16.000.
  La regla de poke5e sigue disponible.
- **Avance del Pokémon más fuerte**, en el resumen del encuentro: la XP total si se derrota a todos, dividida entre
  "Pokémon que participan" (los de los jugadores que participan y siguen en pie; uno por jugador por defecto), como
  % del nivel del Pokémon más fuerte de los jugadores (detectado con su XP actual). Al pasar el ratón, dónde queda y
  cuántos encuentros así le faltan para subir: para planear rutas y mazmorras. La regla de poke5e (200 × Nivel × SR
  por Pokémon derrotado) da casi un nivel por cada Pokémon de nivel parecido derrotado, y el avance lo hace visible.
- **Encuentros obligatorios y opcionales:** botón "Obligatorio / Opcional" arriba del encuentro; en uno ya
  guardado se guarda al momento, sin regenerarlo. En "Encuentros guardados", los opcionales se marcan y, con solo
  elegir la ubicación, se muestra su ruta: cuántos obligatorios y
  opcionales, lo que da cada grupo al Pokémon más fuerte y en qué nivel termina si hace todos.
- **XP de recuperación en los opcionales:** cada Pokémon recibe su parte escalada por su propio nivel (Gen V), así
  que los más débiles ganan más y el más fuerte menos: los opcionales sirven para ponerse al día, no para farmear.
- **"Repartir XP"**, junto a Generar: marcas los Pokémon de los jugadores que participaron y siguen en pie, ves la
  parte de cada uno (editable) y se entrega. Un mensaje al GM resume la XP, las subidas de nivel, el dinero de los
  combates contra Entrenadores (poke5e: nivel más alto d4 × 100 por Entrenador) y, en los opcionales, un botín
  sugerido (un objeto o baya y una MT que aprende alguna de las especies rivales).
- **Repartir Experiencia** en "Repartir XP": el Pokémon que lo lleva recibe, aunque no combata, la mitad de la XP
  ganada en el combate (poke5e), además de su parte si combatió. Opción del mundo "Repartir Experiencia: regla casera": solo la
  mitad de la XP que ganaron los demás Pokémon de su mismo Entrenador.
- **"Experiencia según la diferencia de nivel"** (Gen V), opcional en la configuración del mundo: ((2 × rival + 10) ÷ (rival +
  grupo + 10))^2,5; dos niveles por debajo es ×0,83 y cinco, ×0,57. En el avance se mide contra el nivel del Pokémon
  más fuerte, que es quien recibe la XP.

## [0.21.0] — 2026-10-20

- **Sonidos de Moves:** cada Move suena junto a su animación con su sonido de los juegos, de la Pokemon SFX
  Attack Moves Collection de BellBlitzKing: 671 Moves, de la generación más reciente que lo tenga (658 de Sol y
  Luna). Los de Gen 8 y 9, que la colección no tiene, usan el sonido de su animación en el Gen 9 Move Animation
  Project (Pokémon Essentials): 150 más. Los 9 restantes suenan como un Move de su tipo, y Growl, Roar, Howl,
  Hyper Voice, Disarming Voice y Halo Song usan el grito del Pokémon.
- Los sonidos van por el canal de interfaz de Foundry, como los gritos: cada jugador regula su volumen ahí.
- Ajuste por jugador "Sonidos de Moves" para silenciarlos solo para uno mismo; los demás los siguen oyendo. Cada
  sonido llega a los demás por el socket del módulo, que solo acepta sonidos del propio módulo.
- `tools/build-move-sounds.py` busca cada Move por su nombre en la colección (o, si no está, el sonido de su
  animación en el pack de Essentials), lo convierte a .ogg (46 MB en total) y escribe `data/move-sounds.json`. Los
  archivos de la colección que están dañados se saltan y se usa otra generación.
- README: créditos a BellBlitzKing, Celebi MM8BDM y el Gen 9 Move Animation Project.

## [0.20.1] — 2026-10-20

- README: requisitos para Foundry 14 (probado en 14.365) y sus límites conocidos: las plantillas son Regions, las
  áreas que duran usan la compatibilidad de v14 y algunos módulos de terceros aún no funcionan en v14.
- `module.json`: verificado en Foundry 14.365.

## [0.20.0] — 2026-10-20

- **Animaciones de Moves** con Sequencer y JB2A (gratis). Cada Move tiene una según su tipo y su forma:
  - los ataques a distancia lanzan un proyectil al objetivo; se reproducen cuando se ve la tirada y, si fallan,
    pasan de largo;
  - los cuerpo a cuerpo golpean como dice su nombre o, si no, su descripción: mordisco, garra, pinza, puño, patada,
    tajo, cuerno o pico, martillo o hueso, látigo o cola, y giro (Feint Attack, "a sucker punch", es un puñetazo).
    Los de Fuego, Agua, Eléctrico, Planta, Hielo, Veneno y Hada añaden su elemento al impactar (Fire Punch: puño y
    luego fuego). Sin palabra que lo diga, usan el golpe de su tipo;
  - los Moves que colocan plantilla se animan sobre ella, haya o no objetivos marcados: el cono o la línea de su
    tipo a lo largo de conos y líneas, y su explosión sobre círculos y cuadrados (y sobre los conos de tipos sin
    cono propio). La animación se dibuja algo más grande que la plantilla y se recorta a su forma, así que la
    llena entera sin salirse;
  - sin plantilla, los de área hacen una explosión alrededor del usuario y los conos y líneas salen hacia el
    objetivo;
  - los que no hacen daño muestran una mejora en el usuario, un perjuicio en el objetivo o una curación.
- Funciona en Foundry 13 y 14. En Foundry 14 una plantilla colocada es una Region y ya no avisa como plantilla, así
  que la animación también escucha la creación de Regions de plantilla.
- Con tokens grandes, el radio de las explosiones cuenta desde el borde del usuario y los golpes cuerpo a cuerpo
  llegan al borde del objetivo, no a su centro. Lo que se muestra sobre el objetivo escala con su token.
- Ajuste por jugador "Animaciones de Moves" para apagarlas. Sin Sequencer o sin JB2A no se reproduce nada.
- Funciona con todos los Moves, también los importados antes (incluso con la definición antigua, sin área): la
  animación se calcula de los datos del propio Move, sin migrar nada.
- README: créditos a JB2A y Sequencer.

## [0.19.1] — 2026-10-20

- README: sección de créditos al principio. Reconoce a poke5e.app como origen de todo el contenido de juego,
  menciona Foundry VTT, D&D5e y Pokémon Showdown (sprites y gritos), y aclara que es un proyecto de fans sin fines de lucro.

## [0.19.0] — 2026-10-20

Todo lo hecho desde 0.18.8, agrupado por día.

### 2026-10-20

#### Barra de combate
- Los Pokémon salvajes muestran sus Moves en la barra a su dueño (el DM). Antes la barra solo aparecía con el
  Pokémon desplegado de un entrenador, así que el DM nunca la veía con los salvajes. Los tokens que no son Pokémon
  no tocan la barra.

#### Estados
- **Badly Poisoned:** como Poisoned, pero con el doble de daño al final del turno. Toxic, Poison Fang, Malignant
  Chain y Toxic Spikes (al fallar por 5) lo aplican.
- Asleep dura como máximo tres turnos.
- La CD de Frozen usa la competencia actual de quien congeló.
- Confused y Flinched terminan al retirar o cambiar al Pokémon; Flinched también al terminar el combate.
- Shields Down impide la Parálisis (el id del estado estaba mal escrito).
- Un estado volátil que el Pokémon ya tiene no se aplica dos veces.

#### Moves con estados (10 lotes)
1. **101 Moves aplican su estado** solos: con natural N+ (Bite, Thunderbolt, Fire Fang…), al acertar (Confuse Ray,
   Fake Out…), al acertar y fallar la salvación (Nuzzle, Poison Fang…), al fallar la salvación (Hypnosis,
   Supersonic…) o al fallarla por 5 (Flamethrower, Ice Beam, Thunder…). Los estados por salvación, que antes eran
   un botón de dnd5e, se aplican después de que el resultado se vea en el chat. Los Moves que ya estaban en las
   hojas reciben sus plantillas al cargar el mundo.
2. **Daño que depende de un estado:** Facade, Smelling Salts y Venoshock doblan sus dados; Wake-Up Slap, Barb
   Barrage e Infernal Parade suman MOVE otra vez. Wake-Up Slap despierta al objetivo.
3. **Moves que cambian el estado de su usuario:** Refresh lo cura; Flame Wheel y Fusion Flare lo descongelan; Rest
   lo duerme y Thrash lo confunde al final de su turno, igual que Petal Dance dos rondas seguidas; Raging Fury lo
   confunde al terminar su concentración. Sparkling Aria cura la quemadura de quien recibe su daño.
4. Ember, Signal Beam e Inferno. **Yawn** duerme al objetivo al final de su siguiente turno si sigue en combate.
   **Venom Drench** convierte el veneno en Badly Poisoned.
5. **Tablas d6:** Secret Power, Tri Attack y Dire Claw tiran el d6 en el chat y aplican el estado de esa cara.
6. **Áreas que duran:** quien empieza su turno dentro de Poison Gas, Smog o Sludge Bomb recibe su daño y su
   salvación. Sludge Bomb coloca su área al acertar. Toxic Spikes envenena o, al fallar por 5, envenena gravemente.
7. **Uproar** impide dormir a 30 pies y hace daño al empezar el turno ahí; **Electric Terrain** despierta a los
   Pokémon en el suelo; **Safeguard** protege de estados nuevos a su usuario y a sus aliados durante 3 rondas.
8. **Sing** (5d8 PG de criaturas, de menos a más), **Nightmare** (daño a los que duermen), **Snore** y **Sleep
   Talk** (solo dormido; Sleep Talk tira qué Move usa).
9. **Familia Protect** (Protect, Detect, Obstruct, Baneful Bunker, King's Shield y Spiky Shield): al recibir un
   golpe se ofrece como reacción, gasta 1 PP y convierte el acierto en fallo. A partir del segundo uso en el combate
   hace falta más de 15 en un d20. Castiga a los atacantes cuerpo a cuerpo según el Move.
10. **Take Heart** (reacción a recibir un estado o quedar asustado) y **Psycho Shift** (pasa el estado del usuario
    al objetivo).

#### Abilities
- Lote 8: Download, Healer, Curious Medicine, Sheer Force, Gorilla Tactics, Skill Link, Receiver y Power of
  Alchemy. Con esto todas las Abilities están automatizadas o marcadas como manuales.

#### Tests
- La suite vuelve a funcionar entera: los tests importaban rutas antiguas y algunos actores de prueba no estaban
  marcados como Pokémon. Pasó de 29 fallos a 0, y ahora son 430 tests.

### 2026-10-19

#### Abilities (lotes 1 a 7)
- Registro de cobertura de Abilities y Abilities pasivas por tabla.
- Abilities de una vez por descanso que se activan desde la hoja o la barra de combate, con su botón en la tarjeta.
- Volver a tirar el daño (Adaptability, Iron Fist…), Prism Armor, Sturdy y Filter.
- Bayas: Ripen, Cheek Pouch, Gluttony, Harvest, Cud Chew y Unnerve.
- Efectos sobre Moves, eventos al golpear y al debilitarse, protección de stats, estados, turnos, cambios y
  descansos.
- Clima, terreno y entorno por combate, con sus Abilities; clima visible con FXMaster y animación de terreno con
  JB2A.
- Auras (Victory Star, Plus/Minus, Battery, veils, Ruin, Neutralizing Gas…), cambios de forma (Schooling, Zen
  Mode, Shields Down, Disguise, Stance Change…) y Magic Guard, Protean, Libero, Magic Bounce, Mirror Armor, Unaware…
- Iconos pintados para las Abilities.

#### Entrenadores
- Rasgos de camino de niveles 5, 9 y 15, con iconos pintados: Versatile, Partners, Cheerleader, Nurse, Tactician…
- Reacciones de combate: Battle Die, Sabotage, Raise Your Defenses, Not This Time, Directed Strike, Dark
  Advantage, Sinister Dodge y Nefarious Stagger.
- Guru y Nurse (Mind, Body, Spirit, Pokéchef, Field Medic, Tip-Top Shape), Researcher y Collector (Analyst,
  Professor, Disciplined Strikes, Expert Tracker) y rasgos de nivel alto (Master Trainer…).
- Suplemento de Bonds (básico) y el camino Commander.
- El camino Pokémon Breeder queda aparcado; lo que sigue siendo manual está en `tasks/backlog.md`.

#### Captura
- Lanzar una Poké Ball tira la captura (sin mostrar la CD), espera a Dice So Nice, gasta la ball y mueve el
  Pokémon capturado al equipo o al PC si el equipo está lleno.

#### Barra de combate
- La página 1 de la barra muestra los Moves del Pokémon en combate y las acciones de su entrenador, con los PP y
  los usos que quedan.

#### Pokémon
- La velocidad de vuelo estacionario se importa como vuelo + hover, y se reparan los Pokémon existentes.
- La migración de género se ejecuta al cargar el mundo.
- Storing Power se muestra en la tabla de tipos.

### 2026-10-18

#### Modificadores de stats
- Registro de cobertura de Moves con su test.
- MOVE, LEVEL y STAB se resuelven en las fórmulas de daño.
- Modificadores automáticos: Leer, Tail Whip, Growl… y mejoras propias al usar el Move, ligadas a la
  concentración (Agility, Amnesia, Acid Armor, Aqua Ring, Defend Order…).
- Disparadores "natural N+" (Bubble Beam, Mud Shot) y "acierto + salvación fallida" (Acid Spray).
- Lotes 5a a 5f: modificadores de CA (26 Moves), de ataque (11), de salvaciones (7), de velocidad (7), restantes
  (6) y modos de tirada (43).
- graphify para explorar el código.

### 2026-10-17

- Versión estable: auditoría de Moves y automatización de objetos y de algunos Moves.

## [0.18.8] — 2026-09-21

- Primera versión estable.
