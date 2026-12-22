<script lang="ts">
  /** Comparative heights as in the school atlases of the 19th century: mountains are hours, hanging rivers are days. */
  import { seit, stunden, zahl } from '../../steam/format';
  import type { WorldPlay } from '../../steam/analyse';
  import { breite, grat, hinfliegen, kurz, pfad, stossen, tageSeit, weiter, zufall, type Punkt } from './stift';

  let { peaks, width, fonts }: { peaks: WorldPlay[]; width: number; fonts: boolean } = $props();

  const schmal = $derived(width < 700);
  let aim = $state<string | null>(null);

  interface Gipfel {
    p: WorldPlay;
    id: string;
    name: string;
    std: number;
    tage: number | null;
  }

  const all = $derived<Gipfel[]>(peaks.map((p) => ({ p, id: p.id, name: kurz(p.id), std: p.minutes / 60, tage: tageSeit(p.last) })).sort((a, b) => b.std - a.std));

  // linear as long as the small hills stay visible, otherwise squeezed, and said so
  const gestaucht = $derived(all.length > 2 && all[0]!.std > 12 * Math.max(0.5, all[Math.floor(all.length / 2)]!.std) || (all.length > 1 && all[0]!.std > 40 * Math.max(0.2, all.at(-1)!.std)));
  const power = $derived(gestaucht ? 0.55 : 1);

  /** highest in the middle, the others falling to both sides */
  function kette(list: Gipfel[]): Gipfel[] {
    const out: Gipfel[] = [];
    list.forEach((g, i) => (i % 2 ? out.push(g) : out.unshift(g)));
    return out;
  }

  const falten = $derived.by(() => {
    if (!schmal || all.length <= 14) return [all];
    const n = Math.ceil(all.length / 3);
    return [all.slice(0, n), all.slice(n, 2 * n), all.slice(2 * n)].filter((l) => l.length);
  });

  function fluss(id: string, x: number, oben: number, len: number) {
    const R = zufall(`f${id}`);
    const n = Math.max(2, Math.round(len / 5));
    const ph = R() * 6;
    const f = 0.045 + R() * 0.03;
    const p: Punkt[] = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const y = oben + t * len;
      p.push([x + Math.sin(y * f + ph) * 4.5 * Math.sin(Math.PI * Math.min(1, t * 1.05)) + Math.sin(y * f * 2.7) * 1.5 + (R() - 0.5), y]);
    }
    // the river widens towards its mouth: three stretches, each heavier
    const teile = [0, 1, 2].map((k) => ({ d: pfad(p.slice(Math.floor((k * n) / 3), Math.floor(((k + 1) * n) / 3) + 1)), w: 1.2 + k * 1.5 }));
    let neben = '';
    for (let k = 0; k < Math.floor(len / 85); k++) {
      const [a, b] = p[Math.floor((0.12 + R() * 0.6) * n)]!;
      const dir = R() < 0.5 ? -1 : 1;
      neben += `M${a + dir * 11} ${b - 20}q${-dir * 2} 12 ${-dir * 11} 20`;
    }
    return { teile, neben, ende: oben + len };
  }

  function berg(id: string, x: number, base: number, H: number, wl: number, wr: number) {
    const R = zufall(id);
    const rau = H > 60 ? 0.26 : 0.15;
    const links = grat([x - wl, base], [x, base - H], rau, R);
    const rechts = grat([x, base - H], [x + wr, base], rau, R);
    const kamm = grat([x, base - H], [x + wr * 0.12 + (R() - 0.5) * wl * 0.3, base], 0.3, R);
    let fall = '';
    for (let y = base - H + 3; y < base + wr * 0.2; y += 3.6 + H / 260) {
      const t = (y - (base - H)) / H;
      const sx = kamm[Math.max(0, Math.min(kamm.length - 1, Math.round(t * (kamm.length - 1))))]![0];
      fall += `M${(sx - 4).toFixed(1)} ${(y + (R() - 0.5) * 2).toFixed(1)}q${(wr * 0.35).toFixed(1)} ${(H * 0.05 + 4).toFixed(1)} ${(wr * 1.2).toFixed(1)} ${(wr * 0.55 + R() * 6).toFixed(1)}`;
    }
    let licht = '';
    for (let i = 2; i < links.length - 2; i++) {
      const [a, b] = links[i]!;
      const l = 5 + R() * Math.min(22, H * 0.12);
      if (b < base - 4) licht += `M${(a + 1).toFixed(1)} ${(b + 2).toFixed(1)}l${((R() * 0.3 - 0.55) * l).toFixed(1)} ${l.toFixed(1)}`;
    }
    let rinnen = '';
    const rippen = Math.floor(H / 55);
    for (let k = 1; k <= rippen; k++) {
      const a = kamm[Math.round((k / (rippen + 1.3)) * (kamm.length - 1))]!;
      const r = grat(a, [a[0] - wl * (0.25 + R() * 0.35), a[1] + H * (0.12 + R() * 0.16)], 0.35, R, 4);
      rinnen += pfad(r);
      for (let i = 1; i < r.length; i++) {
        const l = (1 - i / r.length) * 14 + 3;
        licht += `M${r[i]![0].toFixed(1)} ${r[i]![1].toFixed(1)}l${(l * 0.25).toFixed(1)} ${l.toFixed(1)}`;
      }
    }
    let wald = '';
    for (let i = 0; i < (wl + wr) * 0.45; i++) {
      const u = x - wl + R() * (wl + wr);
      const v = base - R() * Math.min(13, H * 0.3);
      wald += `M${u.toFixed(1)} ${v.toFixed(1)}l2 -${(4 + R() * 3).toFixed(1)}l2 4`;
    }
    return {
      umriss: `${pfad(links)}${weiter(rechts)}Z`,
      schatten: `${pfad(kamm)}${weiter([...rechts].reverse())}Z`,
      links: pfad(links),
      rechts: pfad(rechts),
      kamm: pfad(kamm.slice(0, Math.round(kamm.length * 0.55))),
      fall,
      licht,
      rinnen,
      wald,
    };
  }

  function meer(base: number, w: number) {
    const R = zufall('meer');
    const rows: { d: string; w: number }[] = [];
    for (let j = 1; j <= (schmal ? 5 : 8); j++) {
      const y = base + j * (2 + j * 0.55);
      let x = (j % 3) * 17;
      let d = '';
      while (x < w) {
        const l = 20 + R() * 90;
        d += `M${x.toFixed(1)} ${y.toFixed(1)}h${Math.min(l, w - x).toFixed(1)}`;
        x += l + 6 + R() * j * 9;
      }
      rows.push({ d, w: 1.6 - j * 0.11 });
    }
    return rows;
  }

  const STUFEN = [10, 25, 50, 100, 200, 500, 1000, 2000, 5000];

  function tafel(list: Gipfel[], w: number, erste: boolean) {
    const n = list.length;
    const few = n <= 7 && !schmal;
    const rand = schmal ? 24 : 64;
    const rechtsRand = schmal ? rand : few ? rand : 110;
    const dx = (w - rand - rechtsRand) / n;
    const max = all[0]!.std;
    const hmax = schmal ? (erste ? 250 : 150) : Math.min(n < 3 ? 420 : 640, Math.max(400, w * 0.46));
    // the folds share one scale, so their mountains can be compared
    const basisH = schmal ? 250 : hmax;
    const hoehe = (std: number) => Math.max(9, (std / max) ** power * basisH);
    const oben = 6;
    const maxTage = Math.max(365, ...all.map((g) => g.tage ?? 0));
    const flussH = schmal ? 140 : Math.min(400, Math.max(280, w * 0.3));
    const pxt = flussH / maxTage;

    const pos = kette(list).map((g, i) => ({ g, x: rand + (i + 0.5) * dx, H: hoehe(g.std) }));
    const top = pos.reduce((a, b) => (a.H >= b.H ? a : b));

    // labels are placed with the foot line at 0 and pushed up until they are free
    const taken: Punkt[][] = [];
    const winkel = schmal ? -90 : -56;
    const cos = Math.cos((winkel * Math.PI) / 180);
    const sin = Math.sin((winkel * Math.PI) / 180);
    const kasten = (x: number, y: number, len: number, hoch: number): Punkt[] => {
      const eck = (u: number, v: number): Punkt => [x + u * cos - v * sin, y + u * sin + v * cos];
      return [eck(-2, -hoch / 2), eck(len + 2, -hoch / 2), eck(len + 2, hoch / 2), eck(-2, hoch / 2)];
    };

    const labels = [...pos]
      .sort((a, b) => b.H - a.H)
      .map((q) => {
        const std = q.g.std < 1 ? '<1' : zahl(Math.round(q.g.std));
        const gross = !schmal && (few || q === top);
        if (gross) {
          const size = q === top ? (n === 1 ? 54 : 36) : 26;
          const bw = Math.max(breite(q.g.name, `800 ${size}px Grenze`), 90) + 8;
          const x = Math.max(bw / 2, Math.min(w - bw / 2, q.x));
          let y = -q.H - (q === top ? 60 : 30);
          const box = (): Punkt[] => [[x - bw / 2, y - size - 4], [x + bw / 2, y - size - 4], [x + bw / 2, y + 26], [x - bw / 2, y + 26]];
          while (taken.some((t) => stossen(t, box()))) y -= 7;
          taken.push(box());
          return { q, std, gross: true, size, x, y };
        }
        const len = breite(`${q.g.name} `, `700 17px Grenze`) + breite(std, '600 15px "Sofia Sans Condensed"') + 2;
        const x = q.x + (schmal ? 0 : 2);
        let y = -q.H - 12;
        while (taken.some((t) => stossen(t, kasten(x, y, len, 17)))) y -= 6;
        taken.push(kasten(x, y, len, 17));
        return { q, std, gross: false, size: 17, x, y };
      });

    const hoechstes = Math.min(...taken.flat().map((p) => p[1]), -hmax);
    const basis = oben + flussH + 44 - hoechstes;

    const berge = [...pos]
      .sort((a, b) => b.H - a.H)
      .map((q) => {
        const R = zufall(`w${q.g.id}`);
        const spread = Math.min(dx, schmal ? 40 : 110) * (schmal ? 0.55 : 0.75);
        const wl = Math.max(26, q.H * (schmal ? 0.3 : 0.56) + spread) * (0.85 + R() * 0.3);
        const wr = Math.max(26, q.H * (schmal ? 0.28 : 0.44) + spread) * (0.85 + R() * 0.3);
        return { id: q.g.id, ...berg(q.g.id, q.x, basis, q.H, Math.min(wl, q.x), Math.min(wr, w - q.x)) };
      });

    const fluesse = pos.filter((q) => q.g.tage !== null).map((q) => ({ id: q.g.id, x: q.x, tage: q.g.tage!, ...fluss(q.g.id, q.x, oben, Math.max(4, q.g.tage! * pxt)) }));

    const lines = STUFEN.filter((h) => h <= max * 1.02).map((h) => ({ h, y: basis - hoehe(h) }));
    // never two lines closer than 40 px
    const hoehen = lines.reduceRight<typeof lines>((keep, l) => (l.y < basis - 36 && (!keep.length || l.y - keep.at(-1)!.y > 44) ? [...keep, l] : keep), []);
    const schritt = [30, 90, 180, 365, 730, 1825].find((s) => maxTage / s <= 4) ?? 3650;
    const tage = Array.from({ length: Math.floor(maxTage / schritt) }, (_, i) => ({ t: (i + 1) * schritt, y: oben + (i + 1) * schritt * pxt }));

    return { w, dx, pos, basis, hoehe: basis + (schmal ? 36 : 70), oben, berge, fluesse, hoehen, tage, meer: meer(basis, w), labels: labels.map((l) => ({ ...l, y: l.y + basis })), winkel };
  }

  const tafeln = $derived.by(() => {
    void fonts;
    return width && all.length ? falten.map((l, i) => tafel(l, width, i === 0)) : [];
  });

  const gezeigt = $derived(all.find((g) => g.id === aim));
