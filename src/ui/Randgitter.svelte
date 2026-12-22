<!-- Once the printed frame has left the picture, the search grid carries on along the edges of the window. -->
<script lang="ts">
  import { SHEET } from '../worlds/layout';
  import { atlas } from './state.svelte';

  let { keepOut = 0 }: { /** width in the middle of the top edge left free for the compass */ keepOut?: number } = $props();

  const COLS = SHEET.w / SHEET.cell;
  const ROWS = SHEET.h / SHEET.cell;
  const LETTERS = 'ABCDEFGHIKLMNOPQ';

  let root: SVGSVGElement;
  let path: SVGPathElement;
  const columns: SVGTextElement[] = $state([]);
  const rows: SVGGElement[] = $state([]);
  let pointer = { x: -1, y: -1 };

  function update(): void {
    const w = innerWidth;
    const h = innerHeight;
    const inside = [[0, 0], [w, 0], [0, h], [w, h]].every(([x, y]) => {
      const p = atlas.engine.mapAt(x!, y!);
      return p && p.x > SHEET.x && p.x < SHEET.x + SHEET.w && p.z > SHEET.z && p.z < SHEET.z + SHEET.h;
    });
    root.style.opacity = inside ? '1' : '0';
    if (!inside) return;
    const g = atlas.engine.gridOnEdge(SHEET, 0);
    let d = '';
    const tick = (at: number, len: number, side: boolean) => {
      const v = Math.round(at) + 0.5;
      d += side ? `M0 ${v}h${len}M${w} ${v}h${-len}` : `M${v} 0v${len}`;
    };
    for (const [lines, side, max] of [[g.columns, false, w], [g.rows, true, h]] as const)
      for (let i = 0; i < lines.length - 1; i++)
        for (let k = 0; k < 10; k++) {
          const at = lines[i]! + ((lines[i + 1]! - lines[i]!) * k) / 10;
          if (at >= 0 && at <= max) tick(at, k === 0 ? 14 : k === 5 ? 8 : 4, side);
        }
    path.setAttribute('d', d);
    const here = pointer.x < 0 ? null : atlas.engine.mapAt(pointer.x, pointer.y);
    const col = here ? Math.floor((here.x - SHEET.x) / SHEET.cell) : -1;
    const row = here ? Math.floor((here.z - SHEET.z) / SHEET.cell) : -1;
    for (let i = 0; i < COLS; i++) {
      const el = columns[i]!;
      const x = (g.columns[i]! + g.columns[i + 1]!) / 2;
      el.setAttribute('transform', `translate(${x.toFixed(1)} 30)`);
      el.style.display = x < 10 || x > w - 10 || Math.abs(x - w / 2) < keepOut / 2 ? 'none' : '';
      el.classList.toggle('here', i === col);
    }
    for (let i = 0; i < ROWS; i++) {
      const el = rows[i]!;
      const y = (g.rows[i]! + g.rows[i + 1]!) / 2;
      el.setAttribute('transform', `translate(0 ${y.toFixed(1)})`);
      el.style.display = y < 30 || y > h - 20 ? 'none' : '';
      el.classList.toggle('here', i === row);
    }
  }

  $effect(() => {
    void keepOut;
    const off = atlas.engine.onFrame(update);
    update();
    return off;
  });
</script>

<svelte:window onpointermove={(e) => (pointer = { x: e.clientX, y: e.clientY })} />

<svg bind:this={root} width="100%" height="100%" aria-hidden="true">
  <path bind:this={path} />
  {#each { length: COLS }, i}<text bind:this={columns[i]}>{LETTERS[i]}</text>{/each}
  {#each { length: ROWS }, i}
    <g bind:this={rows[i]}>
      <text x="22" y="5">{i + 1}</text>
      <text x="100%" dx="-22" y="5">{i + 1}</text>
    </g>
  {/each}
</svg>

<style>
  svg { position: absolute; inset: 0; overflow: hidden; pointer-events: none; transition: opacity .3s var(--zug); }
  path { stroke: rgba(230, 224, 211, .5); stroke-width: 1; fill: none; }
  text { font: 600 14px var(--satz); fill: var(--knochen); text-anchor: middle; paint-order: stroke; stroke: var(--tinte); stroke-width: 3px; }
  :global(svg .here), :global(svg .here text) { fill: var(--orange); font-size: 19px; }
</style>
