<!-- Sound on and off: a line that lies flat while it is quiet. -->
<script lang="ts">
  import { atlas } from './state.svelte';
  import { ton } from './ton.svelte';

  let { bare = false }: { bare?: boolean } = $props();
</script>

<button class="hinweis ton" class:bare aria-pressed={ton.on} aria-label={ton.on ? 'Ton ausschalten' : 'Ton einschalten'} onclick={() => ton.toggle()}>
  {#if !bare && !atlas.touch}<kbd>T</kbd>{/if}
  <svg width="26" height="14" viewBox="0 0 26 14" aria-hidden="true">
    <path class:on={ton.on} d={ton.on ? 'M-12 7Q-9-3-6 7T0 7T6 7T12 7T18 7T24 7T30 7T36 7' : 'M0 7H26'} />
  </svg>{#if !bare}Ton{/if}
</button>

<style>
  svg { overflow: hidden; }
  path { fill: none; stroke: currentColor; stroke-width: 1.6; }
  .on { stroke: var(--orange); animation: roll 1.6s linear infinite; }
  @keyframes roll { to { transform: translateX(12px); } }
  @media (prefers-reduced-motion: reduce) { .on { animation: none; } }
  .bare { justify-content: center; min-width: 44px; min-height: 44px; pointer-events: auto; }
</style>
