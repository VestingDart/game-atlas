/** The browser's side of the local server (docs/steam.md). */

import type { GameDetail, Library, Snapshot, Status } from './types.ts';

export class SteamProblem extends Error {
  /** HTTP status, 0 when no answer came */
  readonly status: number;

  constructor(message: string, status = 0) {
    super(message);
    this.name = 'SteamProblem';
    this.status = status;
  }
}

export type ArtKind = 'header' | 'capsule' | 'hero' | 'logo' | 'icon';

const GONE = 'Der Atlas-Server antwortet nicht. Starte den Atlas neu und lade die Seite noch einmal.';

export class SteamClient {
  readonly #base: string | undefined;

  /** base: only for tests, the page's own address otherwise */
  constructor(base?: string) {
    this.#base = base;
  }

  #url(path: string): string {
    return new URL(`api/${path}`, this.#base ?? document.baseURI).href;
  }

  async #call<T>(path: string, method = 'GET', body?: object, signal?: AbortSignal): Promise<T> {
    let response: Response;
    let data: unknown = null;
    try {
      const init: RequestInit = { method };
      if (body) {
        init.body = JSON.stringify(body);
        init.headers = { 'Content-Type': 'application/json' };
      }
      if (signal) init.signal = signal;
      response = await fetch(this.#url(path), init);
      if (response.status !== 204) {
        const text = await response.text();
        try {
          data = JSON.parse(text);
        } catch {
          // an HTML page: there is no atlas server behind this address
        }
      }
    } catch {
      throw new SteamProblem(GONE);
    }
    if (!response.ok) {
      const problem = (data as { problem?: unknown } | null)?.problem;
      throw new SteamProblem(typeof problem === 'string' ? problem : GONE, response.status);
    }
    if (response.status !== 204 && data === null) throw new SteamProblem(GONE, response.status);
    return data as T;
  }

  /**
   * false on a page without the local server. The limit is generous on purpose: while the worlds are being built the page
   * gets round to an answer late, however quickly it came.
   */
  async available(limit = 20_000): Promise<boolean> {
    const stop = new AbortController();
    const timer = setTimeout(() => stop.abort(), limit);
    try {
      const status = await this.#call<Partial<Status>>('status', 'GET', undefined, stop.signal);
      return typeof status?.version === 'string' && !!status.steam;
    } catch {
      return false;
    } finally {
      clearTimeout(timer);
    }
  }

  status(): Promise<Status> {
    return this.#call('status');
  }

  library(): Promise<Library> {
    return this.#call('library');
  }

  refresh(): Promise<Library> {
    return this.#call('refresh', 'POST');
  }

  history(): Promise<Snapshot[]> {
    return this.#call('history');
  }

  game(appId: number): Promise<GameDetail> {
    return this.#call(`game/${appId}`);
  }

  configure(settings: { account?: string; profile?: string; key?: string }): Promise<Status> {
    return this.#call('config', 'POST', settings);
  }

  removeKey(): Promise<Status> {
    return this.#call('config/key', 'DELETE');
  }

  async play(appId: number): Promise<void> {
    await this.#call('play/' + appId, 'POST');
  }

  /** for <img src>; the server answers 404 when Steam has no such picture */
  artUrl(appId: number, kind: ArtKind): string {
    return this.#url(`art/${appId}/${kind}`);
  }
}
