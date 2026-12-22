/**
 * Everything the atlas knows about a player's Steam library. Shared by the local server (server/), the file
 * import in the browser and the interface. No runtime code in here.
 */

/** One game of the library. Times come from Steam in minutes and stay in minutes. */
export interface Game {
  appId: number;
  name: string;
  minutes: number;
  /** last two weeks */
  minutes2w?: number;
  /** unix seconds, missing when never played */
  last?: number;
  /** false for games that are only shared by the family or were removed from the library */
  owned: boolean;
  installed?: boolean;
  bytes?: number;
  /** German genre names, e.g. "Rollenspiel" */
  genres?: string[];
  /** unix seconds */
  released?: number;
  achievements?: { done: number; total: number };
}

export interface Player {
  /** SteamID64 */
  id: string;
  name: string;
  avatar?: string;
  /** unix seconds, account creation */
  since?: number;
}

export type Source = 'steam-ordner' | 'web' | 'steam-ordner+web' | 'datei' | 'beispiel';

export interface Library {
  source: Source;
  /** ISO time of the reading */
  at: string;
  player: Player | null;
  games: Game[];
}

/** Total minutes per game at the end of a day; one entry per day on which the atlas was running. */
export interface Snapshot {
  /** YYYY-MM-DD, local time */
  day: string;
  minutes: Record<string, number>;
}

export interface Achievement {
  key: string;
  name: string;
  text?: string;
  icon?: string;
  iconGray?: string;
  done: boolean;
  /** unix seconds */
  at?: number;
  /** share of all players in percent */
  rarity?: number;
}

/** GET /api/game/:appId */
export interface GameDetail {
  appId: number;
  /** people playing right now, null when Steam did not answer */
  players: number | null;
  achievements: Achievement[] | null;
}

/** GET /api/status */
export interface Status {
  version: string;
  steam: {
    /** a Steam installation was found on this computer */
    found: boolean;
    path: string | null;
    accounts: { id: string; name: string; recent: boolean }[];
  };
  /** SteamID64 in use */
  account: string | null;
  /** a Web API key is stored; the key itself never leaves the server */
  key: boolean;
  /** last problem in plain German, for display */
  problem: string | null;
}
