<!-- The sheet of the open world: arrival, at rest, at a place. The picture stays the main thing. -->
<script lang="ts">
  import { worldById } from '../worlds';
  import { stunden } from '../steam/format';
  import Kompassleiste, { type Mark } from './Kompassleiste.svelte';
  import Ortsmarken from './Ortsmarken.svelte';
  import Schnellreise from './Schnellreise.svelte';
  import Spielblatt from './Spielblatt.svelte';
  import { atlas } from './state.svelte';
  import Stimmungen from './Stimmungen.svelte';
  import { playOf } from './text';
  import Titel from './Titel.svelte';
  import Ton from './Ton.svelte';
  import { ui } from './ui.svelte';
  import Wissen from './Wissen.svelte';
  import Zeit from './Zeit.svelte';

  let width = $state(innerWidth);
  let height = $state(innerHeight);
  let hot = $state<number | null>(null);

  const id = $derived(atlas.world!);
  const m = $derived(atlas.meta!);
  const place = $derived(atlas.place === null ? null : (m.places[atlas.place] ?? null));
  const arriving = $derived(atlas.arriving);
  const resting = $derived(!arriving && !place);
  const away = $derived(atlas.view !== 'world');
  const compact = $derived(ui.compact);
  const wissen = $derived(ui.wissen && !compact && !arriving);
  const region = $derived(m.setting.split(',')[0]!);
  const neighbour = (by: number) => m.places[((atlas.place ?? 0) + by + m.places.length) % m.places.length]!.name;
  // a different fact with every visit
  const fact = $derived(m.facts.length ? m.facts[Math.floor(Math.random() * m.facts.length)] : null);

  $effect(() => {
    void id;
    hot = null;
  });

  // ---- the name: large in the middle on arrival, then it wanders to its corner

  let head = $state<HTMLElement>();
  let name = $state<HTMLElement>();
  let nameSize = $state({ x: 0, y: 0, w: 0, h: 0 });
  // the name must not travel before it has been measured
  let settled = $state(false);
  $effect(() => {
    void id;
    settled = false;
    const wait = setTimeout(() => (settled = true), 450);
    return () => clearTimeout(wait);
  });

  $effect(() => {
    if (!name || !head) return;
    const [el, box] = [name, head];
    const measure = () => (nameSize = { x: box.offsetLeft + el.offsetLeft, y: box.offsetTop + el.offsetTop, w: el.offsetWidth, h: el.offsetHeight });
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    watch.observe(box);
    measure();
    return () => watch.disconnect();
  });

  const big = $derived.by(() => {
    const { w, h } = nameSize;
    if (!w) return { scale: 1, x: 0, y: 0, bottom: height * 0.3 };
    const scale = Math.min((width * (width < 760 ? 0.9 : 0.78)) / w, (height * 0.34) / h, 4.2);
    const top = height * (compact ? 0.2 : 0.075);
    return { scale, x: (width - w * scale) / 2 - nameSize.x, y: top - nameSize.y, bottom: top + h * scale };
  });
  const nameTransform = $derived(
    arriving ? `translate(${big.x}px, ${big.y}px) scale(${big.scale})` : place && !compact ? 'translate(0, -6px) scale(.46)' : 'none',
  );
  const titleSize = $derived(compact ? (ui.flat ? 40 : Math.min(58, width * 0.15)) : Math.max(52, Math.min(82, width * 0.057, height * 0.092)));

  // ---- the band at the top

  function marks(): Mark[] {
    const world = atlas.engine.worlds.get(id);
    if (!world) return [];
    if (place) {
      const turn = world.entry.spot.ry ?? 0;
      return m.places
        .map((p, i) => ({ p, i, d: Math.hypot(p.x - place.x, p.z - place.z) }))
        .filter((q) => q.i !== atlas.place)
        .sort((a, b) => a.d - b.d)
        .map(({ p, i }) => ({ key: `${id}/${i}`, name: p.name, bearing: ((Math.atan2(p.x - place.x, place.z - p.z) * 180) / Math.PI - turn + 360) % 360, pick: () => atlas.goPlace(i) }));
    }
    return atlas.engine.neighbours(id, 40).map((n) => {
      const other = worldById.get(n.id)!.meta;
      const p = playOf(n.id);
      return {
        key: n.id,
        bearing: n.bearing,
        name: other.short,
        world: n.id,
        tint: p && !p.started ? '#9a958a' : other.tint,
        sub: p ? (p.minutes >= 60 ? stunden(p.minutes) : p.started ? 'angefangen' : 'nie gestartet') : undefined,
        pick: () => atlas.open(n.id),
      };
    });
  }
  const bandWidth = $derived(width < 760 ? width : Math.max(300, Math.min(560, width - 880)));

  // ---- the picture moves aside for large areas of text

  $effect(() => {
    const inset = atlas.engine.rig.inset;
    const want = { left: 0, right: 0, top: 0, bottom: 0 };
    if (!arriving) {
      if (ui.flat) want.right = 360 / width;
      else if (compact) want.bottom = ui.blatt ? 0.55 : 0.2;
      else if (wissen) want.right = 440 / width;
      else if (place) want.bottom = 0.16;
    }
    Object.assign(inset, want);
    return () => Object.assign(inset, { left: 0, right: 0, top: 0, bottom: 0 });
  });
