#!/bin/sh
# Builds the engine for debug builds into debug/wasm/, which git ignores. It is NetHack as in engine/ with debug/engine/ added to a copy of it,
# so engine/ and the engine that ships (src/engine/wasm) stay as they are. Needs Emscripten, as engine-build.sh does.
#   debug/engine/build.sh          only if something changed since the last time
#   debug/engine/build.sh --force
set -e
HERE="$(cd "$(dirname "$0")" && pwd)"; ROOT="$(cd "$HERE/../.." && pwd)"; OUT="$ROOT/debug/wasm"
SUM="$(cd "$ROOT" && find engine debug/engine -type f ! -name .DS_Store -print0 | LC_ALL=C sort -z | xargs -0 shasum | shasum | cut -d' ' -f1)"
if [ "$1" != "--force" ] && [ -f "$OUT/nethack.wasm" ] && [ "$(cat "$OUT/made-from" 2>/dev/null)" = "$SUM" ]; then exit 0; fi
command -v emcc >/dev/null || { echo "The debug engine has to be built, and emcc is not there: brew install emscripten"; exit 1; }
echo "Building the debug engine. The first time takes about a minute."
# NetHack's makefiles cannot cope with spaces in a path, so build in a temp copy, one for each checkout.
BUILD="${CLAYHACK_DEBUG_BUILD:-/tmp/clayhack-debug-$(printf %s "$ROOT" | shasum | cut -c1-10)}"
mkdir -p "$BUILD" "$OUT"
rsync -a "$ROOT/engine/" "$BUILD/"
cp "$HERE/claydebug.h" "$BUILD/include/"; cp "$HERE/claydebug.c" "$BUILD/win/shim/"
node "$HERE/hooks.mjs" "$BUILD"
cd "$BUILD"
if [ ! -f src/Makefile ]; then
  case "$(uname)" in Darwin) HINTS=macOS.501;; *) HINTS=linux.501;; esac
  (cd sys/unix && sh setup.sh "hints/$HINTS" >/dev/null)
fi
make CROSS_TO_WASM=1 all > build.log 2>&1 || { grep -nE 'error:|\*\*\*' build.log; tail -20 build.log; exit 1; }
cp targets/wasm/nethack.js targets/wasm/nethack.wasm "$OUT/"; chmod 644 "$OUT/nethack.wasm"; printf %s "$SUM" > "$OUT/made-from"
