<script lang="ts">
  import { fade } from 'svelte/transition';
  import Auswertung from './Auswertung.svelte';
  import Karte from './Karte.svelte';
  import Kompass from './Kompass.svelte';
  import Register from './Register.svelte';
  import { atlas, type View } from './state.svelte';
  import Steam from './Steam.svelte';
  import Suche from './Suche.svelte';
  import { ton } from './ton.svelte';
  import { ui } from './ui.svelte';
  import Welt from './Welt.svelte';

  const AREAS: Record<string, Exclude<View, 'world'>> = { r: 'index', a: 'report', k: 'compass', s: 'steam' };

  /** one step back through whatever lies on top */
  function back(): void {
    if (ui.suche) ui.suche = false;
    else if (atlas.view === 'index' && ui.filter) ui.filter = '';
    else if (ui.wissen && atlas.view === 'world') ui.wissen = false;
    else if (ui.blatt && atlas.view === 'world') ui.blatt = false;
    else atlas.back();
  }

  function inWorld(key: string, onControl: boolean): boolean {
    if (atlas.arriving && (key === ' ' || key === 'enter')) atlas.settle(0);
    else if (key === 'q') atlas.stepPlace(-1);
    else if (key === 'e') atlas.stepPlace(1);
    else if (key === 'm') atlas.setMood((atlas.mood + 1) % (atlas.meta?.moods.length ?? 1));
    else if (key === 'f') atlas.tour();
    else if (key === 'i') ui.wissen = !ui.wissen;
    else if (key === 'enter' && !onControl && atlas.world) {
      const l = atlas.launch(atlas.world);
      if (l.href) document.querySelector<HTMLAnchorElement>('#ui a[data-launch]')?.click();
      else void atlas.startGame(atlas.world);
    } else return false;
    return true;
  }

  // in the capture phase: a key that means something here must not also move the camera
  function keys(e: KeyboardEvent): void {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
    const target = e.target instanceof HTMLElement ? e.target : document.body;
    const key = e.key.toLowerCase();
    if (key === 'escape') {
      e.preventDefault();
      back();
      return;
    }
    // the index takes every letter for its filter
    if (ui.suche || atlas.view === 'index' || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return;
    const onControl = target.matches('button:focus-visible, a:focus-visible');
    if ((key === ' ' || key === 'enter') && onControl) return;
    let used = true;
    if (key === '/') ui.suche = true;
    else if (key === 't') ton.toggle();
    else if (key in AREAS) {
      if (atlas.view === AREAS[key]) atlas.back();
      else atlas.go(AREAS[key]!);
    } else used = atlas.view === 'world' && inWorld(key, onControl);
    if (used) {
      e.preventDefault();
      e.stopPropagation();
    }
  }

  // drawers belong to the world they were opened in
  $effect(() => {
    void atlas.world;
    ui.wissen = false;
    ui.blatt = false;
  });
  $effect(() => ton.follow());
  $effect(() => {
    if (atlas.arriving) ton.arrive();
  });
  $effect(() => {
    void atlas.view;
    ui.suche = false;
    if (atlas.view !== 'index') ui.filter = '';
  });
</script>

<svelte:window onkeydowncapture={keys} />

{#if atlas.view === 'map'}
  <div in:fade={{ duration: 300 }} out:fade={{ duration: 150 }}><Karte /></div>
{/if}
{#if atlas.world}<Welt />{/if}
{#if atlas.view === 'index'}
  <div in:fade={{ duration: 260 }} out:fade={{ duration: 150 }}><Register /></div>
{/if}
{#if atlas.view === 'report'}<Auswertung />{/if}
{#if atlas.view === 'compass'}<Kompass />{/if}
{#if atlas.view === 'steam'}<Steam />{/if}
{#if ui.suche}<Suche />{/if}

<div class="meldung" role="status">
  {#if atlas.notice}<p transition:fade={{ duration: 200 }}>{atlas.notice}</p>{/if}
</div>

<style>
  .meldung { position: fixed; z-index: 8; left: 0; right: 0; bottom: calc(76px + env(safe-area-inset-bottom)); display: flex; justify-content: center; pointer-events: none; }
  p { max-width: min(560px, calc(100% - 32px)); padding: 11px 18px 12px; background: var(--orange); color: var(--tinte); font-weight: 600; font-size: 18px; animation: up .35s var(--zug); }
  @keyframes up { from { transform: translateY(16px); } }
</style>
