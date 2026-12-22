<script lang="ts">
  /** All worlds to the same scale: the area of every outline is its size in square kilometres. */
  import { zahl } from '../../steam/format';
  import type { Analysis } from '../../steam/analyse';
  import { worldById } from '../../worlds';
  import { grat, hinfliegen, pfad, zufall, type Punkt } from './stift';

  let { worlds, width }: { worlds: Analysis['worlds']; width: number } = $props();

  /** Manhattan in rough strokes, long axis upright; its real area is 59 km² */
  const MANHATTAN: Punkt[] = [[-6, -108], [4, -104], [6, -84], [13, -70], [7, -56], [14, -36], [24, -26], [20, -8], [22, 14], [12, 34], [15, 62], [6, 74], [-2, 96], [-12, 108], [-20, 98], [-22, 76], [-24, 40], [-18, 6], [-16, -30], [-10, -62], [-12, -84]];
  const MANHATTAN_KM2 = 59;

  const flaeche = (p: Punkt[]): number => Math.abs(p.reduce((s, a, i) => s + a[0] * p[(i + 1) % p.length]![1] - p[(i + 1) % p.length]![0] * a[1], 0) / 2);

  /** A made up coast with exactly the wanted area. */
  function insel(id: string, px2: number): Punkt[] {
    const R = zufall(`k${id}`);
    const ecken: Punkt[] = Array.from({ length: 9 }, (_, i) => {
      const a = (i / 9) * Math.PI * 2;
      const q = 0.65 + R() * 0.7;
      return [Math.cos(a) * q * 100, Math.sin(a) * q * 100];
    });
    const u = ecken.flatMap((a, i) => grat(a, ecken[(i + 1) % 9]!, 0.34, R, 4).slice(0, -1));
    const f = Math.sqrt(px2 / flaeche(u));
    return u.map(([x, y]) => [x * f, y * f]);
  }

  const known = $derived(
    Object.values(worlds)
      .flatMap((p) => {
        const meta = worldById.get(p.id)!.meta;
        return meta.worldKm2 ? [{ p, name: meta.short, km2: meta.worldKm2.value, note: meta.worldKm2.note }] : [];
      })
      .sort((a, b) => b.km2 - a.km2),
  );
  const unknown = $derived(Object.keys(worlds).map((id) => worldById.get(id)!.meta).filter((m) => !m.worldKm2).map((m) => m.short).sort((a, b) => a.localeCompare(b, 'de')));
  const walked = $derived(known.filter((k) => k.p.started).reduce((n, k) => n + k.km2, 0));

  const vergleich = $derived.by(() => {
    if (!walked) return 'Gestrichelt Manhattan, 59 km², damit du ein Maß hast.';
    const km = zahl(walked >= 20 ? Math.round(walked) : walked);
    const mal = walked / MANHATTAN_KM2;
    const wie = mal >= 1.75 ? `rund ${zahl(Math.round(mal))} Mal Manhattan` : mal >= 1.2 ? 'gut anderthalb Mal Manhattan' : mal >= 0.85 ? 'ungefähr Manhattan' : mal >= 0.35 ? 'gut ein halbes Manhattan' : `etwa ${zahl(Math.max(1, Math.round(walked / 3.4)))} Mal der Central Park`;
    return `Was du betreten hast, misst zusammen ${km} km². Das ist ${wie}.`;
  });

  const bild = $derived.by(() => {
    if (!width || !known.length) return null;
    const schmal = width < 420;
    // pixels per kilometre: the largest world takes about a third of the width
    const K = Math.min(schmal ? 12 : 19, ((schmal ? 0.62 : 0.36) * width) / (2 * Math.sqrt(known[0]!.km2 / Math.PI)));
    type Stueck = { id: string; name: string; km2: number; pts: Punkt[]; here: boolean; ref: boolean; note: string };
    const stuecke: Stueck[] = known.map((k) => ({ id: k.p.id, name: k.name, km2: k.km2, pts: insel(k.p.id, k.km2 * K * K), here: k.p.started, ref: false, note: k.note }));
    const f = Math.sqrt((MANHATTAN_KM2 * K * K) / flaeche(MANHATTAN));
    const at = stuecke.findIndex((s) => s.km2 < MANHATTAN_KM2);
    stuecke.splice(at < 0 ? stuecke.length : at, 0, { id: 'manhattan', name: 'Manhattan', km2: MANHATTAN_KM2, pts: MANHATTAN.map(([x, y]) => [x * f, y * f]), here: false, ref: true, note: 'zum Vergleich' });

    // set in rows, largest first, each row centred on its outlines
    const boxes = stuecke.map((s) => {
      const xs = s.pts.map((p) => p[0]);
      const ys = s.pts.map((p) => p[1]);
      return { ...s, l: Math.min(...xs), r: Math.max(...xs), t: Math.min(...ys), b: Math.max(...ys), w: Math.max(Math.max(...xs) - Math.min(...xs) + (schmal ? 14 : 28), schmal ? 92 : 118) };
    });
    const rows: (typeof boxes)[] = [[]];
    let used = 0;
    for (const b of boxes) {
      if (used + b.w > width && used) {
        rows.push([]);
        used = 0;
      }
      rows.at(-1)!.push(b);
      used += b.w;
    }
    let y = 0;
    const out = rows.flatMap((row) => {
      const hoch = Math.max(...row.map((b) => b.b - b.t));
      const luft = Math.max(0, width - row.reduce((n, b) => n + b.w, 0));
      const extra = row === rows.at(-1) ? Math.min(30, luft / row.length) : luft / row.length;
      let x = 0;
      const placed = row.map((b) => {
        const cx = x + (b.w + extra) / 2;
        x += b.w + extra;
        const cy = y + 12 + hoch - b.b;
        return { ...b, d: `${pfad(b.pts)}Z`, cx, gx: cx - (b.l + b.r) / 2, gy: cy, ty: y + hoch + 38, scale: 1 + 9 / Math.max(14, b.r - b.l) };
      });
      y += hoch + 76;
      return placed;
    });
    return { out, height: y + 30, K };
  });

  const stab = $derived(bild ? [1, 2, 5, 10].find((km) => km * bild.K >= 60) ?? 10 : 5);
