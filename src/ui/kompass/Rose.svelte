<script lang="ts">
  /**
   * The wind rose: east and west are brutal and calm, north and south story and freedom. Every world lies where its
   * character puts it, the needle is dragged towards what one is in the mood for.
   */
  import { atlas } from '../state.svelte';
  import { worldById } from '../../worlds';
  import { zufall, type Punkt } from '../tafel/stift';

  export interface Kurs {
    tension: number;
    story: number;
  }

  interface Props {
    kurs: Kurs;
    ids: string[];
    chosen: string;
    others: string[];
    onturn: (kurs: Kurs) => void;
    onpick: (id: string) => void;
    onfly: () => void;
  }
  let { kurs, ids, chosen, others, onturn, onpick, onfly }: Props = $props();

  const R = 200;

  // where the worlds lie; twins are nudged apart, always the same way
  const marks = $derived.by(() => {
    const placed: { id: string; x: number; y: number }[] = [];
    for (const id of ids) {
      const c = worldById.get(id)!.meta.compass;
      const dice = zufall(id);
      let x = c.tension * R;
      let y = -c.story * R;
      for (let i = 0; i < 40 && placed.some((p) => Math.hypot(p.x - x, p.y - y) < 15); i++) {
        x = c.tension * R + (dice() - 0.5) * (14 + i);
        y = -c.story * R + (dice() - 0.5) * (14 + i);
      }
      placed.push({ id, x, y });
    }
    return placed.map((m) => {
      const p = atlas.analysis?.worlds[m.id];
      return { ...m, meta: worldById.get(m.id)!.meta, open: !!p && !p.started };
    });
  });

  // ------------------------------------------------------------- the engraving, drawn once

  const P = (a: number, r: number): Punkt => [Math.sin(a) * r, -Math.cos(a) * r];
  const L = (p: Punkt[]) => p.map((q, i) => `${i ? 'L' : 'M'}${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join('');

  function ring(r: number, seed: string): string {
    const dice = zufall(seed);
    const ph = dice() * 6;
    return `${L(Array.from({ length: 91 }, (_, i) => P((i / 90) * Math.PI * 2, r + Math.sin(i / 5 + ph) * 0.7 + (dice() - 0.5) * 0.9)))}Z`;
  }
  const RINGS = [ring(262, 'aussen'), ring(248, 'mitte'), ring(218, 'innen')];
  const TICKS = Array.from({ length: 72 }, (_, i) => L([P((i * Math.PI) / 36, i % 9 === 0 ? 232 : i % 3 === 0 ? 241 : 244), P((i * Math.PI) / 36, 248)])).join('');
  // a chequered band like the scale of a sea chart
  const BAND = Array.from({ length: 36 }, (_, i) => {
    const a = (i * Math.PI) / 18;
    const b = a + Math.PI / 36;
    const m = (a + b) / 2;
    return `${L([P(a, 248), P(m, 248.4), P(b, 248), P(b, 262), P(m, 262.4), P(a, 262)])}Z`;
  }).join('');

  /** one point of the star: a dark and a light half */
  function zacke(a: number, long: number, wide: number) {
    const tip = P(a, long);
    return { hell: `${L([[0, 0], P(a - Math.PI / 4, wide), tip])}Z`, dunkel: `${L([[0, 0], tip, P(a + Math.PI / 4, wide)])}Z` };
  }
  const STAR = [
    ...Array.from({ length: 8 }, (_, i) => ({ ...zacke(((i + 0.5) * Math.PI) / 4, 118, 20), klein: true })),
    ...Array.from({ length: 4 }, (_, i) => ({ ...zacke(Math.PI / 4 + (i * Math.PI) / 2, 160, 30), klein: false })),
    ...Array.from({ length: 4 }, (_, i) => ({ ...zacke((i * Math.PI) / 2, 214, 38), klein: false })),
  ];
  const COURSES = Array.from({ length: 16 }, (_, i) => L([P((i * Math.PI) / 8, 30), P((i * Math.PI) / 8, 218)])).join('');

  // ------------------------------------------------------------- the needle has weight

  let needle = $state<SVGGElement>();
  let arm = $state<SVGGElement>();
  let grip = $state<SVGGElement>();
  let angle = 0;
  let len = 0;
  let turning = 0;
  let stretching = 0;
  let started = false;

  const goal = $derived({ a: Math.atan2(kurs.tension, kurs.story), l: Math.min(1, Math.hypot(kurs.tension, kurs.story)) });

  function draw(sway: number) {
    const deg = ((angle + sway) * 180) / Math.PI;
    const tip = Math.max(46, len * R);
    needle?.setAttribute('transform', `rotate(${deg.toFixed(2)})`);
    arm?.setAttribute('transform', `scale(1 ${(tip / R).toFixed(4)})`);
    grip?.setAttribute('transform', `translate(0 ${(-tip).toFixed(2)})`);
  }

  $effect(() => {
    if (!needle) return;
    if (!started) {
      // it swings in from where it was left lying
      started = true;
      angle = atlas.calm ? goal.a : goal.a - 2.2;
      len = atlas.calm ? goal.l : 0.2;
    }
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (atlas.calm) {
        angle = goal.a;
        len = goal.l;
        return draw(0);
      }
      // critically damped: it follows with mass and never bounces
      const k = dragging ? 190 : 46;
      const diff = Math.atan2(Math.sin(goal.a - angle), Math.cos(goal.a - angle));
      turning += (k * diff - 2 * Math.sqrt(k) * turning) * dt;
      stretching += (k * (goal.l - len) - 2 * Math.sqrt(k) * stretching) * dt;
      angle += turning * dt;
      len += stretching * dt;
      draw(dragging ? 0 : Math.sin(now / 1900) * 0.012 + Math.sin(now / 770) * 0.004);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  });

  // ------------------------------------------------------------- hands

  let rose = $state<HTMLElement>();
  let dial = $state<SVGSVGElement>();
  let dragging = $state(false);
  let hover = $state<string | null>(null);
  let down: Punkt = [0, 0];
  let moved = false;

  function local(e: PointerEvent): Punkt {
    const m = dial!.getScreenCTM()!.inverse();
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m);
    return [p.x, p.y];
  }
  const markAt = ([x, y]: Punkt) => marks.find((m) => Math.hypot(m.x - x, m.y - y) < (atlas.touch ? 18 : 11))?.id ?? null;

  function turn([x, y]: Punkt) {
    const l = Math.hypot(x, y);
    const f = l > R ? R / l : 1;
    onturn({ tension: (x * f) / R, story: (-y * f) / R });
  }

  function press(e: PointerEvent) {
    if (e.button !== 0) return;
    // no text selection while dragging, but the keys should work afterwards
    e.preventDefault();
    rose?.focus({ preventScroll: true });
    dial!.setPointerCapture(e.pointerId);
    down = local(e);
    moved = false;
    dragging = true;
    if (!markAt(down)) turn(down);
  }
  function move(e: PointerEvent) {
    const p = local(e);
    if (!dragging) {
      hover = markAt(p);
      return;
    }
    if (Math.hypot(p[0] - down[0], p[1] - down[1]) > 6) moved = true;
    if (moved) turn(p);
  }
  function release(e: PointerEvent) {
    if (!dragging) return;
    dragging = false;
    const hit = markAt(local(e));
    if (!moved && hit) onpick(hit);
  }

  const inWords = $derived.by(() => {
    const t = kurs.tension > 0.25 ? 'brutal' : kurs.tension < -0.25 ? 'ruhig' : 'weder ruhig noch brutal';
    const s = kurs.story > 0.25 ? 'mit Geschichte' : kurs.story < -0.25 ? 'mit viel Freiheit' : 'zwischen Geschichte und Freiheit';
    return `${t}, ${s}`;
  });

  const tags = $derived(
    marks
      .filter((m) => m.id === chosen || m.id === hover)
      .map((m) => ({ ...m, left: m.x > 90 })),
  );
</script>

<div class="rose" bind:this={rose} role="slider" tabindex="0" aria-label="Windrose: Wonach ist dir? Pfeile drehen die Nadel, Eingabe fliegt hin." aria-valuemin={-1} aria-valuemax={1} aria-valuenow={Math.round(kurs.tension * 10) / 10} aria-valuetext={inWords} onkeydown={(e) => e.key === 'Enter' && onfly()}>
  <svg bind:this={dial} viewBox="-366 -306 732 612" class:zieht={dragging} class:ueber={hover !== null} onpointerdown={press} onpointermove={move} onpointerup={release} onpointercancel={() => (dragging = false)} onpointerleave={() => (hover = null)} aria-hidden="true">
    <circle class="grund" r="262" />
    <path class="kurse" d={COURSES} />
    <path class="band" d={BAND} />
    {#each RINGS as d, i (i)}<path class="ring" class:fein={i === 2} {d} />{/each}
    <path class="ticks" d={TICKS} />
    <circle class="halb" r="109" />
    {#each STAR as z, i (i)}
      <g class="stern" class:klein={z.klein}>
        <path class="hell" d={z.hell} />
        <path class="dunkel" d={z.dunkel} />
      </g>
    {/each}

    <text class="wort" y="-274" text-anchor="middle">Geschichte</text>
    <text class="wort" y="298" text-anchor="middle">Freiheit</text>
    <text class="wort" x="278" y="9">brutal</text>
    <text class="wort" x="-278" y="9" text-anchor="end">ruhig</text>

    {#each marks as m (m.id)}
      <g class="welt" class:offen={m.open} class:an={m.id === chosen} class:neben={others.includes(m.id)} transform="translate({m.x} {m.y})" style:--tint={m.meta.tint}>
        {#if m.id === chosen || others.includes(m.id)}<path class="peil" d="M0 -13L13 0L0 13L-13 0Z" />{/if}
        <path class="insel" d="M-1 -5.5L5 -2L4 4L-2 5.5L-5.5 0Z" />
      </g>
    {/each}

    <g bind:this={needle}>
      <path class="gegen" d="M0 0L-9 12L0 62L9 12Z" />
      <g bind:this={arm}><path class="spitze" d="M-10 8L0 -200L0 8Z" /><path class="spitze schatten" d="M10 8L0 -200L0 8Z" /></g>
      <g bind:this={grip}><path class="griff" d="M0 -17L13 0L0 17L-13 0Z" /><circle class="loch" r="3.5" /></g>
    </g>
    <circle class="nabe" r="13" />
    <circle class="stift" r="4" />

    {#each tags as t (t.id)}
      <text class="name" class:an={t.id === chosen} x={t.x + (t.left ? -19 : 19)} y={t.y + 6} text-anchor={t.left ? 'end' : 'start'}>{t.meta.short}</text>
    {/each}
  </svg>
</div>

<style>
  .rose { width: 100%; height: 100%; outline: none !important; user-select: none; -webkit-user-select: none; }
  .rose:focus-visible .ring:not(.fein) { stroke: var(--orange); }
  svg { display: block; width: 100%; height: 100%; overflow: visible; touch-action: none; cursor: grab; pointer-events: none; filter: drop-shadow(0 2px 14px rgba(7, 9, 11, .9)); }
  svg * { pointer-events: auto; }
  svg.ueber { cursor: pointer; }
  svg.zieht { cursor: grabbing; }
  .grund { fill: rgba(7, 9, 11, .8); }
  path, circle { stroke-linejoin: round; }
  .ring, .ticks { fill: none; stroke: var(--knochen); stroke-width: 1.3; }
  .ring.fein { stroke-width: .8; opacity: .55; }
  .ticks { opacity: .7; }
  .band { fill: var(--knochen); opacity: .82; }
  .kurse { fill: none; stroke: var(--orange); stroke-width: .8; opacity: .38; }
  .halb { fill: none; stroke: var(--knochen); stroke-width: 1; stroke-dasharray: 1 7; stroke-linecap: round; opacity: .6; }
  .stern path { stroke: rgba(230, 224, 211, .5); stroke-width: .8; }
  .stern .hell { fill: #2b3033; }
  .stern .dunkel { fill: #0c1216; }
  .stern.klein { opacity: .7; }
  .wort { font: italic 500 29px var(--satz); fill: var(--knochen); letter-spacing: .04em; paint-order: stroke; stroke: rgba(7, 9, 11, .9); stroke-width: 5px; }
  .welt .insel { fill: var(--tint); stroke: var(--tinte); stroke-width: 1.5; }
  .welt.offen .insel { fill: var(--tinte); stroke: var(--tint); }
  .welt.an .insel { fill: var(--orange); stroke: var(--tinte); transform: scale(1.7); }
  .welt .peil { fill: none; stroke: var(--knochen); stroke-width: 1; }
  .welt.an .peil { stroke: var(--orange); stroke-width: 2.4; transform: scale(1.35); }
  .spitze { fill: var(--orange); stroke: var(--orange); stroke-width: 1; }
  .spitze.schatten { fill: #a8420a; stroke: #a8420a; }
  .gegen { fill: var(--tinte); stroke: var(--knochen); stroke-width: 1.3; }
  .griff { fill: var(--orange); stroke: var(--tinte); stroke-width: 2.5; }
  .loch { fill: var(--tinte); }
  .nabe { fill: var(--tinte); stroke: var(--knochen); stroke-width: 2; }
  .stift { fill: var(--knochen); }
  .name { font: 600 22px var(--satz); fill: var(--knochen); paint-order: stroke; stroke: var(--tinte); stroke-width: 6px; stroke-linejoin: round; pointer-events: none; }
  .name.an { font-weight: 800; font-size: 26px; }
</style>
