<!-- The index of the atlas: every game and every place, set in columns and turned page by page. -->
<script lang="ts">
  import { tick } from 'svelte';
  import { seit, stunden } from '../steam/format';
  import { WORLDS, worldById } from '../worlds';
  import Gitterkarte from './Gitterkarte.svelte';
  import { letter, rows, SORTS, type Sort } from './register';
  import { atlas, placeField } from './state.svelte';
  import { entries, playOf, year, type Entry } from './text';
  import { ui } from './ui.svelte';

  const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const GAP = 22;
  const PLACES = WORLDS.reduce((n, w) => n + w.meta.places.length, 0);

  let chosen = $state<Sort>('abc');
  const sort = $derived(!atlas.analysis && SORTS.find((s) => s.id === chosen)?.data ? 'abc' : chosen);
  const list = $derived(rows(sort, ui.filter));
  const found = $derived(list.filter((r) => r.head === undefined).map((r) => (r as { e: Entry }).e));

  let selected = $state.raw<Entry | null>(null);
  // the line under the pointer, or the first one that matches
  const sel = $derived(selected && found.includes(selected) ? selected : (found[0] ?? null));
  const meta = $derived(sel ? worldById.get(sel.id)!.meta : null);
  const place = $derived(sel && sel.place !== null ? meta!.places[sel.place] : undefined);
  const play = $derived(sel ? playOf(sel.id) : null);

  let scroller = $state<HTMLElement>();
  let input = $state<HTMLInputElement>();
  let width = $state(0);
  let column = $state(196);
  let page = $state(1);
  let pages = $state(1);
  let lit = $state.raw<string[]>([]);

  // whole columns only, so that a page never cuts one in two
  $effect(() => {
    const n = Math.max(1, Math.floor((width + GAP) / (178 + GAP)));
    column = (width - (n - 1) * GAP) / n - 0.5;
  });
  const pageWidth = () => (scroller ? scroller.clientWidth + GAP : 1);

  function survey(): void {
    if (!scroller) return;
    const box = scroller.getBoundingClientRect();
    const all = scroller.scrollWidth;
    pages = Math.max(1, Math.ceil((all - 4) / pageWidth()));
    page = Math.min(pages, Math.round(scroller.scrollLeft / pageWidth()) + 1);
    if (sort !== 'abc') return void (lit = []);
    const seen = new Set<string>();
    for (const el of scroller.querySelectorAll<HTMLElement>('[data-letter]')) {
      const r = el.getBoundingClientRect();
      if (r.right > box.left + 4 && r.left < box.right - 4) seen.add(el.dataset.letter!);
    }
    lit = [...seen];
  }

  $effect(() => {
    void [list, column, ui.narrow];
    scroller?.scrollTo(0, 0);
    void tick().then(survey);
    void document.fonts.ready.then(survey);
  });

  const behaviour = (): ScrollBehavior => (atlas.calm ? 'auto' : 'smooth');
  const turn = (by: number) => scroller?.scrollTo({ left: (page - 1 + by) * pageWidth(), behavior: behaviour() });

  function toLetter(c: string): void {
    chosen = 'abc';
    ui.filter = '';
    void tick().then(() => {
      const el = scroller?.querySelector<HTMLElement>(`[data-head="${c}"]`);
      if (!el || !scroller) return;
      if (ui.narrow) return el.scrollIntoView({ behavior: behaviour() });
      const x = el.getBoundingClientRect().left - scroller.getBoundingClientRect().left + scroller.scrollLeft;
      scroller.scrollTo({ left: Math.floor((x + 2) / pageWidth()) * pageWidth(), behavior: behaviour() });
      selected = found.find((e) => letter(e.name) === c) ?? null;
    });
  }

  function bring(e: Entry, focus = false): void {
    selected = e;
    const el = scroller?.querySelector<HTMLElement>(`[data-key="${e.key}"]`);
    if (!el || !scroller) return;
    const x = el.getBoundingClientRect().left - scroller.getBoundingClientRect().left + scroller.scrollLeft;
    if (ui.narrow) el.scrollIntoView({ block: 'nearest' });
    else scroller.scrollTo({ left: Math.floor((x + 8) / pageWidth()) * pageWidth(), behavior: behaviour() });
    if (focus) el.focus({ preventScroll: true });
  }

  const fly = (e: Entry) => atlas.open(e.id, e.place);
  const game = (id: string) => found.find((e) => e.id === id && e.place === null) ?? entries().find((e) => e.id === id && e.place === null)!;

  function key(e: KeyboardEvent): void {
    if (ui.suche || e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
    const inField = e.target === input;
    const at = sel ? found.indexOf(sel) : 0;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      const next = found[Math.min(found.length - 1, Math.max(0, at + (e.key === 'ArrowDown' ? 1 : -1)))];
      if (next) bring(next, !inField);
    } else if (e.key === 'PageDown' || (e.key === 'ArrowRight' && !ui.filter)) turn(1);
    else if (e.key === 'PageUp' || (e.key === 'ArrowLeft' && !ui.filter)) turn(-1);
    else if (e.key === 'Enter' && inField && sel) fly(sel);
    else {
      // typing anywhere goes into the filter
      if (!inField && e.key.length === 1 && e.key !== ' ') input?.focus();
      return;
    }
    e.preventDefault();
  }

  function wheel(e: WheelEvent): void {
    if (ui.narrow || !scroller || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    scroller.scrollLeft += e.deltaY;
    e.preventDefault();
  }

  $effect(() => {
    if (!atlas.touch) input?.focus({ preventScroll: true });
    // the picture behind rests while the index is read
    const rest = setTimeout(() => atlas.cover(true), 450);
    return () => {
      clearTimeout(rest);
      if (atlas.view !== 'report') atlas.cover(false);
    };
  });
</script>

<svelte:window onkeydown={key} onresize={() => setTimeout(survey, 50)} />

<section class="register" class:narrow={ui.narrow} class:flat={ui.flat} aria-label="Register">
  <header>
    <h1>Register</h1>
    <p class="sum">{WORLDS.length} Welten und {PLACES} Orte</p>
    <button class="hinweis back" onclick={() => atlas.back()}>
      {#if !ui.compact && !atlas.touch}<kbd>Esc</kbd>{/if}{atlas.world ? `Zurück nach ${worldById.get(atlas.world)!.meta.short}` : ui.compact ? 'Karte' : 'Zurück auf die Karte'}
    </button>
    <label class="filter">
      <span class="nurleser">Register filtern</span>
      <input type="search" autocomplete="off" spellcheck="false" placeholder={atlas.touch ? 'Suchen' : 'Tippen filtert'} bind:this={input} bind:value={ui.filter} />
    </label>
    <div class="sort" role="group" aria-label="Ordnung">
      {#each SORTS as s (s.id)}
        {#if !s.data || atlas.analysis}<button aria-pressed={sort === s.id} onclick={() => (chosen = s.id)}>{s.label}</button>{/if}
      {/each}
    </div>
  </header>

  <nav class="abc" aria-label="Buchstaben">
    {#each ALPHABET as c (c)}
      <button class:lit={lit.includes(c)} onclick={() => toLetter(c)}>{c}</button>
    {/each}
  </nav>

  <div class="body">
    <div class="scroller" bind:this={scroller} bind:clientWidth={width} onscroll={survey} onwheel={wheel} style:column-width="{column}px">
      {#each list as r (r.key)}
        {#if r.head !== undefined}
          <h2 class:letter={sort === 'abc'} data-head={r.head} data-letter={sort === 'abc' ? r.head : undefined}>{r.head}</h2>
        {:else}
          <button
            class="entry"
            class:game={r.e.place === null}
            class:never={r.never}
            class:on={sel === r.e}
            data-key={r.key}
            data-letter={sort === 'abc' ? letter(r.e.name) : undefined}
            tabindex={sel === r.e ? 0 : -1}
            onclick={() => fly(r.e)}
            onpointerenter={() => (selected = r.e)}
            onfocus={() => (selected = r.e)}
          >
            <span>{r.e.name}{#if r.e.orig && r.e.place !== null}{' '}<i>({r.e.orig})</i>{/if}</span>
            <em>{r.note}</em>
          </button>
        {/if}
      {/each}
      {#if !found.length}<p class="none">Kein Eintrag passt zu „{ui.filter}“.</p>{/if}
    </div>

    <aside>
      <div class="map"><Gitterkarte id={sel?.id ?? null} {place} onhover={(id) => bring(game(id))} onpick={(id) => atlas.open(id)} /></div>
      {#if sel && meta}
        <div class="info">
          <h3>{sel.name}</h3>
          {#if place?.orig}<p class="orig">{place.orig}</p>{/if}
          <dl>
            {#if place}<div><dt>Liegt in</dt><dd>{meta.short}</dd></div>{/if}
            <div><dt>Planquadrat</dt><dd>{placeField(sel.id, place)}</dd></div>
            {#if !place}<div><dt>Erschienen</dt><dd>{year(meta.released)}</dd></div>{/if}
            {#if play?.minutes}<div><dt>Gespielt</dt><dd>{stunden(play.minutes)}</dd></div>{/if}
            {#if play}<div><dt>Zuletzt</dt><dd>{play.last ? seit(play.last) : play.started ? 'unbekannt' : 'nie gestartet'}</dd></div>{/if}
          </dl>
          <button class="hinweis" onclick={() => fly(sel)}>{#if !atlas.touch}<kbd>Enter</kbd>{/if}Hinfliegen</button>
        </div>
      {/if}
    </aside>
  </div>

  <footer>
    <button class="hinweis" disabled={page <= 1} onclick={() => turn(-1)}>{#if !atlas.touch}<kbd>←</kbd>{/if}Zurückblättern</button>
    <button class="hinweis" disabled={page >= pages} onclick={() => turn(1)}>{#if !atlas.touch}<kbd>→</kbd>{/if}Weiterblättern</button>
    <span>Blatt {page} von {pages}</span>
    {#if atlas.analysis}<span class="key">Orange: nie gestartet{atlas.source === 'example' ? '. Stunden vom Beispielspieler' : ''}</span>{/if}
  </footer>
</section>

<style>
  .register { position: fixed; inset: 0; display: flex; flex-direction: column; gap: 12px; padding: 22px var(--rand) 12px; background: rgba(7, 9, 11, .93); }
  header { display: grid; grid-template-columns: auto 1fr auto; grid-template-areas: 'title sum back' 'title filter sort'; align-items: center; column-gap: 26px; }
  h1 { grid-area: title; font: 500 74px/1 'Grenze Gotisch', serif; }
  .sum { grid-area: sum; font: italic 400 19px var(--satz); align-self: end; padding-bottom: 4px; }
  .back { grid-area: back; justify-self: end; }
  .filter { grid-area: filter; align-self: start; max-width: 340px; border-bottom: 1px solid rgba(230, 224, 211, .6); }
  .filter:focus-within { border-color: var(--orange); border-bottom-width: 2px; }
  :global(#ui) .filter input { display: block; width: 100%; height: 30px; font: 600 21px var(--satz); outline: 0; caret-color: var(--orange); }
  input::placeholder { font: italic 400 18px var(--satz); color: var(--matt); }
  input::-webkit-search-cancel-button { display: none; }
  .sort { grid-area: sort; display: flex; justify-content: flex-end; gap: 4px; }
  :global(#ui) .sort button { height: 30px; padding: 0 10px; font-weight: 600; white-space: nowrap; }
  .sort button:hover { box-shadow: inset 0 -2px var(--orange); }
  :global(#ui) .sort button[aria-pressed='true'] { background: var(--orange); color: var(--tinte); }

  .abc { display: flex; border-bottom: 1px solid rgba(230, 224, 211, .6); background: repeating-linear-gradient(90deg, rgba(230, 224, 211, .5) 0 1px, transparent 1px calc(100% / 130)) bottom / 100% 5px no-repeat; }
  :global(#ui) .abc button { flex: 1; height: 40px; padding-bottom: 6px; text-align: center; font: 600 19px var(--satz); color: var(--matt); position: relative; }
  .abc button::before { content: ''; position: absolute; left: 0; bottom: 0; width: 1px; height: 11px; background: rgba(230, 224, 211, .5); }
  :global(#ui) .abc button.lit { color: var(--knochen); font-size: 25px; box-shadow: inset 0 -5px var(--orange); }
  .abc button:hover { color: #fff; }

  .body { flex: 1; min-height: 0; display: flex; gap: 38px; padding-top: 4px; }
  .scroller { flex: 1; min-width: 0; height: 100%; column-gap: 22px; column-fill: auto; column-rule: 1px solid rgba(230, 224, 211, .2); overflow-x: auto; overflow-y: hidden; scrollbar-width: none; }
  h2 { font: italic 600 19px/1.2 var(--satz); padding: 10px 0 3px; margin-bottom: 4px; border-bottom: 1px solid rgba(230, 224, 211, .55); break-after: avoid; break-inside: avoid; }
  h2.letter { font: 500 46px/48px 'Grenze Gotisch', serif; padding: 0; margin: 4px 0 5px; }
  :global(#ui) .entry { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; width: 100%; padding: 0 3px; font-size: 15px; line-height: 19px; break-inside: avoid; }
  :global(#ui) .entry:focus-visible { outline-offset: -2px; }
  .entry span { min-width: 0; padding-left: 9px; text-indent: -9px; }
  .entry i { font-style: normal; color: var(--matt); }
  .entry em { font-style: normal; white-space: nowrap; color: var(--matt); font-variant-numeric: tabular-nums; }
  :global(#ui) .entry.game { font: 600 17px/20px var(--satz); padding-top: 1px; padding-bottom: 1px; }
  .game span { text-wrap: balance; }
  .game em { font: italic 400 15px var(--satz); color: var(--knochen); }
  .never.game, .never.game em { color: var(--orange); }
  :global(#ui) .entry.on { background: var(--orange); color: var(--tinte); }
  .entry.on i, .entry.on em { color: var(--tinte); }
  .none { font: 400 19px/1.4 var(--satz); }

  aside { width: clamp(250px, 21vw, 340px); flex: none; min-height: 0; overflow: hidden; padding-top: 4px; }
  .info h3 { font: 600 36px/1.04 var(--satz); margin-top: 18px; text-wrap: balance; }
  .orig { font: italic 400 20px var(--satz); letter-spacing: .1em; color: var(--matt); }
  dl { margin: 12px 0 14px; border-top: 1px solid rgba(230, 224, 211, .45); }
  dl div { display: flex; justify-content: space-between; gap: 10px; padding: 5px 0; border-bottom: 1px solid rgba(230, 224, 211, .18); font-size: 16px; }
  dt { color: var(--matt); }
  dd { text-align: right; }

  footer { display: flex; flex-wrap: wrap; align-items: center; column-gap: 30px; font-weight: 500; font-size: 16px; }
  footer button:disabled { opacity: .35; }
  .key { color: var(--orange); }

  @media (max-height: 760px) {
    .register { gap: 6px; padding-top: 12px; }
    h1 { font-size: 56px; }
    .info h3 { font-size: 27px; margin-top: 8px; }
    .info dl { margin: 6px 0; }
    .info dl div { padding: 2px 0; }
  }
  @media (max-width: 1100px) {
    header { grid-template-areas: 'title sum back' 'title filter back' 'sort sort sort'; }
    .sort { justify-content: flex-start; margin-top: 8px; }
  }

  /* phone: one column, scrolled with the thumb */
  .narrow { padding: calc(8px + env(safe-area-inset-top)) 0 0; gap: 4px; background: var(--tinte); }
  .narrow header { grid-template-columns: 1fr auto; grid-template-areas: 'title back' 'filter filter' 'sort sort'; padding: 0 16px; row-gap: 6px; }
  .narrow h1 { font-size: 44px; }
  .narrow .sum, .narrow .abc, .narrow footer { display: none; }
  .narrow .back { min-height: 44px; }
  .narrow .filter { max-width: none; }
  :global(#ui) .narrow .filter input { height: 44px; }
  .narrow .sort { overflow-x: auto; margin: 0; scrollbar-width: none; }
  :global(#ui) .narrow .sort button { height: 44px; }
  .narrow .body { flex-direction: column-reverse; gap: 8px; padding: 0; }
  .narrow aside { width: auto; padding: 0 16px 8px; border-top: 1px solid rgba(230, 224, 211, .3); display: flex; gap: 14px; align-items: center; padding-top: 8px; padding-bottom: calc(8px + env(safe-area-inset-bottom)); }
  .narrow .map { width: 168px; flex: none; }
  .narrow .info { flex: 1; min-width: 0; }
  .narrow .info h3 { font-size: 20px; margin: 0; }
  .narrow .orig, .narrow dl { display: none; }
  .narrow .info .hinweis { min-height: 44px; color: var(--orange); }
  .narrow .scroller { columns: auto; column-width: auto !important; overflow-x: hidden; overflow-y: auto; padding: 0 16px 16px; }
  :global(#ui) .narrow .entry { min-height: 44px; align-items: center; font-size: 17px; border-bottom: 1px solid rgba(230, 224, 211, .12); }
  :global(#ui) .narrow .entry.game { font-size: 20px; }
  :global(#ui) .narrow .entry.on { background: none; color: inherit; }
  :global(#ui) .narrow .entry.on i, .narrow .entry.on em { color: var(--matt); }
  :global(#ui) .narrow .entry.never.on, .narrow .never.game em { color: var(--orange); }

  .flat { gap: 4px; padding-top: 6px; }
  .flat h1 { font-size: 34px; }
  .flat .sum, .flat .abc, .flat footer { display: none; }
  .flat header { grid-template-areas: 'title sum back' 'sort sort filter'; }
  .flat .info dl { display: none; }
</style>
