<!-- Your time in this world, and the one orange button. Without data: how long the world takes. -->
<script lang="ts">
  import { seit, stunden, zahl } from '../steam/format';
  import Lineal from './Lineal.svelte';
  import { atlas } from './state.svelte';

  let { compact = false }: { compact?: boolean } = $props();

  const m = $derived(atlas.meta!);
  const play = $derived(atlas.play);
  const launch = $derived(atlas.launch(m.id));
  const hours = $derived(play && play.minutes >= 60 ? Math.round(play.minutes / 60) : null);
</script>

<div class="zeit" class:compact>
  <div class="aufbild">
    {#if atlas.source === 'example'}<p class="example">Beispielspieler</p>{/if}
    {#if play}
      {#if play.minutes > 0}
        <div class="std">
          <b class:long={(hours ?? 0) > 999}>{hours ? zahl(hours) : play.minutes}</b>
          <span>{hours ? (hours === 1 ? 'Stunde' : 'Stunden') : 'Minuten'} hier{#if play.last},<br />zuletzt {seit(play.last)}{/if}</span>
        </div>
      {:else}
        <p class="nie">{play.started ? 'Gestartet, mehr weiß Steam nicht.' : 'Hier warst du noch nie.'}{#if !play.started && m.hours?.main}<span>Die Hauptstory dauert rund {stunden(m.hours.main * 60)}</span>{/if}</p>
      {/if}
    {:else if m.hours?.main}
      <div class="std">
        <b>{zahl(m.hours.main)}</b>
        <span>Stunden für die Hauptstory{#if m.hours.all},<br />{zahl(m.hours.all)}, wer alles sehen will{/if}</span>
      </div>
    {/if}
    {#if play?.achievements?.total}
      <div class="ruler"><Lineal done={play.achievements.done} total={play.achievements.total} height={compact ? 12 : 20} /></div>
    {/if}
    <p class="fine">
      <span>{play?.achievements?.total ? `${play.achievements.done} von ${play.achievements.total} Errungenschaften` : ''}</span>
      <span>{m.studio}, {m.released.slice(0, 4)}</span>
    </p>
  </div>

  {#snippet inside()}
    {launch.label}
    <small>
      {#if !atlas.touch}<kbd>Enter</kbd>{/if}{launch.href ? '' : 'über Steam'}
    </small>
  {/snippet}
  {#if launch.href}
    <a class="los" class:long={launch.label.length > 16} href={launch.href} target="_blank" rel="noopener" data-launch>{@render inside()}</a>
  {:else}
    <button class="los" class:long={launch.label.length > 16} onclick={() => atlas.startGame(m.id)}>{@render inside()}</button>
  {/if}
</div>

<style>
  .zeit { pointer-events: none; }
  .example { font-weight: 600; font-size: 15px; color: var(--orange); margin-bottom: 8px; }
  .std { display: flex; align-items: flex-end; gap: 12px; }
  .std b { font: 700 var(--num, 120px)/.74 var(--satz); letter-spacing: -.015em; }
  .std b.long { font-size: calc(var(--num, 120px) * .72); }
  .std span { font: italic 400 20px/1.2 var(--satz); }
  .nie { font: italic 400 30px/1.1 var(--satz); }
  .nie span { display: block; margin-top: 6px; font-size: 19px; }
  .ruler { margin-top: 20px; }
  .fine { display: flex; justify-content: space-between; gap: 12px; margin-top: 8px; font-size: 15px; }
  .fine span:last-child { text-align: right; margin-left: auto; }
  .zeit :global(.los) { display: flex; align-items: center; justify-content: space-between; gap: 12px; width: 100%; height: 68px; margin-top: 16px; padding: 0 18px 0 22px; background: var(--orange); color: var(--tinte); font: 700 30px/1 var(--satz); pointer-events: auto; transition: background-color .15s; }
  .zeit :global(.los.long) { font-size: 24px; white-space: nowrap; }
  .zeit :global(.los:hover) { background: #ff7a26; }
  .zeit :global(.los:focus-visible) { outline-color: var(--knochen); }
  small { display: flex; align-items: center; gap: 8px; font: 600 14px var(--daten); white-space: nowrap; }
  :global(#ui) small kbd { color: var(--tinte); border-color: var(--tinte); background: transparent; }

  @media (max-width: 1180px) and (min-width: 760px) {
    .zeit:not(.compact) :global(.los) { padding: 0 14px 0 16px; }
    .zeit:not(.compact) :global(.los.long) { font-size: 20px; }
    .fine { font-size: 14px; }
  }

  .compact .std { --num: 72px; }
  .compact .std span { font-size: 17px; }
  .compact .ruler { margin-top: 12px; }
  .compact :global(.los) { height: 58px; margin-top: 10px; font-size: 27px; }
  .compact :global(.los.long) { font-size: 21px; }
</style>
