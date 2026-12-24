# Gestaltung der Oberfläche

**Der Einfall in einem Satz:** Das Kartenmenü eines großen Spiels, in dem die Spiele selbst die Regionen sind, gezeichnet wie eine
Seekarte bei Nacht.

Der Atlas gehört einem Spieler, der seine Welten liebt. Er schlägt ihn auf, sieht 41 leuchtende Inseln in einer schwarzen See, fliegt
in eine hinein und will sofort wieder spielen. Es soll sich anfühlen wie ein Gegenstand, den jemand mit sehr viel Zeit und Geschmack
gebaut hat: ein bisschen Kartenverlag, ein bisschen AAA-Menü, trockener Humor. Auf keinen Fall wie eine Webseite.

## Was unter der Oberfläche liegt

Immer sichtbar ist die 3D-Szene (WebGL, ganzes Fenster): entweder die Übersicht (schwarze See mit orangen Tiefenlinien, darin die Welten als
gemalte Reliefs) oder eine geöffnete Welt bildfüllend. Die Oberfläche ist HTML darüber. Die Szene lässt sich um Randflächen
verschieben, damit das Motiv in der freien Fläche zentriert bleibt.

Ein Kniff, der alles trägt: **Die Tiefenlinien um eine Insel sind deine Spielstunden.** Je mehr Zeit du in einer Welt versenkt hast,
desto tiefer fällt der Grund ab, desto dichter liegen die orangen Linien. Nie gespielte Welten sind nur als orange Strichzeichnung
kartiert und werden farbig, wenn man sie spielt.

## Feste Vorgaben

**Farben.** Tinte `#07090b`, Tiefe `#0c1216`, Knochen `#e6e0d3` für Text, gedämpft `#9a958a`, ein einziger Akzent: Signalorange `#f2600c`. Orange ist
entweder Linie oder volle Fläche mit schwarzer Schrift, nie Schimmer. Die Erkennungsfarbe einer Welt (`tint`) nur im Titelzug und in
kleinen Marken.

**Schrift.** `Grenze` (400 bis 800, mit Kursiver) für Namen, Titel, Fließtext, große Zahlen. `Sofia Sans Condensed` (400 bis 700) für Daten, Listen,
Bedienung, ab 14 px. `Grenze Gotisch` nur für den Schriftzug „Game Atlas“ und seltene Schmuckbuchstaben. Gewässer stehen kursiv und
gesperrt, Orte aufrecht, wie auf richtigen Karten. Spieltitel haben eigene Schriftzüge (für Entwürfe eine passende freie Schrift
einsetzen).

**Formen.** Alles scharfkantig, keine einzige runde Ecke. Trennungen durch Haarlinien, Leisten, Teilstriche, Flächen. Keine Kästen um jedes Ding.

**Jeder Schmuck trägt Bedeutung.** Teilstriche und Suchgitter (Buchstaben oben, Zahlen seitlich) wandern mit der Karte und passen zu den Verweisen im
Register („Weißlauf (Whiterun) F 4“). Der Kompass zeigt die echte Blickrichtung. Keine erfundenen Koordinaten, keine Zierzahlen,
kein „EST. 2026“, keine Fadenkreuze ohne Funktion.

**Sprache.** Deutsch mit ß, per du, konkret, trocken. Keine Ausrufezeichen, keine Gedankenstriche, kein Werbedeutsch. Knöpfe sagen, was passiert:
„Weiterspielen“, „Hinfliegen“, „Zurück auf die Karte“.

**Verboten**, weil es nach Baukasten aussieht: runde Ecken, Pillen, Karten mit Schatten, Milchglas, Verlaufstext, leuchtende Ränder, Emojis, Lucide- oder
ähnliche Symbolsätze, gesperrte Versalien-Überzeile über jedem Titel, Nummern 01/02/03, Reihen gleich großer Kennzahl-Kacheln,
Knopfpaare „primär/sekundär“ nebeneinander, mittige Heldentexte, Zitat-Kästen mit Balken links, Donut-Diagramme, Fortschrittsringe,
drei gleich breite Spalten, überall gleiche Abstände, dekorative Punkte-Raster, falsche Terminal-Optik, Inter, Space Grotesk,
Fraunces, Playfair. Zeichnungen (Kompass, Symbole, Signaturen) selbst als SVG zeichnen, mit der Hand eines Kartografen.

