<script lang="ts" module>
  import type { TitelZeile } from '../lettering/titel';

  const SERIES = ['Assassin’s Creed', 'Assassin’s Creed IV', 'Horizon', 'Star Wars', 'Star Wars Jedi', 'The Elder Scrolls V', 'Bridge of Spirits', 'Shadows Die Twice'];

  /** On the map a world goes without the name of its series, as long as what is left still says something. */
  export function mapLines(all: TitelZeile[]): TitelZeile[] {
    const own = all.filter((l) => !SERIES.includes(l.text));
    return own.map((l) => l.text).join('').length > 3 ? own : all;
  }
</script>

<script lang="ts">
  import { loadTitel, TITEL } from '../lettering/titel';

  interface Props {
    id: string;
    /** height of the largest line in px */
    size: number;
    /** never wider than this, in px */
    max?: number;
    color?: string;
    align?: 'left' | 'center';
    /** only the main line, for labels and lists */
    compact?: boolean;
  }
  let { id, size, max = 0, color = 'inherit', align, compact = false }: Props = $props();

  const t = $derived(TITEL[id]);
  let families = $state<string[]>([]);
  let box = $state<HTMLElement>();
  let shrink = $state(1);

  const lines = $derived(t ? (compact ? mapLines(t.lines) : t.lines) : []);

  // in small settings no second line shrinks below half of the first
  const rel = (s: number) => (compact ? Math.max(s, 0.56) : s);

  $effect(() => {
    let live = true;
    void loadTitel(id, './').then((f) => live && (families = f));
    return () => (live = false);
  });

  $effect(() => {
    void [families, size, max, lines];
    if (!box || !max) {
      shrink = 1;
      return;
    }
    shrink = 1;
    const w = Math.max(...[...box.children].map((c) => (c as HTMLElement).offsetWidth));
    if (w > max) shrink = max / w;
  });
</script>

{#if t}
  <span class="titel" bind:this={box} style:text-align={align ?? t.align ?? 'left'} style:color style:font-size="{size * t.scale * shrink}px" style:line-height={t.leading} style:opacity={families.length ? 1 : 0}>
    {#each lines as l (l.text)}
      <span style:font-family="{families[(l.font ?? 1) - 1] ?? 'Grenze'}, Grenze, serif" style:font-size="{rel(l.size)}em" style:letter-spacing="{l.spacing ?? 0}em" style:text-transform={l.upper ? 'uppercase' : 'none'} style:transform="translate({l.dx ?? 0}em, {l.dy ?? 0}em)">{l.text}</span>
    {/each}
  </span>
{/if}

<style>
  .titel { display: inline-block; font-weight: 400; white-space: nowrap; }
  .titel > span { display: block; width: max-content; }
  .titel[style*='center'] > span { margin-inline: auto; }
</style>
