<script lang="ts">
  /** The huge cut off number, rolled in like a counter. */
  import { atlas } from '../state.svelte';
  import { breite } from './stift';

  let { text, width, fonts }: { text: string; width: number; fonts: boolean } = $props();

  // fill the sheet and a little more, but a short number must not grow without end
  const size = $derived.by(() => {
    void fonts;
    if (!width) return 0;
    const em = breite(text, '800 100px Grenze') / 100 - 0.045 * text.length;
    return Math.min((width * 1.065) / em, width * (width < 700 ? 0.62 : 0.545));
  });
  const WHEEL = [...'01234567890123456789'];

  let rolled = $state(atlas.calm);
  $effect(() => {
    if (!size || rolled) return;
    const t = setTimeout(() => (rolled = true), 120);
    return () => clearTimeout(t);
  });
</script>

<div class="zahl" style:font-size="{size}px" aria-hidden="true">
  {#each [...text] as c, i (i)}
    {#if c >= '0' && c <= '9'}
      <span class="rad">
        <span class="mass">{c}</span>
        <span class="band" style:transform="translateY({rolled ? -(10 + Number(c)) * 1.4 : 0}em)" style:transition-duration="{700 + i * 190}ms">
          {#each WHEEL as z, k (k)}<span>{z}</span>{/each}
        </span>
      </span>
    {:else}
      <span class="punkt">{c}</span>
    {/if}
  {/each}
</div>

<style>
  .zahl { display: flex; font-family: var(--satz); font-weight: 800; line-height: 1.4em; height: 1.4em; letter-spacing: -.045em; white-space: nowrap; }
  .rad { position: relative; height: 1.4em; clip-path: inset(0 -.2em); }
  .mass { visibility: hidden; }
  .band { position: absolute; left: 0; right: 0; top: 0; text-align: center; transition-property: transform; transition-timing-function: var(--zug); }
  .band > span { display: block; height: 1.4em; }
  .punkt { display: block; }
</style>