## Bereiche

1. **Karte.** Übersicht. Titelkartusche „Game Atlas“ mit Zusatz (z. B. „41 Welten, 1.284 Stunden, Stand 22. Dezember 2026“), Kartenrahmen mit
   Suchgitter, Maßstab, Namen der Welten auf dem Wasser oder an den Inseln (im Titelzug des Spiels, klein) mit Stunden als
   Tiefenangabe, beim Darüberfahren ein knapper Steckbrief. Einstieg in die anderen Bereiche. Suche („Wohin?“) springt zu Spielen und Orten.
2. **Spielblatt.** Eine Welt ist offen und füllt das Bild. Titelzug groß, der kurze Heimweh-Text, „Weiterspielen“ (startet Steam), deine Zeit und wann
   zuletzt, drei Vorschläge für heute Abend, Orte als Legende (Klick = Kameraflug, dann steht der Ortstext da), zwei Stimmungen zum
   Umschalten (z. B. „Klarer Nachmittag“, „Polarlicht“), Rundflug, Fakten, Errungenschaften, Nachbarwelten. Das Bild muss die Hauptrolle
   behalten: Beim Ankommen sieht man vor allem Welt und Titel, der Rest ist da, drängt sich aber nicht vor.
3. **Register.** Das echte Atlas-Register: alle Spiele und alle rund 400 Orte alphabetisch, in Spalten gesetzt wie im Schulatlas, mit Suchgitter-Verweis,
   Stunden bei Spielen. Darüberfahren zeigt die Stelle, Klick fliegt hin. Umsortieren nach Stunden, zuletzt gespielt, Jahr, Weltgröße.
4. **Auswertung.** Bruch mit allem: eine **volle orange Fläche mit schwarzer Schrift**, wie eine eingeheftete Schautafel. Inhalte: ein großer Satz („1.284 Stunden. Das sind
   53 Tage am Stück.“); **Vergleichende Höhen**, gezeichnet wie die Bergtafeln in Atlanten des 19. Jahrhunderts: jeder Gipfel ein Spiel,
   Höhe = Stunden, darüber hängen Flüsse, Länge = Tage seit dem letzten Mal; **Bohrkern**: Erscheinungsjahre als Gesteinsschichten,
   Dicke = Stunden; **Weltgrößen** maßstäblich als Umrisse; Land und Meer = gestartet und nie gestartet; ein paar berechnete Sätze;
   Logbuch der letzten Wochen.
5. **Kompass.** „Was spiele ich heute?“ Eine große Windrose mit den Achsen ruhig/brutal und frei/Geschichte, man zieht die Nadel, der Atlas nennt eine Welt,
   sagt warum, und fliegt hin.
6. **Steam.** Verbinden: Ordner gefunden, Konto wählen, Schlüssel eintragen, oder Datei hineinziehen.

## Bewegung

Schnell und schwer, wie ein großes Blatt Papier: 180 bis 500 ms, starke Verzögerung am Ende, kein Federn. Linien zeichnen sich, Flächen schieben hart
herein, Zahlen drehen wie Zählwerke. Beim Betreten einer Welt steht der Name kurz groß im Bild wie beim Entdecken einer Region und
wandert dann an seinen Platz. Bei `prefers-reduced-motion` nur Überblendungen.

## Muss funktionieren

1440 × 900, große Monitore bis 2560, Laptop 1280 × 720, Handy 390 × 844 (dort eigenes Layout, Daumen unten), Tastatur, sichtbarer Fokus, Text mindestens
14 px, Kontrast 4.5:1 auch über hellem Schnee (Verlauf ins Schwarze unter Text ist erlaubt).
