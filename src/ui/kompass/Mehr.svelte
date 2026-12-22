<script lang="ts">
  /** What to do there tonight, and two other harbours. */
  import { worldById } from '../../worlds';
  import type { Suggestion } from '../../steam/analyse';

  let { id, others, onpick }: { id: string; others: Suggestion[]; onpick: (id: string) => void } = $props();

  const tonight = $derived(worldById.get(id)!.meta.tonight ?? []);
</script>

{#if tonight.length}
  <div class="dort aufbild">
    <h3>Dort heute Abend</h3>
    <ul>
      {#each tonight as t (t)}<li>{t}</li>{/each}
    </ul>
  </div>
{/if}
{#if others.length}
  <div class="haefen aufbild">
    <h3>Ausweichhäfen</h3>
    {#each others as o (o.id)}
      {@const m = worldById.get(o.id)!.meta}
      <button onclick={() => onpick(o.id)}>
        <b style:color={m.tint}>{m.short}</b>
        <span>{o.why}</span>
      </button>
    {/each}
  </div>
{/if}

<style>
  h3 { font: italic 500 23px/1 var(--satz); padding-bottom: 9px; border-bottom: 1px solid rgba(230, 224, 211, .35); }
  ul { list-style: none; }
  li { position: relative; font: 500 17px/1.3 var(--daten); padding: 9px 0 9px 24px; border-bottom: 1px solid rgba(230, 224, 211, .18); }
  li::before { content: ''; position: absolute; left: 3px; top: 14px; width: 8px; height: 8px; border: 1.4px solid var(--knochen); transform: rotate(45deg); }
  .haefen { margin-top: 26px; }
  button { display: block; width: 100%; padding: 10px 0; min-height: 48px; border-bottom: 1px solid rgba(230, 224, 211, .18); pointer-events: auto; }
  b { display: block; font: 700 22px/1.1 var(--satz); }
  span { display: block; font: 500 15px/1.3 var(--daten); margin-top: 3px; display: -webkit-box; -webkit-line-clamp: 2; line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
  button:hover b { text-decoration: underline; text-underline-offset: 4px; }
</style>
