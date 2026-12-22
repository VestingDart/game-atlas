<script lang="ts">
  /** "Was spiele ich heute?": the needle says what one is in the mood for, the atlas names a world and sails there. */
  import { fade } from 'svelte/transition';
  import { suggest, type Wish } from '../steam/analyse';
  import { worldById } from '../worlds';
  import Mehr from './kompass/Mehr.svelte';
  import Rose, { type Kurs } from './kompass/Rose.svelte';
  import Wahl from './kompass/Wahl.svelte';
  import { atlas, GAMES } from './state.svelte';
  import { zufall } from './tafel/stift';
  import Titel from './Titel.svelte';

  type Company = 'solo' | 'koop' | 'egal';

  const loaded = GAMES.filter((g) => atlas.engine.worlds.has(g.id));

  // every day the needle starts somewhere else
  const day = new Date().toDateString();
  const dice = zufall(day);
  const start = { a: dice() * Math.PI * 2, l: 0.45 + dice() * 0.35 };

  let kurs = $state<Kurs>({ tension: Math.sin(start.a) * start.l, story: Math.cos(start.a) * start.l });
  let mode = $state<Wish['mode']>('egal');
  let company = $state<Company>('egal');
  let seed = $state(Math.floor(dice() * 1000));
  let skipped = $state<string[]>([]);
  let forced = $state<string | null>(null);
  let open = $state(false);
  let wide = $state(0);
  let high = $state(0);

  const phone = $derived(wide < 760 && high > wide);
  const low = $derived(!phone && high < 620);
  // not high enough for the whole column: tighter, and the harbours lose their second line
  const tight = $derived(!phone && !low && high < 840);

  const list = $derived(
    suggest(loaded, atlas.analysis, {
      ...kurs,
      mode: atlas.analysis ? mode : 'egal',
      ...(company !== 'egal' && { company }),
      seed,
    }),
  );
  const left = $derived(list.filter((s) => !skipped.includes(s.id)));
  const pick = $derived(list.find((s) => s.id === forced) ?? left[0] ?? list[0]);
  const others = $derived(left.filter((s) => s.id !== pick?.id).slice(0, 2));
  const meta = $derived(pick ? worldById.get(pick.id)!.meta : null);
  const play = $derived(pick ? atlas.analysis?.worlds[pick.id] : undefined);

  function fresh() {
    forced = null;
    skipped = [];
  }
  function turn(k: Kurs) {
    kurs = k;
    open = false;
    fresh();
  }
  function take(id: string) {
    const c = worldById.get(id)!.meta.compass;
    kurs = { tension: c.tension, story: c.story };
    skipped = [];
    forced = id;
    open = false;
  }
  function again() {
    if (!pick) return;
    // after a dozen refusals it starts over
    skipped = skipped.length > 11 ? [pick.id] : [...skipped, pick.id];
    forced = null;
    seed++;
  }
  const fly = () => pick && atlas.open(pick.id);

  function steer(e: KeyboardEvent) {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.target instanceof HTMLInputElement) return;
    const a = Math.atan2(kurs.tension, kurs.story);
    const l = Math.min(1, Math.hypot(kurs.tension, kurs.story));
    const step = { ArrowLeft: [-Math.PI / 12, 0], ArrowRight: [Math.PI / 12, 0], ArrowUp: [0, 0.2], ArrowDown: [0, -0.2] }[e.key];
    if (!step) return;
    e.preventDefault();
    const na = a + step[0]!;
    const nl = Math.min(1, Math.max(0.2, l + step[1]!));
    turn({ tension: Math.sin(na) * nl, story: Math.cos(na) * nl });
  }

  // the chart below glides to the harbour, but not on every twitch of the needle
  let buehne = $state<HTMLElement>();
  let feld = $state<HTMLElement>();
  let kopf = $state<HTMLElement>();
  let titel = $state<HTMLElement>();
  $effect(() => {
    const id = pick?.id;
    void [wide, high];
    if (!id || !buehne) return;
    const t = setTimeout(() => {
      const inset = atlas.engine.rig.inset;
      const rose = feld?.getBoundingClientRect();
      const head = (phone ? titel : kopf)?.getBoundingClientRect();
      if (phone) Object.assign(inset, { left: 0, right: 0, top: (head?.bottom ?? 0) / high, bottom: 1 - (rose?.top ?? high) / high });
      else Object.assign(inset, { left: rose ? (rose.left + rose.width * 0.9) / wide : 0, right: (head ? wide - head.left : 0) / wide, top: 0, bottom: 0 });
      atlas.point(id);
    }, 260);
    return () => clearTimeout(t);
  });
  $effect(() => () => Object.assign(atlas.engine.rig.inset, { left: 0, right: 0, top: 0, bottom: 0 }));
