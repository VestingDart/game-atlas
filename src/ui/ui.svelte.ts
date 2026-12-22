/** What only the interface needs to know: which drawer is open and how much room there is. */

function watch(query: string, set: (hit: boolean) => void): void {
  if (typeof matchMedia !== 'function') return;
  const m = matchMedia(query);
  set(m.matches);
  m.addEventListener('change', (e) => set(e.matches));
}

class UiState {
  /** the big search lies over everything */
  suche = $state(false);
  /** the margin column of the open world */
  wissen = $state(false);
  /** phone: how far the sheet of the world is pulled up */
  blatt = $state(false);
  /** what was typed into the index */
  filter = $state('');
  narrow = $state(false);
  /** a phone held sideways */
  flat = $state(false);

  constructor() {
    watch('(max-width: 759px) and (min-height: 501px), (max-width: 759px) and (max-aspect-ratio: 5/4)', (v) => (this.narrow = v));
    watch('(max-height: 500px) and (min-aspect-ratio: 5/4)', (v) => (this.flat = v));
  }

  /** phones in both directions get their own layout */
  get compact(): boolean {
    return this.narrow || this.flat;
  }
}

export const ui = new UiState();