</script>

<p class="satz">{vergleich}</p>
{#if bild}
  <svg {width} height={bild.height} viewBox="0 0 {width} {bild.height}" role="group" aria-label="Weltgrößen im selben Maßstab">
    <defs><pattern id="betreten" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(-38)"><path d="M0 0H5" stroke-width="2.2" /></pattern></defs>
    {#each bild.out as s (s.id)}
      {#snippet gestalt()}
        <g transform="translate({s.gx} {s.gy})">
          {#if !s.ref && s.r - s.l > 24}<path class="saum" d={s.d} transform="scale({s.scale})" />{/if}
          <path class={s.ref ? 'ref' : s.here ? 'da' : 'fern'} d={s.d} />
        </g>
        <text class="name" class:gross={s.km2 >= 100} class:ref={s.ref} x={s.cx} y={s.ty} text-anchor="middle">{s.name}</text>
        <text class="km" x={s.cx} y={s.ty + 18} text-anchor="middle">{zahl(s.km2)} km²{s.ref ? ', zum Vergleich' : ''}</text>
      {/snippet}
      {#if s.ref}
        <g>{@render gestalt()}</g>
      {:else}
        <a href="#{s.id}" onclick={(e) => hinfliegen(e, s.id)} aria-label="{s.name}, {zahl(s.km2)} Quadratkilometer, {s.note}. Hinfliegen">{@render gestalt()}</a>
      {/if}
    {/each}
    <g transform="translate(0 {bild.height - 14})">
      {#each [0, 1, 2, 3, 4] as i (i)}<rect x={(i * stab * bild.K) / 5} width={(stab * bild.K) / 5} height="10" class:voll={i % 2 === 0} />{/each}
      <text class="km" x={stab * bild.K + 12} y="10">{stab} Kilometer</text>
    </g>
  </svg>
{/if}
<p class="klein">Flächen nach Angaben der Entwickler und Schätzungen von Fans.{unknown.length ? ` Ohne Maß, darum nicht gezeichnet: ${unknown.join(', ')}.` : ''}</p>

<style>
  .satz { font: 600 24px/1.2 var(--satz); max-width: 30em; margin: 12px 0 22px; text-wrap: balance; }
  svg { display: block; overflow: visible; }
  path { fill: none; stroke: var(--tinte); stroke-linejoin: round; }
  .saum { stroke-width: .8; vector-effect: non-scaling-stroke; }
  .da { fill: url(#betreten); stroke-width: 2.6; }
  .fern { stroke-width: 1.4; }
  .ref { stroke-width: 1.6; stroke-dasharray: 5 4; }
  a:hover .da, a:hover .fern, a:focus-visible .da, a:focus-visible .fern { fill: var(--tinte); }
  text { fill: var(--tinte); font-family: var(--daten); }
  .name { font: 700 17px var(--satz); }
  .name.gross { font-size: 24px; }
  .name.ref { font-style: italic; font-weight: 500; stroke: none; }
  .km { font-size: 14px; font-weight: 600; }
  rect { fill: var(--orange); stroke: var(--tinte); stroke-width: 1.5; }
  rect.voll { fill: var(--tinte); }
  .klein { font: 500 15px/1.35 var(--daten); margin-top: 14px; max-width: 62em; }
</style>
