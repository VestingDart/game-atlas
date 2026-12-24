#!/usr/bin/env bash
# Startet den Atlas unter Linux und macOS. Alles Weitere macht server/start.mjs.
cd "$(dirname "$0")" || exit 1

if command -v node >/dev/null 2>&1; then
  node server/start.mjs "$@" && exit 0
else
  echo "Der Atlas braucht Node.js 22.18 oder neuer. Hol es dir unter https://nodejs.org und starte dann noch einmal."
fi
[ -t 0 ] && read -r -p "Drück die Eingabetaste, um das Fenster zu schließen."
exit 1