</script>

<svelte:window onkeydown={steer} bind:innerWidth={wide} bind:innerHeight={high} />

<div class="kompass" class:phone class:low class:tight bind:this={buehne} transition:fade={{ duration: 220 }}>
  <div class="oben aufbild">
    <button class="hinweis" onclick={() => atlas.back()}>{#if !atlas.touch}<kbd>Esc</kbd>{/if} Zurück auf die Karte</button>
    <h1>Was spiele ich heute?</h1>
    {#if atlas.source === 'example'}<p class="beispiel">Beispielspieler</p>{/if}
  </div>

  <div class="steuer">
    <div class="feld" bind:this={feld}>
      <Rose {kurs} ids={loaded.map((g) => g.id)} chosen={pick?.id ?? ''} others={others.map((o) => o.id)} onturn={turn} onpick={take} onfly={fly} />
    </div>
    <div class="schalter">
      {#if atlas.analysis}
        <Wahl label="Weiterspielen oder etwas Neues" value={mode} options={[{ value: 'weiter', text: 'weiterspielen' }, { value: 'neu', text: 'etwas Neues' }, { value: 'egal', text: 'egal' }]} onchange={(v) => ((mode = v), fresh())} />
      {/if}
      <Wahl label="Allein oder zu mehreren" value={company} options={[{ value: 'solo', text: 'allein' }, { value: 'koop', text: 'zu mehreren' }, { value: 'egal', text: 'egal' }]} onchange={(v) => ((company = v), fresh())} />
      {#if !atlas.analysis && !phone}
        <p class="ohne aufbild">Mit Steam weiß der Atlas, was du angefangen hast. <button onclick={() => atlas.go('steam')}>Steam verbinden</button></p>
      {/if}
    </div>
  </div>

  {#if pick && meta}
    <div class="ziel" bind:this={kopf} aria-live="polite">
      <div class="kopfteil aufbild" bind:this={titel}>
        <p class="anrede">Heute Abend</p>
        {#key pick.id}
          <div class="name" in:fade={{ duration: 260 }}>
            <Titel id={pick.id} size={phone ? 50 : low ? 46 : Math.min(92, wide * 0.058, high * 0.084)} max={phone ? wide - 32 : Math.min(470, wide * 0.31)} color={meta.tint} align="left" />
          </div>
        {/key}
        <p class="warum">{pick.why}</p>
        {#if play && !play.owned}<p class="fehlt">Noch nicht in deiner Bibliothek.</p>{/if}
      </div>
      <div class="tun">
        <button class="los" onclick={fly}><span>Hinfliegen</span>{#if !atlas.touch}<span class="taste"><kbd>Enter</kbd> auf der Rose</span>{/if}</button>
        <button class="anders aufbild" onclick={again}>
          <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true"><path d="M13 2L23 7.5V18.5L13 24L3 18.5V7.5ZM3 7.5L13 13L23 7.5M13 13V24" /><path class="auge" d="M13 7.5h.1M7 14h.1M9.5 19h.1M19 15.5h.1" /></svg>
          Etwas anderes
        </button>
      </div>
      {#if !phone && !low}
        <div class="mehr"><Mehr id={pick.id} {others} onpick={take} /></div>
      {:else}
        <button class="auf aufbild" aria-expanded={open} onclick={() => (open = !open)}>{open ? 'Zurück zur Rose' : 'Was tun, und was sonst'}</button>
      {/if}
    </div>
    {#if open && (phone || low)}
      <div class="blatt" transition:fade={{ duration: 160 }}>
        <Mehr id={pick.id} {others} onpick={take} />
        <button class="zu" onclick={() => (open = false)}>Zurück zur Rose</button>
      </div>
    {/if}
  {/if}
</div>

<style>
  .kompass { position: fixed; inset: 0; pointer-events: none; }
  /* the night closes in from both sides, the harbour stays in the middle */
  .kompass::before { content: ''; position: absolute; inset: 0; background: linear-gradient(90deg, rgba(7, 9, 11, .95) 0%, rgba(7, 9, 11, .86) 32%, rgba(7, 9, 11, 0) 50%, rgba(7, 9, 11, 0) 56%, rgba(7, 9, 11, .93) 66%, rgba(7, 9, 11, .97) 100%); }

  .oben { position: absolute; left: var(--rand); top: 22px; display: flex; flex-direction: column; align-items: flex-start; gap: 10px; z-index: 1; }
  .oben button { pointer-events: auto; }
  h1 { font: 600 clamp(32px, 3.3vw, 62px)/1 var(--satz); letter-spacing: -.005em; }
  .beispiel { font: italic 500 18px var(--satz); color: var(--orange); }

  .steuer { position: absolute; left: var(--rand); bottom: 26px; width: min(47vw, calc((100vh - 270px) * 1.2)); display: flex; flex-direction: column; align-items: center; gap: 14px; }
  .steuer::before { content: ''; position: absolute; inset: -6% -18% -26px -20%; background: radial-gradient(closest-side, rgba(7, 9, 11, .9) 40%, rgba(7, 9, 11, 0)); }
  .feld { position: relative; width: 100%; aspect-ratio: 732 / 612; }
  .schalter { position: relative; }
  .schalter { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px 34px; }
  .ohne { flex-basis: 100%; text-align: center; font: 500 16px var(--daten); }
  .ohne button { pointer-events: auto; border-bottom: 2px solid var(--orange); font-weight: 700; margin-left: 6px; min-height: 28px; }

  .ziel { position: absolute; right: var(--rand); top: 50%; translate: 0 -50%; width: min(470px, 31vw); max-height: calc(100% - 40px); overflow-y: auto; scrollbar-width: none; padding: 4px; }
  .anrede { font: italic 500 24px/1 var(--satz); color: var(--knochen); margin-bottom: 14px; }
  .name { line-height: 1; min-height: 1em; }
  .warum { font: 500 21px/1.32 var(--satz); margin-top: 16px; max-width: 24em; }
  .fehlt { font: 600 15px var(--daten); color: var(--matt); margin-top: 4px; }
  .tun { display: flex; flex-direction: column; align-items: flex-start; gap: 6px; margin-top: 22px; }
  .los { pointer-events: auto; display: flex; align-items: center; justify-content: space-between; width: min(100%, 360px); min-height: 66px; padding: 0 20px; background: var(--orange); color: var(--tinte); font: 800 30px var(--satz); }
  .los:hover { background: #ff7420; }
  .taste { display: flex; align-items: center; gap: 8px; font: 600 14px var(--daten); }
  .los kbd { color: var(--tinte); border-color: var(--tinte); background: transparent; }
  .anders { pointer-events: auto; display: flex; align-items: center; gap: 10px; min-height: 44px; font: 600 18px var(--daten); }
  .anders svg { fill: none; stroke: var(--knochen); stroke-width: 1.4; stroke-linejoin: round; transition: rotate .4s var(--zug); }
  .anders .auge { stroke-width: 2.6; stroke-linecap: round; }
  .anders:hover svg { rotate: 60deg; stroke: var(--orange); }
  .mehr { margin-top: 24px; }
  .auf { pointer-events: auto; min-height: 44px; font: 600 18px var(--daten); border-bottom: 2px solid var(--orange); }

  .blatt { position: absolute; z-index: 2; right: 0; bottom: 0; width: min(100%, 440px); max-height: 100%; overflow-y: auto; pointer-events: auto; background: rgba(7, 9, 11, .97); padding: 22px var(--rand) calc(20px + env(safe-area-inset-bottom)); border-top: 2px solid var(--orange); }
  .zu { display: block; margin-top: 18px; min-height: 48px; width: 100%; font: 700 20px var(--satz); border-top: 1px solid var(--knochen); }

  /* on large screens everything grows */
  @media (min-width: 2000px) and (min-height: 1100px) {
    .ziel, .oben, .steuer .schalter { zoom: 1.35; }
  }

  .low .oben { top: 10px; gap: 2px; }
  .low h1 { font-size: 30px; }
  .low .steuer { bottom: 6px; width: min(46vw, calc((100vh - 190px) * 1.2)); gap: 0; }
  .low .schalter { flex-direction: column; gap: 6px; white-space: nowrap; }
  .low .schalter :global(button) { font-size: 15px; padding: 0 7px; min-height: 36px; }
  .low .ziel { width: min(400px, 40vw); }
  .low .anrede { font-size: 18px; margin-bottom: 6px; }
  .low .warum { font-size: 17px; margin-top: 8px; }
  .low .tun { margin-top: 10px; }
  .low .los { min-height: 52px; font-size: 25px; }

  .tight .anrede { font-size: 20px; margin-bottom: 8px; }
  .tight .warum { font-size: 18px; margin-top: 10px; }
  .tight .tun { margin-top: 14px; gap: 2px; }
  .tight .los { min-height: 54px; font-size: 26px; }
  .tight .mehr { margin-top: 10px; }
  .tight .mehr :global(li) { font-size: 16px; padding-block: 5px; }
  .tight .mehr :global(li::before) { top: 10px; }
  .tight .mehr :global(h3) { font-size: 20px; padding-bottom: 5px; }
  .tight .mehr :global(.haefen) { margin-top: 14px; }
  .tight .mehr :global(.haefen button) { padding-block: 5px; min-height: 0; }
  .tight .mehr :global(.haefen b) { font-size: 19px; }
  .tight .mehr :global(.haefen span) { -webkit-line-clamp: 1; line-clamp: 1; }

  .phone::before { background: linear-gradient(180deg, rgba(7, 9, 11, .95) 0%, rgba(7, 9, 11, .82) 24%, rgba(7, 9, 11, 0) 38%, rgba(7, 9, 11, 0) 48%, rgba(7, 9, 11, .88) 62%, rgba(7, 9, 11, .97) 100%); }
  .phone .oben { left: 16px; top: max(8px, env(safe-area-inset-top)); gap: 0; }
  .phone .oben .hinweis { min-height: 44px; }
  .phone h1 { font-size: 27px; }
  .phone .beispiel { font-size: 16px; }
  .phone .ziel { position: static; translate: none; width: auto; max-height: none; padding: 0; }
  .phone .kopfteil { position: absolute; left: 16px; right: 16px; top: 104px; }
  .phone .anrede { font-size: 18px; margin-bottom: 6px; }
  .phone .warum { font-size: 17px; margin-top: 8px; }
  .phone .tun { position: absolute; left: 16px; right: 16px; bottom: calc(10px + env(safe-area-inset-bottom)); flex-direction: column-reverse; align-items: stretch; margin: 0; gap: 0; }
  .phone .los { width: 100%; min-height: 58px; justify-content: center; gap: 18px; font-size: 27px; }
  .phone .anders { align-self: flex-start; }
  .phone .auf { position: absolute; right: 16px; bottom: calc(68px + env(safe-area-inset-bottom)); }
  .phone .steuer { left: 0; right: 0; width: auto; bottom: calc(120px + env(safe-area-inset-bottom)); gap: 6px; }
  .phone .feld { width: min(100%, 41vh); }
  .phone .schalter { gap: 4px; flex-direction: column; }
  .phone .blatt { width: 100%; max-height: 78%; }
  .phone .schalter :global(button) { font-size: 17px; }
</style>
