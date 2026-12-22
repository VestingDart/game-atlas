/** The engraver's tools: seeded chance, rough ridges, label boxes. The same game always draws the same way. */

import { worldById } from '../../worlds';
import { daysBetween, toSeconds } from '../../steam/format';
import { atlas } from '../state.svelte';

export type Punkt = [number, number];

export function zufall(seed: string): () => number {
  let a = 2166136261;
  for (let i = 0; i < seed.length; i++) a = Math.imul(a ^ seed.charCodeAt(i), 16777619);
  return () => {
    a = Math.imul(a ^ (a >>> 15), 2246822507);
    a = Math.imul(a ^ (a >>> 13), 3266489909);
    return ((a ^= a >>> 16) >>> 0) / 4294967296;
  };
}

/** A line broken up by midpoint displacement, like a ridge or a coast. */
export function grat(von: Punkt, bis: Punkt, rau: number, R: () => number, tiefe = 5): Punkt[] {
  let p: Punkt[] = [von, bis];
  for (let t = 0; t < tiefe; t++) {
    const q: Punkt[] = [p[0]!];
    for (let i = 1; i < p.length; i++) {
      const [a, b] = p[i - 1]!;
      const [c, e] = p[i]!;
      const l = Math.hypot(c - a, e - b);
      q.push([(a + c) / 2 + (R() - 0.5) * l * rau * 0.5, (b + e) / 2 + (R() - 0.5) * l * rau], p[i]!);
    }
    p = q;
  }
  return p;
}

export const pfad = (p: Punkt[]): string => p.map((q, i) => `${i ? 'L' : 'M'}${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join('');
/** Continues a path that is already open. */
export const weiter = (p: Punkt[]): string => `L${pfad(p).slice(1)}`;

let stift: CanvasRenderingContext2D | null = null;
export function breite(text: string, font: string): number {
  stift ??= document.createElement('canvas').getContext('2d')!;
  stift.font = font;
  return stift.measureText(text).width;
}

/** Do two convex outlines overlap? Separating axis test. */
export function stossen(a: Punkt[], b: Punkt[]): boolean {
  for (const poly of [a, b]) {
    for (let i = 0; i < poly.length; i++) {
      const [x1, y1] = poly[i]!;
      const [x2, y2] = poly[(i + 1) % poly.length]!;
      const nx = y2 - y1;
      const ny = x1 - x2;
      const span = (q: Punkt[]) => q.map(([x, y]) => x * nx + y * ny);
      const sa = span(a);
      const sb = span(b);
      if (Math.max(...sa) <= Math.min(...sb) || Math.max(...sb) <= Math.min(...sa)) return false;
    }
  }
  return true;
}

export const kurz = (id: string): string => worldById.get(id)?.meta.short ?? id;

/** Full days since a moment, null when Steam knows none. */
export const tageSeit = (last: number | null): number | null => (last ? daysBetween(last, toSeconds()) : null);

/** A plain click flies; with a modifier the link does what links do. */
export function hinfliegen(e: MouseEvent, id: string): void {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
  e.preventDefault();
  atlas.open(id);
}
