<!-- Phone: the sheet at the bottom, within reach of the thumb. Pulled up it holds everything else. -->
<script lang="ts">
  import { tick } from 'svelte';
  import type { Place } from '../engine/world';
  import Schnellreise from './Schnellreise.svelte';
  import { atlas } from './state.svelte';
  import { ui } from './ui.svelte';
  import Wissen from './Wissen.svelte';
  import Zeit from './Zeit.svelte';

  let { place, height }: { place: Place | null; height: number } = $props();

  const m = $derived(atlas.meta!);
  let pick = $state(0);
  let scroll = $state<HTMLElement>();
  let section = $state<'welt' | 'reise' | 'wissen'>('welt');
  let from = 0;

  // sideways the sheet stands at the right edge and is always open
  const open = $derived(ui.blatt || ui.flat);

  async function show(next: typeof section): Promise<void> {
    section = next;
    ui.blatt = next !== 'welt';
    await tick();
    const target = scroll?.querySelector<HTMLElement>(`[data-part="${next}"]`);
    scroll?.scrollTo({ top: target ? target.offsetTop : 0, behavior: atlas.calm ? 'auto' : 'smooth' });
  }

  $effect(() => {
    if (!ui.blatt) section = 'welt';
  });
  // wishing for the notes by key opens them here
  $effect(() => {
    if (ui.wissen) {
      ui.wissen = false;
      void show('wissen');
    }
  });

  function drag(e: PointerEvent): void {
    if (e.type === 'pointerdown') from = e.clientY;
    else if (from) {
      const way = e.clientY - from;
      from = 0;
      void show(Math.abs(way) < 12 ? (ui.blatt ? 'welt' : 'reise') : way < 0 ? 'reise' : 'welt');
    }
  }
</script>

<div class="blatt" data-sperr class:open class:flat={ui.flat} style:--full="{Math.round(height * 0.74)}px">
  {#if !ui.flat}
    <button class="grip" aria-expanded={ui.blatt} aria-label={ui.blatt ? 'Blatt nach unten schieben' : 'Blatt hochziehen'} onpointerdown={drag} onpointerup={drag} onclick={(e) => !e.detail && show(ui.blatt ? 'welt' : 'reise')}><i></i></button>
  {/if}

  <div class="body" bind:this={scroll}>
    {#if place}
      <div class="place">
        <h2>{place.name}</h2>
        {#if place.orig}<p class="orig">{place.orig}</p>{/if}
        <p>{place.text}</p>
        <div class="steps">
          <button onclick={() => atlas.stepPlace(-1)}>‹ Voriger Ort</button>
          <button onclick={() => atlas.stepPlace(1)}>Nächster Ort ›</button>
        </div>
      </div>
    {:else}
      <Zeit compact />
      {#if !open && m.tonight.length}
        <button class="one" onclick={() => (pick = (pick + 1) % m.tonight.length)}>
          <i></i><span>{m.tonight[pick % m.tonight.length]}</span><small>{(pick % m.tonight.length) + 1} von {m.tonight.length}</small>
        </button>
      {/if}
    {/if}

    {#if open}
      <div class="more">
        {#if !place}
          <p class="intro">{m.intro}</p>
          {#if m.tonight.length}
            <h3>Heute Abend</h3>
            <ul class="tonight">{#each m.tonight as t (t)}<li>{t}</li>{/each}</ul>
          {/if}
        {/if}
        <div data-part="reise">
          <h3>Schnellreise <button onclick={() => (atlas.tour(), show('welt'))}>{atlas.touring ? 'Rundflug beenden' : 'Rundflug starten'}</button></h3>
          <div class="places"><Schnellreise hot={null} onpick={() => show('welt')} /></div>
        </div>
        <div data-part="wissen">
          <h3>Wissenswertes</h3>
          <Wissen />
        </div>
      </div>
    {/if}
  </div>

  {#if !ui.flat}
    <nav aria-label="Spielblatt">
      {#each [['welt', 'Welt'], ['reise', 'Schnellreise'], ['wissen', 'Wissen']] as const as [key, label] (key)}
        <button aria-current={section === key ? 'true' : undefined} onclick={() => show(key)}>{label}</button>
      {/each}
      <button onclick={() => atlas.go('index')}>Register</button>
    </nav>
  {/if}
</div>

<style>
  .blatt { position: absolute; left: 0; right: 0; bottom: 0; max-height: var(--full); display: flex; flex-direction: column; pointer-events: auto; animation: rise .4s var(--zug) .15s both; }
  @keyframes rise { from { opacity: 0; transform: translateY(30px); } }
  .blatt.open { height: var(--full); background: var(--tinte); border-top: 2px solid var(--orange); }
  :global(#ui) .grip { display: grid; place-items: center; width: 100%; height: 28px; flex: none; touch-action: none; }
  .grip i { width: 46px; height: 3px; background: var(--knochen); opacity: .7; }
  .body { position: relative; flex: 1; min-height: 0; overflow-y: auto; overscroll-behavior: contain; padding: 0 16px; }
  :global(#ui) .one { display: flex; align-items: center; gap: 14px; width: 100%; min-height: 52px; margin-top: 10px; border-top: 1px solid rgba(230, 224, 211, .35); font-weight: 500; font-size: 17px; line-height: 1.22; }
  .one i { flex: none; width: 8px; height: 8px; margin-left: 3px; background: var(--orange); transform: rotate(45deg); }
  .one span { flex: 1; }
  .one small { font: italic 400 15px var(--satz); color: var(--matt); white-space: nowrap; }
  .more { padding-bottom: 24px; }
  .intro { font: 400 18px/1.42 var(--satz); margin-top: 16px; }
  h3 { display: flex; justify-content: space-between; align-items: center; font: italic 400 24px var(--satz); margin: 20px 0 6px; padding-bottom: 4px; border-bottom: 1.5px solid var(--knochen); }
  :global(#ui) h3 button { min-height: 44px; font: 600 16px var(--daten); }
  .tonight li { padding: 9px 0; border-bottom: 1px solid rgba(230, 224, 211, .2); font-size: 18px; }
  .places { --row: 44px; }
  .places :global(ul) { display: grid; grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); overflow: visible; }
  .place h2 { font: 600 44px/.95 var(--satz); }
  .orig { font: italic 400 19px var(--satz); letter-spacing: .12em; margin: 4px 0 6px; }
  .place p { font: 400 18px/1.4 var(--satz); }
  .steps { display: flex; justify-content: space-between; margin-top: 6px; }
  :global(#ui) .steps button { min-height: 48px; font-weight: 600; font-size: 17px; }
  nav { display: flex; flex: none; padding: 4px 8px calc(6px + env(safe-area-inset-bottom)); background: var(--tinte); border-top: 1px solid rgba(230, 224, 211, .25); margin-top: 10px; }
  .open nav { margin-top: 0; }
  :global(#ui) nav button { flex: 1; min-height: 50px; text-align: center; font-weight: 600; font-size: 16px; }
  nav button[aria-current] { box-shadow: inset 0 3px var(--orange); }

  .blatt.flat { left: auto; top: 0; width: 360px; max-height: none; height: auto; background: rgba(7, 9, 11, .93); border-top: 0; border-left: 2px solid var(--orange); padding: 14px 0 env(safe-area-inset-bottom); }
</style>
