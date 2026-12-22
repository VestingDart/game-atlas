// Steam's Web API with a time limit, a queue and a cache. Errors carry ready German sentences and never the URL,
// because the URL contains the key.
export class SteamError extends Error {
  constructor(message, kind) {
    super(message);
    this.kind = kind;
  }
}

export const PRIVATE_PROFILE =
  'Dein Profil gibt die Spiele nicht heraus. Stell in Steam unter Profil, Profil bearbeiten, Privatsphäre-Einstellungen die „Spieldetails“ auf „Öffentlich“ und lies dann neu ein.';

const MINUTE = 60_000;

export function createWeb({ base = 'https://api.steampowered.com', timeout = 8000 } = {}) {
  const cache = new Map();
  let running = 0;
  const queue = [];

  async function slot(job) {
    if (running >= 3) await new Promise((go) => queue.push(go));
    else running++;
    try {
      return await job();
    } finally {
      const next = queue.shift();
      if (next) next();
      else running--;
    }
  }

  async function request(path, params) {
    const url = `${base.replace(/\/$/, '')}/${path}/?${new URLSearchParams(params)}`;
    let response;
    let body;
    try {
      response = await fetch(url, { signal: AbortSignal.timeout(timeout) });
      body = await response.text();
    } catch (error) {
      if (error?.name === 'TimeoutError') {
        throw new SteamError('Steam hat nicht rechtzeitig geantwortet. Versuch es in ein paar Minuten noch einmal.', 'timeout');
      }
      throw new SteamError('Keine Verbindung zu Steam. Prüf deine Internetverbindung und versuch es noch einmal.', 'offline');
    }
    const status = response.status;
    if (status === 429) {
      throw new SteamError('Steam bremst gerade, weil zu viele Anfragen kamen. Warte ein paar Minuten.', 'limit');
    }
    if (status >= 500) throw new SteamError('Steam antwortet gerade nicht richtig. Versuch es später noch einmal.', 'server');
    let data = null;
    try {
      data = JSON.parse(body);
    } catch {
      // HTML error page
    }
    if (status === 401 || status === 403) {
      // achievements of a private profile come back as 403 too, with a JSON explanation
      if (data?.playerstats) throw new SteamError(PRIVATE_PROFILE, 'private');
      throw new SteamError('Steam hat den API-Schlüssel abgelehnt. Prüf ihn unter steamcommunity.com/dev/apikey und trag ihn neu ein.', 'key');
    }
    if (status === 400 && data?.playerstats) return data;
    if (!response.ok || !data) throw new SteamError('Steam hat unverständlich geantwortet. Versuch es später noch einmal.', 'server');
    return data;
  }

  async function get(path, params, ttl) {
    const id = `${path}?${new URLSearchParams(params)}`;
    const hit = cache.get(id);
    if (hit && hit.until > Date.now()) return hit.value;
    const value = slot(() => request(path, params));
    cache.set(id, { until: Date.now() + ttl, value });
    value.catch(() => cache.delete(id));
    return value;
  }

  return {
    clear: () => cache.clear(),

    async ownedGames(key, steamid) {
      const data = await get('IPlayerService/GetOwnedGames/v1',
        { key, steamid, include_appinfo: '1', include_played_free_games: '1', format: 'json' }, 10 * MINUTE);
      const response = data.response ?? {};
      if (!Array.isArray(response.games)) {
        if (response.game_count === 0) return [];
        throw new SteamError(PRIVATE_PROFILE, 'private');
      }
      return response.games;
    },

    async player(key, steamid) {
      const data = await get('ISteamUser/GetPlayerSummaries/v2', { key, steamids: steamid }, 10 * MINUTE);
      return data.response?.players?.[0] ?? null;
    },

    async vanity(key, name) {
      const data = await get('ISteamUser/ResolveVanityURL/v1', { key, vanityurl: name }, 10 * MINUTE);
      return data.response?.success === 1 ? data.response.steamid : null;
    },

    async playerAchievements(key, steamid, appid) {
      const data = await get('ISteamUserStats/GetPlayerAchievements/v1', { key, steamid, appid }, 60 * MINUTE);
      return data.playerstats?.achievements ?? [];
    },

    async schema(key, appid) {
      const data = await get('ISteamUserStats/GetSchemaForGame/v2', { key, appid, l: 'german' }, 60 * MINUTE);
      return data.game?.availableGameStats?.achievements ?? [];
    },

    async rarity(appid) {
      const data = await get('ISteamUserStats/GetGlobalAchievementPercentagesForApp/v2', { gameid: appid }, 60 * MINUTE);
      return data.achievementpercentages?.achievements ?? [];
    },

    async currentPlayers(appid) {
      const data = await get('ISteamUserStats/GetNumberOfCurrentPlayers/v1', { appid }, 5 * MINUTE);
      return data.response?.result === 1 ? data.response.player_count : null;
    },
  };
}
