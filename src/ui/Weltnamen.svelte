<!--
  The names on the water. 41 of them: each frame they are dealt out in order of importance, and whatever would cover
  an island, another name or the controls gives way, first its hours, then the whole name.
  Elements marked with data-sperr are kept free.
-->
<script lang="ts">
  import type { IslandFrame } from '../engine/atlas';
  import { TITEL } from '../lettering/titel';
  import { stunden } from '../steam/format';
  import { WORLDS } from '../worlds';
  import { atlas } from './state.svelte';
  import { long, playOf } from './text';
  import Titel, { mapLines } from './Titel.svelte';
  import { ui } from './ui.svelte';

  const BASE = 28;

  interface Label {
    id: string;
    el?: HTMLElement;
    name?: HTMLElement;
    depth?: HTMLElement;
    w: number;
    h: number;
    depthW: number;
    /** smallest size at which a second line of a title is still 11.5 px */
    floor: number;
    shown: boolean;
    frame: IslandFrame;
  }
  type Box = [number, number, number, number];

  const labels: Label[] = WORLDS.map(({ meta }) => {
    const t = TITEL[meta.id];
    const two = !!t && mapLines(t.lines).length > 1;
    return {
      id: meta.id,
      w: 160,
      h: 34,
      depthW: 90,
      floor: (two ? 11.5 / 0.56 : 15) / (t?.scale ?? 1),
      shown: false,
      frame: { x0: 0, y0: 0, x1: 0, y1: 0, name: { x: 0, y: 0, ok: false }, scale: 1 },
    };
  });
  let focused: string | null = null;
  // the name under the pointer must not vanish from under it
  let over: string | null = null;

  const sizes = new ResizeObserver(() => {
    for (const l of labels) {
      l.w = l.name?.offsetWidth || l.w;
      l.h = l.name?.offsetHeight || l.h;
      l.depthW = l.depth?.offsetWidth ?? 0;
    }
    place();
  });
  function keep(node: HTMLElement, [l, part]: [Label, 'el' | 'name' | 'depth']) {
    l[part] = node;
    if (part !== 'el') sizes.observe(node);
    return {
      destroy() {
        sizes.unobserve(node);
        l[part] = undefined;
      },
    };
  }

  const hits = (a: Box, list: Box[]): boolean => list.some((b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1]);

  function place(): void {
    if (!atlas.engine) return;
    const W = innerWidth;
    const H = innerHeight;
    const taken: Box[] = [...document.querySelectorAll('#ui [data-sperr]')].map((e) => {
      const r = e.getBoundingClientRect();
      return [r.left, r.top, r.right, r.bottom];
    });
    const islands: (Box & { id?: string })[] = [];
    const queue: { l: Label; rank: number; near: number }[] = [];
    for (const l of labels) {
      if (!l.el) continue;
      const f = atlas.engine.frameOf(l.id, l.frame);
      const on = !!f && f.name.x > -40 && f.name.x < W + 40 && f.name.y > 0 && f.name.y < H + 20;
      if (f && f.x1 > 0 && f.x0 < W && f.y1 > 0 && f.y0 < H) {
        const mx = (f.x1 - f.x0) * 0.08;
        const my = (f.y1 - f.y0) * 0.1;
        islands.push(Object.assign([f.x0 + mx, f.y0 + my, f.x1 - mx, f.y1 - my] as Box, { id: l.id }));
      }
      if (!on && l.id !== focused) {
        hide(l);
        continue;
      }
      const p = playOf(l.id);
      const near = f ? Math.hypot(f.name.x - W / 2, (f.y0 + f.y1) / 2 - H / 2) : 1e9;
      const worth = p ? (p.started ? 1000 + Math.min(900, p.minutes / 60) : p.owned ? 100 : 0) : 500;
      queue.push({ l, near, rank: worth + (l.shown ? 250 : 0) - near / 20 });
    }
    let closest: Label | null = null;
    let best = 1e9;
    for (const q of queue) if (q.near < best) [best, closest] = [q.near, q.l];
    const first = (l: Label) => (l.id === focused ? 2 : l === closest ? 1 : 0);
    queue.sort((a, b) => first(b.l) - first(a.l) || b.rank - a.rank);

    for (const { l } of queue) {
      const f = l.frame;
      const size = Math.min(34, Math.max(l.floor, (f.x1 - f.x0) * 0.17));
      const x = f.name.x;
      const y = f.name.y + 2;
      const hovered = atlas.hovered === l.id && over !== l.id && !ui.compact;
      const small = Math.max(l.floor, size * 0.72);
      // [size of the title, with hours]
      const tries: [number, boolean][] = [[size, true], [size, false], [small, true], [small, false]];
      const fit = tries.find(([s, depth]) => {
        const k = s / BASE;
        const wide = Math.max(l.w * k, depth ? l.depthW : 0);
        const tall = l.h * k + (depth && l.depthW ? 19 : 0);
        const box: Box = [x - wide / 2 - 6, y, x + wide / 2 + 6, y + tall];
        if (box[0] < 4 || box[2] > W - 4 || box[3] > H - 4 || hits(box, taken) || hits(box, islands.filter((i) => i.id !== l.id))) return false;
        taken.push(box);
        return true;
      });
      const forced = !fit && (l.id === focused || (l === closest && !hits([x - 2, y, x + 2, y + 10], taken)));
      if ((!fit && !forced) || hovered) {
        hide(l);
        continue;
      }
      const [s, depth] = fit ?? [small, false];
      const k = s / BASE;
      l.shown = true;
      l.el!.classList.remove('gone');
      l.el!.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      l.name!.style.transform = `translateX(-50%) scale(${k.toFixed(3)})`;
      if (l.depth) {
        l.depth.style.transform = `translate(-50%, ${(l.h * k + 1).toFixed(1)}px)`;
        l.depth.style.opacity = depth ? '1' : '0';
      }
    }
  }

  function hide(l: Label): void {
    l.shown = false;
    l.el!.classList.add('gone');
  }

  function focus(id: string): void {
    focused = id;
    const f = atlas.engine.frameOf(id);
    // a name reached by keyboard must be in the picture
    if (!f || f.name.x < 60 || f.name.x > innerWidth - 60 || f.name.y < 60 || f.name.y > innerHeight - 90) atlas.point(id);
    else atlas.point(id, false);
    place();
  }

  function enter(id: string): void {
    if (atlas.touch) return;
    over = id;
    atlas.point(id, false);
  }

  function leave(): void {
    if (atlas.touch) return;
    over = null;
    atlas.hovered = atlas.engine.hovered?.id ?? null;
  }

  $effect(() => {
    void [atlas.hovered, atlas.analysis, ui.compact];
    const off = atlas.engine.onFrame(place);
    // hours may have just appeared: wait for them to be in the document
    queueMicrotask(place);
    return off;
  });
  $effect(() => () => sizes.disconnect());
