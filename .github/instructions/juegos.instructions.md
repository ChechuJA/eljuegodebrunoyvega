---
applyTo: "script-*.js,game-*.js,games-catalog.js"
---

# Reglas para el código de los juegos

- Estructura de un juego: `window.registerGame = function () { const K = GameKit, A = K.art; …; return K.start({ id, title, typing, best, init, update, render, onKey, onPointer }); };`
- Estado solo dentro de `init()`; `update(s, dt, g)` no dibuja y `render(ctx, s, g)` no cambia el estado. Coordenadas lógicas 800 × 500 (`K.W`, `K.H`).
- Botones con `g.ui.button(id, x, y, w, h, etiqueta, { color, key, onClick })` (mín. 56 × 56). HUD con `g.ui.hud({ score, level, time, lives, best })`.
- Final con `g.finish({ title, subtitle, stars, score, scoreLabel, stats })`. Pierde con amabilidad: mensajes positivos y siempre «Otra vez».
- Sonidos con `g.sound.play('pop'|'good'|'great'|'bad'|'tick'|'whoosh'|'win'|'lose')`; nunca archivos de audio externos.
- Efectos con `g.fx.burst / confetti / float / shake`. Temporizadores con `g.after(seg, fn)`.
- Texto con `K.text`, `K.paragraph`, `K.panel`; tamaño ≥ 18 px. Comprueba que ninguna cadena se sale de su caja.
- Juegos de teclear: `typing: true` (P deja de pausar), compara con `K.noAccent`, acepta ñ, muestra qué dedo usar (`A.fingerOf`) en los niveles de 4–6 años.
- Aleatoriedad con `K.rnd / K.rint / K.pick / K.shuffle`. Palabras y emojis de `K.data`; no repitas listas ya existentes.
- Nada de `alert`, `prompt`, `confirm`, `eval`, `document.write`, recursos remotos ni `console.log` olvidados.
- Los listeners globales se registran solo mediante GameKit para que se eliminen al salir.
- Marcas registradas, personajes ajenos, alcohol y violencia: no.
- En `games-catalog.js`, `controls` es `[ [teclaOGesto, descripción], … ]` y describe exactamente lo que hace el juego; `score` es la clave real usada en `best`.
