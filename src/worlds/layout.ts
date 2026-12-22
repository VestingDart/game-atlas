import type { Spot } from '../engine/atlas';
import { gridRef, type ChartText, type Sheet } from '../engine/chart';

/** Where each world lies on the overview map. x east, z south, s = size (1 = 100 units wide). */
export const SPOTS: Record<string, Spot & { sea: SeaId }> = {
  // Meer der Bruderschaft
  acrogue: { x: -492, z: -217, s: 0.86, sea: 'ac' },
  ac3: { x: -552, z: -69, s: 0.98, sea: 'ac' },
  acblackflag: { x: -545, z: 123, s: 1.14, sea: 'ac' },
  acvalhalla: { x: -363, z: -208, s: 1.08, sea: 'ac' },
  acsyndicate: { x: -404, z: -50, s: 0.82, sea: 'ac' },
  acunity: { x: -284, z: -54, s: 0.82, sea: 'ac' },
  ac2: { x: -397, z: 96, s: 0.98, sea: 'ac' },
  acbrotherhood: { x: -273, z: 77, s: 0.82, sea: 'ac' },
  acrevelations: { x: -132, z: 76, s: 0.82, sea: 'ac' },
  acodyssey: { x: -247, z: 226, s: 1.2, sea: 'ac' },
  acorigins: { x: -406, z: 299, s: 1.12, sea: 'ac' },
  ac1: { x: -241, z: 383, s: 0.9, sea: 'ac' },
  acmirage: { x: -126, z: 246, s: 0.88, sea: 'ac' },
  // Nordmeer
  skyrim: { x: -111, z: -205, s: 1.2, sea: 'nord' },
  godofwar: { x: -237, z: -351, s: 0.92, sea: 'nord' },
  ragnarok: { x: -101, z: -390, s: 0.98, sea: 'nord' },
  hogwarts: { x: 40, z: -402, s: 0.92, sea: 'nord' },
  witcher3: { x: 25, z: -200, s: 1.18, sea: 'nord' },
  crimsondesert: { x: 165, z: -282, s: 1.08, sea: 'nord' },
  // Aschenküste
  nightreign: { x: 244, z: -444, s: 0.84, sea: 'from' },
  eldenring: { x: 369, z: -329, s: 1.24, sea: 'from' },
  darksouls: { x: 507, z: -356, s: 0.92, sea: 'from' },
  sekiro: { x: 497, z: -224, s: 0.96, sea: 'from' },
  // Ostmeer
  phantomblade: { x: 333, z: -181, s: 0.94, sea: 'ost' },
  tsushima: { x: 591, z: -131, s: 1.04, sea: 'ost' },
  acshadows: { x: 439, z: -65, s: 1.02, sea: 'ost' },
  ronin: { x: 548, z: 55, s: 0.98, sea: 'ost' },
  // Maschinenküste
  hzd: { x: 14, z: 0, s: 1.08, sea: 'masch' },
  hfw: { x: 166, z: -81, s: 1.14, sea: 'masch' },
  satisfactory: { x: 155, z: 113, s: 1.08, sea: 'masch' },
  arcraiders: { x: 297, z: -15, s: 0.92, sea: 'masch' },
  // See der Überlebenden
  kena: { x: 7, z: 165, s: 0.86, sea: 'surv' },
  terraria: { x: 28, z: 303, s: 0.96, sea: 'surv' },
  subnautica: { x: 158, z: 252, s: 1.04, sea: 'surv' },
  sonsoftheforest: { x: 307, z: 139, s: 0.92, sea: 'surv' },
  duneawakening: { x: 294, z: 297, s: 1.06, sea: 'surv' },
  frostpunk: { x: 153, z: 385, s: 0.88, sea: 'surv' },
  // Äußerer Rand
  fallenorder: { x: 449, z: 217, s: 0.94, sea: 'sterne' },
  jedisurvivor: { x: 588, z: 220, s: 1.04, sea: 'sterne' },
  battlefront2: { x: 450, z: 369, s: 0.94, sea: 'sterne' },
  helldivers2: { x: 576, z: 359, s: 0.94, sea: 'sterne' },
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
  { text: SEAS.ac.name, font: SEE, size: 37, path: [[-644, 176], [-620, 392], [-296, 437]], align: 'spread' },
  { text: SEAS.nord.name, font: SEE, size: 44, path: [[-300, -418], [-110, -466], [152, -454]], align: 'spread' },
  { text: SEAS.from.name, font: SEE, size: 42, path: [[318, -424], [640, -470], [648, -214]], align: 'spread' },
  { text: SEAS.ost.name, font: SEE, size: 34, path: [[510, -4], [604, -2], [698, -14]], align: 'spread' },
  { text: SEAS.masch.name, font: SEE, size: 25, path: [[214, 92], [352, 90], [488, 40]], align: 'spread' },
  { text: SEAS.surv.name, font: SEE, size: 29, path: [[-186, 366], [-60, 450], [104, 470]], align: 'spread' },
  { text: SEAS.sterne.name, font: SEE, size: 36, path: [[666, 104], [702, 300], [660, 446]], align: 'spread' },
].map((t) => ({ alpha: 0.5, from: 240, ...t }) as ChartText);

/** Compass rose in the open water between Paris and Meridian, its courses run over the whole sheet. */
export const ROSE = { x: -140, z: -36, r: 54 };
