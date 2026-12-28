---
description: "Crear un juego nuevo para la colección de Bruno y Vega con el estándar común"
agent: "agent"
argument-hint: "Idea del juego, edad (4–6 / 7–10) y categoría"
---

Crea un juego nuevo para esta colección siguiendo `.github/copilot-instructions.md` y `.github/instructions/juegos.instructions.md`.

1. Si falta, pregúntame la idea, el rango de edad y si es de mecanografía o de reto.
2. Crea `script-<id>.js` con GameKit usando `script-letras-globos.js` como plantilla. Que tenga arte original (mascotas de `GameKit.art`, fondo temático), progresión de dificultad suave, mensajes positivos y resultado con estrellas.
3. Añade su entrada completa en `games-catalog.js` (goal, controls, tip, score).
4. Pruébalo en el navegador con teclado y con puntero: instrucciones, jugar, pausa, reiniciar, menú. Revisa capturas de pantalla.
5. Ejecuta `npm test` y cuéntame con honestidad qué pasó.
