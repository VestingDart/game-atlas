# Bau der Oberfläche

Die Gestaltung ist entschieden, hier steht, wie sie in die echte Anwendung kommt. Erst `docs/gestaltung.md` lesen (Idee, Farben, Schrift, Verbote),
dann das hier. Svelte 5 mit Runen, TypeScript streng, kein weiteres Paket.

## Was entschieden ist

Drei Entwürfe liegen in `/tmp/claude-0/s/524587853089/scratchpad/entwurf/{a,b,c}/` als HTML mit Bildern in `png/`. Es gilt:

- **B „Kartenmenü“ ist das Grundgerüst**: Karte mit Kompassleiste, Peilklammern und Steckbrief, Spielblatt mit Ankunft, Ruhe und Ort, Register, Handy. Die
  Tasten sind zugleich die Knöpfe.
- **C „Schautafel“ ist die Auswertung**: orange Wandtafel, gestochene Berge mit hängenden Flüssen, Bohrkern, Weltgrößen, Logbuch. Aus C kommt auch
  die kleine Gitterkarte im Register, auf der die Welten an ihrer echten Stelle liegen.
- **A liefert die Legende** auf der Karte: „Je tiefer die See, desto länger warst du dort“, mit kleinen Inseln für nie, 10, 50 und über 150 Stunden.

Die Entwürfe sind der Maßstab für Proportion, Dichte, Schriftgrößen und Ton. Sie waren aber Bilder: feste Zahlen, ein Fenster, sechs Spiele. In der
Anwendung muss alles mit echten Daten, 41 Welten, langen und kurzen Namen, mit und ohne Steam und in jeder Fenstergröße stimmen. Wo der Entwurf
schummelt (Maßstab „5 km“ auf der Übersicht, feste Pixelorte), wird es richtig gemacht oder weggelassen.

## Wo was liegt

| Datei | Inhalt |
| --- | --- |
| `index.html`, `src/main.ts` | Leinwand, Ladebild, Einstieg. Fertig. |
| `src/ui/state.svelte.ts` | **Der Zustand** (`atlas`): wo man ist, Steam, Reisen, Adressen. Nur hier wird mit Engine und Steam gesprochen. |
| `src/ui/app.css` | Farben, Schriften, Taste (`kbd`), `.hinweis`, `.aufbild` (Schrift auf dem Bild), `--rand`, `--zug`. |
| `src/ui/Titel.svelte` | Titelzug eines Spiels: `<Titel id size max? align? compact? />`, lädt seine Schrift selbst. |
| `src/ui/App.svelte` | Welche Ansicht gerade steht. |
| `src/lettering/titel.ts` | Titelzüge aller 41 Spiele, von dort auch `loadTitel(id)` für SVG. |
| `src/worlds/index.ts` | `WORLDS`, `worldById`; `layout.ts`: `SPOTS`, `SEAS`, `SHEET`, `feld()` |
| `src/steam/format.ts` | `stunden`, `seit`, `datum`, `zahl`, `dauerInWorten`, `groesse`. Immer diese benutzen. |

Der Zustand gehört allen: fehlt etwas, klein und gezielt ergänzen (Edit, nie die Datei neu schreiben), im Bericht nennen.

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
7. **Größen**: 1440×900, 1280×720, 2560×1440, 1024×768, 390×844 hochkant und 844×390 quer. Unter 760 px Breite eigenes Layout, kein geschrumpftes.
8. Keine Netzadressen außer den Links aus `launch()`. Keine `alert`, `confirm`, `window.open`. `localStorage` nur in `try/catch`. Eigene Dateien relativ (`./…`).
9. Sauberer Code: kleine Komponenten, sprechende Namen, wenige Kommentare (englisch, nur wo es nötig ist), keine toten Zeilen. `npm run check` ohne Fehler.

## Prüfen

`npm run ui -- <was>` fotografiert die echte Anwendung nach `tools/out/ui-….png` (Beispiele im Kopf von `tools/ui.mjs`): `karte --hover=skyrim --beispiel`,
`skyrim --beispiel`, `skyrim --ankunft`, `skyrim/0`, `register --beispiel`, `auswertung --beispiel --voll`, `kompass`, `steam`, dazu `--w= --h= --touch` und `--tu="…"` für
eigenes JavaScript davor (`atlasState` ist der Zustand). `--only=skyrim,witcher3,hzd` lädt weniger Welten und ist viel schneller. Es fotografiert immer nur einer, bei
Andrang kurz warten. **Jedes Bild mit Read ansehen**, neben den Entwurf halten und so lange nachbessern, bis es mindestens so gut ist. Danach die Übergänge:
mehrere Bilder kurz hintereinander über `--tu` und `--warte`.

Kein git, keine weiteren Agents, kein `npm install`, keine fremden Prozesse beenden. An Engine und Welten nichts ändern, Wünsche in den Bericht.
