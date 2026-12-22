<!-- The band at the top: where the camera looks, and what lies in that direction. -->
<script lang="ts" module>
  export interface Mark {
    key: string;
    /** degrees from north */
    bearing: number;
    name: string;
    /** world whose lettering and colour the mark takes */
    world?: string;
    tint?: string;
    sub?: string;
    pick: () => void;
  }
</script>

<script lang="ts">
  import Schriftzug from './Schriftzug.svelte';
  import { atlas } from './state.svelte';

  interface Props {
    /** read again with every frame */
    marks: () => Mark[];
    width: number;
    /** degrees visible across the band */
    span?: number;
    small?: boolean;
  }
  let { marks, width, span = 150, small = false }: Props = $props();

  const NAMES: Record<number, string> = { 0: 'N', 45: 'NO', 90: 'O', 135: 'SO', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' };
  const px = $derived(width / span);
  const ticks = Array.from({ length: 145 }, (_, i) => i * 5 - 180);

  let strip = $state<SVGGElement>();
  let list = $state.raw<Mark[]>([]);
  const nodes = new Map<string, HTMLElement>();
  const widths = new Map<string, number>();
  let seen = '';

  const sizes = new ResizeObserver((all) => {
    for (const r of all) widths.set((r.target as HTMLElement).dataset.key!, (r.target as HTMLElement).offsetWidth);
  });

  function mark(node: HTMLElement, key: string) {
    node.dataset.key = key;
    nodes.set(key, node);
    sizes.observe(node);
    return {
      destroy() {
        sizes.unobserve(node);
        nodes.delete(key);
      },
    };
  }

  function update(): void {
    const next = marks();
    const sign = next.map((m) => m.key).join();
    if (sign !== seen) {
      seen = sign;
      list = next;
    }
    const heading = atlas.engine.heading;
    strip?.setAttribute('transform', `translate(${width / 2 - (heading + 180) * px} 0)`);
    const taken: [number, number][] = [];
    for (const m of next) {
      const node = nodes.get(m.key);
      if (!node) continue;
      const x = width / 2 + ((((m.bearing - heading + 540) % 360) - 180) * px);
      const half = (widths.get(m.key) ?? 120) / 2 + 9;
      const fade = Math.max(0, Math.min(1, Math.min(x, width - x) / 70));
      const free = fade > 0 && taken.length < 5 && !taken.some(([a, b]) => x + half > a && x - half < b);
      if (free) taken.push([x - half, x + half]);
      node.style.transform = `translateX(${x.toFixed(1)}px) translateX(-50%)`;
      node.style.opacity = free ? String(fade) : '0';
      node.style.visibility = free ? 'visible' : 'hidden';
    }
  }

  $effect(() => {
    void [width, list];
    const off = atlas.engine.onFrame(update);
    update();
    return off;
  });
  $effect(() => () => sizes.disconnect());
</script>

<div class="band aufbild" class:small style:width="{width}px">
  <svg {width} height="60" viewBox="0 -14 {width} 60" aria-hidden="true">
    <g bind:this={strip}>
      {#each ticks as b (b)}
        {@const n = ((b % 360) + 360) % 360}
        {@const x = (b + 180) * px}
        {#if n % 45 === 0}
          <text {x} y={n % 90 === 0 ? 33 : 32} class:main={n % 90 === 0}>{NAMES[n]}</text>
        {:else}
          <line x1={x} x2={x} y1={40 - (n % 15 === 0 ? 9 : 5)} y2="40" />
        {/if}
      {/each}
    </g>
    <line class="rule" x1="0" x2={width} y1="40.5" y2="40.5" />
    <path class="pointer" d="M{width / 2 - 9} -8H{width / 2 + 9}L{width / 2} 6Z" />
    <line class="needle" x1={width / 2} x2={width / 2} y1="41" y2="46" />
  </svg>
  <div class="marks">
    {#each list as m (m.key)}
      <button use:mark={m.key} onclick={m.pick} style:--tint={m.tint ?? 'var(--knochen)'}>
        <i></i>
        {#if m.world}<Schriftzug id={m.world} size={small ? 14.5 : 17} />{:else}<span class="ort">{m.name}</span>{/if}
        {#if m.sub && !small}<small>{m.sub}</small>{/if}
      </button>
    {/each}
  </div>
</div>

<style>
  .band { position: relative; height: 98px; pointer-events: none; }
  svg { display: block; overflow: hidden; mask-image: linear-gradient(90deg, transparent, #000 14%, #000 86%, transparent); }
  line { stroke: rgba(230, 224, 211, .75); stroke-width: 1; }
  .rule { stroke: rgba(230, 224, 211, .8); }
  text { font: 600 19px var(--satz); fill: var(--knochen); text-anchor: middle; paint-order: stroke; stroke: rgba(7, 9, 11, .8); stroke-width: 3px; stroke-linejoin: round; }
  text.main { font-size: 34px; }
  .small text.main { font-size: 28px; }
  .pointer { fill: var(--orange); }
  .needle { stroke: var(--orange); stroke-width: 2; }
  .marks { position: absolute; inset: 49px 0 auto; height: 50px; }
  :global(#ui) .marks button { position: absolute; left: 0; top: 0; display: flex; flex-direction: column; align-items: center; gap: 0; padding: 9px 4px 2px; color: var(--tint); pointer-events: auto; text-align: center; }
  .marks button::before { content: ''; position: absolute; left: 50%; top: -3px; width: 1px; height: 11px; background: rgba(230, 224, 211, .55); }
  i { position: absolute; left: calc(50% - 4px); top: -13px; width: 8px; height: 8px; background: var(--tint); border: 1px solid var(--tinte); transform: rotate(45deg); }
  .ort { font: 600 17px var(--daten); }
  small { font-size: 14px; line-height: 1; color: var(--knochen); opacity: .85; }
  .marks button:hover::after { content: ''; position: absolute; left: 4px; right: 4px; bottom: 0; height: 2px; background: var(--orange); }
</style>
