<script lang="ts">
  /** Release years as layers of rock, the thickness is the hours. */
  import { stunden, zahl } from '../../steam/format';
  import type { Analysis } from '../../steam/analyse';
  import { atlas } from '../state.svelte';
  import { grat, hinfliegen, kurz, weiter, zufall } from './stift';

  let { years, width }: { years: Analysis['years']; width: number } = $props();

  // one hatching per rock, chosen by year so a year always looks the same
  const MUSTER = [
    { d: 'M0 8L8 0', s: 1.4 },
    { d: 'M0 0h8M0 0v4M4 4v4M0 4h8', s: 1.3 },
    { d: 'M2 2h.1M6 6h.1', s: 2.8 },
    { d: 'M0 4q2-3 4 0t4 0', s: 1.3 },
    { d: 'M0 0L8 8M8 0L0 8', s: 1.1 },
    { d: 'M0 3h8', s: 1.5 },
    { d: 'M4 0v8', s: 1.5 },
    { d: 'M1 6l2-4 2 4M6 2h1', s: 1.3 },
    { d: 'M0 0l8 8', s: 1.6 },
  ];

  const core = $derived.by(() => {
    const played = years.filter((y) => y.minutes > 0);
    if (!played.length || !width) return null;
    const first = played[0]!.year;
    const last = played.at(-1)!.year;
    const byYear = new Map(years.map((y) => [y.year, y]));
    const layers = Array.from({ length: last - first + 1 }, (_, i) => byYear.get(last - i) ?? { year: last - i, minutes: 0, ids: [] });
    const total = played.reduce((n, y) => n + y.minutes, 0);
    const budget = Math.min(880, 260 + played.length * 62);
    const narrow = width < 420;
    const x = narrow ? 2 : Math.min(56, width * 0.12);
    const w = narrow ? 92 : Math.min(160, width * 0.32);
    const R = zufall('kern');

    let y = 16;
    const bands = layers.map((l) => {
      const h = l.minutes ? Math.max(9, (l.minutes / total) * budget) : 5;
      const unten = grat([x, y + h], [x + w, y + h], 0.05, R, 4);
      const d = `M${x} ${y}H${x + w}${weiter([...unten].reverse())}Z`;
      const band = { ...l, d, mitte: y + h / 2 };
      y += h;
      return band;
    });
    const ende = y;

    const labels = bands
      .filter((b) => b.minutes)
      .map((b) => {
        const ids = [...b.ids].filter((id) => (atlas.analysis?.worlds[id]?.minutes ?? 0) > 0).sort((a, c) => atlas.analysis!.worlds[c]!.minutes - atlas.analysis!.worlds[a]!.minutes);
        const shown = ids.length > 3 ? ids.slice(0, 2) : ids;
        const rest = ids.length - shown.length;
        return { ...b, shown, rest, h: 22 + (shown.length + (rest ? 1 : 0)) * 19, y: 0 };
      });
    let frei = 8;
    for (const l of labels) {
      l.y = Math.max(frei, l.mitte - 14);
      frei = l.y + l.h + 4;
    }
    let grenze = ende + 8;
    for (let i = labels.length - 1; i >= 0; i--) {
      const l = labels[i]!;
      l.y = Math.max(8 + i * 4, Math.min(l.y, grenze - l.h));
      grenze = l.y - 4;
    }
    // shading down the right flank makes it round
    const rund = Array.from({ length: 9 }, (_, k) => ({ d: `M${x + w - 2 - k * k * 0.55 - k * 2} 16V${ende}`, s: 2.6 - k * 0.27 }));
    return { x, w, bands, labels, ende, rund, height: Math.max(ende + 24, frei) };
  });
</script>

{#if core}
  {@const { x, w } = core}
  <svg {width} height={core.height} viewBox="0 0 {width} {core.height}" role="group" aria-label="Spielstunden nach Erscheinungsjahr">
    <defs>
      {#each MUSTER as m, i (i)}
        <pattern id="gestein{i}" width="8" height="8" patternUnits="userSpaceOnUse"><path d={m.d} stroke-width={m.s} /></pattern>
      {/each}
    </defs>
    {#each core.bands as b (b.year)}
      <path class="schicht" d={b.d} fill={b.minutes ? `url(#gestein${b.year % MUSTER.length})` : 'var(--tinte)'} />
    {/each}
    {#each core.rund as r, i (i)}<path class="rund" d={r.d} stroke-width={r.s} />{/each}
    <ellipse cx={x + w / 2} cy="16" rx={w / 2} ry="11" />
    <path class="boden" d="M{x} {core.ende}a{w / 2} 11 0 0 0 {w} 0z" />
    {#each core.labels as l (l.year)}
      <path class="faden" d="M{x + w} {l.mitte}h10L{x + w + 30} {l.y + 9}h8" />
      <text class="jahr" x={x + w + 44} y={l.y + 15}>{l.year}</text>
      <text class="summe" x={width} y={l.y + 15} text-anchor="end">{stunden(l.minutes)}</text>
      {#each l.shown as id, k (id)}
        <a href="#{id}" onclick={(e) => hinfliegen(e, id)}>
          <text class="spiel" x={x + w + 44} y={l.y + 34 + k * 19}>{kurz(id)} {zahl(Math.max(1, Math.round((atlas.analysis?.worlds[id]?.minutes ?? 0) / 60)))}</text>
        </a>
      {/each}
      {#if l.rest}<text class="spiel" x={x + w + 44} y={l.y + 34 + l.shown.length * 19}>und {l.rest} weitere</text>{/if}
    {/each}
  </svg>
{/if}

<style>
  svg { display: block; overflow: visible; }
  path { stroke: var(--tinte); stroke-linecap: round; }
  .rund, .faden, defs path { fill: none; }
  text { fill: var(--tinte); font-family: var(--daten); }
  .schicht { stroke-width: 1.6; }
  .rund { opacity: .85; stroke-linecap: butt; }
  ellipse { fill: var(--orange); stroke: var(--tinte); stroke-width: 2; }
  .boden { fill: var(--tinte); }
  .faden { stroke-width: 1; }
  .jahr { font: 800 21px var(--satz); }
  .summe { font-weight: 700; font-size: 17px; }
  .spiel { font-weight: 500; font-size: 15px; }
  a:hover .spiel, a:focus-visible .spiel { text-decoration: underline; text-underline-offset: 3px; }
</style>