</script>

<div class="ablese" aria-live="polite">
  {#if gezeigt}
    <b>{gezeigt.name}</b> {stunden(gezeigt.p.minutes)}{gezeigt.p.last ? `, zuletzt ${seit(gezeigt.p.last)}` : ''}
  {:else}
    Ein Berg führt in seine Welt.
  {/if}
  {#if gestaucht}<span class="stauch">Die Höhen sind gestaucht, damit die kleinen Hügel nicht verschwinden. Die Linien sagen, wo was liegt.</span>{/if}
</div>

{#each tafeln as t, fi (fi)}
  <svg width={t.w} height={t.hoehe} viewBox="0 0 {t.w} {t.hoehe}" role="group" aria-label="Spielstunden als Gebirge, Tage seit dem letzten Spielen als Flüsse" class:zielt={aim !== null}>
    {#each t.hoehen as l (l.h)}
      <path class="hoehenlinie" d="M{schmal ? 0 : 46} {l.y}H{t.w - (schmal ? 0 : 46)}" />
      <text class="skala" x="0" y={l.y + (schmal ? -4 : 5)}>{zahl(l.h)}{schmal ? '' : ' Std.'}</text>
      {#if !schmal}<text class="skala" x={t.w} y={l.y + 5} text-anchor="end">{zahl(l.h)}</text>{/if}
    {/each}
    <path class="himmel" d="M0 {t.oben}H{t.w}" />
    {#if !schmal}
      {#each t.tage as l (l.t)}
        <path class="marke" d="M0 {l.y}h24M{t.w - 24} {l.y}h24" />
        <text class="skala" x="0" y={l.y - 5}>{zahl(l.t)} Tage</text>
        <text class="skala" x={t.w} y={l.y - 5} text-anchor="end">{zahl(l.t)}</text>
      {/each}
    {/if}

    {#each t.fluesse as f (f.id)}
      <g class="fluss" class:hell={aim === f.id}>
        {#each f.teile as s, k (k)}<path d={s.d} stroke-width={s.w} />{/each}
        <path d={f.neben} stroke-width="1" />
        <path class="lot" d="M{f.x} {f.ende + (f.ende > t.oben + 34 ? 24 : 14)}V{t.basis - (t.pos.find((q) => q.g.id === f.id)?.H ?? 0) - 4}" />
        <text class="tage" x={f.x} y={f.ende + 17} text-anchor="middle">{zahl(f.tage)}</text>
      </g>
    {/each}

    {#each t.berge as b (b.id)}
      <g class="berg" class:hell={aim === b.id}>
        <clipPath id="schatten-{b.id}"><path d={b.schatten} /></clipPath>
        <clipPath id="berg-{b.id}"><path d={b.umriss} /></clipPath>
        <path class="flaeche" d={b.umriss} />
        <g clip-path="url(#berg-{b.id})">
          <g clip-path="url(#schatten-{b.id})"><path d={b.fall} stroke-width="1.05" /></g>
          <path d={b.licht} stroke-width=".9" />
          <path d={b.rinnen} stroke-width="1.3" />
          <path d={b.wald} stroke-width="1" />
        </g>
        <path d={b.links} stroke-width="1.3" />
        <path d={b.rechts} stroke-width="2.2" />
        <path d={b.kamm} stroke-width="1.6" />
      </g>
    {/each}

    <path class="kueste" d="M0 {t.basis}H{t.w}" />
    {#each t.meer as m, k (k)}<path class="welle" d={m.d} stroke-width={m.w} />{/each}

    {#each t.pos as q (q.g.id)}
      <a href="#{q.g.id}" class="spalte" aria-label="{q.g.name}, {stunden(q.g.p.minutes)}{q.g.p.last ? `, zuletzt ${seit(q.g.p.last)}` : ''}. Hinfliegen" onclick={(e) => hinfliegen(e, q.g.id)} onpointerenter={() => (aim = q.g.id)} onpointerleave={() => (aim = null)} onfocus={() => (aim = q.g.id)} onblur={() => (aim = null)}>
        <rect x={q.x - t.dx / 2} y="0" width={t.dx} height={t.basis + 20} />
      </a>
    {/each}

    {#each t.labels as l (l.q.g.id)}
      <a href="#{l.q.g.id}" class="name" class:hell={aim === l.q.g.id} tabindex="-1" aria-hidden="true" onclick={(e) => hinfliegen(e, l.q.g.id)} onpointerenter={() => (aim = l.q.g.id)} onpointerleave={() => (aim = null)}>
        {#if l.gross}
          <path class="zeiger" d="M{l.q.x} {t.basis - l.q.H - 3}L{l.q.x} {l.y + 28}" />
          <text class="haupt" x={l.x} y={l.y} text-anchor="middle" style:font-size="{l.size}px">{l.q.g.name}</text>
          <text class="haupt-std" x={l.x} y={l.y + 21} text-anchor="middle">{stunden(l.q.g.p.minutes)}</text>
        {:else}
          <path class="zeiger" d="M{l.q.x} {t.basis - l.q.H - 2}L{l.x} {l.y + (schmal ? 3 : 2)}" />
          <text class="gipfel" transform="translate({l.x} {l.y}) rotate({t.winkel})" dy=".32em">{l.q.g.name} <tspan>{l.std}</tspan></text>
        {/if}
      </a>
    {/each}
  </svg>
{/each}

<style>
  .ablese { font: 600 17px/1.3 var(--daten); min-height: 24px; margin-top: 18px; display: flex; flex-wrap: wrap; gap: 0 8px; align-items: baseline; }
  .ablese b { font: 800 21px/1.1 var(--satz); }
  .stauch { flex-basis: 100%; font-weight: 500; font-size: 15px; }
  svg { display: block; overflow: visible; margin-top: 14px; }
  path { fill: none; stroke: var(--tinte); stroke-linecap: round; }
  text { fill: var(--tinte); font-family: var(--daten); }
  .skala { font-size: 14px; font-weight: 600; }
  .hoehenlinie { stroke-width: .9; stroke-dasharray: 1 5; }
  .himmel, .kueste { stroke-width: 3; stroke-linecap: butt; }
  .marke { stroke-width: 1.5; stroke-linecap: butt; }
  .lot { stroke-width: 1; stroke-dasharray: 1 6; opacity: .55; }
  .tage { font-size: 14px; font-weight: 700; paint-order: stroke; stroke: var(--orange); stroke-width: 4px; }
  .flaeche { fill: var(--orange); stroke: none; }
  .berg.hell .flaeche { fill: var(--tinte); }
  .berg.hell path:not(.flaeche) { stroke: var(--orange); }
  .berg.hell > path:not(.flaeche) { stroke: var(--tinte); }
  .zielt .fluss:not(.hell) { opacity: .28; }
  .fluss { transition: opacity .15s; }
  .spalte rect { fill: transparent; }
  .zeiger { stroke-width: 1; }
  .gipfel { font: 700 17px var(--satz); paint-order: stroke; stroke: var(--orange); stroke-width: 6px; stroke-linejoin: round; }
  .gipfel tspan { font: 600 15px var(--daten); }
  .haupt { font-family: var(--satz); font-weight: 800; paint-order: stroke; stroke: var(--orange); stroke-width: 8px; stroke-linejoin: round; }
  .haupt-std { font-size: 16px; font-weight: 700; paint-order: stroke; stroke: var(--orange); stroke-width: 5px; }
  .name.hell .gipfel, .name.hell .haupt { fill: var(--orange); stroke: var(--tinte); }
  .name.hell tspan { fill: var(--orange); }
  a:focus-visible { outline: none; }
  .spalte:focus-visible rect { stroke: var(--tinte); stroke-width: 2; stroke-dasharray: 4 4; }
</style>
