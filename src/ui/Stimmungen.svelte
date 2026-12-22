<!-- The two lights a world can be seen in. -->
<script lang="ts">
  import { atlas } from './state.svelte';

  const moods = $derived(atlas.meta?.moods ?? []);
</script>

{#if moods.length > 1}
  <div class="wahl" role="group" aria-label="Stimmung, Taste M">
    {#each moods as m, i (m.name)}
      <button aria-pressed={atlas.mood === i} onclick={() => atlas.setMood(i)}>
        <svg width="18" height="18" viewBox="-9 -9 18 18" aria-hidden="true">
          {#if m.dome.stars || m.dome.aurora}
            <path d="M1-7A6.5 6.5 0 1 0 7 3A5.5 5.5 0 0 1 1-7ZM6-7V-3M4-5H8" />
          {:else if m.sun.height < 30}
            <path d="M-8 3H8M-5 3A5 5 0 0 1 5 3M0-5V-8M-5-3L-7-5M5-3L7-5M-6 6H6" />
          {:else}
            <path d="M3.5 0A3.5 3.5 0 1 1-3.5 0A3.5 3.5 0 1 1 3.5 0ZM0-6V-8.5M0 6V8.5M-6 0H-8.5M6 0H8.5M-4.3-4.3L-6-6M4.3 4.3L6 6M-4.3 4.3L-6 6M4.3-4.3L6-6" />
          {/if}
        </svg>{m.name}
      </button>
    {/each}
  </div>
{/if}

<style>
  .wahl { display: flex; gap: 4px; pointer-events: auto; }
  :global(#ui) .wahl button { display: flex; align-items: center; gap: 8px; min-height: 32px; padding: 3px 10px; font: italic 400 18px var(--satz); white-space: nowrap; border-bottom: 2px solid transparent; }
  :global(#ui) .wahl button[aria-pressed='true'] { border-color: var(--orange); }
  svg { fill: none; stroke: currentColor; stroke-width: 1.4; }
</style>
