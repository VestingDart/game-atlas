<!-- The short name of a world on one line, in the lettering of its title. -->
<script lang="ts">
  import { loadTitel, TITEL } from '../lettering/titel';
  import { worldById } from '../worlds';

  let { id, size = 18 }: { id: string; size?: number } = $props();

  const t = $derived(TITEL[id]);
  const main = $derived(t?.lines.reduce((a, b) => (b.size > a.size ? b : a)));
  let families = $state<string[]>([]);

  $effect(() => {
    let live = true;
    void loadTitel(id, './').then((f) => live && (families = f));
    return () => (live = false);
  });
</script>

<span
  style:font-family="{families[(main?.font ?? 1) - 1] ?? 'Grenze'}, Grenze, serif"
  style:font-size="{size * (t?.scale ?? 1)}px"
  style:letter-spacing="{main?.spacing ?? 0}em"
  style:text-transform={main?.upper ? 'uppercase' : 'none'}>{worldById.get(id)?.meta.short}</span
>

<style>
  span { white-space: nowrap; line-height: 1.15; font-weight: 400; }
</style>
