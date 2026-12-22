<script lang="ts">
  /** The report: an orange wall chart that slides over everything. */
  import { cubicOut } from 'svelte/easing';
  import { fade } from 'svelte/transition';
  import { datum, dauerInWorten, stunden, zahl } from '../steam/format';
  import { atlas } from './state.svelte';
  import Bohrkern from './tafel/Bohrkern.svelte';
  import Groessen from './tafel/Groessen.svelte';
  import Hoehen from './tafel/Hoehen.svelte';
  import Kleingedrucktes from './tafel/Kleingedrucktes.svelte';
  import LandMeer from './tafel/LandMeer.svelte';
  import Leer from './tafel/Leer.svelte';
  import Logbuch from './tafel/Logbuch.svelte';
  import Saetze from './tafel/Saetze.svelte';
  import { tageSeit } from './tafel/stift';
  import Vergessen from './tafel/Vergessen.svelte';
  import Zahl from './tafel/Zahl.svelte';

  const DURATION = 440;

  let width = $state(0);
  let tall = $state(0);
  let inner = $state(0);
  let kernW = $state(0);
  let groessenW = $state(0);
  let fonts = $state(false);
  let sheet = $state<HTMLElement>();

  void Promise.all(['800 100px Grenze', '700 17px Grenze', '600 15px "Sofia Sans Condensed"'].map((f) => document.fonts.load(f))).then(() => (fonts = true));

  const a = $derived(atlas.analysis);
  const zoom = $derived(Math.min(1.7, Math.max(1, width / 1500)));
  // the number and its sentence should fit into the first screen, also when it is low
  const zw = $derived(Math.min(inner, Math.max(360, (tall / zoom) * 1.45)));
  const minutes = $derived(a?.totals.minutes ?? 0);
  const big = $derived(minutes < 60 ? zahl(Math.round(minutes)) : zahl(Math.round(minutes / 60)));
  const unit = $derived(minutes < 60 ? (big === '1' ? 'Minute.' : 'Minuten.') : big === '1' ? 'Stunde.' : 'Stunden.');
  const peaks = $derived(a ? a.ranking.map((id) => a.worlds[id]!) : []);
  const forgotten = $derived(a ? a.forgotten.map((id) => a.worlds[id]!).filter((p) => (tageSeit(p.last) ?? 0) >= 60).slice(0, 5) : []);
  const lands = $derived(a ? Object.values(a.worlds).filter((w) => w.started).length : 0);
  const seasCount = $derived(a ? Object.keys(a.worlds).length - lands : 0);
  const kern = $derived(!!a?.years.some((y) => y.minutes > 0));
  const stand = $derived(atlas.library ? datum(Date.parse(atlas.library.at) / 1000) : '');
  const zurueck = $derived(atlas.meta ? `Zurück nach ${atlas.meta.short}` : 'Zurück auf die Karte');

  /** pushed in hard from the right, like a plate into the frame */
  function schieben(_: Element) {
    return atlas.calm
      ? { duration: 150, css: (t: number) => `opacity: ${t}` }
      : { duration: DURATION, easing: cubicOut, css: (_: number, u: number) => `transform: translateX(${u * u * 100}%)` };
  }

  $effect(() => {
    sheet?.focus({ preventScroll: true });
    const t = setTimeout(() => atlas.cover(true), DURATION + 60);
    return () => {
      clearTimeout(t);
      atlas.cover(false);
    };
  });
</script>

