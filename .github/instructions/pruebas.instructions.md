---
applyTo: "tests/**,playwright.config.js,test-games.sh"
---

# Reglas para las pruebas

- Playwright con `playwright.config.js`; el servidor es `tests/static-server.cjs` (puerto 8000; también sirve bajo `/coleccion/`).
- Las pruebas de catálogo leen `window.GAMES_CATALOG` desde la página: un juego nuevo queda cubierto sin tocar los tests.
- Tras `startGame(id)` aparece la ficha de instrucciones: pulsa `#helpGo` antes de jugar.
- Cada juego del catálogo debe: existir su archivo, cargar sin errores de consola ni `pageerror`, mostrar instrucciones, arrancar, pausar con `Escape`, reiniciar y volver al menú sin dejar bucles vivos.
- Comprueba lo visible (texto, botones, píxeles del lienzo no vacíos), no detalles internos.
- No uses esperas fijas largas; prefiere `expect.poll` o `waitForFunction`.
- No se ignoran fallos (`|| true`) ni se borran pruebas para que pasen. Informa con honestidad de lo ejecutado.
