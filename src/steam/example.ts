/** A made up player for the published page and for trying the atlas without Steam. */

import { toSeconds } from './format.ts';
import type { Game, Library, Snapshot } from './types.ts';

/** appId, name, hours, days since last played (-1 never), achievements done, total, installed GB, genres */
type Row = [number, string, number, number, number?, number?, number?, string?];

const A = 'Action,Abenteuer';
const R = 'Action,Rollenspiel';

const ROWS: Row[] = [
  // the atlas
  [15100, "Assassin's Creed", 17, 1430, 0, 0, 0, A],
  [33230, "Assassin's Creed II", 34, 1210, 41, 51, 0, A],
  [48190, "Assassin's Creed Brotherhood", 27, 1150, 29, 51, 0, A],
  [201870, "Assassin's Creed Revelations", 18, 1100, 22, 50, 0, A],
  [911400, "Assassin's Creed III Remastered", 24, 870, 25, 57, 0, A],
  [208480, "Assassin's Creed III", 3, 1600, 4, 59, 0, A],
  [242050, "Assassin's Creed IV Black Flag", 49, 640, 37, 60, 0, A],
  [3751950, "Assassin's Creed Black Flag Resynced", 0, -1, 0, 0, 0, A],
  [311560, "Assassin's Creed Rogue", 0, -1, 0, 53, 0, A],
  [289650, "Assassin's Creed Unity", 6, 980, 5, 57, 0, A],
  [368500, "Assassin's Creed Syndicate", 22, 760, 19, 71, 0, A],
  [582160, "Assassin's Creed Origins", 68, 410, 52, 68, 0, R],
  [812140, "Assassin's Creed Odyssey", 141, 305, 74, 93, 0, R],
  [2208920, "Assassin's Creed Valhalla", 57, 520, 21, 90, 0, R],
  [3035570, "Assassin's Creed Mirage", 19, 250, 40, 40, 0, A],
  [3159330, "Assassin's Creed Shadows", 31, 74, 18, 56, 117, R],
  [1808500, 'ARC Raiders', 63, 3, 22, 41, 42, 'Action'],
  [1237950, 'STAR WARS Battlefront II', 26, 690, 0, 0, 0, 'Action'],
  [3321460, 'Crimson Desert', 12, 140, 7, 52, 148, R],
  [570940, 'DARK SOULS: REMASTERED', 9, 820, 6, 41, 0, R],
  [1172710, 'Dune: Awakening', 44, 190, 0, 0, 0, R],
  [1245620, 'ELDEN RING', 168, 46, 35, 42, 61, R],
  [1172380, 'STAR WARS Jedi: Fallen Order', 21, 560, 29, 37, 0, A],
  [323190, 'Frostpunk', 33, 330, 19, 62, 0, 'Simulation,Strategie'],
  [1593500, 'God of War', 29, 445, 30, 37, 0, A],
  [553850, 'HELLDIVERS 2', 91, 9, 18, 38, 112, 'Action'],
  [2420110, 'Horizon Forbidden West Complete Edition', 14, 215, 11, 59, 141, R],
  [990080, 'Hogwarts Legacy', 71, 610, 33, 45, 0, R],
  [2561580, 'Horizon Zero Dawn Remastered', 46, 380, 49, 79, 0, R],
  [1151640, 'Horizon Zero Dawn Complete Edition', 8, 1300, 9, 79, 0, R],
  [1774580, 'STAR WARS Jedi: Survivor', 0, -1, 0, 54, 134, A],
  [1954200, 'Kena: Bridge of Spirits', 4, 290, 8, 33, 0, A],
  [2622380, 'ELDEN RING NIGHTREIGN', 23, 33, 9, 37, 28, R],
  [4115450, 'Phantom Blade Zero', 7, 12, 8, 45, 68, R],
  [2322010, 'God of War Ragnarök', 0, -1, 0, 36, 0, A],
  [1340990, 'Rise of the Ronin', 0, -1, 0, 47, 0, R],
  [526870, 'Satisfactory', 412, 1, 38, 49, 21, 'Simulation,Strategie,Abenteuer'],
  [814380, 'Sekiro: Shadows Die Twice', 38, 611, 30, 34, 0, A],
  [489830, 'The Elder Scrolls V: Skyrim Special Edition', 127, 120, 41, 75, 14, 'Rollenspiel'],
  [72850, 'The Elder Scrolls V: Skyrim', 86, 2400, 33, 75, 0, 'Rollenspiel'],
  [1326470, 'Sons Of The Forest', 17, 265, 0, 0, 0, 'Simulation,Abenteuer'],
  [264710, 'Subnautica', 41, 362, 9, 17, 0, 'Abenteuer'],
  [105600, 'Terraria', 204, 88, 71, 131, 1, 'Action,Abenteuer,Indie'],
  [2215430, "Ghost of Tsushima DIRECTOR'S CUT", 62, 17, 50, 77, 73, A],
  [292030, 'The Witcher 3: Wild Hunt', 118, 155, 46, 78, 58, 'Rollenspiel'],
  // other games
  [730, 'Counter-Strike 2', 233, 6, 1, 1, 58, 'Action,Free-to-play'],
  [620, 'Portal 2', 16, 940, 37, 51, 0, A],
  [400, 'Portal', 5, 1900, 11, 15, 0, 'Action'],
  [220, 'Half-Life 2', 13, 1700, 0, 0, 0, 'Action'],
  [413150, 'Stardew Valley', 96, 72, 24, 49, 1, 'Rollenspiel,Simulation,Indie'],
  [367520, 'Hollow Knight', 27, 480, 25, 63, 0, 'Action,Indie'],
  [1145360, 'Hades', 58, 205, 31, 49, 0, 'Action,Rollenspiel,Indie'],
  [1086940, "Baldur's Gate 3", 102, 58, 26, 54, 151, 'Abenteuer,Rollenspiel,Strategie'],
  [1091500, 'Cyberpunk 2077', 77, 230, 31, 57, 0, 'Rollenspiel'],
  [1174180, 'Red Dead Redemption 2', 54, 505, 14, 52, 0, A],
  [271590, 'Grand Theft Auto V', 88, 720, 19, 77, 0, A],
  [252490, 'Rust', 34, 850, 0, 0, 0, 'Action,MMO'],
  [892970, 'Valheim', 52, 430, 0, 0, 0, 'Abenteuer,Indie'],
  [1623730, 'Palworld', 39, 300, 0, 0, 0, 'Abenteuer,Early Access'],
  [427520, 'Factorio', 143, 97, 17, 40, 3, 'Simulation,Strategie'],
  [1966720, 'Lethal Company', 11, 310, 0, 0, 0, 'Indie,Early Access'],
  [945360, 'Among Us', 4, 1500, 0, 0, 0, 'Gelegenheitsspiel'],
  [236390, 'War Thunder', 2, 1800, 0, 0, 0, 'Action,MMO,Free-to-play'],
  [648800, 'Raft', 15, 660, 0, 0, 0, 'Abenteuer,Indie'],
  [1063730, 'New World', 0, -1],
  [504230, 'Celeste', 0, -1, 0, 32, 0, 'Indie'],
  [632470, 'Disco Elysium', 0, -1, 0, 45, 0, 'Rollenspiel,Indie'],
  [753640, 'Outer Wilds', 0, -1, 0, 31, 0, 'Abenteuer,Indie'],
  [881100, 'Noita', 0, -1],
  [1794680, 'Vampire Survivors', 0, -1],
  [870780, 'Control Ultimate Edition', 0, -1],
  [782330, 'DOOM Eternal', 0, -1],
  [1593030, 'Death\'s Door', 0, -1],
];

