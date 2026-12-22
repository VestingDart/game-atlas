<!-- One stroke per achievement, every fifth taller; the earned ones in orange. -->
<script lang="ts">
  let { done, total, width = 340, height = 20 }: { done: number; total: number; width?: number; height?: number } = $props();

  // very long lists are summed up, so that the strokes stay strokes
  const n = $derived(Math.min(total, Math.floor(width / 3.4)));
  const lit = $derived(done === total ? n : Math.floor((done / total) * n));
  const step = $derived(width / Math.max(n, 40));
</script>

<svg width="100%" {height} viewBox="0 0 {width} {height}" preserveAspectRatio="none" aria-hidden="true">
  {#each { length: n }, i}
    <rect x={i * step} y={i % 5 === 4 ? 0 : height * 0.3} width={Math.min(2.4, step * 0.55)} height={i % 5 === 4 ? height : height * 0.7} class:lit={i < lit} />
  {/each}
</svg>

<style>
  svg { display: block; }
  rect { fill: rgba(230, 224, 211, .4); }
  rect.lit { fill: var(--orange); }
</style>
