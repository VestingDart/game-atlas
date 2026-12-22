<!-- Sound on and off: what comes out of the loudspeaker lies flat while it is quiet. -->
<script lang="ts">
  import { atlas } from './state.svelte';
  import { ton } from './ton.svelte';

  let { bare = false }: { bare?: boolean } = $props();
</script>

<button class="hinweis" class:bare aria-pressed={ton.on} aria-label={ton.on ? 'Ton ausschalten' : 'Ton einschalten'} onclick={() => ton.toggle()}>
  {#if !bare && !atlas.touch}<kbd>T</kbd>{/if}
  <svg width="30" height="16" viewBox="0 0 30 16" aria-hidden="true">
    <path d="M1 5.5H4.5L9 2V14L4.5 10.5H1Z" />
    <svg x="12" width="18" height="16"><path class:on={ton.on} d={ton.on ? 'M-12 8Q-9-2-6 8T0 8T6 8T12 8T18 8T24 8T30 8' : 'M0 8H14'} /></svg>
  </svg>{#if !bare}Ton{/if}
</button>

<style>
  svg svg { overflow: hidden; }
  path { fill: none; stroke: currentColor; stroke-width: 1.5; }
  .on { stroke: var(--orange); animation: roll 1.6s linear infinite; }
  @keyframes roll { to { transform: translateX(12px); } }
  @media (prefers-reduced-motion: reduce) { .on { animation: none; } }
  .bare { justify-content: center; min-width: 48px; min-height: 44px; pointer-events: auto; }
</style>