const DAY = 86400;

export function exampleLibrary(now?: number): Library {
  const at = toSeconds(now);
  const games: Game[] = ROWS.map(([appId, name, hours, ago, done, total, gb, genres]) => {
    const game: Game = { appId, name, minutes: hours ? hours * 60 + (appId % 53) : 0, owned: true };
    if (ago >= 0) game.last = at - ago * DAY - (appId % 7) * 600;
    if (ago >= 0 && ago <= 14) game.minutes2w = Math.min(game.minutes, 240 + (appId % 11) * 55);
    if (gb) {
      game.installed = true;
      game.bytes = gb * 1024 ** 3;
    } else game.installed = false;
    if (total) game.achievements = { done: done ?? 0, total };
    if (genres) game.genres = genres.split(',');
    return game;
  });
  return {
    source: 'beispiel',
    at: new Date(at * 1000).toISOString(),
    player: { id: '76561197960265728', name: 'Beispielspieler', since: 1331000000 },
    games,
  };
}

const dayName = (t: number): string => {
  const d = new Date(t * 1000);
  const two = (n: number): string => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
};

/** 60 days of snapshots that end at the totals of exampleLibrary. */
export function exampleHistory(now?: number): Snapshot[] {
  const at = toSeconds(now);
  const games = exampleLibrary(at).games.filter((g) => g.minutes > 0);
  const current: Record<string, number> = {};
  for (const g of games) current[g.appId] = g.minutes;
  const recent = games.filter((g) => at - g.last! < 59 * DAY);
  const out: Snapshot[] = [];
  for (let back = 0; back < 60; back++) {
    const day = at - back * DAY;
    out.unshift({ day: dayName(day), minutes: { ...current } });
    // take away what was played on this day, to get the day before
    const playable = recent.filter((g) => at - g.last! >= (back - 1) * DAY && dayName(g.last!) <= dayName(day));
    for (const [i, g] of playable.entries()) {
      const last = dayName(g.last!) === dayName(day);
      if (!last && (back * 7 + i * 3 + (g.appId % 5)) % 6 !== 0) continue;
      const played = 35 + ((g.appId + back * 41) % 130);
      current[g.appId] = Math.max(1, current[g.appId]! - played);
    }
  }
  return out;
}
