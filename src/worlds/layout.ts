import type { Spot } from '../engine/atlas';
import { gridRef, type ChartText, type Sheet } from '../engine/chart';

/** Where each world lies on the overview map. x east, z south, s = size (1 = 100 units wide). */
export const SPOTS: Record<string, Spot & { sea: SeaId }> = {
  // Meer der Bruderschaft
  acrogue: { x: -492, z: -197, s: 0.86, sea: 'ac' },
  ac3: { x: -527, z: -66, s: 0.98, sea: 'ac' },
  acblackflag: { x: -532, z: 89, s: 1.14, sea: 'ac' },
  acvalhalla: { x: -363, z: -191, s: 1.08, sea: 'ac' },
  acsyndicate: { x: -404, z: -55, s: 0.82, sea: 'ac' },
  acunity: { x: -284, z: -57, s: 0.82, sea: 'ac' },
  ac2: { x: -395, z: 74, s: 0.98, sea: 'ac' },
  acbrotherhood: { x: -273, z: 56, s: 0.82, sea: 'ac' },
  acrevelations: { x: -159, z: 76, s: 0.82, sea: 'ac' },
  acodyssey: { x: -260, z: 195, s: 1.2, sea: 'ac' },
  acorigins: { x: -406, z: 254, s: 1.12, sea: 'ac' },
  ac1: { x: -241, z: 332, s: 0.9, sea: 'ac' },
  acmirage: { x: -126, z: 246, s: 0.88, sea: 'ac' },
  // Nordmeer
  skyrim: { x: -141, z: -223, s: 1.2, sea: 'nord' },
  godofwar: { x: -239, z: -351, s: 0.92, sea: 'nord' },
  ragnarok: { x: -91, z: -363, s: 0.98, sea: 'nord' },
  hogwarts: { x: 36, z: -337, s: 0.92, sea: 'nord' },
  witcher3: { x: 8, z: -201, s: 1.18, sea: 'nord' },
  crimsondesert: { x: 156, z: -239, s: 1.08, sea: 'nord' },
  // Aschenküste
  nightreign: { x: 232, z: -389, s: 0.84, sea: 'from' },
  eldenring: { x: 366, z: -329, s: 1.24, sea: 'from' },
  darksouls: { x: 506, z: -353, s: 0.92, sea: 'from' },
  sekiro: { x: 497, z: -227, s: 0.96, sea: 'from' },
  // Ostmeer
  phantomblade: { x: 333, z: -163, s: 0.94, sea: 'ost' },
  tsushima: { x: 585, z: -74, s: 1.04, sea: 'ost' },
  acshadows: { x: 450, z: -65, s: 1.02, sea: 'ost' },
  ronin: { x: 542, z: 58, s: 0.98, sea: 'ost' },
  // Maschinenküste
  hzd: { x: 15, z: -9, s: 1.08, sea: 'masch' },
  hfw: { x: 165, z: -74, s: 1.14, sea: 'masch' },
  satisfactory: { x: 155, z: 64, s: 1.08, sea: 'masch' },
  arcraiders: { x: 297, z: -9, s: 0.92, sea: 'masch' },
  // See der Überlebenden
  kena: { x: 7, z: 145, s: 0.86, sea: 'surv' },
  terraria: { x: 28, z: 268, s: 0.96, sea: 'surv' },
  subnautica: { x: 158, z: 226, s: 1.04, sea: 'surv' },
  sonsoftheforest: { x: 307, z: 141, s: 0.92, sea: 'surv' },
  duneawakening: { x: 294, z: 271, s: 1.06, sea: 'surv' },
  frostpunk: { x: 153, z: 354, s: 0.88, sea: 'surv' },
  // Äußerer Rand
  fallenorder: { x: 454, z: 209, s: 0.94, sea: 'sterne' },
  jedisurvivor: { x: 583, z: 216, s: 1.04, sea: 'sterne' },
  battlefront2: { x: 450, z: 334, s: 0.94, sea: 'sterne' },
  helldivers2: { x: 576, z: 346, s: 0.94, sea: 'sterne' },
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
  { text: SEAS.nord.name, font: SEE, size: 50, path: [[-292, -418], [-90, -496], [114, -408]], align: 'spread' },
  { text: SEAS.from.name, font: SEE, size: 42, path: [[318, -424], [640, -470], [648, -214]], align: 'spread' },
  { text: SEAS.ost.name, font: SEE, size: 36, path: [[392, -132], [520, -176], [706, -140]], align: 'spread' },
  { text: SEAS.masch.name, font: SEE, size: 27, path: [[216, 80], [380, 92], [478, 0]], align: 'spread' },
  { text: SEAS.surv.name, font: SEE, size: 36, path: [[-146, 362], [30, 482], [372, 410]], align: 'spread' },
  { text: SEAS.sterne.name, font: SEE, size: 38, path: [[662, 120], [708, 330], [610, 452]], align: 'spread' },
].map((t) => ({ alpha: 0.5, from: 240, ...t }) as ChartText);

/** Compass rose in the open water between Paris and Meridian, its courses run over the whole sheet. */
export const ROSE = { x: -136, z: -62, r: 50 };
