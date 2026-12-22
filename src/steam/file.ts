/** A localconfig.vdf dropped into the window. */

import { isGame, readLocalConfig } from './local.ts';
import type { Game, Library } from './types.ts';

export function libraryFromVdf(text: string, names?: Map<number, string>): Library {
  const config = readLocalConfig(text);
  if (!config) {
    throw new Error(
      'Das ist nicht die richtige Datei. Gebraucht wird localconfig.vdf aus dem Steam-Ordner unter userdata, deine Kontonummer, config.',
    );
  }
  if (!config.apps.length) {
    throw new Error('In dieser localconfig.vdf stehen keine Spiele. Vielleicht gehört sie zu einem anderen Konto.');
  }
  const games: Game[] = [];
  for (const app of config.apps) {
    const known = names?.get(app.appId);
    // Steam keeps no names in this file: unnamed entries count only if time was spent in them
    if ((!known && !app.minutes) || !isGame(app.appId, known)) continue;
    const game: Game = { appId: app.appId, name: known ?? `Steam-Spiel ${app.appId}`, minutes: app.minutes, owned: true };
    if (app.minutes2w) game.minutes2w = app.minutes2w;
    if (app.last) game.last = app.last;
    games.push(game);
  }
  games.sort((a, b) => b.minutes - a.minutes || a.appId - b.appId);
  return {
    source: 'datei',
    at: new Date().toISOString(),
    player: config.name ? { id: config.id ?? '', name: config.name } : null,
    games,
  };
}
