/**
 * Die Titelschriftzüge der 41 Welten.
 *
 * Gesetzt wird so: jede Zeile ist ein eigener Block mit
 *   font-size: Grundgröße * scale * size, line-height: leading, letter-spacing: spacing em,
 *   font-family: die von loadTitel gelieferte Familie (font 1 oder 2), white-space: nowrap,
 *   transform: translate(dx em, dy em); upper heißt text-transform: uppercase.
 * dx gleicht bei zentrierten Zeilen die Laufweite hinter dem letzten Buchstaben aus.
 * Lizenzen: public/fonts/titel/LIZENZEN.md
 */
export interface TitelZeile { text: string; /* Schriftgröße relativ zur größten Zeile, 1 = größte */ size: number; font?: 1 | 2; spacing?: number /* em */; upper?: boolean; /* zusätzliche Verschiebung in em, für optischen Ausgleich */ dx?: number; dy?: number }
export interface Titel { files: string[]; /* Pfade relativ zu public/, z. B. fonts/titel/skyrim.woff2 */ lines: TitelZeile[]; leading: number; /* gleicht unterschiedliche x-Höhen aus, damit alle Titel gleich groß wirken */ scale: number; align?: 'left' | 'center'; why: string /* ein deutscher Satz, warum diese Schrift, trocken und richtig */ }

