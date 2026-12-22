<script lang="ts">
  /** The empty plate: the grid is drawn, the mountains are still missing. */
  import { atlas } from '../state.svelte';
  import { grat, pfad, weiter, zufall } from './stift';

  let { width }: { width: number } = $props();

  const H = 300;
  const ghosts = $derived.by(() => {
    if (!width) return [];
    const R = zufall('leer');
    return [0.2, 0.36, 0.52, 0.68, 0.82].map((at, i) => {
      const x = at * width;
      const h = [90, 160, 230, 130, 70][i]!;
      return pfad(grat([x - h * 0.8, H], [x, H - h], 0.24, R)) + weiter(grat([x, H - h], [x + h * 0.7, H], 0.24, R));
    });
  });
</script>

<svg {width} height={H + 4} aria-hidden="true">
  {#each [60, 120, 180, 240] as y (y)}<path class="linie" d="M0 {y}H{width}" />{/each}
  {#each ghosts as d, i (i)}<path class="geist" {d} />{/each}
  <path class="kueste" d="M0 {H}H{width}" />
</svg>
<div class="ladung">
  <p>Verbinde Steam, dann wachsen hier deine Berge. Oder sieh dir an, wie die Tafel bei jemandem aussieht, den es nicht gibt.</p>
  <button class="voll" onclick={() => atlas.go('steam')}>Steam verbinden</button>
  <button class="text" onclick={() => atlas.example()}>Beispielspieler ansehen</button>
</div>

<style>
  svg { display: block; margin-top: 30px; overflow: visible; }
  path { fill: none; stroke: var(--tinte); }
  .linie { stroke-width: 1; stroke-dasharray: 1 6; stroke-linecap: round; }
  .geist { stroke-width: 1.4; stroke-dasharray: 2 7; stroke-linecap: round; }
  .kueste { stroke-width: 3; }
  .ladung { display: flex; flex-direction: column; align-items: flex-start; gap: 14px; margin: 30px 0 60px; }
  p { font: italic 500 30px/1.2 var(--satz); max-width: 24em; text-wrap: balance; }
  button { min-height: 48px; }
  .voll { background: var(--tinte); color: var(--orange); font: 800 30px var(--satz); padding: 12px 28px 14px; }
  .voll:hover { color: var(--knochen); }
  .text { font: 700 18px var(--daten); border-bottom: 3px solid var(--tinte); min-height: 44px; }
  @container (max-width: 700px) { p { font-size: 23px; } }
</style>
