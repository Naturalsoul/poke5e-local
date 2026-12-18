## Cómo trabajamos en este módulo

Módulo de Foundry VTT para poke5e sobre dnd5e 5.3.3. El Foundry del usuario es v14 (aunque `module.json` diga 13): las plantillas son Regions y `createMeasuredTemplate` no se dispara. Revisa el comportamiento en `G:\Foundry\Foundry Virtual Tabletop\resources\app\public\scripts\foundry.mjs` antes de depender de un hook o API antigua. El código va en `.mjs` sin compilar; no usamos TypeScript.

### Flujo de cada cambio
1. Una rama por cambio, desde `master`.
2. Sube `version` en `module.json`: minor si agrega o quita algo, patch si arregla o reordena, major solo si obliga a rehacer o migrar a mano los mundos existentes (y eso se consulta antes). Agrega la entrada arriba de `CHANGELOG.md`, en español: `## [x.y.z] — AAAA-MM-DD` y una viñeta con **título en negrita** que diga qué cambia para quien juega.
3. `npm run format`, `npm test` y `npm run lint` (0 errores; las advertencias son conocidas).
4. `/code-review medium` sobre el diff, arregla lo que encuentre y repórtalo con ReportFindings.
5. Actualiza el grafo: `/c/Users/MaxR7/AppData/Local/Programs/Python/Python311/Scripts/graphify.exe update .` (no está en el PATH).
6. Commit en español, terminado en `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
7. Fusiona a `master` con `git merge --no-ff` solo cuando el usuario diga que sí, y borra la rama. Excepción: las tandas de automatización de Moves se pueden fusionar solas cada 3-4 tandas si pasan las pruebas.
8. Nunca hagas push salvo que el usuario lo pida.
9. Para publicar una versión (solo si el usuario lo pide), desde `master` ya fusionado y subido: crea la etiqueta `vX.Y.Z` y súbela. `.github/workflows/release.yml` corre las pruebas, arma `module.zip` y crea el Release con `module.json` y la entrada del CHANGELOG como notas. Comprueba con `gh run watch` que terminó bien y que el manifiesto de `releases/latest` trae la versión nueva. Si el workflow falla, a mano: `npm run package` y `gh release create vX.Y.Z module.json module.zip --latest`. Sin esos dos archivos, Foundry no puede instalar ni actualizar.

### Código
- Prettier (`.prettierrc.json`: ancho 100, flechas sin paréntesis) formatea `scripts/` y `tests/`. El commit del formateo está en `.git-blame-ignore-revs`.
- La copia de trabajo usa CRLF y git guarda LF. Al editar con scripts, conserva el final de línea que tenga el archivo.
- Textos de interfaz en español e inglés con `byLanguage(language, en, es)` de `scripts/core/i18n.mjs`; ESLint prohíbe los ternarios anidados.
- Desde la 1.0.0, un cambio en cómo se guardan los datos de Actores, Items o flags trae su migración en `scripts/import/pokemon-data-migrations.mjs` (o junto a su servicio), idempotente y llamada al cargar el mundo, con su prueba. No borres una migración mientras pueda quedar un mundo sin migrar.
- Al mover o dividir código, verifica que siga igual: mismas declaraciones o el mismo árbol de sintaxis, y en Foundry el mismo HTML que antes (guárdalo con el código nuevo, vuelve al commit anterior, recarga y compara). Agrega un control que rompa algo a propósito para confirmar que la comparación detecta cambios.

### Probar en Foundry
- http://localhost:30000, mundo "Pokémon: Team Rocket". Entra como "Dev" con la contraseña vacía, sin pedirle nada al usuario.
- Foundry sirve la copia principal, no un worktree: para probar otra rama, pon la copia en ella, recarga y vuelve a `master` después. Un CSS nuevo en `module.json` exige reiniciar Foundry.
- Los errores de consola de weatherfx y perfect-vision no son nuestros.
- Borra lo que crees para probar (actores importados, datos en localStorage).

### Reglas de la mesa
- Los efectos que dependen de una tirada se aplican cuando Dice So Nice termina y el resultado se ve en el chat (`waitFor3DAnimationByMessageID` + `waitForVisibleResult`).
- Las tiradas extra del jugador (cadenas de d4, golpes adicionales) quedan manuales; no las automatices ni con un botón.
- Los entrenadores no entran a la iniciativa: lo que dure "hasta tu próximo turno" usa los turnos de sus Pokémon (`trainerOwnerUuid`).
- Experiencia según poke5e (200 × nivel × SR). Un Pokémon no sube por encima del nivel de su entrenador y la XP que gane en ese tope se pierde. El control de Pokémon va por nivel, no por SR.
- En batallas de entrenador, los Pokémon rivales son fichas NPC en una carpeta con el nombre del entrenador; no hay batallas simples ni dobles. Los arquetipos de entrenador son centrales.
- Los Moves automatizados los prueba el grupo jugando: después de cada tanda, explica qué hace cada Move y sigue con la siguiente sin esperar pruebas.
- Antes de una tanda de Moves, lee `docs/moves-mapa.md` (qué motor recibe cada tipo de efecto y los pendientes por destino) en vez de explorar el código; al cerrar la tanda, actualiza sus pendientes y su registro.

<!-- antislop:start -->
## antislop
For UI, copy, people, mobile layout, or code comments work, read these installed skill files directly (use these paths even if a same-named global skill exists):
- Core filter, always on: `antislop`: `.claude/skills/antislop/SKILL.md`
- UI / visual: `antislop-ui`: `.claude/skills/antislop-ui/SKILL.md`
- Copy & text: `antislop-copywriting`: `.claude/skills/antislop-copywriting/SKILL.md`
- People: `antislop-human`: `.claude/skills/antislop-human/SKILL.md`
- Code comments: `antislop-code`: `.claude/skills/antislop-code/SKILL.md`
- Mobile / responsive: `antislop-layoutmobile`: `.claude/skills/antislop-layoutmobile/SKILL.md`
Before starting, follow the core's "Two Usage Modes" section in strict order: explicit session instruction first, then global preference, then ask. A session instruction always wins. For a resolved mode, say `antislop active: <mode> (session override).` or `antislop active: <mode> (global preference).` once before presenting findings or making edits, using the actual mode and source. Acknowledging the user's request without naming the source does not replace this notice.
Only an explicit choice of antislop during or after selects a session mode. A request to review, audit, or avoid file edits does not select a mode; read the global preference in that case. Another skill's mode does not select antislop's mode.
If the mode is unresolved, ask during/after and end the response; wait for the answer before any UI review, planning, or concept. For read-only tasks, put the active-mode notice only at the start of the final answer, never in progress messages. For editing tasks, announce before the first edit and omit it from the final answer.
To update antislop later: `npx antislop-ai --update`, or run `npx antislop-ai` and pick Overwrite them.
<!-- antislop:end -->

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

Rules:
- When graphify-out/graph.json exists, run `graphify query "<question>"` before your first grep, search or source-file read for a codebase question, and put this rule in every subagent prompt that explores code. Read raw files only for lines the graph or an earlier read already located. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
- A committed graphify-out/graph.json is rewritten whole on every build, so a large diff to it in a pull request is expected. Do not flag it as churn or suggest skipping the graph rebuild or its hooks.