export const TITEL: Record<string, Titel> = {
  ac1: {
    files: ['fonts/titel/ac1.woff2'],
    lines: [
      { text: 'Assassin’s', size: 0.66 },
      { text: 'Creed', size: 1 },
    ],
    leading: 0.88, scale: 1.27,
    align: 'center',
    why: 'Almendra kommt von der Breitfeder her und hat die Härte einer mittelalterlichen Handschrift, ohne unleserlich zu werden.',
  },
  ac2: {
    files: ['fonts/titel/ac2.woff2'],
    lines: [
      { text: 'Assassin’s Creed', size: 0.34, spacing: 0.05, dx: 0.025 },
      { text: 'II', size: 1, spacing: 0.04, dx: 0.02 },
    ],
    leading: 0.9, scale: 1.54,
    align: 'center',
    why: 'Cardo folgt der Antiqua, die Aldus Manutius in den 1490ern in Venedig schneiden ließ.',
  },
  ac3: {
    files: ['fonts/titel/ac3.woff2'],
    lines: [
      { text: 'Assassin’s Creed', size: 0.34, spacing: 0.04 },
      { text: 'III', size: 1, spacing: 0.06, dx: 0.06 },
    ],
    leading: 0.9, scale: 1.53,
    align: 'center',
    why: 'Die Unabhängigkeitserklärung wurde in Caslon gedruckt, also Caslon.',
  },
  acblackflag: {
    files: ['fonts/titel/acblackflag.woff2'],
    lines: [
      { text: 'Assassin’s Creed IV', size: 0.46 },
      { text: 'Black Flag', size: 1 },
    ],
    leading: 0.98, scale: 1.22,
    align: 'center',
    why: 'Eine der alten Fell-Schriften aus Oxford, so rau wie die gedruckten Berichte, in denen man einst von Piraten las.',
  },
  acbrotherhood: {
    files: ['fonts/titel/acbrotherhood.woff2'],
    lines: [
      { text: 'Assassin’s Creed', size: 0.52, spacing: 0.14, dx: 0.07 },
      { text: 'Brotherhood', size: 1, spacing: 0.04 },
    ],
    leading: 1.08, scale: 0.78,
    align: 'center',
    why: 'Versalien in der Art römischer Steininschriften, passend zum Travertin der Stadt.',
  },
  acmirage: {
    files: ['fonts/titel/acmirage.woff2'],
    lines: [
      { text: 'Assassin’s Creed', size: 0.42, spacing: 0.03 },
      { text: 'Mirage', size: 1 },
    ],
    leading: 0.96, scale: 1.31,
    align: 'center',
    why: 'Rakkas ist von arabischer Kalligrafie her gedacht, und der Zug der breiten Feder bleibt auch in den lateinischen Buchstaben sichtbar.',
  },
  acodyssey: {
    files: ['fonts/titel/acodyssey.woff2'],
    lines: [
      { text: 'Assassin’s Creed', size: 0.42, spacing: 0.12, dx: 0.06 },
      { text: 'Odyssey', size: 1, spacing: 0.07, upper: true, dx: 0.035 },
    ],
    leading: 1.02, scale: 1.09,
    align: 'center',
    why: 'Von der Greek Font Society, die lateinischen Buchstaben zur griechischen Neohellenic von 1927.',
  },
  acorigins: {
    files: ['fonts/titel/acorigins.woff2'],
    lines: [
      { text: 'Assassin’s Creed', size: 0.43, spacing: 0.06, dx: 0.03 },
      { text: 'Origins', size: 1, spacing: 0.04, upper: true },
    ],
    leading: 1.08, scale: 0.97,
    align: 'center',
    why: 'Limelight ist Art déco, und in dieser Zeit war Ägypten nach dem Fund von Tutanchamuns Grab große Mode.',
  },
  acrevelations: {
    files: ['fonts/titel/acrevelations.woff2'],
    lines: [
      { text: 'Assassin’s Creed', size: 0.52, spacing: 0.04 },
      { text: 'Revelations', size: 1 },
    ],
    leading: 0.95, scale: 1.19,
    align: 'center',
    why: 'Cormorant Unicase mischt große und kleine Formen und wirkt dadurch wie eine alte Inschrift am Bosporus.',
  },
  acrogue: {
    files: ['fonts/titel/acrogue.woff2'],
    lines: [
      { text: 'Assassin’s Creed', size: 0.34, spacing: 0.05, dx: 0.025 },
      { text: 'Rogue', size: 1, spacing: -0.01 },
    ],
    leading: 0.98, scale: 1.14,
    align: 'center',
    why: 'John Baskerville brachte 1757 sein erstes Buch heraus, mitten in den Jahren, in denen Rogue spielt.',
  },
  acshadows: {
    files: ['fonts/titel/acshadows.woff2'],
    lines: [
      { text: 'Assassin’s Creed', size: 0.46, spacing: 0.1, dx: 0.05 },
      { text: 'Shadows', size: 1, spacing: 0.2, upper: true, dx: 0.1 },
    ],
    leading: 1.15, scale: 0.84,
    align: 'center',
    why: 'Eine japanische Mincho mit weichen Kanten, ruhig und weit gesetzt wie ein Name auf altem Papier.',
  },
  acsyndicate: {
    files: ['fonts/titel/acsyndicate.woff2'],
    lines: [
      { text: 'Assassin’s Creed', size: 0.46, spacing: 0.08, upper: true, dx: 0.04 },
      { text: 'Syndicate', size: 1, upper: true },
    ],
    leading: 1.08, scale: 0.83,
    align: 'center',
    why: 'Besley ist nach dem Londoner Schriftgießer Robert Besley benannt, dessen Clarendon 1845 erschien, und fett klingt sie nach viktorianischen Plakaten.',
  },
  acunity: {
    files: ['fonts/titel/acunity.woff2'],
    lines: [
      { text: 'Assassin’s Creed', size: 0.38, spacing: 0.06, dx: 0.03 },
      { text: 'Unity', size: 1, spacing: 0.14, upper: true, dx: 0.07 },
    ],
    leading: 1.04, scale: 0.98,
    align: 'center',
    why: 'Die Didots prägten den Buchdruck im Paris jener Jahre, und Bodoni Moda hat denselben klassizistischen Kontrast.',
  },
  acvalhalla: {
    files: ['fonts/titel/acvalhalla.woff2'],
    lines: [
      { text: 'Assassin’s Creed', size: 0.46 },
      { text: 'Valhalla', size: 1 },
    ],
    leading: 1.02, scale: 1.05,
    align: 'center',
    why: 'Die Mönche im frühmittelalterlichen England schrieben in runden Unzialen, und diese Schrift übernimmt deren Formen.',
  },
  arcraiders: {
    files: ['fonts/titel/arcraiders.woff2'],
    lines: [
      { text: 'ARC', size: 1, spacing: 0.08, dx: 0.04 },
      { text: 'Raiders', size: 0.45, spacing: 0.17, upper: true, dx: 0.085 },
    ],
    leading: 1.1, scale: 0.93,
    align: 'center',
    why: 'Michroma erinnert an die Microgramma aus Turin, mit der man in den Sechzigern und Siebzigern die Zukunft beschriftete.',
  },
  battlefront2: {
    files: ['fonts/titel/battlefront2.woff2'],
    lines: [
      { text: 'Star Wars', size: 0.5, spacing: 0.42, upper: true, dx: 0.21 },
      { text: 'Battlefront II', size: 1, upper: true },
    ],
    leading: 1.08, scale: 0.91,
    align: 'center',
    why: 'Der Vorspanntext der Filme steht in News Gothic, und News Cycle ist eine freie Neuzeichnung davon.',
  },
  crimsondesert: {
    files: ['fonts/titel/crimsondesert.woff2'],
    lines: [
      { text: 'Crimson', size: 1 },
      { text: 'Desert', size: 1 },
    ],
    leading: 0.86, scale: 1.15,
    align: 'center',
    why: 'Gloock ist eine schwere Antiqua mit scharfen Spitzen, groß genug für einen Kontinent und seine rote Wüste.',
  },
  darksouls: {
    files: ['fonts/titel/darksouls.woff2'],
    lines: [
      { text: 'Dark Souls', size: 1, spacing: 0.12, upper: true, dx: 0.06 },
    ],
    leading: 1, scale: 0.97,
    align: 'center',
    why: 'Dünne Versalien in der Nachfolge Garamonds, weit auseinandergezogen, damit zwischen den Buchstaben Platz für Asche bleibt.',
  },
  duneawakening: {
    files: ['fonts/titel/duneawakening.woff2', 'fonts/titel/duneawakening-2.woff2'],
    lines: [
      { text: 'DUNE', size: 1, spacing: 0.14, dx: 0.07 },
      { text: 'Awakening', size: 0.36, font: 2, spacing: 0.42, upper: true, dx: 0.21 },
    ],
    leading: 1.3, scale: 1.07,
    align: 'center',
    why: 'Halbkreise, Keile und Balken, die wie Sonne, Dünenkamm und Schildwall gebaut sind.',
  },
  eldenring: {
    files: ['fonts/titel/eldenring.woff2'],
    lines: [
      { text: 'Elden Ring', size: 1, spacing: 0.08, upper: true, dx: 0.04 },
    ],
    leading: 1, scale: 0.85,
    align: 'center',
    why: 'Fondamento folgt der Grundschrift, die Edward Johnston aus alten Handschriften entwickelte, und klingt eher nach Legende als nach Monument.',
  },
  fallenorder: {
    files: ['fonts/titel/fallenorder.woff2', 'fonts/titel/fallenorder-2.woff2'],
    lines: [
      { text: 'Star Wars Jedi', size: 0.42, spacing: 0.2, upper: true, dx: 0.1 },
      { text: 'Fallen', size: 1, font: 2, spacing: 0.04, upper: true },
      { text: 'Order', size: 1, font: 2, spacing: 0.04, upper: true },
    ],
    leading: 0.9, scale: 1.09,
    align: 'center',
    why: 'Den Buchstaben fehlen ganze Stücke, so wie dem Orden seine Leute.',
  },
  frostpunk: {
    files: ['fonts/titel/frostpunk.woff2'],
    lines: [
      { text: 'Frostpunk', size: 1, spacing: 0.07, upper: true, dx: 0.035 },
    ],
    leading: 1, scale: 1.13,
    align: 'center',
    why: 'League Gothic zeichnet die Alternate Gothic von 1903 nach, schmal und dicht gedrängt wie Menschen um einen Ofen.',
  },
  godofwar: {
    files: ['fonts/titel/godofwar.woff2'],
    lines: [
      { text: 'God of War', size: 1, spacing: 0.03, upper: true },
    ],
    leading: 1, scale: 0.95,
    align: 'center',
    why: 'Kantige, ungleiche Striche, die aussehen wie mit dem Messer in Holz geritzt.',
  },
  helldivers2: {
    files: ['fonts/titel/helldivers2.woff2'],
    lines: [
      { text: 'Helldivers 2', size: 1, spacing: 0.035, upper: true },
    ],
    leading: 1, scale: 0.93,
    align: 'center',
    why: 'Schablonenschrift, wie man sie auf Nachschubkisten sprüht.',
  },
  hfw: {
    files: ['fonts/titel/hfw.woff2'],
    lines: [
      { text: 'Horizon', size: 0.31, spacing: 0.34, upper: true },
      { text: 'Forbidden', size: 0.48, spacing: 0.03, upper: true },
      { text: 'West', size: 1, upper: true },
    ],
    leading: 1.02, scale: 0.96,
    align: 'left',
    why: 'Die fette Syne geht weit in die Breite und legt das Wort West wie einen Küstenstreifen hin.',
  },
  hogwarts: {
    files: ['fonts/titel/hogwarts.woff2'],
    lines: [
      { text: 'Hogwarts', size: 1 },
      { text: 'Legacy', size: 0.7, spacing: 0.08, dx: 0.04 },
    ],
    leading: 0.92, scale: 1.34,
    align: 'center',
    why: 'Luxurious Roman ist eine Antiqua mit leisen Schwüngen, festlich wie ein Zeugnis mit Siegel.',
  },
  hzd: {
    files: ['fonts/titel/hzd.woff2'],
    lines: [
      { text: 'Horizon', size: 0.46, spacing: 0.5, upper: true, dx: 0.25 },
      { text: 'Zero Dawn', size: 1, spacing: 0.08, upper: true, dx: 0.04 },
    ],
    leading: 1.12, scale: 0.89,
    align: 'center',
    why: 'Expletus Sans ist aus Teilen mit sichtbaren Fugen gebaut, so wie die Maschinen dieser Welt.',
  },
  jedisurvivor: {
    files: ['fonts/titel/jedisurvivor.woff2', 'fonts/titel/jedisurvivor-2.woff2'],
    lines: [
      { text: 'Star Wars Jedi', size: 0.42, spacing: 0.2, upper: true, dx: 0.1 },
      { text: 'Survivor', size: 1, font: 2, spacing: 0.02 },
    ],
    leading: 1.1, scale: 1.07,
    align: 'center',
    why: 'Auf Koboh steht ein Saloon, also eine Holzletter wie auf den Schildern im Western.',
  },
  kena: {
    files: ['fonts/titel/kena.woff2'],
    lines: [
      { text: 'Kena', size: 1 },
      { text: 'Bridge of Spirits', size: 0.34, spacing: 0.04 },
    ],
    leading: 1, scale: 1.22,
    align: 'center',
    why: 'Weiche Schwünge wie in einem Bilderbuch, passend zu einem Tal voller kleiner Geister.',
  },
  nightreign: {
    files: ['fonts/titel/nightreign.woff2'],
    lines: [
      { text: 'Elden Ring', size: 0.46, spacing: 0.34, upper: true, dx: 0.17 },
      { text: 'Nightreign', size: 1, spacing: 0.01, upper: true },
    ],
    leading: 1.08, scale: 0.88,
    align: 'center',
    why: 'Dieselbe Federschrift wie bei Elden Ring, nur ist hier der Name der Nacht der große.',
  },
  phantomblade: {
    files: ['fonts/titel/phantomblade.woff2'],
    lines: [
      { text: 'Phantom Blade', size: 0.62, spacing: 0.02 },
      { text: 'Zero', size: 1, dx: 0.35 },
    ],
    leading: 0.86, scale: 1.31,
    align: 'left',
    why: 'Zhi Mang Xing ist eine chinesische Pinselkursive, und auch ihre lateinischen Buchstaben haben diesen raschen Zug.',
  },
  ragnarok: {
    files: ['fonts/titel/ragnarok.woff2', 'fonts/titel/ragnarok-2.woff2'],
    lines: [
      { text: 'God of War', size: 0.46, spacing: 0.16, upper: true, dx: 0.08 },
      { text: 'Ragnarök', size: 1, font: 2 },
    ],
    leading: 1.05, scale: 1.21,
    align: 'center',
    why: 'Die geritzte Schrift des Vorgängers wird klein, darunter bricht eine voller Klingen und Spitzen herein.',
  },
  ronin: {
    files: ['fonts/titel/ronin.woff2'],
    lines: [
      { text: 'Rise of the', size: 0.44, spacing: 0.06 },
      { text: 'Ronin', size: 1 },
    ],
    leading: 0.98, scale: 1.1,
    align: 'left',
    why: 'Eine kräftige japanische Mincho, die wie die Schlagzeile einer frühen Zeitung aus Yokohama wirkt.',
  },
  satisfactory: {
    files: ['fonts/titel/satisfactory.woff2'],
    lines: [
      { text: 'Satisfactory', size: 1, spacing: 0.005, upper: true },
    ],
    leading: 1, scale: 0.85,
    align: 'center',
    why: 'Overpass geht auf die Schrift amerikanischer Straßenschilder zurück und ist nüchtern genug für jedes Werksgelände.',
  },
  sekiro: {
    files: ['fonts/titel/sekiro.woff2'],
    lines: [
      { text: 'Sekiro', size: 1, spacing: 0.06, upper: true, dx: 0.03 },
      { text: 'Shadows Die Twice', size: 0.31, spacing: 0.1, dx: 0.05 },
    ],
    leading: 1.12, scale: 0.84,
    align: 'center',
    why: 'Die Striche enden in schrägen Anschnitten, als hätte eine Klinge die Buchstaben zugeschnitten.',
  },
  skyrim: {
    files: ['fonts/titel/skyrim.woff2'],
    lines: [
      { text: 'The Elder Scrolls V', size: 0.32, spacing: 0.14, dx: 0.07 },
      { text: 'Skyrim', size: 1, spacing: 0.05, upper: true, dx: 0.025 },
    ],
    leading: 1.12, scale: 0.86,
    align: 'center',
    why: 'Metamorphous hat lang ausgezogene, wie gravierte Formen und liest sich wie der Deckel eines Sagenbuchs.',
  },
  sonsoftheforest: {
    files: ['fonts/titel/sonsoftheforest.woff2'],
    lines: [
      { text: 'Sons of the', size: 0.5 },
      { text: 'Forest', size: 1, upper: true },
    ],
    leading: 0.98, scale: 1,
    align: 'left',
    why: 'Dicker Filzstift, wie man damit Kisten und Klebeband beschriftet, wenn für Schilder keine Zeit ist.',
  },
  subnautica: {
    files: ['fonts/titel/subnautica.woff2'],
    lines: [
      { text: 'Subnautica', size: 1, spacing: 0.06, dx: 0.03 },
    ],
    leading: 1, scale: 0.93,
    align: 'center',
    why: 'Runde, gleichmäßige Striche wie Luftblasen und die Bullaugen eines Tauchboots.',
  },
  terraria: {
    files: ['fonts/titel/terraria.woff2'],
    lines: [
      { text: 'Terraria', size: 1, spacing: 0.02 },
    ],
    leading: 1, scale: 1.64,
    align: 'center',
    why: 'Pixelschrift für eine Welt, die Block für Block gebaut wird.',
  },
  tsushima: {
    files: ['fonts/titel/tsushima.woff2'],
    lines: [
      { text: 'Ghost of', size: 0.42, spacing: 0.02 },
      { text: 'Tsushima', size: 1, spacing: -0.06, dx: -0.03 },
    ],
    leading: 1.02, scale: 1.31,
    align: 'center',
    why: 'Yuji Boku ist nach dem Pinsel eines japanischen Kalligrafen gezeichnet, und Boku heißt Tusche.',
  },
  witcher3: {
    files: ['fonts/titel/witcher3.woff2', 'fonts/titel/witcher3-2.woff2'],
    lines: [
      { text: 'The Witcher 3', size: 0.52, spacing: 0.03 },
      { text: 'Wild Hunt', size: 1, font: 2 },
    ],
    leading: 1, scale: 1.26,
    align: 'center',
    why: 'Oben die Antiqua des polnischen Gestalters Adam Półtawski, darunter gebrochene Schrift für die Wilde Jagd.',
  },
};

const geladen = new Map<string, Promise<string[]>>();

/** lädt die Schriftdateien einer Welt, gibt die CSS-Familiennamen zurück; mehrfacher Aufruf ist harmlos */
export function loadTitel(id: string, base = './'): Promise<string[]> {
  const key = `${base}|${id}`;
  let lauf = geladen.get(key);
  if (!lauf) {
    const titel = TITEL[id];
    lauf = Promise.all((titel?.files ?? []).map(async (file, i) => {
      const family = i === 0 ? `titel-${id}` : `titel-${id}-${i + 1}`;
      try {
        // Jede Datei ist genau ein Schnitt. Der weite Gewichtsbereich verhindert künstliches Fett.
        const face = new FontFace(family, `url("${base}${file}")`, { weight: '1 1000', display: 'block' });
        document.fonts.add(await face.load());
        return family;
      } catch (fehler) {
        console.warn(`Titelschrift fehlt: ${file}`, fehler);
        geladen.delete(key);
        return 'serif';
      }
    }));
    geladen.set(key, lauf);
  }
  return lauf;
}
