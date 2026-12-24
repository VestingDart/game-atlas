# Game Atlas

Ein 3D-Atlas deiner Spielwelten, gezeichnet wie eine Seekarte bei Nacht. 41 Welten liegen als Inseln in einer schwarzen See. Du segelst
über die Karte, fliegst in eine Welt hinein, besuchst ihre Orte und startest von dort dein Spiel.

**Die Tiefenlinien sind deine Spielstunden.** Je länger du in einer Welt warst, desto mehr orange Linien liegen um ihre Insel. Welten, die
du nie gestartet hast, sind nur eine orange Strichzeichnung und werden farbig, sobald du sie spielst.

## Starten

Du brauchst [Node.js](https://nodejs.org) 22.18 oder neuer. Lade dir den Atlas herunter (auf GitHub unter „Code“, „Download ZIP“), entpacke
die ganze Datei und doppelklicke dann im Ordner:

| System | Datei |
| --- | --- |
| Windows | `start.bat` |
| macOS | `start.command` |
| Linux | `start.sh` |

Beim ersten Mal lädt der Atlas seine Bausteine und baut die Oberfläche, das dauert etwas. Danach öffnet er sich im Browser unter
`http://127.0.0.1:4747`. Beenden mit `Strg + C` im Fenster des Programms.

Windows und macOS warnen beim ersten Mal vor Dateien aus dem Internet. Unter Windows geht es mit „Weitere Informationen“ und „Trotzdem
ausführen“ weiter, unter macOS mit einem Rechtsklick auf die Datei und „Öffnen“.

Von Hand geht es so:

```bash
npm install
```

```bash
npm run build
```

```bash
npm start
```

## Mit Steam verbinden

1. **Von selbst.** Läuft der Atlas auf dem Rechner, auf dem auch Steam installiert ist, findet er den Steam-Ordner und liest deine
   Spielzeiten. Ein Schlüssel ist dafür nicht nötig.
2. **Mit eigenem Schlüssel.** Ein [Steam-Web-API-Schlüssel](https://steamcommunity.com/dev/apikey) zeigt auch Spiele, die nie auf diesem
   Rechner waren, und deine Errungenschaften. Er wird im Bereich „Steam“ eingetragen und bleibt in einer Datei auf deinem Rechner.
3. **Mit einer Datei.** Ohne das Programm genügt es, die `localconfig.vdf` aus dem Steam-Ordner ins Fenster zu ziehen. Sie verlässt den
   Browser nicht, und er merkt sich deine Stunden bis zum nächsten Mal.

Zum Ausprobieren gibt es einen erfundenen Beispielspieler. Wie das Lesen im Einzelnen funktioniert, steht in [docs/steam.md](docs/steam.md).

## Was drin ist

- **Karte.** Alle Welten auf einem gedruckten Blatt mit Suchgitter, Windrose und Seenamen.
- **Welten.** Jede ist ein eigenes 3D-Modell mit acht bis zwölf Orten, zwei Stimmungen, eigenem Klang, Rundflug und Wissenswertem.
- **Register.** Alle Spiele und Orte alphabetisch, mit Verweis auf das Suchgitter.
- **Auswertung.** Deine Stunden als Bergtafel, Bohrkern und Logbuch, dazu die Welten im Größenvergleich.
- **Was spiele ich heute?** Eine Windrose zwischen ruhig und brutal, Freiheit und Geschichte. Du drehst, der Atlas schlägt vor.

| Taste | Wirkung |
| --- | --- |
| Ziehen, Mausrad | segeln, näher heran |
| Rechte Maustaste | drehen und neigen |
| `/` | Suche über Spiele und Orte |
| `R` `A` `K` `S` | Register, Auswertung, Kompass, Steam |
| `Q` `E` | voriger und nächster Ort in einer Welt |
| `M` `F` `I` | andere Stimmung, Rundflug, Wissenswertes |
| `T` | Ton ein und aus |
| `Esc` | einen Schritt zurück |

## Aufbau

| Ordner | Inhalt |
| --- | --- |
| `src/engine` | Karte, See, Licht, Kamera, Baukasten für die Modelle |
| `src/worlds` | die Welten: Texte und Orte in `meta.ts`, Modelle in `scene.ts`, Lage in `layout.ts` |
| `src/ui` | die Oberfläche |
| `src/steam`, `server` | Lesen und Auswerten der Steam-Daten, der kleine Server |
| `bake` | rechnet die Landschaften vor und legt sie in `public/worlds` ab |
| `docs` | Gestaltung, Bildregie, Anleitung zum Bauen neuer Welten |

Eine neue Welt bauen: [docs/welten-bauen.md](docs/welten-bauen.md).

`npm run build` schreibt alles nach `dist`. Der Ordner läuft auf jedem einfachen Webspeicher, dann ohne den kleinen Server und mit der Datei als Weg zu den
Spielzeiten. Bis die Karte steht, lädt der Atlas knapp 5 MB, jede Welt beim ersten Besuch 1 bis 3 MB. Die Landschaften liegen dafür als Text in
`worlds/*.json`, weil manche Speicher unbekannte Binärdateien nicht ausliefern. Die Dateinamen bleiben von Mal zu Mal gleich, so ändert sich bei einer
neuen Fassung nur, was wirklich neu ist.

```bash
npm run dev
```

```bash
npm run check
```

```bash
npm test
```

## Rechtliches

Game Atlas ist ein privates, nicht kommerzielles Fan-Projekt ohne Verbindung zu den Studios, Verlagen oder zu Valve. Alle Landschaften und
Modelle sind eigene Interpretationen aus Code. Es sind keine Dateien, Logos, Texte oder Figuren aus den Spielen enthalten. Steam und alle
Spieltitel sind Marken ihrer jeweiligen Inhaber.

Höhendaten realer Landschaften: Mapzen und Tilezen, Terrain Tiles auf AWS
([Quellen im Einzelnen](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)). Die Schriften stehen unter der SIL Open Font
License, siehe `public/fonts/ui/LIZENZEN.md` und `public/fonts/titel/LIZENZEN.md`.
