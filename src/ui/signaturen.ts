/**
 * Map signs, drawn around the origin in a box of 22 × 22. `f` is filled with ink and outlined,
 * `l` is only drawn as lines.
 */
import type { PlaceKind } from '../engine/world';

export const SIGN: Record<PlaceKind | 'ort', { f?: string; l?: string }> = {
  // walled town: tower between two gabled houses, on a wall
  stadt: { f: 'M-9 8V0L-6-3L-3 0V-6L0-10L3-6V-1L6-4L9-1V8Z', l: 'M-1.6 8V4.4Q0 2 1.6 4.4V8M-6 3V5M6 3V5M0-5.4V-3' },
  dorf: { f: 'M-9.5 7V1L-5.5-3.5L-1.5 1V7ZM0.5 7V-1L5-6L9.5-1V7Z', l: 'M-5.5 7V3.5M5 7V3M-10.5 8H10.5' },
  // keep with battlements and a flag
  feste: { f: 'M-8.5 8V-4H-5.8V-2H-3.3V-4H-0.9V-2H0.9V-4H3.3V-2H5.8V-4H8.5V8Z', l: 'M-1.8 8V4Q0 1.6 1.8 4V8M0-4V-10.5L5-9L0-7.4' },
  // two summits, shaded on the eastern flanks
  berg: { f: 'M-10.5 8L-2.5-8L1.5-0.5L4-4.5L10.5 8Z', l: 'M-2.5-8L-1 -3L-2.5 0L-0.5 8M4-4.5L5 0L4 3L5.5 8M-0.4-2.4L2.2 4M5.4-0.4L8 6' },
  // shrine with a dome and a finial
  tempel: { f: 'M-8 8V5.5H-6V0H6V5.5H8V8ZM-6.5 0Q-6-7 0-7.5Q6-7 6.5 0Z', l: 'M0-7.5V-11M-2 -9.5H2M-2.5 5.5V2.5M2.5 5.5V2.5' },
  // two broken columns and a fallen drum
  ruine: { f: 'M-8 7V-7L-6.4-5L-5.2-8.5L-3.6-6V7ZM1 7V-1L2.6-2.6L3.6 0L5.4-1.5V7Z', l: 'M-10 8H10M-5.8-3V5M3.2 2V5M6.8 6.6A1.8 1.8 0 1 0 10.4 6.6' },
  // anchor
  hafen: { l: 'M0-6V9M-4.5-2.5H4.5M-8.5 2Q-7.5 9 0 9Q7.5 9 8.5 2M-10.5 4L-8.5 1.5L-6 3.5M10.5 4L8.5 1.5L6 3.5M2.2-8.2A2.2 2.2 0 1 1-2.2-8.2A2.2 2.2 0 1 1 2.2-8.2' },
  // mouth of a cave in a rock
  hoehle: { f: 'M-10.5 8Q-9-3-4-6L-1-9L4-5.5Q9-2 10.5 8Z', l: 'M-4.5 8V4Q-4.2-0.5 0-0.8Q4.2-0.5 4.5 4V8M-2.3 8V4.5Q-2 2 0 1.6M-7 1L-5.5-1.5M5-3L7 0' },
  // a fir and a round crown
  natur: { f: 'M-5-10L-1.5-4H-3.5L-0.5 2H-3L0 6H-10L-7 2H-9.5L-6.5-4H-8.5ZM5.5-5C9-5.5 10.5-1.5 8.8 0.8C9.5 3.5 7 5 5.5 4C3.5 5.2 1 3.3 2.2 0.8C0.8-1.8 2.5-5.3 5.5-5Z', l: 'M-5 6V9M5.5 1V9M-10 9H10' },
  // works: saw tooth roof and chimney with smoke
  werk: { f: 'M-9.5 8V-1L-4.5-4V-1L0.5-4V-1L5.5-4V8ZM6.5 8V-7H9.5V8Z', l: 'M-6.5 3H-4.5M-2 3H0M2.5 3H4M8-7Q4.5-8 6-10Q3-11.5 0-9.8' },
  // crossed swords
  kampf: { f: 'M-9-9L-6-8L5 3.5L3.5 5L-8-6ZM9-9L6-8L-5 3.5L-3.5 5L8-6Z', l: 'M1.5 7.5L7.5 1.5M4.5 4.5L8.5 8.5M-1.5 7.5L-7.5 1.5M-4.5 4.5L-8.5 8.5' },
  // listing hull with a broken mast over water
  wrack: { f: 'M-9.5-0.5L8.5 3.5L6 7H-5.5Z', l: 'M-1 1.3L1.5-9.5M1-7L6-6L4.5-3M-10.5 8.5Q-8 6.5-5.5 8.5T-0.5 8.5T4.5 8.5T10 8' },
  ort: { f: 'M4.5 0A4.5 4.5 0 1 1-4.5 0A4.5 4.5 0 1 1 4.5 0Z', l: 'M-0.6 0H0.6' },
};
