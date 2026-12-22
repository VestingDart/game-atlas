import type { Spot } from '../engine/atlas';
import { gridRef, type ChartText, type Sheet } from '../engine/chart';

/** Where each world lies on the overview map. x east, z south, s = size (1 = 100 units wide). */
export const SPOTS: Record<string, Spot & { sea: SeaId }> = {
  // Meer der Bruderschaft
  acrogue: { x: -492, z: -217, s: 0.86, sea: 'ac' },
  ac3: { x: -558, z: -64, s: 0.98, sea: 'ac' },
  acblackflag: { x: -549, z: 134, s: 1.14, sea: 'ac' },
  acvalhalla: { x: -363, z: -207, s: 1.08, sea: 'ac' },
  acsyndicate: { x: -404, z: -46, s: 0.82, sea: 'ac' },
  acunity: { x: -284, z: -48, s: 0.82, sea: 'ac' },
  ac2: { x: -396, z: 112, s: 0.98, sea: 'ac' },
  acbrotherhood: { x: -273, z: 91, s: 0.82, sea: 'ac' },
  acrevelations: { x: -119, z: 61, s: 0.82, sea: 'ac' },
  acodyssey: { x: -242, z: 246, s: 1.2, sea: 'ac' },
  acorigins: { x: -406, z: 320, s: 1.12, sea: 'ac' },
  ac1: { x: -124, z: 338, s: 0.9, sea: 'ac' },
  acmirage: { x: -120, z: 200, s: 0.88, sea: 'ac' },
  // Nordmeer
  skyrim: { x: -106, z: -205, s: 1.2, sea: 'nord' },
  godofwar: { x: -238, z: -351, s: 0.92, sea: 'nord' },
  ragnarok: { x: -97, z: -412, s: 0.98, sea: 'nord' },
  hogwarts: { x: 61, z: -429, s: 0.92, sea: 'nord' },
  witcher3: { x: 29, z: -224, s: 1.18, sea: 'nord' },
  crimsondesert: { x: 199, z: -271, s: 1.08, sea: 'nord' },
  // Aschenküste
  nightreign: { x: 243, z: -443, s: 0.84, sea: 'from' },
  eldenring: { x: 388, z: -338, s: 1.24, sea: 'from' },
  darksouls: { x: 533, z: -389, s: 0.92, sea: 'from' },
  sekiro: { x: 515, z: -252, s: 0.96, sea: 'from' },
  // Ostmeer
  phantomblade: { x: 333, z: -193, s: 0.94, sea: 'ost' },
  tsushima: { x: 613, z: -206, s: 1.04, sea: 'ost' },
  acshadows: { x: 438, z: -65, s: 1.02, sea: 'ost' },
  ronin: { x: 549, z: 27, s: 0.98, sea: 'ost' },
  // Maschinenküste
  hzd: { x: 11, z: -26, s: 1.08, sea: 'masch' },
  hfw: { x: 166, z: -64, s: 1.14, sea: 'masch' },
  satisfactory: { x: 155, z: 149, s: 1.08, sea: 'masch' },
  arcraiders: { x: 299, z: -21, s: 0.92, sea: 'masch' },
  // See der Überlebenden
  kena: { x: 0, z: 134, s: 0.86, sea: 'surv' },
  terraria: { x: 15, z: 237, s: 0.96, sea: 'surv' },
  subnautica: { x: 158, z: 296, s: 1.04, sea: 'surv' },
  sonsoftheforest: { x: 307, z: 139, s: 0.92, sea: 'surv' },
  duneawakening: { x: 294, z: 301, s: 1.06, sea: 'surv' },
  frostpunk: { x: 20, z: 349, s: 0.88, sea: 'surv' },
  // Äußerer Rand
  fallenorder: { x: 448, z: 193, s: 0.94, sea: 'sterne' },
  jedisurvivor: { x: 589, z: 196, s: 1.04, sea: 'sterne' },
  battlefront2: { x: 450, z: 351, s: 0.94, sea: 'sterne' },
  helldivers2: { x: 576, z: 339, s: 0.94, sea: 'sterne' },
};

export type SeaId = 'ac' | 'nord' | 'from' | 'ost' | 'masch' | 'surv' | 'sterne';

/** The seas of the atlas, one per family of games. */
export const SEAS: Record<SeaId, { name: string; about: string }> = {
  ac: { name: 'Meer der Bruderschaft', about: "Assassin's Creed, von den Pyramiden bis nach Paris" },
  nord: { name: 'Nordmeer', about: 'Schwert, Schnee und Magie' },
  from: { name: 'Aschenküste', about: 'Die Länder von FromSoftware' },
  ost: { name: 'Ostmeer', about: 'Katanas zwischen Kansai und Kou' },
  masch: { name: 'Maschinenküste', about: 'Stahl, Strom und wilde Maschinen' },
  surv: { name: 'See der Überlebenden', about: 'Bauen, tauchen, frieren, überleben' },
  sterne: { name: 'Äußerer Rand', about: 'Krieg der Sterne und Krieg um Super-Erde' },
};

/** The printed sheet: 14 columns, 10 rows. */
export const SHEET: Sheet = { x: -680, z: -515, w: 1400, h: 1000, cell: 100 };

/** Search square of a world or place, for the index: "F 4". */
export const feld = (x: number, z: number): string => gridRef(SHEET, x, z);

const SEE = 'italic 400 $ Grenze';
const TITEL = '500 $ "Grenze Gotisch"';

/** Where the names lie on the water. */
export const INK: ChartText[] = [
  { text: 'Game', font: TITEL, size: 132, path: [[-642, -392], [-300, -392]], color: '#f2600c', alpha: 0.96, from: 330 },
  { text: 'Atlas', font: TITEL, size: 132, path: [[-642, -291], [-300, -291]], color: '#f2600c', alpha: 0.96, from: 330 },
  { text: SEAS.ac.name, font: SEE, size: 34, path: [[-655, 62], [-652, 358], [-454, 442]], align: 'spread' },
  { text: SEAS.nord.name, font: SEE, size: 32, path: [[-300, -104], [-252, -186], [-180, -232]], align: 'spread' },
  { text: SEAS.from.name, font: SEE, size: 26, path: [[580, -318], [654, -336], [698, -242]], align: 'spread' },
  { text: SEAS.ost.name, font: SEE, size: 31, path: [[592, -76], [664, -56], [690, 34]], align: 'spread' },
  { text: SEAS.masch.name, font: SEE, size: 22, path: [[352, 144], [430, 124], [482, 56]], align: 'spread' },
  { text: SEAS.surv.name, font: SEE, size: 27, path: [[-64, 460], [120, 471], [330, 459]], align: 'spread' },
  { text: SEAS.sterne.name, font: SEE, size: 34, path: [[650, 108], [696, 272], [668, 432]], align: 'spread' },
].map((t) => ({ alpha: 0.5, from: 240, ...t }) as ChartText);

/** Compass rose in the open water between Paris and Meridian, its courses run over the whole sheet. */
export const ROSE = { x: -146, z: -41, r: 48 };