<div class="bogen" bind:clientWidth={width} bind:clientHeight={tall} transition:schieben|global onoutrostart={() => atlas.cover(false)}>
  <div class="rollen" bind:this={sheet} tabindex="-1" role="region" aria-label="Auswertung">
    <div class="blatt" style:zoom>
      <div class="satzspiegel" bind:clientWidth={inner}>
        {#if atlas.source === 'example'}
          <p class="beispiel"><b>Beispielspieler.</b> Diese Zahlen sind erfunden. <button onclick={() => atlas.go('steam')}>Eigenes Steam verbinden</button></p>
        {/if}

        <header style:--zw="{zw}px">
          {#if a && minutes > 0}
            <h1 class="nurleser">{big} {unit} Das sind {dauerInWorten(minutes)}.</h1>
            <div class="riese" class:tief={/[34579]/.test(big)}>{#if fonts}<Zahl text={big} width={zw} {fonts} />{/if}</div>
            <div class="unter" aria-hidden="true">
              <p class="einheit">{unit}</p>
              <p class="woerter">Das sind {dauerInWorten(minutes)}.</p>
            </div>
          {:else}
            <h1 class="noch">{a ? 'Noch keine Stunde.' : 'Noch ein leeres Blatt.'}</h1>
          {/if}
          {#if a}
            <p class="kolophon">
              Auswertung deiner {Object.keys(a.worlds).length} Welten<br />
              {#if a.totals.atlasMinutes >= 60 && minutes - a.totals.atlasMinutes >= 600}{stunden(a.totals.atlasMinutes)} davon im Atlas<br />{/if}
              Stand {stand}<br />
              <button onclick={() => atlas.back()}>{zurueck}</button>
            </p>
          {/if}
        </header>

        {#if !a}
          <Leer width={inner} />
        {:else}
          {#if peaks.length}
            <section>
              <div class="zeile">
                <h2>Vergleichende<br />Höhen</h2>
                <p class="legende">Jeder Berg ein Spiel, so hoch wie deine Stunden darin. Von oben hängen die Flüsse: je länger, desto mehr Tage seit deinem letzten Besuch.</p>
              </div>
              <Hoehen {peaks} width={inner} {fonts} />
            </section>
          {/if}

          <div class="zwei" class:allein={!kern}>
            {#if kern}
              <section bind:clientWidth={kernW}>
                <h2>Bohrkern</h2>
                <p class="legende">Erscheinungsjahre als Gestein, das Neueste oben. Je dicker die Schicht, desto länger hast du darin gegraben. Schwarze Fugen sind Jahre ohne eine Stunde.</p>
                <div class="bild"><Bohrkern years={a.years} width={kernW} /></div>
              </section>
            {/if}
            <section bind:clientWidth={groessenW}>
              <h2>Weltgrößen</h2>
              <p class="legende">Alle im selben Maßstab. Schraffiert, wo du warst. Nur umrissen, wo du noch hinmusst.</p>
              <Groessen worlds={a.worlds} width={groessenW} />
            </section>
          </div>

          <section>
            <div class="zeile">
              <h2>{#if lands}{lands} {lands === 1 ? 'Land' : 'Länder'}{#if seasCount},<br />{seasCount} {seasCount === 1 ? 'Meer' : 'Meere'}{/if}{:else}Nichts als<br />Meer{/if}</h2>
              <p class="legende">Land ist, was du gestartet hast. Wellen warten noch. Gestrichelte Wellen liegen nicht in deiner Bibliothek.</p>
            </div>
            <div class="bild"><LandMeer analysis={a} /></div>
          </section>

          {#if a.insights.length}
            <section class="notizen" aria-label="Randnotizen">
              <Saetze insights={a.insights.slice(0, 9)} />
            </section>
          {/if}

          {#if forgotten.length}
            <section>
              <h2>Lange nicht da</h2>
              <p class="legende">{forgotten.length === 1 ? 'Diese Welt liegt' : 'Diese Welten liegen'} am längsten unberührt.</p>
              <div class="bild"><Vergessen worlds={forgotten} width={inner} /></div>
            </section>
          {/if}

          <section>
            <h2>Logbuch</h2>
            <Logbuch />
          </section>

          {#if a.others.length}
            <section>
              <h2 class="leise">Außerdem an Bord</h2>
              <Kleingedrucktes games={a.others} />
            </section>
          {/if}
        {/if}

        <button class="ende" onclick={() => atlas.back()}>
          <span>{zurueck}</span>
          <svg width="120" height="30" aria-hidden="true"><path d="M120 15H4M20 2L3 15l17 13" /></svg>
        </button>
      </div>
    </div>
  </div>
  <button class="griff" onclick={() => atlas.back()} transition:fade>{#if !atlas.touch}<kbd>Esc</kbd>{/if} {atlas.meta ? atlas.meta.short : 'Karte'}</button>
</div>

<style>
  .bogen { position: fixed; inset: 0; background: var(--orange); color: var(--tinte); z-index: 20; }
  /* paper grain, only on the orange sheets */
  .bogen::after { content: ''; position: absolute; inset: 0; pointer-events: none; opacity: .2; mix-blend-mode: multiply; background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='240' height='240'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .5 0 0 0 0 .5 0 0 0 0 .5 0 0 0 1.4 -.45'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E"); }
  .bogen :global(:focus-visible) { outline-color: var(--tinte) !important; }
  .rollen { position: absolute; inset: 0; overflow-y: auto; overflow-x: hidden; overscroll-behavior: contain; outline: none !important; scrollbar-color: var(--tinte) var(--orange); scrollbar-width: thin; }
  .blatt { container-type: inline-size; }
  .satzspiegel { margin: 0 clamp(16px, 2.8cqw, 44px); container-type: inline-size; padding-bottom: env(safe-area-inset-bottom); }

  .beispiel { position: relative; z-index: 2; font: 600 17px/1.3 var(--daten); background: var(--tinte); color: var(--orange); margin: 0 calc(-1 * clamp(16px, 2.8cqw, 44px)); padding: 10px clamp(16px, 2.8cqw, 44px); }
  .beispiel b { font: 800 20px var(--satz); margin-right: 4px; }
  .beispiel button { color: var(--knochen); border-bottom: 2px solid currentColor; margin-left: 14px; font-weight: 700; min-height: 26px; }
  .bogen .beispiel :global(:focus-visible) { outline-color: var(--orange) !important; }

  header { position: relative; padding-bottom: 30px; }
  .riese { height: calc(var(--zw) * .4); position: relative; }
  /* the ink of the digits sits between .48 and 1.06 em of their line */
  .riese :global(.zahl) { position: absolute; left: -3cqw; top: 0; margin-top: calc(var(--zw) * .04 - .46em); }
  /* these figures hang below the line */
  .riese.tief { height: calc(var(--zw) * .43); }
  .unter { position: relative; }
  .einheit { font: 800 calc(var(--zw) * .097)/1 var(--satz); letter-spacing: -.02em; }
  .woerter { font: italic 500 calc(var(--zw) * .049)/1.05 var(--satz); max-width: 14.6em; }
  .kolophon { position: absolute; right: 0; bottom: 34px; text-align: right; font: 600 18px/1.4 var(--daten); }
  .kolophon button { border-bottom: 3px solid var(--tinte); font-weight: 700; min-height: 30px; }
  @media (max-height: 500px) {
    .kolophon { bottom: 24px; font-size: 15px; }
    header { padding-bottom: 18px; }
  }
  .noch { font: 800 min(10cqw, 150px)/.95 var(--satz); letter-spacing: -.02em; padding: 60px 0 10px; max-width: 8em; }

  section { position: relative; border-top: 8px solid var(--tinte); padding: 14px 0 70px; }
  h2 { font: 800 clamp(48px, 6.4cqw, 92px)/.95 var(--satz); letter-spacing: -.015em; }
  .zeile { display: flex; justify-content: space-between; align-items: flex-end; gap: 40px; }
  .legende { font: italic 500 21px/1.3 var(--satz); max-width: 27em; margin-top: 8px; }
  .zeile .legende { padding-bottom: 6px; }
  .bild { margin-top: 26px; }
  .zwei { display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 9fr); gap: 54px; }
  .zwei.allein { grid-template-columns: minmax(0, 1fr); }
  .zwei h2 { font-size: clamp(48px, 5.3cqw, 76px); }
  .notizen { padding-top: 48px; }
  .leise { font-size: clamp(36px, 3.6cqw, 52px); }

  .ende { display: flex; width: 100%; justify-content: space-between; align-items: center; gap: 20px; background: var(--tinte); color: var(--knochen); font: 800 clamp(28px, 4cqw, 56px)/1 var(--satz); padding: 26px clamp(18px, 3cqw, 40px) 30px; margin-bottom: 24px; }
  .ende svg { width: clamp(56px, 8cqw, 120px); flex: none; }
  .ende path { stroke: var(--orange); stroke-width: 5; fill: none; }
  .ende:hover { color: var(--orange); }

  .griff { position: absolute; right: 14px; top: 4px; z-index: 3; display: flex; align-items: center; gap: 9px; min-height: 42px; padding: 0 12px; background: var(--tinte); color: var(--knochen); font: 600 16px var(--daten); }
  .griff:hover { color: var(--orange); }

  @container (max-width: 760px) {
    header { padding-bottom: 22px; }
    .riese { height: calc(var(--zw) * .46); }
    .riese.tief { height: calc(var(--zw) * .5); }
    .einheit { font-size: calc(var(--zw) * .2); }
    .woerter { font-size: calc(var(--zw) * .096); }
    .kolophon { position: static; text-align: left; margin-top: 22px; font-size: 16px; }
    @media (max-height: 500px) {
    .kolophon { bottom: 24px; font-size: 15px; }
    header { padding-bottom: 18px; }
  }
  .noch { font-size: 17cqw; }
    section { border-top-width: 6px; padding-bottom: 44px; }
    .zeile { display: block; }
    .legende { font-size: 18px; }
    .zwei { display: block; }
  }
  @media (max-width: 760px) {
    .griff { top: auto; bottom: calc(10px + env(safe-area-inset-bottom)); right: 10px; }
  }
</style>
