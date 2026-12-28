# Instrucciones de Copilot · El juego de Bruno y Vega

Colección de minijuegos 2D para niños de **4 a 10 años**, hecha con JavaScript puro, HTML5 Canvas y CSS3, publicada como sitio estático en **GitHub Pages**. Responde y escribe todos los textos visibles en **español de España**. Estas reglas son el estándar común: todos los juegos deben compartir el mismo perfil visual y de usabilidad.

## Arquitectura (no la rompas)

| Archivo | Para qué sirve |
|---|---|
| `index.html`, `style.css`, `app.js` | Menú, filtro de edad, nombre del jugador, **pantalla de instrucciones**, lanzamiento y limpieza de juegos. |
| `games-catalog.js` | **Única fuente de verdad** de los juegos: menú, instrucciones, controles y claves de récord. |
| `game-kit.js` | Motor común `window.GameKit` (bucle, estados, entrada, botones, HUD, pausa, resultado, sonido, efectos). |
| `game-art.js` | Arte común `GameKit.art` (fondos, mascotas, globos, teclado español, emojis). |
| `game-data.js` | Datos comunes `GameKit.data` (palabras, frases, animales, frutas, colores, formas). |
| `game-catcher.js` | Motores reutilizables `GameKit.catcher` (atrapar cosas que caen) y `GameKit.adv` (recorrido lateral con saltos). |
| `script-<id>.js` | Un juego. Define `window.registerGame = function () { … return limpieza; }`. |
| `assets/` | Recursos locales con licencia (fuente Fredoka, SVG). |
| `tests/` | Pruebas Playwright guiadas por el catálogo. |

- Los juegos nuevos **usan siempre GameKit** (`return GameKit.start({...})`). Mira `script-letras-globos.js` como plantilla de referencia.
- No añadas frameworks, bundlers, CDN, fuentes ni imágenes remotas, anuncios, analítica ni iframes de terceros. Todo debe funcionar sin red.
- Rutas **relativas** (sin `/` inicial): el sitio puede servirse desde un subdirectorio de Pages.
- Si cambias archivos que carga el navegador, sube `window.GAMES_VERSION` en `games-catalog.js` para invalidar la caché.

## Reglas de contenido infantil

- Tono amable y positivo: fallar nunca castiga con burlas ni pantallas de “Game Over” agresivas. Usa «¡Casi!», «Inténtalo otra vez», estrellas (0–3) y refuerzo positivo.
- Sin violencia, armas, alcohol (tampoco emojis como 🍾 🍺 🍷 🥂), apuestas, miedo, contenido comercial ni marcas registradas (ni nombres, ni personajes, ni logotipos: nada de Mario, UNO, Pokémon, etc.). Crea equivalentes originales.
- Sin datos personales: solo el nombre del jugador y los récords en `localStorage`, siempre en este dispositivo.
- Vocabulario y dificultad adecuados al rango de edad declarado en el catálogo (`ages`). Los juegos de 4–6 años no exigen leer frases largas ni rapidez.
- Sin parpadeos rápidos ni flashes intensos. Respeta `prefers-reduced-motion` en el menú.
- Texto con ortografía correcta (tildes, ¿?, ¡!). Prohibido dejar texto en inglés.

## Estándares de interfaz (lienzo lógico 800 × 500)

- Texto del juego **≥ 18 px** lógicos (HUD y títulos ≥ 22 px). Contraste alto; añade trazo o fondo si el texto va sobre una imagen.
- Zonas táctiles/clic **≥ 56 × 56 px** lógicos con separación ≥ 8 px. Todo lo que se pueda pulsar con ratón o dedo también se puede con teclado y viceversa, salvo que el juego exija teclado (mecanografía).
- Paleta alegre y saturada con bordes claros; personajes originales de silueta clara y expresivos (usa `GameKit.art.mascot`). Nada de rectángulos y círculos sueltos como arte principal.
- Los elementos jugables nunca se tapan con adornos, HUD o teclados de ayuda.
- El lienzo se escala solo con CSS (relación 8:5); no cambies `canvas.width/height` fuera de GameKit.
- Usa la fuente `Fredoka` (ya cargada) vía `GameKit.FONT`.

## Flujo obligatorio de cada juego

1. **Instrucciones al principio**: `app.js` muestra la ficha “Qué tienes que hacer / Cómo se juega” con los textos de `games-catalog.js` (`goal`, `controls`, `tip`). Rellénalos siempre, en frases cortas y concretas.
2. Cuenta atrás “3, 2, 1” (la gestiona GameKit) y juego.
3. **Pausa** con `Esc` o `P` (en juegos de teclear, solo `Esc`) y automática al perder el foco. Nada avanza en pausa.
4. **Reiniciar**, **volver al menú** y **sonido on/off** funcionan siempre y no dejan temporizadores, bucles ni listeners vivos (devuelve la limpieza; GameKit ya la gestiona).
5. Pantalla de resultado con estrellas y récord (`g.finish({...})`) y claves de récord propias.
6. Un solo `requestAnimationFrame` por juego, con `dt` limitado; nada de `setInterval` sueltos (usa `g.after`).

## Récords y almacenamiento

- Clave propia por juego en `camelCase` terminada en `High`, `Best` o `Record` (por ejemplo `letrasGlobosHigh`, nombre en `letrasGlobosHighName`). Debe coincidir con `score` en el catálogo.
- Usa `GameKit.store` (tolera `localStorage` bloqueado). Preferencias globales con prefijo `bv:`.

## Cómo añadir o cambiar un juego

1. Crea `script-<id>.js` con GameKit (ids en minúsculas con guiones).
2. Añade su entrada en `games-catalog.js`: `id, file, title, emoji, color, ages, category, tagline, goal, controls, tip, score` (y `keyboard`/`players` si procede). Los `controls` describen teclas o gestos reales del juego.
3. Elige la categoría: `teclado` (mecanografía), `retos` (lógica y observación), `accion`, `mesa`, `planeta` (clima) o `aventuras`.
4. Verifica a mano en el navegador: instrucciones → jugar → pausa → reiniciar → menú, con teclado y con puntero.
5. Ejecuta `npm test` (Playwright). Los tests recorren el catálogo automáticamente: un juego nuevo queda cubierto sin escribir código de prueba.
6. Actualiza el `README.md` si cambia el catálogo o la forma de trabajar.

## Comandos

```powershell
npm install                # una vez
npx playwright install chromium
npm test                   # toda la batería (arranca tests/static-server.cjs en :8000)
npx playwright test tests/<archivo>.spec.js
```

El servidor de pruebas sirve también bajo `/coleccion/` para simular el subdirectorio de GitHub Pages.

## Pruebas y honestidad

- No declares que algo funciona si no lo has ejecutado. Informa de lo que probaste y de lo que no.
- No borres ni debilites pruebas para que pasen. Corrige el juego.
- Mantén los cambios acotados; no reescribas juegos ajenos al encargo.

Consulta también `.github/instructions/*.instructions.md`, `.github/prompts/nuevo-juego.prompt.md` y el agente `.github/agents/desarrollador-videojuegos-web.agent.md`.
