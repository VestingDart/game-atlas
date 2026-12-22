#!/usr/bin/env bash
# Startet den Atlas (Linux und macOS).
cd "$(dirname "$0")" || exit 1

halt() {
  echo
  echo "$1"
  [ -t 0 ] && read -r -p "Drück die Eingabetaste, um das Fenster zu schließen."
  exit 1
}

NODE_HINT="Der Atlas braucht Node.js 22.18 oder neuer. Hol es dir unter https://nodejs.org und starte dann noch einmal."
command -v node >/dev/null 2>&1 || halt "$NODE_HINT"
command -v npm >/dev/null 2>&1 || halt "$NODE_HINT"

node server/preflight.mjs
state=$?
[ "$state" -eq 1 ] && halt "$NODE_HINT"

if [ ! -d node_modules ]; then
  echo "Beim ersten Start werden die Bausteine geladen. Das dauert etwas."
  npm install || halt "Das Laden ist fehlgeschlagen. Prüf deine Internetverbindung."
fi

if [ "$state" -ne 0 ]; then
  echo "Die Oberfläche wird gebaut."
  npm run build || halt "Das Bauen ist fehlgeschlagen. Die Meldung darüber sagt, woran es liegt."
fi

npm start || halt "Der Atlas wurde mit einem Fehler beendet."
