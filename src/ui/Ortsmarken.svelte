<!-- The signs of the places, standing where they are in the picture. -->
<script lang="ts">
  import { Vector3 } from 'three';
  import Signatur from './Signatur.svelte';
  import { atlas } from './state.svelte';
  import { ui } from './ui.svelte';

  interface Props {
    /** place under the pointer, here or in the list */
    hot: number | null;
    onhot: (i: number | null) => void;
    /** false: only the flag of the hot place shows */
    all: boolean;
  }
  let { hot, onhot, all }: Props = $props();

  const places = $derived(atlas.meta?.places ?? []);
  const nodes: HTMLElement[] = $state([]);
  let flag = $state<SVGGElement>();
  let text = $state<SVGTextElement>();
  const v = new Vector3();
  const at = { x: 0, y: 0, ok: false };
  let covered: DOMRect[] = [];
  let count = 0;

  function update(): void {
    const world = atlas.world ? atlas.engine.worlds.get(atlas.world) : null;
    if (!world) return;
    if (count++ % 20 === 0) covered = [...document.querySelectorAll('#ui [data-sperr]')].map((e) => e.getBoundingClientRect());
    places.forEach((p, i) => {
      const node = nodes[i];
      if (!node) return;
      atlas.engine.toScreen(world.locate(p, v), at);
      const free = at.ok && !covered.some((r) => at.x > r.left - 14 && at.x < r.right + 14 && at.y > r.top - 14 && at.y < r.bottom + 14);
      const shown = i === hot ? at.ok : all && free;
      node.style.transform = `translate3d(${at.x.toFixed(1)}px, ${at.y.toFixed(1)}px, 0)`;
      node.style.opacity = shown ? '1' : '0';
      node.style.visibility = shown ? 'visible' : 'hidden';
      if (i === hot && flag && text) {
        // near the right edge the flag turns round
        const left = at.x > innerWidth - 230;
        flag.setAttribute('transform', `translate(${at.x} ${at.y})`);
        flag.style.opacity = at.ok ? '1' : '0';
        flag.querySelector('path')!.setAttribute('d', `M0 -18V-48H${left ? -24 : 24}`);
        text.setAttribute('x', String(left ? -30 : 30));
        text.setAttribute('text-anchor', left ? 'end' : 'start');
      }
    });
  }

  $effect(() => {
    void [places, hot, all, flag, ui.wissen, ui.blatt];
    count = 0;
    const off = atlas.engine.onFrame(update);
    queueMicrotask(update);
    return off;
  });
</script>

<div class="marken">
  {#each places as p, i (p.name + i)}
    <button
      bind:this={nodes[i]}
      class:hot={i === hot}
      tabindex="-1"
      aria-label="Zu {p.name} fliegen"
      onclick={() => atlas.goPlace(i)}
      onpointerenter={() => onhot(i)}
      onpointerleave={() => onhot(null)}
    >
      <span><Signatur kind={p.kind} size={i === hot ? 32 : 23} /></span>
    </button>
  {/each}
  {#if hot !== null && places[hot]}
    <svg width="100%" height="100%" aria-hidden="true">
      <g bind:this={flag}>
        <path />
        <text bind:this={text} y="-42">{places[hot].name}</text>
      </g>
    </svg>
  {/if}
</div>

<style>
  .marken { position: fixed; inset: 0; overflow: clip; pointer-events: none; }
  button { position: absolute; left: -16px; top: -16px; width: 32px; height: 32px; pointer-events: auto; visibility: hidden; }
  span { display: grid; place-items: center; width: 100%; height: 100%; filter: drop-shadow(0 1px 2px rgba(7, 9, 11, .9)); }
  .hot { z-index: 1; --sign-fill: var(--orange); --sign-line: var(--tinte); }
  svg { position: absolute; inset: 0; overflow: hidden; }
  path { fill: none; stroke: var(--orange); stroke-width: 2; }
  text { font: 600 19px var(--satz); fill: var(--knochen); paint-order: stroke; stroke: var(--tinte); stroke-width: 4px; stroke-linejoin: round; }
</style>
