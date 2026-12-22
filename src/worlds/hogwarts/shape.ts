/** Shared measures of the Highland sheet, used by the relief and by the scene. Map units. */
export type P2 = [number, number];

/** Origin of the castle drawing and the height of its rock. */
export const CASTLE = { x: 0, z: -5, top: 6.5 };
/** Outline of the castle rock, relative to CASTLE. */
export const ROCK: P2[] = [[-11, -2], [-8.4, -6], [-2, -8.2], [6, -7.8], [11.2, -4.8], [12.6, 0], [10.6, 4.1], [3, 4.7], [-2.4, 3.4], [-5.2, 4.2], [-10.4, 2.6]];
export const ROCK_W: P2[] = ROCK.map(([x, z]) => [x + CASTLE.x, z + CASTLE.z]);

export const LAKE: P2[] = [[-22, -5], [-14, -3], [-9, 0], [-2, -1], [7, -0.5], [14, -2.5], [17, 3], [13.5, 9.5], [5, 12.5], [-6, 12], [-14, 11.5], [-21, 6]];
export const LAKE_Y = 1.0;

/** Long stone bridge from the west gate to the far knoll. */
export const BRIDGE: P2[] = [[-10, -4.6], [-17, -0.6], [-22.6, 4.2], [-26, 7]];
/** The railway viaduct over the glen. */
export const VIADUCT: P2[] = [[11, 17.2], [17, 20.4], [24, 21], [31, 18.6], [37, 13.6], [42, 7.6]];
export const DECK_Y = 6.0;

export const HOGSMEADE = { x: -20, z: -20, y: 2.8 };
export const GREENHOUSES = { x: 19, z: -3, y: 2.6 };
export const FELDCROFT = { x: -11, z: 21, y: 2.3 };
