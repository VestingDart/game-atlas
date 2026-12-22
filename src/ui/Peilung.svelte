<!-- Takes a bearing on the island under the pointer: four orange corners, and a cross that says what a click does. -->
<script lang="ts">
  import { atlas } from './state.svelte';

  let { cross = true }: { cross?: boolean } = $props();

  let corners = $state<SVGPathElement>();
  let zeiger = $state<SVGGElement>();
  let mouse = $state.raw<{ x: number; y: number } | null>(null);
  let onWater = $state(false);

  function update(): void {
    const id = atlas.hovered;
    const f = id ? atlas.engine.frameOf(id) : null;
    if (!f) return;
    const pad = 10;
    const x0 = f.x0 - pad;
    const x1 = f.x1 + pad;
    const y0 = f.y0 - pad;
    const y1 = f.y1 + pad;
    const a = Math.min(28, (x1 - x0) / 4);
    corners?.setAttribute('d', `M${x0} ${y0 + a}V${y0}h${a}M${x1 - a} ${y0}H${x1}v${a}M${x1} ${y1 - a}V${y1}h${-a}M${x0 + a} ${y1}H${x0}v${-a}`);
    const at = mouse && onWater ? mouse : { x: (f.x0 + f.x1) / 2, y: (f.y0 + f.y1) / 2 };
    zeiger?.setAttribute('transform', `translate(${at.x} ${at.y})`);
  }

  function move(e: PointerEvent): void {
    onWater = e.target instanceof HTMLCanvasElement && e.pointerType === 'mouse' && !e.buttons;
    mouse = { x: e.clientX, y: e.clientY };
    update();
  }

  $effect(() => {
    void [atlas.hovered, corners];
    const off = atlas.engine.onFrame(update);
    update();
    return off;
  });

  // the cross replaces the pointer of the system
  $effect(() => {
    const canvas = atlas.engine.canvas;
    if (atlas.hovered && cross && onWater) canvas.style.cursor = 'none';
    return () => {
      canvas.style.cursor = atlas.engine.hovered ? 'pointer' : '';
    };
  });
</script>

<svelte:window onpointermove={move} />

{#if atlas.hovered}
  <svg width="100%" height="100%" aria-hidden="true">
    {#key atlas.hovered}<g class="snap"><path class="corners" bind:this={corners} /></g>{/key}
    {#if cross}
      <g bind:this={zeiger} class:off={mouse && !onWater}>
        <path class="under" d="M-24 0H-8M8 0H24M0-24V-8M0 8V24" />
        <path class="over" d="M-24 0H-8M8 0H24M0-24V-8M0 8V24" />
        <path class="core" d="M0-4L4 0L0 4L-4 0Z" />
        <rect x="30" y="-15" width="94" height="30" />
        <text x="77" y="6">Hinfliegen</text>
      </g>
    {/if}
  </svg>
{/if}

<style>
  svg { position: absolute; inset: 0; overflow: hidden; pointer-events: none; }
  .corners { fill: none; stroke: var(--orange); stroke-width: 3; }
  .snap { transform-origin: 50% 50%; animation: in .2s var(--zug) both; }
  @keyframes in { from { opacity: 0; } }
  .under { stroke: var(--tinte); stroke-width: 5; }
  .over { stroke: var(--knochen); stroke-width: 2; }
  .core, rect { fill: var(--orange); }
  text { font: 700 18px var(--daten); fill: var(--tinte); text-anchor: middle; }
  .off { display: none; }
</style>
