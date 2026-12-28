#!/bin/bash
# Comprobación rápida sin navegador: sintaxis de todos los scripts y
# que cada juego del catálogo existe y se sirve por HTTP.
# Para la batería completa con navegador usa: npm test
set -e
cd "$(dirname "$0")"

echo "🎮 Verificando juegos de Bruno y Vega..."

echo "📝 Sintaxis de los scripts..."
for f in app.js games-catalog.js game-*.js script-*.js; do
  node --check "$f"
done
echo "✅ Sintaxis OK"

PORT=8000
STARTED=""
if ! curl -s "http://localhost:$PORT/" > /dev/null 2>&1; then
  echo "⚠️  Iniciando servidor estático (node tests/static-server.cjs)..."
  node tests/static-server.cjs &
  STARTED=$!
  sleep 2
fi
trap '[ -n "$STARTED" ] && kill "$STARTED"' EXIT

FILES=$(node -e "global.window={};require('./games-catalog.js');console.log(window.GAMES_CATALOG.map(g=>g.file).join(' '))")
for file in index.html $FILES; do
  if curl -f -s "http://localhost:$PORT/$file" > /dev/null; then
    echo "✅ $file"
  else
    echo "❌ Error al servir $file"
    exit 1
  fi
done

echo "🎉 ¡Todos los juegos del catálogo se sirven correctamente!"
