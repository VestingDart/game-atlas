<!-- The overview: everything that lies over the printed sheet. -->
<script lang="ts">
  import { datum, stunden, zahl } from '../steam/format';
  import { WORLDS, worldById } from '../worlds';
  import { INK } from '../worlds/layout';
  import { Vector3 } from 'three';
  import Kompassleiste, { type Mark } from './Kompassleiste.svelte';
  import Legende from './Legende.svelte';
  import Peilung from './Peilung.svelte';
  import Randgitter from './Randgitter.svelte';
  import { atlas } from './state.svelte';
  import Steckbrief from './Steckbrief.svelte';
  import Ton from './Ton.svelte';
  import { playOf } from './text';
  import { ui } from './ui.svelte';
  import Weltnamen from './Weltnamen.svelte';

  const HOLD = 700;
  const PLACES = WORLDS.reduce((n, w) => n + w.meta.places.length, 0);

  let width = $state(innerWidth);
  let height = $state(innerHeight);
  let titleOut = $state(true);
  let side = $state<'left' | 'right'>('left');
  let holding = $state(false);
  let timer = 0;

  // the two hints disappear once they have been followed
  const LEARNT = 'atlas.segeln';
  let learnt = $state(recall());
  let down: [number, number] | null = null;
  function recall(): string {
    try {
      return localStorage.getItem(LEARNT) ?? '';
    } catch {
      return '';
    }
  }
  function learn(what: 'sail' | 'zoom'): void {
    if (learnt.includes(what)) return;
    learnt += what;
    try {
      localStorage.setItem(LEARNT, learnt);
    } catch {
      // private window: the hints come back next time
    }
  }

  const narrow = $derived(ui.compact);
  const bandWidth = $derived(narrow ? Math.min(width, 560) : Math.max(280, Math.min(760, width - 660)));
  const a = $derived(atlas.analysis);
  const started = $derived(a ? Object.values(a.worlds).filter((w) => w.started).length : 0);
  const total = $derived(a ? a.totals.atlasMinutes : 0);
  const day = $derived(datum(Math.floor((atlas.library ? Date.parse(atlas.library.at) || Date.now() : Date.now()) / 1000)));
  const who = $derived(
    atlas.source === 'example' ? 'Beispielspieler' : atlas.source === 'file' ? 'aus deiner Datei' : (atlas.library?.player?.name ?? 'dein Steam'),
  );

  // the worlds in the direction one looks, nearest first
  function marks(): Mark[] {
    // with the whole sheet in view every name stands on the map itself
    if (atlas.engine.rig.view.dist > atlas.engine.farthest() * 0.8) return [];
    const heading = atlas.engine.heading;
    return atlas.engine
      .bearings()
      .filter((b) => b.dist > 60 && Math.abs(((b.bearing - heading + 540) % 360) - 180) < 75)
      .sort((x, y) => x.dist - y.dist)
      .map((b) => {
        const m = worldById.get(b.id)!.meta;
        return { key: b.id, bearing: b.bearing, name: m.short, world: b.id, tint: playOf(b.id)?.started === false ? '#9a958a' : m.tint, pick: () => atlas.point(b.id) };
      });
  }

  // where "Game Atlas" is printed on the water; while it is in the picture, it is not repeated
  const printed = INK.filter((t) => t.text === 'Game' || t.text === 'Atlas').flatMap((t) => {
    const [from, to] = [t.path[0]!, t.path.at(-1)!];
    const long = t.text === 'Game' ? 0.72 : 0.68;
    return [from, [from[0] + (to[0] - from[0]) * long, from[1] - t.size * 0.6]].map((p) => new Vector3(p[0], 0, p[1]!));
  });
  function watchTitle(): void {
    const q = { x: 0, y: 0, ok: false };
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const p of printed) {
      atlas.engine.toScreen(p, q);
      x0 = Math.min(x0, q.x);
      x1 = Math.max(x1, q.x);
      y0 = Math.min(y0, q.y);
      y1 = Math.max(y1, q.y);
    }
    const seen = Math.max(0, Math.min(x1, innerWidth) - Math.max(x0, 0)) * Math.max(0, Math.min(y1, innerHeight) - Math.max(y0, 0));
    titleOut = !q.ok || seen < 0.45 * (x1 - x0) * (y1 - y0);
  }
  $effect(() => {
    const off = atlas.engine.onFrame(watchTitle);
    watchTitle();
    return off;
  });

  // the card moves to the side where it does not cover its island
  $effect(() => {
    const id = atlas.hovered;
    if (!id) return release();
    const f = atlas.engine.frameOf(id);
    side = f && f.x0 < 430 && f.x1 < width - 430 ? 'right' : 'left';
  });

  function release(): void {
    holding = false;
    clearTimeout(timer);
  }

  function key(e: KeyboardEvent): void {
    if (e.key !== ' ' || e.defaultPrevented || ui.suche || !atlas.hovered) return;
    if (e.target instanceof HTMLElement && e.target.matches('input, button:focus-visible, a:focus-visible')) return;
    e.preventDefault();
    if (e.repeat) return;
    const id = atlas.hovered;
    holding = true;
    timer = window.setTimeout(() => {
      release();
      atlas.open(id);
    }, HOLD);
  }

  $effect(() => release);
