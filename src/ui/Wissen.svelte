<!-- Marginal notes on the open world, the way an atlas fills its side column. -->
<script lang="ts">
  import { datum, seit, stunden, zahl } from '../steam/format';
  import { WORLDS, worldById } from '../worlds';
  import { SPOTS } from '../worlds/layout';
  import Schriftzug from './Schriftzug.svelte';
  import { atlas } from './state.svelte';
  import { direction, playOf } from './text';

  const m = $derived(atlas.meta!);
  const play = $derived(atlas.play);
  const near = $derived(atlas.engine.neighbours(m.id, 4));

  // the largest map in the atlas is the measure for all others
  const biggest = WORLDS.filter((w) => w.meta.worldKm2).sort((a, b) => b.meta.worldKm2!.value - a.meta.worldKm2!.value)[0]?.meta;
  const side = (km2: number) => Math.max(3, Math.sqrt(km2 / (biggest?.worldKm2?.value ?? km2)) * 104);

  const times = $derived.by(() => {
    const rows: { label: string; hours: number; own?: boolean }[] = [];
    if (m.hours?.main) rows.push({ label: 'Einmal durch', hours: m.hours.main });
    if (m.hours?.all) rows.push({ label: 'Alles gesehen', hours: m.hours.all });
    if (play && play.minutes >= 60) rows.push({ label: atlas.source === 'example' ? 'Beispielspieler' : 'Du', hours: play.minutes / 60, own: true });
    return rows;
  });
  const longest = $derived(Math.max(1, ...times.map((t) => t.hours)));

  const rarest = $derived(
    atlas.detail?.achievements?.filter((a) => a.done && a.rarity !== undefined).sort((a, b) => a.rarity! - b.rarity!)[0] ?? null,
  );
  const released = $derived(datum(Date.parse(`${m.released}T12:00:00`) / 1000).replace(/ /g, '\u00a0'));
  const future = $derived(Date.parse(m.released) > Date.now());
</script>

<div class="wissen">
  {#if m.facts.length}
    <ul class="facts">
      {#each m.facts as f (f)}<li>{f}</li>{/each}
    </ul>
  {/if}

  {#if times.length}
    <section>
      <h3>Wie lange</h3>
      <dl class="times">
        {#each times as t (t.label)}
          <div class:own={t.own}>
            <dt>{t.label}</dt>
            <dd><i style:transform="scaleX({t.hours / longest})"></i></dd>
            <dd class="n">{stunden(t.hours * 60)}</dd>
          </div>
        {/each}
      </dl>
    </section>
  {/if}

  {#if m.worldKm2 && biggest?.worldKm2}
    <section class="size">
      <h3>Wie groß</h3>
      <div>
        <svg width="106" height="106" viewBox="0 0 106 106" aria-hidden="true">
          <rect class="big" x="1" y="1" width="104" height="104" />
          <rect class="own" x="1" y={105 - side(m.worldKm2.value)} width={side(m.worldKm2.value)} height={side(m.worldKm2.value)} />
        </svg>
        <p>
          <b>{zahl(m.worldKm2.value)} km²</b>
          <span>{m.worldKm2.note}</span>
          {#if biggest.id !== m.id}<span>Der Rahmen ist {biggest.short}, die größte Karte im Atlas mit {zahl(biggest.worldKm2.value)} km².</span>
          {:else}<span>Größer ist im Atlas keine Karte.</span>{/if}
        </p>
      </div>
    </section>
  {/if}

  {#if rarest || atlas.detail?.players != null}
    <section>
      {#if rarest}
        <h3>Dein seltenster Fund</h3>
        <p><b class="name">{rarest.name}</b>{rarest.rarity! < 10 ? ' Nur ' : ' '}{zahl(rarest.rarity!)} Prozent aller Spieler haben das{rarest.at ? `, du seit dem ${datum(rarest.at)}` : ''}.</p>
      {/if}
      {#if atlas.detail?.players != null}<p>Gerade spielen {zahl(atlas.detail.players)} Menschen.</p>{/if}
    </section>
  {/if}

  <section>
    <h3>Woher</h3>
    <p>{m.studio}{m.publisher !== m.studio ? `, verlegt von ${m.publisher}` : ''}. {future ? 'Erscheint am' : 'Erschienen am'} {released}.{play?.last ? ` Zuletzt warst du ${seit(play.last)} hier.` : ''}</p>
  </section>

  <section>
    <h3>Weiterreisen</h3>
    <ul class="near">
      {#each near as n (n.id)}
        {@const p = playOf(n.id)}
        <li>
          <button onclick={() => atlas.open(n.id)}>
            <span style:color={worldById.get(n.id)!.meta.tint}><Schriftzug id={n.id} size={19} /></span>
            <small>{direction(n.bearing)}{p ? `, ${p.minutes >= 60 ? stunden(p.minutes) : p.started ? 'angefangen' : 'nie gestartet'}` : SPOTS[n.id]?.sea !== SPOTS[m.id]?.sea ? ', anderes Meer' : ''}</small>
          </button>
        </li>
      {/each}
    </ul>
  </section>
</div>

<style>
  .wissen { pointer-events: auto; }
  .facts li { position: relative; padding: 0 0 12px 22px; font: 400 18px/1.42 var(--satz); text-wrap: pretty; }
  .facts li::before { content: ''; position: absolute; left: 3px; top: 9px; width: 7px; height: 7px; border: 1.5px solid var(--orange); transform: rotate(45deg); }
  section { border-top: 1px solid rgba(230, 224, 211, .32); padding: 12px 0 14px; }
  h3 { font: italic 400 21px var(--satz); margin-bottom: 8px; }
  p { font: 400 17px/1.42 var(--satz); }
  .times div { display: grid; grid-template-columns: 112px 1fr 66px; align-items: center; gap: 10px; min-height: 24px; }
  .times i { display: block; height: 7px; background: rgba(230, 224, 211, .55); transform-origin: 0 0; border-right: 1px solid var(--knochen); }
  .times .n { text-align: right; font-weight: 600; white-space: nowrap; }
  .times .own { color: var(--orange); }
  .times .own i { background: var(--orange); border: 0; }
  .size div { display: flex; gap: 16px; }
  .size svg { flex: none; }
  .big { fill: none; stroke: rgba(230, 224, 211, .6); }
  rect.own { fill: var(--orange); }
  .size p { display: flex; flex-direction: column; justify-content: flex-end; font: 400 15px/1.3 var(--daten); color: var(--matt); gap: 3px; }
  .size p b { font: 700 30px/1 var(--satz); color: var(--knochen); }
  .name { display: block; font: 600 20px var(--satz); }
  :global(#ui) .near button { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; width: 100%; min-height: 36px; }
  .near button:hover { box-shadow: inset 0 -2px var(--orange); }
  .near small { font-size: 15px; color: var(--matt); white-space: nowrap; }
</style>
