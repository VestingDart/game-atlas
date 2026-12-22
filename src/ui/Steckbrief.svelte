<!-- What the atlas knows about the island under the pointer. -->
<script lang="ts">
  import { seit, stunden, zahl } from '../steam/format';
  import { worldById } from '../worlds';
  import { atlas, placeField } from './state.svelte';
  import { playOf, year } from './text';
  import Titel from './Titel.svelte';

  let { id, holding = false, compact = false }: { id: string; holding?: boolean; compact?: boolean } = $props();

  const meta = $derived(worldById.get(id)!.meta);
  const play = $derived(playOf(id));
  const hours = $derived(play && play.minutes >= 60 ? Math.round(play.minutes / 60) : null);
</script>

<article class="aufbild" class:compact>
  <h2 style:color={meta.tint}><Titel {id} size={compact ? 34 : 50} max={compact ? innerWidth - 32 : 320} align="left" /></h2>
  <p class="art">{meta.genre}, {year(meta.released)}</p>

  <div class="stand">
    {#if hours}
      <div class="std"><b class:long={hours > 999}>{zahl(hours)}</b><span>{hours === 1 ? 'Stunde' : 'Stunden'} tief</span></div>
    {:else if play?.minutes}
      <div class="std"><b>{play.minutes}</b><span>Minuten tief</span></div>
    {:else if play}
      <p class="nie">{play.started ? 'Gestartet, mehr weiß Steam nicht.' : 'Nie gestartet.'}</p>
    {/if}
    <dl>
      {#if play?.last}<div><dt>Zuletzt</dt><dd>{seit(play.last)}</dd></div>{/if}
      {#if play?.achievements && !compact}<div><dt>Errungenschaften</dt><dd>{play.achievements.done} von {play.achievements.total}</dd></div>{/if}
      {#if meta.hours?.main && (!play || !play.minutes)}<div><dt>Einmal durch</dt><dd>rund {stunden(meta.hours.main * 60)}</dd></div>{/if}
      <div><dt>Planquadrat</dt><dd>{placeField(id)}</dd></div>
    </dl>
  </div>

  {#if compact}
    <button class="fly" onclick={() => atlas.open(id)}>Hinfliegen</button>
  {:else}
    <button class="halten" onclick={() => atlas.open(id)}><kbd>Leertaste</kbd>Halten zum Reisen</button>
    <span class="balken"><i class:holding></i></span>
  {/if}
</article>

<style>
  article { width: 320px; pointer-events: none; }
  h2 { font-weight: 400; line-height: 1; }
  .art { font: italic 400 18px var(--satz); margin-top: 6px; }
  .std { display: flex; align-items: baseline; gap: 12px; margin-top: 18px; white-space: nowrap; }
  .std b { font: 700 108px/.85 var(--satz); letter-spacing: -.01em; }
  .std b.long { font-size: 84px; }
  .std span { font: italic 400 26px var(--satz); }
  .nie { font: italic 400 30px/1.15 var(--satz); margin-top: 18px; }
  dl { margin-top: 18px; border-top: 1px solid rgba(230, 224, 211, .45); }
  dl div { display: flex; justify-content: space-between; gap: 12px; padding: 7px 0; border-bottom: 1px solid rgba(230, 224, 211, .2); }
  dt { color: var(--matt); }
  :global(#ui) .halten { display: flex; align-items: center; gap: 12px; min-height: 36px; margin-top: 18px; font-weight: 600; font-size: 22px; pointer-events: auto; }
  .halten kbd { height: 30px; line-height: 27px; padding: 0 10px; }
  .halten:hover kbd { background: var(--orange); border-color: var(--orange); }
  :global(#ui) .halten:hover kbd { color: var(--tinte); }
  .balken { display: block; height: 6px; margin-top: 8px; background: rgba(230, 224, 211, .22); }
  .balken i { display: block; height: 100%; background: var(--orange); transform: scaleX(0); transform-origin: 0 0; transition: transform .2s var(--zug); }
  .balken i.holding { transform: scaleX(1); transition: transform .7s linear; }

  article.compact { width: 100%; }
  .compact .stand { display: flex; align-items: flex-end; gap: 18px; margin-top: 8px; }
  .compact .std { margin: 0; gap: 8px; flex-direction: column; align-items: flex-start; }
  .compact .std b { font-size: 56px; }
  .compact .std span { font-size: 16px; }
  .compact .nie { margin: 0; font-size: 20px; max-width: 130px; }
  .compact dl { flex: 1; margin: 0; font-size: 15px; }
  .compact dl div { padding: 4px 0; }
  :global(#ui) .compact .fly { display: block; width: 100%; height: 52px; margin-top: 12px; padding: 0 18px; background: var(--orange); color: var(--tinte); font: 700 24px var(--satz); text-shadow: none; pointer-events: auto; }
</style>
