# Bau der Oberfläche

Wie die Oberfläche gebaut ist und woran sie sich hält. Die Idee dahinter, Farben, Schriften und Verbote stehen in `docs/gestaltung.md`. Svelte 5 mit
Runen, TypeScript streng, kein weiteres Paket.

## Wo was liegt

| Datei | Inhalt |
| --- | --- |
| `index.html`, `src/main.ts` | Leinwand, Ladebild, Einstieg. |
| `src/ui/state.svelte.ts` | **Der Zustand** (`atlas`): wo man ist, Steam, Reisen, Adressen. Nur hier wird mit Engine und Steam gesprochen. |
| `src/ui/ui.svelte.ts` | Was nur die Oberfläche angeht: offene Schubladen und ob wenig Platz ist (`narrow` hochkant, `flat` Handy quer, `compact` eins von beiden). |
| `src/ui/ton.svelte.ts`, `Ton.svelte` | Klang ein und aus. Von sich aus ist der Atlas stumm; die Wahl bleibt im Browser. |
| `src/ui/app.css` | Farben, Schriften, Taste (`kbd`), `.hinweis`, `.aufbild` (Schrift auf dem Bild), `--rand`, `--zug`. |
| `src/ui/Titel.svelte` | Titelzug eines Spiels: `<Titel id size max? align? compact? />`, lädt seine Schrift selbst. |
| `src/ui/App.svelte` | Welche Ansicht gerade steht. |
| `src/lettering/titel.ts` | Titelzüge aller 41 Spiele, von dort auch `loadTitel(id)` für SVG. |
| `src/worlds/index.ts` | `WORLDS`, `worldById`; `layout.ts`: `SPOTS`, `SEAS`, `SHEET`, `feld()` |
| `src/steam/format.ts` | `stunden`, `seit`, `datum`, `zahl`, `dauerInWorten`, `groesse`. Immer diese benutzen. |

## Der Zustand `atlas`

Lesen: `view` (`map world index report compass steam`), `world`, `meta`, `place` (Index oder null), `mood`, `arriving`, `hovered`, `touring`, `notice`, `calm`
(reduzierte Bewegung), `touch`; `source` (`none steam file example`), `library`, `analysis`, `play` (Daten der offenen Welt), `log`, `server`, `status`, `busy`,
`problem`, `detail` (seltenste Errungenschaften, Spieler gerade online; oft null).

Rufen: `open(id, place?)`, `goPlace(i|null)`, `stepPlace(±1)`, `go(view)`, `back()`, `point(id|null, fly?)`, `setMood(i)`, `settle()` (Ankunft überspringen),
`tour()`, `launch(id)` und `startGame(id)` (Weiterspielen; `href` null = `startGame`, sonst Link mit `target="_blank" rel="noopener"`), `example()`,
`readFile(file)`, `configure({account, profile, key})`, `removeKey()`, `refresh()`, `forget()`, `say(text)`, `cover(true|false)` (Tafel deckt alles zu, 3D ruht).

Offene Welt und Tafeln: Register, Auswertung und Steam legen sich über die offene Welt, `back()` führt in sie zurück. Karte und Kompass verlassen sie.

## Die 3D-Szene darunter

`atlas.engine` nur für das, was sich mit jedem Bild ändert. Niemals `$state` je Bild setzen: `const off = atlas.engine.onFrame(() => { el.style.transform = … })`, beim
Abbau `off()`. Feste DOM-Knoten, nur `transform` und `opacity`.

- `frameOf(id, out)` Kasten der Insel im Fenster und `name`, der Punkt auf dem Wasser südlich davon, an den ihr Name gehört
- `toScreen(vec, out)`, `mapAt(px, py)`, `gridOnEdge(SHEET, top)` Gitterlinien am Fensterrand, passend zu `feld()`
- `worlds.get(id).locate(place, vec)` Ort in der Welt, `bounds`, `heading` Blickrichtung, `bearings()` Peilung zu allen Welten, `neighbours(id, n)`
- Orte: `meta.places[i]` mit `name`, `orig?`, `text`, `kind?` (`stadt dorf feste berg tempel ruine hafen hoehle natur werk kampf wrack`, für das Kartenzeichen; ohne Angabe
  ein schlichter Punkt)
- `rig.view` (`dist` 95 bis rund 1750 auf der Karte), `rig.flight`, `rig.inset.left/right/top/bottom` (Anteil 0 bis 1, den Tafeln verdecken: das Motiv rückt in die freie Fläche)

