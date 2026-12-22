/** German wording for numbers, durations and dates. */

const MONTHS = [
  'Januar', 'Februar', 'März', 'April', 'Mai', 'Juni',
  'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember',
];

/** Accepts unix seconds as well as Date.now() milliseconds. */
export const toSeconds = (now: number = Date.now()): number => (now > 1e11 ? Math.floor(now / 1000) : now);

/** Calendar days in local time between two moments. */
export function daysBetween(from: number, to: number): number {
  const day = (t: number): number => {
    const d = new Date(t * 1000);
    return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000;
  };
  return Math.max(0, day(to) - day(from));
}

export function zahl(n: number): string {
  const [whole = '0', part] = String(Math.round(Math.abs(n) * 10) / 10).split('.');
  return `${n < 0 ? '-' : ''}${whole.replace(/\B(?=(\d{3})+$)/g, '.')}${part ? `,${part}` : ''}`;
}

export function stunden(minutes: number): string {
  return minutes < 60 ? `${Math.round(minutes)} Min.` : `${zahl(Math.round(minutes / 60))} Std.`;
}

export function dauerInWorten(minutes: number): string {
  const some = (n: number, one: string, many: string): string => `${n === 1 ? one : `${zahl(n)} ${many}`} am Stück`;
  if (minutes < 60) return some(Math.round(minutes), 'eine Minute', 'Minuten');
  if (minutes < 48 * 60) return some(Math.floor(minutes / 60), 'eine Stunde', 'Stunden');
  return some(Math.floor(minutes / 1440), 'ein Tag', 'Tage');
}

export function seit(last: number | null | undefined, now?: number): string {
  if (!last) return 'nie gestartet';
  const days = daysBetween(last, toSeconds(now));
  if (days === 0) return 'heute';
  if (days === 1) return 'gestern';
  if (days < 14) return `vor ${days} Tagen`;
  if (days < 60) return `vor ${Math.floor(days / 7)} Wochen`;
  if (days < 365) return `vor ${Math.floor(days / 30.44)} Monaten`;
  if (days < 730) return 'vor einem Jahr';
  return `vor ${Math.floor(days / 365.25)} Jahren`;
}

export function datum(unix: number): string {
  const d = new Date(unix * 1000);
  return `${d.getDate()}. ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

export function groesse(bytes: number): string {
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit++;
  }
  return `${zahl(value >= 100 || unit < 3 ? Math.round(value) : value)} ${units[unit]}`;
}
