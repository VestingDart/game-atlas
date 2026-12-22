<!-- The sheet in small: every world at its true spot, with the search grid of the index. -->
<script lang="ts">
  import type { Place } from '../engine/world';
  import { WORLDS, worldById } from '../worlds';
  import { SHEET, SPOTS } from '../worlds/layout';
  import { atlas, placeField } from './state.svelte';

  interface Props {
    /** world to light up */
    id: string | null;
    /** and the place in it, marked on the spot */
    place?: Place;
    onhover: (id: string) => void;
    onpick: (id: string) => void;
  }
  let { id, place, onhover, onpick }: Props = $props();

  const COLS = SHEET.w / SHEET.cell;
  const ROWS = SHEET.h / SHEET.cell;
  const LETTERS = 'ABCDEFGHIKLMNOPQ';
  const EDGE = 76;

  // a ragged coast inside the bounds of each world, the same at every visit
  const shapes = WORLDS.map(({ meta, spot }) => {
    const b = atlas.engine.worlds.get(meta.id)?.bounds ?? { x0: -36, z0: -36, x1: 36, z1: 36 };
    let seed = [...meta.id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 9973, 7);
    const rnd = () => (seed = (seed * 137 + 29) % 9973) / 9973;
    const points = Array.from({ length: 11 }, (_, i) => {
      const a = (i / 11) * Math.PI * 2;
      const r = 0.82 + rnd() * 0.36;
      const x = (b.x0 + b.x1) / 2 + (Math.cos(a) * r * (b.x1 - b.x0)) / 1.85;
      const z = (b.z0 + b.z1) / 2 + (Math.sin(a) * r * (b.z1 - b.z0)) / 1.85;
      return `${(spot.x + x * spot.s - SHEET.x).toFixed(0)},${(spot.z + z * spot.s - SHEET.z).toFixed(0)}`;
    });
    return { id: meta.id, title: meta.title, points: points.join(' ') };
  });

  const field = $derived(id ? placeField(id, place) : '');
  const spot = $derived(id ? SPOTS[id] : null);
  const at = $derived(spot ? { x: spot.x + (place?.x ?? 0) * spot.s - SHEET.x, z: spot.z + (place?.z ?? 0) * spot.s - SHEET.z } : null);
  const ordered = $derived([...shapes.filter((s) => s.id !== id), ...shapes.filter((s) => s.id === id)]);
</script>

<svg viewBox="{-EDGE} {-EDGE} {SHEET.w + EDGE} {SHEET.h + EDGE}" role="img" aria-label={id ? `${worldById.get(id)?.meta.title}, Planquadrat ${field}` : 'Alle Welten auf dem Blatt'}>
  <rect class="sheet" width={SHEET.w} height={SHEET.h} />
  {#each { length: COLS }, i}
    {#if i}<line x1={i * SHEET.cell} x2={i * SHEET.cell} y1="0" y2={SHEET.h} />{/if}
    <text x={(i + 0.5) * SHEET.cell} y="-18" class:here={field.startsWith(LETTERS[i]!)}>{LETTERS[i]}</text>
  {/each}
  {#each { length: ROWS }, i}
    {#if i}<line y1={i * SHEET.cell} y2={i * SHEET.cell} x1="0" x2={SHEET.w} />{/if}
    <text x="-38" y={(i + 0.5) * SHEET.cell + 20} class:here={field.endsWith(` ${i + 1}`)}>{i + 1}</text>
  {/each}
  {#if at}<path class="cross" d="M0 {at.z}H{SHEET.w}M{at.x} 0V{SHEET.h}" />{/if}
  {#each ordered as s (s.id)}
    {@const p = atlas.analysis?.worlds[s.id]}
    <!-- the index lists every world as a button, the map is the second way in -->
    <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
    <polygon points={s.points} class:never={p && !p.started} class:on={s.id === id} onpointerenter={() => onhover(s.id)} onclick={() => onpick(s.id)}>
      <title>{s.title}</title>
    </polygon>
  {/each}
  {#if at && place}<circle class="pin" cx={at.x} cy={at.z} r="17" />{/if}
</svg>

<style>
  svg { display: block; width: 100%; height: auto; overflow: visible; }
  .sheet { fill: var(--tinte); stroke: var(--knochen); stroke-width: 1; vector-effect: non-scaling-stroke; }
  line { stroke: rgba(230, 224, 211, .14); vector-effect: non-scaling-stroke; }
  text { font: 600 62px var(--satz); fill: var(--matt); text-anchor: middle; }
  text.here { fill: var(--orange); }
  .cross { stroke: var(--orange); vector-effect: non-scaling-stroke; }
  polygon { fill: var(--matt); cursor: pointer; }
  polygon.never { fill: var(--tinte); stroke: var(--orange); vector-effect: non-scaling-stroke; }
  polygon.on { fill: var(--orange); stroke: var(--knochen); stroke-width: 1.2; vector-effect: non-scaling-stroke; }
  .pin { fill: var(--tinte); stroke: var(--knochen); stroke-width: 2; vector-effect: non-scaling-stroke; }
</style>
