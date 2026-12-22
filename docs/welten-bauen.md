# Eine Welt bauen

Jede Welt im Atlas ist ein handgebautes 3D-Diorama der Spielkarte: ein leuchtendes, gemaltes Relief in einer
tintenschwarzen See. Dieses Dokument beschreibt, wie so eine Welt entsteht. Muster zum Abschauen, in dieser
Reihenfolge lesen: `bake/worlds/skyrim.ts`, `src/worlds/skyrim/meta.ts`, `src/worlds/skyrim/scene.ts`, danach
`tsushima` (echte Höhendaten).

## Der Maßstab

1. **Auf einen Blick erkennbar.** Wer das Spiel kennt, muss die Karte erkennen, bevor der Titel dasteht: Umriss,
   Flüsse, Farbzonen, die zwei oder drei Bauwerke, an die sich jeder erinnert.
2. **Lust, wieder zu spielen.** Eröffnungsbild wie ein Filmposter: klares Motiv, Tiefe (Vordergrund, Mitte, Ferne),
   Licht von der Seite, ein warmer und ein kühler Ton. Etwas bewegt sich: Drache, Schiffe, Rauch, Blätter, Züge.
3. **Gemalt, nicht generiert.** Gedämpfte, abgestimmte Farben mit wenigen satten Akzenten. Keine Grundfarben, kein
   Plastik. Große Formen zuerst, dann Details; lieber fünf gute Bauwerke als fünfzig Kisten.
4. **Eigenständig.** Die Welten liegen nebeneinander. Umriss, Palette, Tageszeit und Wetter sollen sich klar von den
   Nachbarn unterscheiden.

Keine Spieldateien, Logos oder fremden Modelle. Alles entsteht im Code.

## Dateien

| Datei | Inhalt |
| --- | --- |
| `data/research/<id>.json` | Recherche: Orte mit x/z, Fakten, Geografie. Grundlage für alles |
| `bake/worlds/<id>.ts` | Relief und Bodenfarben, wird einmal berechnet |
| `src/worlds/<id>/meta.ts` | Texte, Orte, Licht, Kamera |
| `src/worlds/<id>/scene.ts` | Bauwerke, Pflanzen, Tiere, Wetter |

Nur diese drei Dateien der eigenen Welt anlegen (und das Gebackene in `public/worlds/<id>/`, das entsteht von selbst). **`src/engine`, `bake/lib`, `tools`, `src/worlds/index.ts` und
`layout.ts` nicht ändern**, andere arbeiten gleichzeitig damit. Fehlt etwas, in der eigenen `scene.ts` lösen
(three.js darf direkt benutzt werden).

## Ablauf

```bash
npm run bake -- <id> --preview     # schnelle Draufsicht mit Raster und Ortsnamen -> tools/out/<id>-main.png
npm run bake -- <id>               # richtig backen -> public/worlds/<id>/ (5 bis 15 s)
npm run shot -- <id>               # Eröffnungsbild -> tools/out/shot-<id>.png
npm run shot -- <id> --sheet       # Eröffnung, Rückseite, von oben, Nahaufnahme auf einem Blatt
npm run shot -- <id> --place=3     # Nahaufnahme des vierten Orts
npm run shot -- <id> --orte        # alle Orte, zweite Stimmung und Rückseite, nummeriert auf einem Bogen (-orte.jpg)
npm run shot -- <id> --mood=1      # zweite Stimmung
npm run shot -- <id> --far         # so sieht die Welt auf der Übersichtskarte aus
npm run shot -- <id> --view=dist:60,yaw:20,pitch:25,x:-5,z:12
npm run shot -- _models            # Schauraum aller fertigen Modelle und Pflanzen
npm run check:world -- <id>        # prüft Typen, Texte und Dateien der eigenen Welt, muss ohne Fehler durchlaufen
```

Bilder immer **ansehen** (Read auf die PNG) und ehrlich kritisieren: Erkennt man das Spiel? Wo ist es matschig, leer,
zu bunt, zu dunkel? Dann verbessern. Mindestens drei Runden je Welt, und jeden Ort einmal aus der Nähe prüfen.
Die Kamera steht allen zur Verfügung und arbeitet eine Warteschlange ab (ein Bild dauert etwa 3 s), also gezielt
fotografieren und keine Schleifen über alle Orte in einem Befehl ohne Zeitlimit. Mehrere Bilder lassen sich mit `sharp`
zu einem Bogen zusammenlegen, das spart Zeit beim Ansehen.

