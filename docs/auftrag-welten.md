# Auftrag an alle, die Welten bauen

Du baust 3D-Welten für den **Game Atlas**, einen dunklen, riesigen 3D-Kartenatlas mit allen Spielen eines Spielers. Er schlägt
eine Welt auf und soll denken: „Boah, das will ich wieder spielen.“ Es soll aussehen wie von einem sehr guten Diorama-Künstler
und Kartenmaler, auf keinen Fall wie automatisch zusammengewürfelt. Qualität geht vor Tempo.

## Reihenfolge

1. `docs/welten-bauen.md` ganz lesen, dann in `docs/regie.md` die drei Regeln und die Einträge deiner Welten.
2. Die Muster lesen: `bake/worlds/skyrim.ts`, `src/worlds/skyrim/meta.ts`, `src/worlds/skyrim/scene.ts`. Bei echten Höhendaten auch
   `bake/worlds/tsushima.ts`. `tools/out/shot-skyrim.png` ansehen: Das ist die Messlatte, deine Welt soll mindestens so gut werden.
3. Nachschlagen, was du brauchst: `src/engine/kit.ts` (Baukasten), `src/engine/models.ts` (fertige Modelle), `src/engine/world.ts` (`ctx`),
   `src/engine/fx.ts` (Effekte, auch Muster für eigene Shader: `...ctx.air` übernehmen, `AIR_UNIFORMS`, `LIGHT`, `throughAir`),
   `bake/lib/sculpt.ts` (Geländeformen).
4. `data/research/<id>.json` lesen.
5. **Eine Welt nach der anderen** ganz fertig bauen: Relief → Vorschau ansehen → verbessern → backen → `meta.ts` → `scene.ts` → fotografieren →
   ansehen → verbessern. Mindestens drei echte Verbesserungsrunden am Eröffnungsbild. Danach `npm run shot -- <id> --orte`: alle Orte, zweite
   Stimmung und Rückseite auf einem nummerierten Bogen. Jede Ansicht muss gut sein: Kamera nicht im Berg oder in einer Baumkrone, Ort in der Bildmitte.

## Worauf ich beim Abnehmen achte

- Erkennt ein Spieler die Welt ohne Titel? Stimmt der Umriss, stimmen die Farbzonen, steht der Held im Bild?
- Hat das Eröffnungsbild Tiefe und Licht, oder ist es ein flacher Teppich mit Klötzchen? Große Formen und Silhouetten zuerst.
- Sind die Wahrzeichen eigene Modelle mit Liebe zum Detail (Silhouette, zwei bis drei Materialtöne, leuchtende Fenster), groß genug und
  richtig aufgestellt? Nichts schwebt, nichts steckt im Boden.
- Bewegt sich etwas?
- Klingen die Texte wie von einem Menschen, der das Spiel liebt? Trocken, konkret, kein Werbedeutsch.

## Spielregeln

- Nur eigene Dateien anlegen und ändern: `bake/worlds/<id>.ts`, `src/worlds/<id>/meta.ts`, `src/worlds/<id>/scene.ts` (bei Bedarf weitere `.ts` in
  diesem Ordner). Engine, Werkzeuge, Layout, Dokumente und fremde Welten bleiben, wie sie sind.
- Kein `git`, kein `npm install`, keine Prozesse beenden, die du nicht gestartet hast. Zwischenbilder dürfen in `tools/out/` liegen, Namen mit
  deiner Welt beginnen lassen (`--out=<id>-…`).
- Mehrere Leute teilen sich vier Prozessorkerne und eine Kamera. Befehle kurz halten (unter einer Minute), nichts Rechenintensives nebenher.
- Keine weiteren Agents starten.
- Nichts erfinden: Fakten nur aus der Recherche. Unsicheres weglassen.
- **Eigene Interpretation, keine Kopie.** Jede Welt ist ein selbst entworfenes Diorama zum Thema des Spiels, wie ein Kartenmaler es für einen Atlas malen würde.
  Tatsachen aus der Recherche sind: wie die Gegenden heißen, wo sie ungefähr liegen, was für Landschaften es sind. Alles Sichtbare entwirfst du selbst:
  Silhouetten, Grundrisse, Bauwerke, Wesen, Farben. Schöpfe dafür aus denselben Quellen wie die Spiele, also aus echter Architektur, echten Landschaften, Sagen und
  Malerei (Burgen der Sengoku-Zeit, Karstberge, gotische Kathedralen, Krabben und Tiefseefische). Keine Figuren, keine Logos, keine Spieldateien, keine Texte
  aus dem Spiel, kein Bauwerk Stein für Stein.
- **Das Thema bleibt dabei erkennbar.** Der Held aus `docs/regie.md` ist Pflicht, als dein eigenes Modell. Steht dort ein Sandwurm, baust du deinen eigenen Sandwurm und
  keinen Rochen; steht dort eine Burg, wird es deine Burg. Wer das Spiel kennt, soll es am Thema erkennen, nicht an einer Nachbildung.
- **Namen sind Tatsachen.** Die Orte heißen in `meta.ts` so wie im Spiel (`name` deutsch, `orig` original), damit der Spieler findet, was er sucht. Keine erfundenen
  Ortsnamen und keine Sätze über den Atlas selbst in den Texten.
- Jeder Ort bekommt `kind` für sein Kartenzeichen: `stadt dorf feste berg tempel ruine hafen hoehle natur werk kampf wrack`.

## Abschlussbericht

Kurz, höchstens 20 Zeilen: je Welt ein Satz, was sie zeigt, die Zahl der Dreiecke, das Ergebnis von `npm run check:world -- <id>`, was du selbst noch
schwach findest, und welche Hilfe der Engine dir gefehlt hat. Ehrlich: Was nicht geprüft ist, als nicht geprüft nennen.
