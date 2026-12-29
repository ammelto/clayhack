#!/bin/sh
# Builds NetHack 5.0.1 (engine/) to WebAssembly and regenerates the name tables.
# Needs Emscripten (brew install emscripten) and a C compiler.
#   ./engine-build.sh          only what changed
#   ./engine-build.sh --clean  from scratch, about a minute
set -e
ROOT="$(cd "$(dirname "$0")" && pwd)"
# NetHack's makefiles cannot cope with spaces in a path, so build in a temp copy.
BUILD="${CLAYHACK_BUILD:-/tmp/clayhack-engine-build}"
command -v emcc >/dev/null || { echo "emcc not found: brew install emscripten"; exit 1; }
if [ "$1" = "--clean" ]; then rm -rf "$BUILD"; fi
mkdir -p "$BUILD"
rsync -a "$ROOT/engine/" "$BUILD/"
cd "$BUILD"
if [ ! -f src/Makefile ]; then
  case "$(uname)" in Darwin) HINTS=macOS.501;; *) HINTS=linux.501;; esac
  (cd sys/unix && sh setup.sh "hints/$HINTS" >/dev/null)
fi
make CROSS_TO_WASM=1 all > build.log 2>&1 || { grep -nE 'error:|\*\*\*' build.log; tail -20 build.log; exit 1; }
mkdir -p "$ROOT/src/engine/wasm" "$ROOT/src/data"
cp targets/wasm/nethack.js targets/wasm/nethack.wasm "$ROOT/src/engine/wasm/"
chmod 644 "$ROOT/src/engine/wasm/nethack.wasm"
# The tables use the engine's own flags. A missed flag would shift every ID.
cc -w -std=gnu99 -Iinclude -Inhlua/lua/src -DFAKE_MAIL -DSCORE_ON_BOTL -DNOTTYGRAPHICS -DSHIM_GRAPHICS -DLIBNH -DDLB \
  -DDEFAULT_WINDOW_SYS=\"shim\" -o gen-tables "$ROOT/scripts/gen-tables.c" src/monst.o src/objects.o src/drawing.o
./gen-tables > "$ROOT/src/data/tables.json"
node -e 'const t=JSON.parse(require("fs").readFileSync(process.argv[1]));console.log(`NetHack ${t.version}: ${t.monsters.length} monsters, ${t.objects.length} objects, ${t.symbols.length} symbols, ${t.maxGlyph} glyphs`)' "$ROOT/src/data/tables.json"