## Koordinaten

100 × 100 Einheiten, Mitte (0, 0). **x: −50 Westen … 50 Osten, z: −50 Norden … 50 Süden**, y nach oben, Meeresspiegel
y = 0. Eine Stadt ist etwa 4 bis 8 Einheiten breit, ein Haus 0,4 bis 0,8, ein Wahrzeichen 2 bis 6 hoch, Berge 5 bis 16.
Wahrzeichen dürfen und sollen übertrieben groß sein, wie auf einer illustrierten Karte.

## Relief: `bake/worlds/<id>.ts`

```ts
import { defineBake, smooth, clamp } from '../lib/index.ts';
export default defineBake({
  main: { seed: 7, sculpt(t) { /* Formen, dann Farben */ } },
  // weitere, kleine Blöcke: insel: { n: 512, sculpt(t) {…}, out: { g: 161, tex: 512 } },
});
```

`smooth(a, b, v)` ist ein weicher Übergang von 0 bei a nach 1 bei b (a darf größer sein als b). Alle Methoden sind in
`bake/lib/sculpt.ts` dokumentiert. Übliche Reihenfolge:

1. **Grundfläche**: `t.set((x, z) => …)`, `t.hills({ h, scale, area, ridged })`, `t.blob(x, z, größe)` als weiches Rauschen −1…1.
2. **Große Formen**: `range(path, { h, w })` Gebirgszug, `peak(x, z, { h, r, sharp })`, `volcano`, `plateau(path, { h })`,
   `terrace({ step })` Tafelberge, `pillars({ area, h, r })` Felsnadeln, `crater`, `valley`, `canyon`, `dunes`.
3. **Umriss**, eine von drei Arten:
   - `island(path, { rough, shore, depth })`: natürliche Küste, außen Meer.
   - `cut(path, { rough })` oder `sheet(rand)`: herausgeschnittener Block mit senkrechten Wänden und Gesteinsschichten.
     Stark für Binnenländer. Beides zusammen geht auch (Himmelsrand: Küste im Norden, Schnittkanten sonst).
   - `dem(geo, { relief: 6, soft: 0.8 })`: echte Höhendaten, dazu `geo: { lat, lon, km }` im Patch. Danach `t.at(lat, lon)`
     → `[x, z]`. Läuft Festland über den Rand, `sheet(1)` für Schnittkanten oder `sink()` für eine auslaufende Küste.
     Relief ist stark überhöht: 4 bis 7 genügt, sonst werden Berge zu Nadeln.
4. **Baugrund** mit `flatten(x, z, r, { h, edge })` unter jede Stadt.
5. `erode({ amount: 150…250, strength: 0.3…0.5 })`: der wichtigste Aufruf für glaubwürdige Berge.
6. **Wasser**: `river(path, { w })` Quelle → Mündung, `lake(path)`. Danach ggf. `slump(2.2, 4)`.
7. **Farbe** mit `layer(material, wo, { colors, plant })`. `wo` bekommt `p.h, p.slope, p.shore, p.curve, p.flow, p.x, p.z` und
   liefert 0…1. Materialien: grass, forest, rock, snow, ice, sand, dirt, fields, city, paving, swamp, flowers, lava, ash,
   alien, crystal, metal, flat. `colors` von dunkel nach hell. `plant: 'name'` merkt sich die Fläche für Bäume.
   Reihenfolge: Boden → Wald → Fels nach Steigung → Schnee nach Höhe → Strand → Pflaster. `road(path)` für Wege.
   `clear((x, z) => 0…1)` hält Städte und Plätze von Bäumen frei.

Mehrere unterscheidbare Landschaftszonen mit weichen, durch `t.blob` ausgefransten Grenzen machen eine Karte lesbar.

## Texte, Licht, Kamera: `src/worlds/<id>/meta.ts`

Typ `WorldMeta` in `src/engine/world.ts`. Hinweise:

- `lettering: { font: '<id>', text: '…' }`: Titel so, wie er groß gesetzt wird. Die Schrift wird später zentral gewählt.
- `tint`: Erkennungsfarbe, muss auf Schwarz gut lesbar sein.
- `places`: 8 bis 13 Orte aus der Recherche, `name` = offizieller deutscher Name. Ist er dort nicht gesichert
  (`deVerified: false`), den Originalnamen als `name` nehmen. `orig` nur, wenn er abweicht. `view` je Ort setzen
  (dist 12 bis 26, pitch 12 bis 28), damit das Bauwerk gut im Bild sitzt.
- `moods`: zwei Stimmungen, die sich deutlich unterscheiden (Tag und Nacht, klar und Sturm).
  - Sonne **50 bis 100° seitlich** zur Blickrichtung. `yaw: 0` blickt nach Norden, die Kamera steht dann im Süden (180°);
    gutes Licht kommt aus 230 bis 280 oder 80 bis 130. Höhe 18 bis 40.
  - `sun.power` 2 bis 2.8 am Tag, 1 bis 1.6 nachts. `ambient` 0.9 bis 1.2. `exposure` 1 bis 1.25. Nachts darf es dunkel
    sein, aber Formen müssen lesbar bleiben und Lichter leuchten.
  - `haze` ist die Farbe der Ferne. Sie prägt die Stimmung mehr als alles andere. `hazeDensity` 0.4 bis 1.2.
- Wer beim Ansehen nichts im Bild hat: `view.dist`, `yaw` und `pitch` des Orts anpassen. Verdeckt ein Berg den Blick, dreht die
  Kamera von selbst ein Stück, besser ist aber eine Einstellung, bei der sie das nicht muss.
- `surround`: 'sea', 'sand', 'snow', 'clouds' (Wolkenmeer), 'void' (Weltall mit Sternen), 'chart' (bleibt Seekarte).
  `water.shallow/deep` sind dabei die helle und dunkle Farbe dieser Fläche. Seen und Flüsse in der Welt bekommen dann ihre eigene Farbe über
  `water.lake: ['#4f9a94', '#1d4a52']` (hell, tief), sonst sehen sie aus wie Sand, Schnee oder Wolke.
- `view`: Eröffnungsbild. dist 95 bis 135, pitch 14 bis 32. Flach = Panorama mit Himmel, steil = Kartenblick.
- `terrain.strata`: vier Gesteinsfarben für Schnittkanten, `rim` die Erdkante oben, `bottom` Tiefe (Standard 9).
- `compass`: `tension` −1 (zum Runterkommen) … 1 (Puls 180), `story` −1 (frei losziehen) … 1 (Geschichte erleben).
- `sound`: Schichten des Klangs aus: wind, sea, birds, rain, storm, fire, machine, cave, city, night, insects, stream, bells, space,
  desert, blizzard, forge, underwater, battle, choir, firework, ship. Alles wird beim Abspielen berechnet (`src/engine/sound.ts`), es gibt keine
  Aufnahmen. Aus der Stimmung leitet sich ab, was nachts verstummt oder dazukommt; wo das nicht reicht, bekommt sie ihr eigenes `sound`.

### Ton der Texte

Deutsch mit ß, per du, konkret und trocken, wie von einem Freund, der das Spiel auswendig kennt. Kurze Sätze. Keine
Werbesprache („episch“, „atemberaubend“, „tauche ein“), keine Ausrufezeichen, keine Gedankenstriche als Stilmittel, keine
„nicht nur … sondern auch“. `intro`: zwei bis drei Sätze, die Heimweh nach dem Spiel machen, mit einer Szene, die jeder
Spieler kennt. `tonight`: drei konkrete Vorschläge für heute Abend. `text` der Orte: ein Satz, der eine Erinnerung weckt.
`facts`: drei bis fünf, nur aus der Recherche, nichts erfinden. Keine Wendungen, die eine Geschichte verraten, die man
beim ersten Spielen erst nach Stunden erlebt.

## Szene: `src/worlds/<id>/scene.ts`

```ts
const build: SceneBuilder = (ctx) => { … };
export default build;
```

Die Funktion läuft zweimal: für die Übersichtskarte (`ctx.near === false`, nur Wahrzeichen, höchstens etwa 25 000
Dreiecke) und für die Nahansicht. Alles Kleine also in `if (ctx.near) { … }`. Pflanzen, Wetter, Wolken und Vögel tun das
von selbst.