Die Übersicht ist ein gedrucktes Blatt: Rahmen mit Gitterbuchstaben, Gewässernamen, Windrose und der große Titel „Game Atlas“ sind schon in 3D gedruckt. Die
Oberfläche wiederholt davon nichts. Welten ohne Spielzeit sind orange Strichzeichnungen, sobald Steam-Daten da sind.

## Der Auftakt

`landing()` in `state.svelte.ts` bestimmt den ersten Ausschnitt: ein breites Fenster zeigt das ganze Blatt, ein schmales die Ecke mit dem Titel, ein
Handy die See um die Windrose. Beim Öffnen steht die Kamera dicht über der Rose, dann heben sich die Inseln aus dem Papier (`playIntro()`). Wer währenddessen
eine Welt anklickt, wartet nicht: der Rest läuft dann fünfmal so schnell ab. Mit einer Adresse wie `#skyrim-weisslauf` geht es ohne Auftakt direkt dorthin.

Die Legende unten rechts („Je tiefer die See, desto länger warst du dort“) erscheint erst mit Spieldaten. Bis dahin steht dort, wie man segelt.

## Regeln

1. **Drei Datenlagen** überall: ohne Steam (alles funktioniert, nichts wirkt kaputt, nirgends „0 Stunden“), mit Beispieldaten (`source === 'example'`, dann
   steht sichtbar „Beispielspieler“ dabei), mit echten Daten. Fehlende Felder sind normal: `achievements`, `last`, `hours`, `worldKm2`, `tonight`, `facts`
   können fehlen oder leer sein. Es gibt Bibliotheken mit einem Spiel und mit achthundert.
2. **Kein Kasten, kein Baukasten.** Die Verbotsliste in `docs/gestaltung.md` gilt wörtlich. Im Zweifel: Wie hätte es ein Kartenverlag gesetzt?
3. **Text**: Deutsch mit ß, per du, trocken, keine Ausrufezeichen, keine Gedankenstriche. Knöpfe sagen, was passiert. Mindestens 14 px. Auf dem Bild
   lesbar, auch über Schnee (`.aufbild` und Verläufe ins Schwarze).
4. **Bedienung**: jede Taste ist auch ein Knopf und umgekehrt, echte `button`/`a`, sichtbarer Fokus, Esc geht immer einen Schritt zurück. Tasten nicht abfangen,
   während in ein Feld getippt wird. Treffer auf dem Handy mindestens 44 px, nichts liegt unter dem Daumenrand (`env(safe-area-inset-bottom)`).
5. **Durchlässig**: Behälter über der Szene haben `pointer-events: none`, nur Bedienelemente fangen Zeiger. Sonst lässt sich die Karte nicht ziehen.
6. **Bewegung** nach `docs/gestaltung.md`: 180 bis 500 ms mit `var(--zug)`, nie federn, unter `prefers-reduced-motion` nur Blenden. Zustände wechseln nicht
   hart: was geht, geht kurz (150 ms), was kommt, nimmt sich Zeit und kommt gestaffelt.
7. **Größen**: 1440×900, 1280×720, 2560×1440, 1024×768, 390×844 hochkant und 844×390 quer, dazu halbe Fenster (720 und 900 px breit, 620 px hoch). Unter
   760 px Breite eigenes Layout, kein geschrumpftes.
8. Keine Netzadressen außer den Links aus `launch()`. Keine `alert`, `confirm`, `window.open`. `localStorage` nur in `try/catch`. Eigene Dateien relativ (`./…`).
9. Sauberer Code: kleine Komponenten, sprechende Namen, wenige Kommentare (englisch, nur wo es nötig ist), keine toten Zeilen. `npm run check` ohne Fehler.

## Prüfen

`npm run ui -- <was>` fotografiert die echte Anwendung nach `tools/out/ui-….png` (Beispiele im Kopf von `tools/ui.mjs`): `karte --hover=skyrim --beispiel`,
`skyrim --beispiel`, `skyrim --ankunft`, `skyrim/0`, `register --beispiel`, `auswertung --beispiel --voll`, `kompass`, `steam`, dazu `--w= --h= --touch` und
`--tu="…"` für eigenes JavaScript davor (`atlasState` ist der Zustand). `--only=skyrim,witcher3,hzd` lädt weniger Welten und ist viel schneller. Für Übergänge
mehrere Bilder kurz hintereinander über `--tu` und `--warte`. Es fotografiert immer nur ein Aufruf, weitere warten.