</script>

<svelte:window bind:innerWidth={width} bind:innerHeight={height} />

<div class="welt" class:away class:compact class:flat={ui.flat} class:arriving class:atplace={!!place} inert={away}>
  {#if !place && !compact}<div class="scrim rest" class:on={resting}></div>{/if}
  <div class="scrim arrive" class:on={arriving}></div>
  <div class="scrim place" class:on={!!place && !arriving && !compact}></div>
  {#if compact}<div class="scrim phone" class:on={!arriving}></div>{/if}
  <div class="scrim notes" class:on={wissen}></div>

  {#if !arriving && !away}
    <Ortsmarken {hot} onhot={(i) => (hot = i)} all={!place} />
  {/if}

  {#if !arriving && !ui.flat}
    <div class="band"><Kompassleiste {marks} width={bandWidth} span={compact ? 120 : 140} small={compact} /></div>
  {/if}

  {#if arriving}
    <button class="skip-all" tabindex="-1" aria-hidden="true" onclick={() => atlas.settle(0)}></button>
  {:else}
    <button class="back hinweis aufbild" data-sperr onclick={() => (place ? atlas.goPlace(null) : atlas.go('map'))}>
      {#if !atlas.touch && !compact}<kbd>Esc</kbd>{:else}<span aria-hidden="true">‹</span>{/if}{place ? (compact ? m.short : 'Ganze Welt zeigen') : compact ? 'Karte' : 'Zurück auf die Karte'}
    </button>
  {/if}

  {#key id}
    <div class="head aufbild" bind:this={head} data-sperr={resting ? '' : undefined}>
      <h1 bind:this={name} style:transform={nameTransform} style:color={m.tint} class:hidden={compact && !!place} class:still={!settled}>
        <Titel {id} size={titleSize} max={compact ? width - (ui.flat ? 400 : 40) : 420} />
      </h1>
      {#if !arriving && !place}
        <div class="lead">
          <p class="setting">{m.setting}</p>
          {#if !compact}<p class="intro">{m.intro}</p>{/if}
        </div>
      {/if}
    </div>
  {/key}

  {#if arriving}
    <div class="region aufbild" style:top="{big.bottom + 6}px">
      <svg width="200" height="12" aria-hidden="true"><path d="M0 6H184M184 2l8 4-8 4-8-4z" /></svg>
      <p>{region}</p>
      <svg width="200" height="12" aria-hidden="true"><path d="M200 6H16M16 2l-8 4 8 4 8-4z" /></svg>
    </div>
    {#if fact}<p class="fact aufbild"><b>Während du anfliegst</b>{fact}</p>{/if}
    <button class="skip hinweis aufbild" onclick={() => atlas.settle(0)}>
      {#if atlas.touch}Überspringen{:else}<kbd>Leertaste</kbd>Überspringen{/if}
    </button>
  {:else if compact}
    <div class="mood aufbild" data-sperr><Stimmungen /><Ton bare /></div>
    <Spielblatt {place} {height} />
  {:else}
    {#if place}
      <div class="placename aufbild" data-sperr>
        <h2 class:long={place.name.length > 11} class:longest={place.name.length > 18}>{place.name}</h2>
        {#if place.orig}<p class="orig">{place.orig}</p>{/if}
        <p class="text">{place.text}</p>
      </div>
      <nav class="steps aufbild" data-sperr aria-label="Orte">
        <button class="hinweis" onclick={() => atlas.stepPlace(-1)}><kbd>Q</kbd>{neighbour(-1)}</button>
        <button class="hinweis" onclick={() => atlas.stepPlace(1)}><kbd>E</kbd>{neighbour(1)}</button>
        {#if !atlas.touch}<span class="hinweis drag"><kbd>Ziehen</kbd>Umsehen</span>{/if}
      </nav>
    {:else}
      <div class="bottom" data-sperr><Zeit /></div>
    {/if}

    {#if wissen}
      <aside class="notes aufbild" data-sperr aria-label="Wissenswertes">
        <header>
          <h2>Wissenswertes</h2>
          <button class="hinweis" onclick={() => (ui.wissen = false)}><kbd>Esc</kbd>Schließen</button>
        </header>
        <div class="scroll"><Wissen /></div>
      </aside>
    {:else}
      <aside class="travel aufbild" data-sperr>
        <h2>Schnellreise<small>{m.places.length} Orte</small></h2>
        <Schnellreise {hot} onhot={(i) => (hot = i)} />
      </aside>
      {#if !place && m.tonight.length}
        <section class="tonight aufbild" data-sperr>
          <h2>Heute Abend</h2>
          <ul>{#each m.tonight as t (t)}<li>{t}</li>{/each}</ul>
        </section>
      {/if}
    {/if}

    <div class="strip aufbild" data-sperr class:right={!!place}>
      <Stimmungen />
      <span class="keys">
        <button class="hinweis" onclick={() => atlas.tour()}><kbd>F</kbd>{atlas.touring ? 'Rundflug beenden' : 'Rundflug'}</button>
        {#if !place}<button class="hinweis" aria-pressed={wissen} onclick={() => (ui.wissen = !ui.wissen)}><kbd>I</kbd>Wissenswertes</button>{/if}
        <Ton />
      </span>
    </div>
  {/if}
</div>

<style>
  .welt { --lw: clamp(290px, 24vw, 340px); --rw: clamp(250px, 24.5vw, 352px); position: fixed; inset: 0; pointer-events: none; transition: opacity .25s var(--zug), visibility .25s; }
  .welt.away { opacity: 0; visibility: hidden; }

  .scrim { position: absolute; inset: 0; opacity: 0; transition: opacity .45s var(--zug); }
  .scrim.on { opacity: 1; }
  .scrim.rest { background:
    radial-gradient(min(720px, 55vw) min(540px, 66vh) at 0 0, rgba(7, 9, 11, .93) 30%, rgba(7, 9, 11, 0) 100%),
    radial-gradient(min(680px, 52vw) min(490px, 62vh) at 0 100%, rgba(7, 9, 11, .96) 42%, rgba(7, 9, 11, 0) 100%),
    radial-gradient(min(640px, 50vw) min(440px, 56vh) at 100% 100%, rgba(7, 9, 11, .95) 42%, rgba(7, 9, 11, 0) 100%),
    radial-gradient(min(460px, 36vw) min(640px, 76vh) at 100% 14%, rgba(7, 9, 11, .88) 34%, rgba(7, 9, 11, 0) 100%),
    linear-gradient(rgba(7, 9, 11, .75), transparent 130px),
    linear-gradient(transparent calc(100% - 100px), rgba(7, 9, 11, .85)); }
  .scrim.arrive { background: linear-gradient(rgba(7, 9, 11, .84), rgba(7, 9, 11, .62) 24%, rgba(7, 9, 11, 0) 52%), linear-gradient(transparent calc(100% - 200px), rgba(7, 9, 11, .94)); }
  .scrim.place { background:
    radial-gradient(min(940px, 70vw) min(580px, 66vh) at 0 100%, rgba(7, 9, 11, .95) 32%, transparent 100%),
    radial-gradient(520px 320px at 0 0, rgba(7, 9, 11, .9), transparent),
    radial-gradient(min(420px, 34vw) 80vh at 100% 25%, rgba(7, 9, 11, .9) 38%, transparent),
    linear-gradient(rgba(7, 9, 11, .7), transparent 130px),
    linear-gradient(transparent calc(100% - 90px), rgba(7, 9, 11, .9)); }
  .scrim.notes { background: linear-gradient(270deg, rgba(7, 9, 11, .97) 400px, rgba(7, 9, 11, .8) 460px, rgba(7, 9, 11, 0) 620px); }

  .band { position: absolute; left: 50%; top: 0; transform: translateX(-50%); animation: in .4s var(--zug) .1s both; }
  @keyframes in { from { opacity: 0; } }
  .skip-all { position: absolute; inset: 0; pointer-events: auto; }

  .welt :global(.back) { position: absolute; left: var(--rand); top: 30px; pointer-events: auto; animation: in .4s var(--zug) .15s both; }
  .head { position: absolute; left: var(--rand); top: 80px; width: 420px; }
  h1 { width: max-content; font-weight: 400; line-height: 1; transform-origin: 0 0; transition: transform .5s var(--zug), opacity .2s; animation: in .6s var(--zug) both; margin-left: -2px; }
  h1.hidden { opacity: 0; }
  h1.still { transition: none; }
  .lead { width: var(--lw); }
  .setting { font: italic 400 19px/1.3 var(--satz); letter-spacing: .07em; margin-top: 8px; text-wrap: balance; animation: rise .45s var(--zug) .12s both; }
  .intro { font: 400 18px/1.42 var(--satz); margin-top: 12px; text-wrap: pretty; animation: rise .45s var(--zug) .2s both; }
  @keyframes rise { from { opacity: 0; transform: translateY(12px); } }

  .region { position: absolute; left: 0; right: 0; display: flex; align-items: center; justify-content: center; gap: 22px; animation: in .5s var(--zug) .25s both; }
  .region p { font: italic 400 clamp(18px, 2vw, 27px)/1.2 var(--satz); letter-spacing: .22em; text-align: center; }
  .region path { stroke: var(--knochen); fill: none; }
  .fact { position: absolute; left: var(--rand); bottom: 34px; width: min(600px, calc(100% - 2 * var(--rand))); font: 400 20px/1.4 var(--satz); animation: rise .45s var(--zug) .3s both; }
  .fact b { display: block; font: italic 400 17px var(--satz); color: var(--matt); }
  .welt :global(.skip) { position: absolute; right: var(--rand); bottom: 34px; pointer-events: auto; }

  .bottom { position: absolute; left: var(--rand); bottom: 24px; width: var(--lw); animation: rise .45s var(--zug) .22s both; }

  .travel { position: absolute; right: calc(var(--rand) - 8px); top: 88px; bottom: 300px; display: flex; flex-direction: column; width: min(232px, var(--rw)); animation: slide .45s var(--zug) .14s both; }
  .atplace .travel { bottom: 90px; }
  @keyframes slide { from { opacity: 0; transform: translateX(18px); } }
  .travel h2 { display: flex; justify-content: space-between; align-items: baseline; font: 600 25px var(--satz); padding-bottom: 7px; border-bottom: 1.5px solid var(--knochen); margin-bottom: 5px; }
  .travel h2 small { font: 500 14px var(--daten); color: var(--matt); }

  .tonight { position: absolute; right: var(--rand); bottom: 24px; width: var(--rw); animation: rise .45s var(--zug) .3s both; }
  .tonight h2 { font: italic 400 30px/1 var(--satz); margin-bottom: 10px; }
  .tonight li { position: relative; padding: 9px 0 9px 28px; border-top: 1px solid rgba(230, 224, 211, .3); font-weight: 500; font-size: 18px; line-height: 1.26; text-wrap: balance; }
  .tonight li::before { content: ''; position: absolute; left: 3px; top: 15px; width: 8px; height: 8px; border: 1.5px solid var(--knochen); transform: rotate(45deg); }
  .tonight li:first-child::before { background: var(--orange); border-color: var(--orange); }

  .strip { position: absolute; left: calc(var(--rand) + var(--lw) + 20px); right: calc(var(--rand) + var(--rw) + 20px); bottom: 20px; display: flex; flex-wrap: wrap; justify-content: center; align-items: center; column-gap: 26px; row-gap: 4px; animation: rise .45s var(--zug) .36s both; }
  .keys { display: flex; gap: 26px; pointer-events: auto; }
  .strip.right { left: auto; right: var(--rand); flex-wrap: nowrap; }

  .placename { position: absolute; left: var(--rand); bottom: 74px; width: min(640px, 52vw); animation: rise .45s var(--zug) .1s both; }
  .placename h2 { font: 600 clamp(72px, min(11.4vw, 18vh), 176px)/.9 var(--satz); letter-spacing: -.012em; margin-left: -4px; overflow-wrap: break-word; hyphens: auto; }
  .placename h2.long { font-size: clamp(56px, min(8vw, 13vh), 120px); line-height: .94; }
  .placename h2.longest { font-size: clamp(46px, min(5.8vw, 10vh), 88px); line-height: 1; }
  .orig { font: italic 400 clamp(21px, 2.1vw, 30px) var(--satz); letter-spacing: .14em; margin-top: 8px; }
  .text { font: 400 22px/1.42 var(--satz); width: min(520px, 100%); margin-top: 12px; text-wrap: pretty; }
  .steps { position: absolute; left: var(--rand); bottom: 20px; display: flex; gap: 30px; pointer-events: auto; }

  aside.notes { position: absolute; right: 0; top: 0; bottom: 0; width: 440px; padding: 24px var(--rand) 0 24px; display: flex; flex-direction: column; pointer-events: auto; animation: slide .4s var(--zug) both; }
  .notes header { display: flex; justify-content: space-between; align-items: flex-end; gap: 12px; padding-bottom: 8px; border-bottom: 1.5px solid var(--knochen); margin-bottom: 14px; }
  .notes h2 { font: italic 400 32px/1 var(--satz); }
  .scroll { flex: 1; overflow-y: auto; padding: 0 6px 30px 0; scrollbar-width: thin; scrollbar-color: rgba(230, 224, 211, .35) transparent; }

  @media (max-height: 780px) {
    .travel { --row: 25px; top: 76px; bottom: 208px; }
    .atplace .travel { bottom: 76px; }
    .travel h2 { font-size: 21px; }
    .tonight li:not(:first-child) { display: none; }
    .tonight h2 { font-size: 25px; }
    .head { top: 68px; }
    .welt :global(.back) { top: 20px; }
    .setting { margin-top: 4px; }
    .intro { font-size: 17px; line-height: 1.36; margin-top: 8px; }
    .bottom { --num: 88px; bottom: 16px; }
    .bottom :global(.ruler) { margin-top: 12px; }
    .bottom :global(.los) { height: 58px; margin-top: 10px; }
  }
  @media (max-width: 1180px) and (min-width: 760px) {
    .drag { display: none; }
    .strip.right { left: auto; bottom: 20px; }
    :global(#ui) .strip :global(.wahl button) { font-size: 16px; padding-inline: 6px; }
  }
  /* no room for the keys between the columns: they take the right half, "Heute Abend" moves above them */
  @media (max-width: 1000px) and (min-width: 760px) {
    .strip:not(.right) { right: var(--rand); justify-content: flex-end; }
    .tonight { bottom: 104px; }
    .travel { bottom: 384px; }
  }
  @media (max-width: 1000px) and (min-width: 760px) and (max-height: 780px) {
    .travel { bottom: 246px; }
  }
  @media (min-width: 1900px) {
    .intro { font-size: 20px; }
    .welt { --lw: 400px; --rw: 390px; }
  }

  /* phone */
  .compact .head { left: 20px; right: 20px; width: auto; top: calc(126px + env(safe-area-inset-top)); }
  .compact .lead { width: auto; }
  .compact .setting { font-size: 16px; margin-top: 2px; }
  .compact .band { top: env(safe-area-inset-top); }
  .compact :global(.back) { left: 16px; top: calc(76px + env(safe-area-inset-top)); min-height: 44px; font-weight: 600; }
  .mood { position: absolute; right: 8px; top: calc(76px + env(safe-area-inset-top)); display: flex; }
  :global(#ui) .mood :global(.wahl button) { min-height: 44px; font-size: 16px; }
  :global(#ui) .mood :global(.wahl button[aria-pressed='false']) { font-size: 0; gap: 0; padding-inline: 13px; min-width: 44px; justify-content: center; }
  .scrim.phone { background: linear-gradient(rgba(7, 9, 11, .92), rgba(7, 9, 11, .62) 240px, rgba(7, 9, 11, 0) 380px), linear-gradient(transparent calc(100% - 420px), rgba(7, 9, 11, .9) calc(100% - 250px)); }
  .compact .fact { bottom: 80px; left: 20px; width: calc(100% - 40px); font-size: 18px; }
  .compact :global(.skip) { right: 20px; bottom: 24px; min-height: 44px; }
  .compact .region { gap: 10px; }
  .compact .region svg { display: none; }
  .compact .region p { padding: 0 20px; }

  .flat .head { top: calc(56px + env(safe-area-inset-top)); left: 24px; width: auto; right: 380px; }
  .flat :global(.back) { left: 24px; top: 10px; }
  .flat .mood { right: auto; left: 16px; top: auto; bottom: calc(10px + env(safe-area-inset-bottom)); }
  .flat .scrim.phone { background: linear-gradient(rgba(7, 9, 11, .85), rgba(7, 9, 11, 0) 180px), linear-gradient(270deg, rgba(7, 9, 11, .95) 360px, rgba(7, 9, 11, 0) 440px), linear-gradient(transparent calc(100% - 90px), rgba(7, 9, 11, .85)); }
  .flat.arriving .fact { bottom: 20px; }
</style>