- **Baukasten** `ctx.kit(farbe)` (`src/engine/kit.ts`): box, roof, eaves, spire, cyl, cone, lathe, ball, crown, rock, extrude,
  slab, tube, beam, hoop, wall, tower, windows, `at({…}, fn)`, `ring(n, r, fn)`. Teile stehen auf y = 0, Front zeigt nach +z.
  `glow: 1` lässt ein Teil leuchten, `tip` ist eine zweite Farbe oben. Aufstellen mit
  `ctx.mesh(kit, { x, z, ry, s, ground: true }, { glow, gloss, leaf, thin, opacity, paint, flicker })`.
- **Fertige Modelle** (`src/engine/models.ts`): sailship, longship, boat, castle, bridge, pagoda, tenshu, torii, temple, cathedral,
  mosque, pyramid, lighthouse, statue, rockArch, giantTree, dragon, windmill. Einfärben und kombinieren; das
  Wahrzeichen, an dem man das Spiel erkennt, bitte selbst und mit Liebe bauen.
- `ctx.instances(kit, [{ x, z, ry, s, c }])` für Wiederholungen, `ctx.plant(art, { mask, n, size, tint })` für Bäume,
  `ctx.town({ x, z, r, n, style, pattern, size, lights })` für Häuser (japan, norse, medieval, greek, arab, egypt, paris,
  victorian, colonial, italian, shanty, modern).
- **Luft**: `weather({ kind })`, `clouds()`, `plume()` Rauch und Dampf, `fire()`, `glow()`, `beam()`, `fall()` Wasserfall oder Lava,
  `birds()`, `planet()`.
- **Bewegung**: `ctx.travel(objekt, punkte, { speed, ground, bob, bank })`, `ctx.tick((t, dt) => …)`.
- `ctx.h(x, z)` Bodenhöhe, `ctx.dry(x, z)`, `ctx.mask(name, x, z)`, `ctx.geo(lat, lon)`, `ctx.block(name, { x, y, z, ry })` für weitere
  gebackene Blöcke (Name auch in `meta.blocks` eintragen, `main` nicht vergessen).

Achtung: Steht etwas auf Gelände mit Stufen, die Höhe an der Stelle abfragen, an der es wirklich steht, sonst schwebt es.

**Farben**: mittlere Helligkeit wählen. Reines Weiß und knallige Töne brennen im Sonnenlicht aus; heller Putz ist etwa
`#d8ccb4`, Laub `#66752f`, Schnee übernimmt das Material.

**Budget** nah: höchstens etwa 1,3 Mio. Dreiecke (das Foto-Werkzeug nennt die Zahl), etwa 150 einzelne Meshes. Viele
kleine Teile in einem Kit sammeln, das ist ein einziges Mesh.

## Eigene Interpretation, keine Kopie

Jede Welt ist ein selbst entworfenes Diorama zum Thema des Spiels, wie ein Kartenmaler es für einen Atlas malen würde. Tatsachen sind: wie die
Gegenden heißen, wo sie ungefähr liegen, was für Landschaften es sind. Alles Sichtbare ist selbst entworfen: Silhouetten, Grundrisse, Bauwerke, Wesen,
Farben. Die Quellen dafür sind dieselben wie bei den Spielen, also echte Architektur, echte Landschaften, Sagen und Malerei. Keine Figuren, keine
Logos, keine Spieldateien, keine Texte aus dem Spiel, kein Bauwerk Stein für Stein. Wer das Spiel kennt, soll es am Thema erkennen, nicht an einer
Nachbildung. Fakten kommen aus `data/research/<id>.json`, Unsicheres bleibt weg.

## Fertig ist eine Welt, wenn

- ein Spieler sie ohne Titel erkennt: am Umriss, an den Farbzonen, am Helden im Bild,
- das Eröffnungsbild Tiefe und Licht hat und kein flacher Teppich mit Klötzchen ist (große Formen und Silhouetten zuerst),
- sich etwas bewegt,
- Eröffnungsbild, Rückseite, Draufsicht, beide Stimmungen und `--far` gut aussehen,
- jeder Ort mit seiner Kameraeinstellung etwas Erkennbares zeigt und nichts schwebt oder im Berg steckt,
- das Foto-Werkzeug keine MELDUNGEN ausgibt,
- `npm run check:world -- <id>` ohne Fehler durchläuft und die Texte noch einmal laut gelesen wurden.