</script>

<div class="namen" class:dim={atlas.hovered}>
  {#each labels as l (l.id)}
    {@const p = atlas.analysis?.worlds[l.id]}
    <button
      class="welt gone"
      class:never={p && !p.started}
      use:keep={[l, 'el']}
      aria-label="{WORLDS.find((w) => w.meta.id === l.id)!.meta.title}{p ? `, ${p.minutes ? long(p.minutes) : p.started ? 'gestartet' : 'nie gestartet'}` : ''}"
      onclick={(e) => (atlas.touch && atlas.hovered !== l.id && e.detail ? atlas.point(l.id, false) : atlas.open(l.id))}
      onpointerenter={() => enter(l.id)}
      onpointerleave={leave}
      onfocus={(e) => e.currentTarget.matches(':focus-visible') && focus(l.id)}
      onblur={() => (focused = null)}
    >
      <span class="zug aufbild" use:keep={[l, 'name']}><Titel id={l.id} size={BASE} align="center" compact /></span>
      {#if p}
        <i class="tiefe aufbild" use:keep={[l, 'depth']}>{p.minutes ? (ui.narrow ? stunden(p.minutes) : long(p.minutes)) : p.started ? 'gestartet' : 'nie gestartet'}</i>
      {/if}
    </button>
  {/each}
</div>

<style>
  .namen { position: fixed; inset: 0; overflow: clip; pointer-events: none; }
  .welt { position: absolute; left: 0; top: 0; width: 0; height: 0; transition: opacity .25s var(--zug); }
  .welt > * { position: absolute; left: 0; top: 0; pointer-events: auto; }
  .zug { transform-origin: 50% 0; color: var(--knochen); white-space: nowrap; line-height: 1; padding: 2px 4px; }
  .tiefe { font: italic 400 16px/18px var(--satz); white-space: nowrap; color: var(--knochen); }
  .never .zug { opacity: .62; }
  .never .tiefe { color: var(--matt); }
  .dim .welt { opacity: .45; }
  .welt.gone, .dim .welt.gone { opacity: 0; }
  .welt.gone > * { pointer-events: none; }
  :global(#ui) .welt:focus-visible { outline: 0; }
  .welt:focus-visible .zug { outline: 2px solid var(--orange); outline-offset: 4px; }
  .welt:hover .zug { text-decoration: underline 1px var(--orange); text-underline-offset: 7px; }
</style>
