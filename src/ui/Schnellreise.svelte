<!-- The legend of the map: every place with its sign, one click and you are there. -->
<script lang="ts">
  import Signatur from './Signatur.svelte';
  import { atlas } from './state.svelte';

  let { hot, onhot, onpick }: { hot: number | null; onhot?: (i: number | null) => void; onpick?: () => void } = $props();

  let list = $state<HTMLElement>();
  $effect(() => {
    if (atlas.place !== null) list?.children[atlas.place]?.scrollIntoView({ block: 'nearest' });
  });

  function pick(i: number): void {
    atlas.goPlace(i);
    onpick?.();
  }
</script>

<ul bind:this={list}>
  {#each atlas.meta?.places ?? [] as p, i (p.name + i)}
    <li>
      <button
        class:on={atlas.place === i}
        class:hot={hot === i}
        aria-current={atlas.place === i ? 'location' : undefined}
        onclick={() => pick(i)}
        onpointerenter={() => onhot?.(i)}
        onpointerleave={() => onhot?.(null)}
        onfocus={() => onhot?.(i)}
        onblur={() => onhot?.(null)}
      >
        <Signatur kind={p.kind} size={21} /><span>{p.name}</span>
      </button>
    </li>
  {/each}
</ul>

<style>
  ul { overflow-y: auto; scrollbar-width: thin; scrollbar-color: rgba(230, 224, 211, .35) transparent; min-height: 0; }
  :global(#ui) li button { display: flex; align-items: center; gap: 10px; width: 100%; min-height: var(--row, 29px); padding: 0 6px; font-size: 18px; font-weight: 500; line-height: 1.05; pointer-events: auto; }
  span { min-width: 0; }
  :global(#ui) li button:focus-visible { outline-offset: -2px; }
  :global(#ui) li button.hot, :global(#ui) li button.on { background: var(--orange); color: var(--tinte); text-shadow: none; --sign-line: var(--tinte); --sign-fill: var(--orange); }
  :global(#ui) li button:hover { background: var(--orange); color: var(--tinte); text-shadow: none; --sign-line: var(--tinte); --sign-fill: var(--orange); }
</style>
