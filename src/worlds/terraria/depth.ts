import { S } from './land';

/** The case is a few blocks deep, +z is the glass front. */
export const LAYERS = 5;
export const Z = (l: number) => (l - (LAYERS - 1) / 2) * S;
export const FRONT = Z(LAYERS - 1) + S / 2;