</script>

<svelte:window bind:innerWidth={width} bind:innerHeight={height} onkeydown={key} onkeyup={(e) => e.key === ' ' && release()} onblur={release}
  onwheel={() => learn('zoom')} onpointerdown={(e) => (down = [e.clientX, e.clientY])}
  onpointerup={(e) => { if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 40) learn('sail'); down = null; }} />

<div class="karte" class:narrow class:flat={ui.flat} class:pointing={atlas.hovered}>
  <div class="shade top"></div>
  <div class="shade bottom"></div>
  <Randgitter keepOut={bandWidth} />
  <Weltnamen />
  <Peilung cross={!atlas.touch} />

  <div class="band" data-sperr><Kompassleiste {marks} width={bandWidth} small={narrow} /></div>

  <button class="wohin aufbild" data-sperr onclick={() => (ui.suche = true)}>
    <span>Wohin?</span>{#if !narrow && !atlas.touch}<kbd>/</kbd>{/if}
  </button>

  <div class="stand aufbild" data-sperr>
    {#if a}
      <p class="count"><b>{started}</b> <small>von</small> <b>{WORLDS.length}</b></p>
      <p>Welten betreten{#if !narrow && total >= 60}, {stunden(total).replace('Std.', 'Stunden')} darin{/if}</p>
      <button class="who" onclick={() => atlas.go('steam')}>{who}</button>
    {:else if atlas.busy}
      <p class="invite">Steam wird gelesen</p>
    {:else}
      {#if !narrow}<p class="invite">Dein Stand fehlt noch.</p>{/if}
      <button class="connect" onclick={() => atlas.go('steam')}>Steam verbinden</button>
      <button class="try" onclick={() => atlas.example()}>Beispielspieler ansehen</button>
    {/if}
  </div>

  {#if atlas.hovered && !narrow}
    <div class="card {side}">
      {#key atlas.hovered}<Steckbrief id={atlas.hovered} {holding} />{/key}
    </div>
  {/if}

  {#if atlas.hovered && narrow}
    <div class="sheet" data-sperr>
      <button class="close" onclick={() => (atlas.hovered = null)} aria-label="Steckbrief schließen">Schließen</button>
      <Steckbrief id={atlas.hovered} compact />
    </div>
  {/if}

  <footer class="aufbild">
    {#if titleOut && !(narrow && atlas.hovered)}
      <div class="titel"><div data-sperr>
        <h1>Game Atlas</h1>
        <p>{WORLDS.length} Welten, {total >= 60 ? `${zahl(Math.round(total / 60))} Stunden` : `${zahl(PLACES)} Orte`}{narrow ? '' : `, Stand ${day}`}</p>
      </div></div>
    {/if}
    <nav data-sperr aria-label="Bereiche">
      <button class="hinweis" onclick={() => atlas.go('index')}>{#if !narrow}<kbd>R</kbd>{/if}Register</button>
      <button class="hinweis" onclick={() => atlas.go('report')}>{#if !narrow}<kbd>A</kbd>{/if}Auswertung</button>
      <button class="hinweis" onclick={() => atlas.go('compass')}>{#if !narrow}<kbd>K</kbd>Was spiele ich heute?{:else}Kompass{/if}</button>
      <button class="hinweis" onclick={() => atlas.go('steam')}>{#if !narrow}<kbd>S</kbd>{/if}Steam</button>
      {#if !narrow}<Ton />{/if}
    </nav>
    {#if !narrow}
      <div class="right" data-sperr>
        {#if !atlas.touch && width > (a ? 1560 : 960)}
          <span class="how">
            {#if !learnt.includes('sail')}<span class="hinweis"><kbd>Ziehen</kbd>Segeln</span>{/if}
            {#if !learnt.includes('zoom')}<span class="hinweis"><kbd>Mausrad</kbd>Näher ran</span>{/if}
          </span>
        {/if}
        {#if a}<div class="legende"><Legende /></div>{/if}
      </div>
    {/if}
  </footer>
</div>

<style>
  .karte { position: fixed; inset: 0; pointer-events: none; }
  .shade { position: absolute; left: 0; right: 0; }
  .shade.top { top: 0; height: 150px; background: linear-gradient(rgba(7, 9, 11, .86), rgba(7, 9, 11, 0)); }
  .shade.bottom { bottom: 0; height: 190px; background: linear-gradient(rgba(7, 9, 11, 0), rgba(7, 9, 11, .55) 55%, rgba(7, 9, 11, .94)); }
  .band { position: absolute; left: 50%; top: 0; transform: translateX(-50%); }
  :global(#ui) .wohin { position: absolute; left: var(--rand); top: 42px; display: flex; align-items: flex-end; gap: 14px; pointer-events: auto; }
  .wohin span { font: italic 400 40px/1 var(--satz); border-bottom: 1px solid var(--knochen); padding: 0 clamp(20px, 7vw, 116px) 7px 0; transition: border-color .2s; }
  .wohin kbd { margin-bottom: 8px; }
  .wohin:hover span { border-color: var(--orange); }

  .stand { position: absolute; right: var(--rand); top: 42px; text-align: right; font-size: 16px; }
  .stand > * { pointer-events: auto; }
  .count b { font: 700 46px/1 var(--satz); }
  .count small { font: italic 400 22px var(--satz); margin: 0 4px; }
  :global(#ui) .who { font: italic 400 17px var(--satz); min-height: 30px; margin-left: auto; display: block; }
  .who:hover { text-decoration: underline 1px var(--orange); text-underline-offset: 5px; }
  .invite { font: italic 400 22px var(--satz); margin-bottom: 8px; }
  :global(#ui) .connect { display: block; margin-left: auto; height: 40px; padding: 0 16px; background: var(--orange); color: var(--tinte); font: 700 21px var(--satz); text-shadow: none; }
  :global(#ui) .try { display: block; margin-left: auto; min-height: 34px; margin-top: 4px; font-weight: 500; text-decoration: underline 1px rgba(230, 224, 211, .5); text-underline-offset: 5px; }
  .try:hover { text-decoration-color: var(--orange); }

  .card { position: absolute; top: 0; bottom: 0; display: flex; align-items: center; width: 440px; animation: card .3s var(--zug) both; }
  .card::before { content: ''; position: absolute; inset: 0 -40px; z-index: -1; }
  .card.left { left: 0; padding-left: max(var(--rand), 60px); }
  .card.right { right: 0; justify-content: flex-end; padding-right: max(var(--rand), 60px); }
  .card.left::before { background: radial-gradient(52% 40% at 42% 50%, rgba(7, 9, 11, .97) 55%, rgba(7, 9, 11, 0)); }
  .card.right::before { background: radial-gradient(52% 40% at 58% 50%, rgba(7, 9, 11, .97) 55%, rgba(7, 9, 11, 0)); }
  @keyframes card { from { opacity: 0; transform: translateY(10px); } }

  footer { position: absolute; left: var(--rand); right: var(--rand); bottom: 16px; display: flex; flex-wrap: wrap; align-items: flex-end; column-gap: 30px; }
  .titel > div { width: max-content; }
  .titel { flex: 0 0 100%; margin-bottom: 14px; animation: card .4s var(--zug) both; transition: opacity .2s; }
  h1 { font: 500 clamp(64px, min(9.2vw, 14.6vh), 176px)/.82 'Grenze Gotisch', serif; width: max-content; }
  .titel p { margin-top: 18px; font: 400 21px/1.3 var(--satz); width: max-content; }
  .pointing .titel { opacity: .14; }
  nav { display: flex; gap: clamp(14px, 2vw, 30px); pointer-events: auto; }
  .right { margin-left: auto; display: flex; align-items: center; gap: 36px; }
  .how { display: flex; gap: 26px; pointer-events: auto; }

  /* phone: everything to be touched sits at the bottom */
  :global(#ui) .narrow .wohin { left: 16px; top: calc(100px + env(safe-area-inset-top)); min-height: 44px; }
  :global(#ui) .narrow .wohin span { font-size: 28px; padding-right: 36px; }
  .narrow:not(.flat) .shade.top { height: calc(208px + env(safe-area-inset-top)); background: linear-gradient(rgba(7, 9, 11, .97) 68%, rgba(7, 9, 11, 0)); }
  .narrow:not(.flat) .shade.bottom { height: 270px; background: linear-gradient(rgba(7, 9, 11, 0), rgba(7, 9, 11, .8) 44%, rgba(7, 9, 11, .96)); }
  .narrow .band { top: env(safe-area-inset-top); }
  .narrow .stand { right: 16px; top: calc(100px + env(safe-area-inset-top)); font-size: 15px; max-width: 60vw; }
  .narrow .count b { font-size: 30px; }
  .narrow .count small { font-size: 17px; }
  :global(#ui) .narrow .connect { font-size: 18px; height: 44px; }
  :global(#ui) .narrow .try { min-height: 44px; font-size: 15px; }
  .narrow footer { left: 0; right: 0; bottom: 0; display: block; }
  .narrow .titel { margin: 0 16px 8px; }
  .narrow h1 { font-size: 56px; }
  .narrow .titel p { margin-top: 8px; font-size: 16px; }
  .narrow nav { justify-content: space-between; gap: 0; padding: 0 8px env(safe-area-inset-bottom); background: var(--tinte); border-top: 1px solid rgba(230, 224, 211, .25); }
  .narrow nav .hinweis { min-height: 56px; flex: 1; justify-content: center; font-size: 16px; font-weight: 600; }
  .sheet { position: absolute; left: 0; right: 0; bottom: calc(57px + env(safe-area-inset-bottom)); padding: 14px 16px 12px; background: rgba(7, 9, 11, .95); border-top: 2px solid var(--orange); pointer-events: auto; animation: rise .3s var(--zug) both; }
  @keyframes rise { from { transform: translateY(40px); opacity: 0; } }
  :global(#ui) .close { position: absolute; right: 8px; top: 4px; min-height: 44px; padding: 0 8px; font-weight: 600; }

  :global(#ui) .flat .wohin { top: calc(20px + env(safe-area-inset-top)); left: 20px; }
  .flat .stand { top: 16px; right: 20px; }
  .flat .band { display: none; }
  .flat .shade { height: 90px; }
  .flat .titel { display: none; }
  .flat footer { left: 0; right: auto; }
  .flat nav { padding: 0 20px env(safe-area-inset-bottom); gap: 18px; border-right: 1px solid rgba(230, 224, 211, .25); }
  .flat .sheet { left: auto; top: 0; bottom: 0; width: 340px; border-top: 0; border-left: 2px solid var(--orange); display: flex; align-items: center; animation: none; }
</style>
