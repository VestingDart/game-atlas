<script lang="ts">
  import type { PlaceKind } from '../engine/world';
  import { SIGN } from './signaturen';

  let { kind, size = 22 }: { kind?: PlaceKind; size?: number } = $props();
  const s = $derived(SIGN[kind ?? 'ort']);
</script>

<svg width={size} height={size} viewBox="-11.5 -12 23 23" aria-hidden="true">
  {#if s.f}<path class="f" d={s.f} />{/if}
  {#if s.l}<path class="l" d={s.l} />{/if}
</svg>

<style>
  svg { flex: none; display: block; overflow: visible; stroke: var(--sign-line, var(--knochen)); stroke-width: 1.4; stroke-linejoin: round; stroke-linecap: round; }
  .f { fill: var(--sign-fill, var(--tinte)); }
  .l { fill: none; }
</style>
