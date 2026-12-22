# Steam-Anbindung

Der Atlas läuft lokal: `npm start` startet einen kleinen Server ohne Abhängigkeiten (`server/index.mjs`, Port 4747, nur
127.0.0.1), der `dist/` ausliefert und die Steam-Daten liest. Ohne Server (veröffentlichte Seite) kann man eine Datei hineinziehen.
Die Datentypen stehen in `src/steam/types.ts` und sind der Vertrag zwischen Server und Oberfläche.

## Wege zu den Daten

1. **Steam-Ordner** (Standard, ohne Schlüssel, ohne Internet): Steam-Installation finden, Bibliothek, Spielzeiten, zuletzt gespielt,
   installierte Spiele, Genres, Fortschritt lesen.
2. **Web-API** (freiwillig): mit eigenem API-Schlüssel und SteamID, Profil-Link oder Kurzname. Ergänzt Spiele, die nie auf diesem Rechner
   waren, Errungenschaften mit Seltenheit und Profilbild.
3. **Datei** `localconfig.vdf` in das Fenster ziehen. Sie verlässt den Browser nicht. Was daraus gelesen wurde, merkt er sich (`localStorage`), bis man
   auf „Trennen“ drückt.

Mehrere Fassungen eines Spiels zählen zu einer Welt (`appIds` in `src/worlds/<id>/meta.ts`): Skyrim, die Special Edition und VR zum Beispiel, oder Terraria und
tModLoader. Die erste Nummer ist die Hauptfassung. Kennt Steams Namensdatei ein Spiel des Atlas nicht, zählt es trotzdem.

## Schnittstelle

| Aufruf | Antwort |
| --- | --- |
| `GET /api/status` | `Status` |
| `GET /api/library` | `Library`, 409 mit `{ problem }`, wenn noch nichts verbunden ist |
| `POST /api/refresh` | liest alles neu, `Library` |
| `GET /api/history` | `Snapshot[]`, ältester Tag zuerst |
| `GET /api/game/:appId` | `GameDetail` |
| `POST /api/config` | Body `{ account?: string, profile?: string, key?: string }`, prüft und speichert, `Status`. Bei Fehler 400 `{ problem }` |
| `DELETE /api/config/key` | löscht den Schlüssel, `Status` |
| `POST /api/play/:appId` | startet das Spiel über Steam, 204 |
| `GET /api/art/:appId/:kind` | Bild aus dem lokalen Steam-Cache, `kind` = header, capsule, hero, logo, icon. 404, wenn nicht vorhanden |

Fehlertexte sind fertige deutsche Sätze, die sagen, was los ist und was man tun kann.
