/** Valve's text KeyValues format. Keys are lower-cased on reading, because Steam's spelling varies. */

export interface Vdf {
  [key: string]: string | Vdf;
}

const unescape = (s: string): string =>
  s.includes('\\') ? s.replace(/\\(["\\nt])/g, (_, c: string) => (c === 'n' ? '\n' : c === 't' ? '\t' : c)) : s;

/** Never throws: a cut off or damaged file yields whatever could be read. */
export function parseVdf(text: string): Vdf {
  const root: Vdf = Object.create(null);
  const stack: Vdf[] = [root];
  const n = text.length;
  const bare = /[^\s{}"]+/y;
  let key: string | null = null;
  let i = 0;
  while (i < n) {
    const c = text.charCodeAt(i);
    if (c <= 32 || c === 0xfeff) {
      i++;
      continue;
    }
    if (c === 47 /* / */ && text.charCodeAt(i + 1) === 47) {
      const end = text.indexOf('\n', i);
      i = end < 0 ? n : end + 1;
      continue;
    }
    if (c === 91 /* [ */) {
      // platform condition such as [$WIN32]
      const end = text.indexOf(']', i);
      i = end < 0 ? n : end + 1;
      continue;
    }
    const node = stack[stack.length - 1]!;
    if (c === 123 /* { */) {
      const name: string = key ?? '';
      const old = node[name];
      const child: Vdf = typeof old === 'object' ? old : Object.create(null);
      node[name] = child;
      stack.push(child);
      key = null;
      i++;
      continue;
    }
    if (c === 125 /* } */) {
      if (stack.length > 1) stack.pop();
      key = null;
      i++;
      continue;
    }
    let token: string;
    if (c === 34 /* " */) {
      let end = text.indexOf('"', i + 1);
      while (end >= 0) {
        let slashes = 0;
        while (text.charCodeAt(end - 1 - slashes) === 92) slashes++;
        if (slashes % 2 === 0) break;
        end = text.indexOf('"', end + 1);
      }
      // an unterminated value is a cut off file: drop it rather than keep half a number
      if (end < 0) break;
      token = unescape(text.slice(i + 1, end));
      i = end + 1;
    } else {
      bare.lastIndex = i;
      token = bare.exec(text)![0];
      i = bare.lastIndex;
    }
    if (key === null) key = token.toLowerCase();
    else {
      node[key] = token;
      key = null;
    }
  }
  return root;
}

export function child(node: Vdf | undefined, ...path: string[]): Vdf | undefined {
  let at: Vdf | undefined = node;
  for (const key of path) {
    const next: string | Vdf | undefined = at?.[key.toLowerCase()];
    at = typeof next === 'object' ? next : undefined;
  }
  return at;
}

export function str(node: Vdf | undefined, key: string): string | undefined {
  const v = node?.[key.toLowerCase()];
  return typeof v === 'string' ? v : undefined;
}

export function num(node: Vdf | undefined, key: string): number | undefined {
  const v = str(node, key);
  if (v === undefined || v === '') return undefined;
  const x = Number(v);
  return Number.isFinite(x) ? x : undefined;
}

/** UTF-8 or UTF-16 by byte order mark; anything that is not valid UTF-8 is read as Windows-1252. */
export function decodeText(bytes: Uint8Array): string {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder('utf-16le').decode(bytes);
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    // a file cut inside a character is still UTF-8
    const loose = new TextDecoder('utf-8').decode(bytes);
    const broken = loose.split('\uFFFD').length - 1;
    if (broken <= 1) return loose;
    try {
      return new TextDecoder('windows-1252').decode(bytes);
    } catch {
      return loose;
    }
  }
}
