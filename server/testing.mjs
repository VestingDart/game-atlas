// Test helpers only: a made up Steam folder and a stand-in for the Web API.
import { mkdirSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname, join } from 'node:path';
import { buildAppInfo } from '../src/steam/fixtures.ts';

export const ME = '76561197960266961';
export const KEY = '0123456789ABCDEF0123456789ABCDEF';
const GUEST = '76561197960267962';

function write(root, path, data) {
  const file = join(root, path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, data);
}

const manifest = (id, name, flags, size) =>
  `"AppState"\n{\n\t"appid"\t"${id}"\n\t"name"\t"${name}"\n\t"StateFlags"\t"${flags}"\n\t"SizeOnDisk"\t"${size}"\n}\n`;

export function fakeSteam(root) {
  const extern = join(root, '..', `${root.split(/[\\/]/).pop()}-lib`);
  write(root, 'config/loginusers.vdf', `"users"\n{
    "${GUEST}" { "AccountName" "gast" "PersonaName" "Gast" "MostRecent" "1" "Timestamp" "1800000000" }
    "${ME}" { "AccountName" "jj" "PersonaName" "Jürgen" "MostRecent" "0" "Timestamp" "1700000000" }
  }`);
  const apps = `"526870" { "LastPlayed" "1798000000" "Playtime" "24720" "Playtime2wks" "300" }
    "814380" { "LastPlayed" "1740000000" "Playtime" "2280" }
    "620" { "LastPlayed" "1600000000" "playtime" "900" }
    "228980" { "Playtime" "1" } "7" { "Playtime" "4" } "1493710" { "Playtime" "2" } "999999" { "LastPlayed" "1600000000" }`;
  write(root, `userdata/${BigInt(ME) - 76561197960265728n}/config/localconfig.vdf`,
    `"UserLocalConfigStore" { "friends" { "PersonaName" "Jürgen" } "Software" { "Valve" { "Steam" { "apps" { ${apps} } } } } }`);
  write(root, `userdata/${BigInt(GUEST) - 76561197960265728n}/config/localconfig.vdf`, '"UserLocalConfigStore" { }');
  const cache = `userdata/${BigInt(ME) - 76561197960265728n}/config/librarycache`;
  write(root, `${cache}/achievement_progress.json`, JSON.stringify({ mapCache: [[526870, { unlocked: 30, total: 49 }]] }));
  write(root, `${cache}/814380.json`, JSON.stringify([['achievements', { data: { nAchieved: 30, nTotal: 34 } }]]));
  write(root, 'steamapps/libraryfolders.vdf',
    `"libraryfolders" { "0" { "path" "${root.replaceAll('\\', '\\\\')}" } "1" { "path" "${extern.replaceAll('\\', '\\\\')}" } "2" { "path" "/gibt/es/nicht" } }`);
  write(root, 'steamapps/appmanifest_526870.acf', manifest(526870, 'Satisfactory', 4, 21000000000));
  write(root, 'steamapps/appmanifest_228980.acf', manifest(228980, 'Steamworks Common Redistributables', 4, 5));
  write(extern, 'steamapps/appmanifest_4000.acf', manifest(4000, 'Außer Haus', 1028, 77));
  write(root, 'appcache/appinfo.vdf', buildAppInfo(29, [
    { appId: 526870, name: 'Satisfactory', genres: [28, 2] },
    { appId: 814380, name: 'Sekiro' },
    { appId: 620, name: 'Portal 2', german: 'Portal Zwei äöü' },
    { appId: 1493710, name: 'Proton Experimental', type: 'Tool' },
    { appId: 1245620, name: 'ELDEN RING', genres: [3] },
  ]));
  write(root, 'appcache/librarycache/620_header.jpg', 'jpg');
  for (const file of ['header.jpg', 'abc123/library_600x900.jpg', 'def/library_hero.jpg', 'logo.png', `${'a'.repeat(40)}.jpg`]) {
    write(root, `appcache/librarycache/526870/${file}`, 'x');
  }
  return root;
}

/** mode: ok, private, badkey, limit, down, slow */
export async function startApi() {
  const state = { mode: 'ok', peak: 0 };
  let open = 0;
  const server = createServer((req, res) => {
    const url = new URL(req.url, 'http://x');
    const name = url.pathname.split('/')[2];
    state.peak = Math.max(state.peak, ++open);
    res.on('close', () => open--);
    const send = (data, status = 200) => setTimeout(() => res.writeHead(status).end(typeof data === 'string' ? data : JSON.stringify(data)), 2);
    if (state.mode === 'slow') return;
    if (state.mode === 'limit') return send('Too Many Requests', 429);
    if (state.mode === 'down') return send('<html>', 503);
    const keyless = ['GetNumberOfCurrentPlayers', 'GetGlobalAchievementPercentagesForApp'].includes(name);
    if (!keyless && (state.mode === 'badkey' || url.searchParams.get('key') !== KEY)) return send('<html>Forbidden</html>', 403);
    if (name === 'GetOwnedGames') {
      if (state.mode === 'private') return send({ response: {} });
      return send({ response: { game_count: 3, games: [
        { appid: 526870, name: 'Satisfactory', playtime_forever: 30000, rtime_last_played: 1790000000 },
        { appid: 814380, name: 'Sekiro', playtime_forever: 100, rtime_last_played: 1800000000 },
        { appid: 1245620, name: 'ELDEN RING', playtime_forever: 600, rtime_last_played: 0 },
      ] } });
    }
    if (name === 'GetPlayerSummaries') return send({ response: { players: [{ personaname: 'Jürgen', avatarfull: 'https://example.invalid/a.jpg', timecreated: 1300000000 }] } });
    if (name === 'ResolveVanityURL') return send({ response: url.searchParams.get('vanityurl') === 'juergen' ? { success: 1, steamid: ME } : { success: 42 } });
    if (name === 'GetPlayerAchievements') return send({ playerstats: { achievements: [{ apiname: 'A', achieved: 1, unlocktime: 1700000000 }, { apiname: 'B', achieved: 0, unlocktime: 0 }] } });
    if (name === 'GetSchemaForGame') return send({ game: { availableGameStats: { achievements: [{ name: 'A', displayName: 'Erster Schritt', description: 'Los gehts', icon: 'i', icongray: 'g' }, { name: 'B', displayName: 'Zweiter' }] } } });
    if (name === 'GetGlobalAchievementPercentagesForApp') return send({ achievementpercentages: { achievements: [{ name: 'A', percent: '55.5' }] } });
    if (name === 'GetNumberOfCurrentPlayers') return send({ response: { result: 1, player_count: 1234 } });
    send({}, 404);
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  return Object.assign(state, {
    url: `http://127.0.0.1:${server.address().port}`,
    close: () => {
      server.closeAllConnections();
      server.close();
    },
  });
}
