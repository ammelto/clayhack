#!/bin/sh
# Rewrites clayhack.patch after a change in engine/: undoes the committed patch to get NetHack's own files back, then
# compares. Name any file that has not been patched before:  scripts/make-patch.sh src/hack.c
set -e
cd "$(dirname "$0")/.."; TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"' EXIT
git show HEAD:clayhack.patch > "$TMP/old.patch"
WAS="$(sed -n 's|^+++ b/||p' "$TMP/old.patch")"
mkdir "$TMP/a"; for f in $WAS "$@"; do mkdir -p "$TMP/a/$(dirname "$f")"; git show "HEAD:engine/$f" > "$TMP/a/$f"; done
(cd "$TMP/a" && patch -s -R -E -p1 < ../old.patch)
for f in $(printf '%s\n' $WAS "$@" | sort -u); do
  [ -f "$TMP/a/$f" ] && FROM="$TMP/a/$f" || FROM=/dev/null
  diff -u -L "a/$f" -L "b/$f" "$FROM" "engine/$f" || true
done > "$TMP/new.patch"
cp "$TMP/new.patch" clayhack.patch; grep -c '^+++' clayhack.patch
