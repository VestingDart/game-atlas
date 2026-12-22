<script lang="ts">
  /** One sign per world, counted like a picture statistic: land has been entered, water is still to be crossed. */
  import { stunden } from '../../steam/format';
  import type { Analysis } from '../../steam/analyse';
  import { SEAS, type SeaId } from '../../worlds/layout';
  import { GAMES } from '../state.svelte';
  import { hinfliegen } from './stift';

  let { analysis }: { analysis: Analysis } = $props();

  const seas = $derived(
    analysis.seas
      .map((s) => ({
        ...s,
        name: SEAS[s.id as SeaId]?.name ?? s.id,
        list: GAMES.filter((g) => g.sea === s.id)
          .map((g) => ({ ...g, p: analysis.worlds[g.id]! }))
          .sort((a, b) => Number(b.p.started) - Number(a.p.started) || b.p.minutes - a.p.minutes),
      }))
      .sort((a, b) => b.minutes - a.minutes || b.started - a.started),
  );
</script>

{#each seas as s (s.id)}
  <div class="see">
    <h3>{s.name}</h3>
    <p class="stand">{s.started} von {s.worlds} betreten{s.minutes ? `, ${stunden(s.minutes)}` : ''}</p>
    <ul>
      {#each s.list as g (g.id)}
        <li>
          <a href="#{g.id}" class:land={g.p.started} class:fremd={!g.p.owned && !g.p.started} onclick={(e) => hinfliegen(e, g.id)}>
            <svg width="62" height="40" viewBox="0 0 82 56" aria-hidden="true">
              {#if g.p.started}
                <path class="berg" d="M0 56L22 18L32 32L48 4L82 56Z" /><path class="firn" d="M41 17l7-9 8 13-5-3-4 4z" />
              {:else}
                {#each [20, 36, 52] as y (y)}<path class="welle" d="M0 {y}q10-10 20 0t21 0t21 0t20 0" />{/each}
              {/if}
            </svg>
            <span>{g.short}</span>
            <span class="nurleser">{g.p.started ? 'gestartet' : g.p.owned ? 'noch nie gestartet' : 'nicht in deiner Bibliothek'}</span>
          </a>
        </li>
      {/each}
    </ul>
  </div>
{/each}

<style>
  .see { display: grid; grid-template-columns: minmax(190px, 250px) 1fr; column-gap: 24px; border-top: 1px solid var(--tinte); padding: 16px 0 12px; align-content: start; grid-template-rows: auto 1fr; }
  h3 { font: italic 500 27px/1.05 var(--satz); letter-spacing: .06em; grid-column: 1; }
  .stand { grid-column: 1; font: 600 16px/1.3 var(--daten); margin-top: 6px; }
  ul { grid-column: 2; grid-row: 1 / span 2; display: flex; flex-wrap: wrap; gap: 14px 6px; list-style: none; }
  li { width: 78px; }
  a { display: block; font: 600 14px/1.1 var(--daten); min-height: 44px; overflow-wrap: break-word; }
  svg { display: block; margin-bottom: 4px; overflow: visible; }
  .berg { fill: var(--tinte); }
  .firn { fill: var(--orange); }
  .welle { fill: none; stroke: var(--tinte); stroke-width: 5; }
  .fremd .welle { stroke-width: 3; stroke-dasharray: 16 5; }
  a:hover span:not(.nurleser), a:focus-visible span:not(.nurleser) { background: var(--tinte); color: var(--orange); }
  @container (max-width: 700px) {
    .see { display: block; }
    ul { margin-top: 14px; }
    li { width: calc((100% - 18px) / 4); min-width: 72px; }
  }
</style>
