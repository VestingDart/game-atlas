<script lang="ts">
  /** Connecting Steam, set like clearing a ship into harbour. */
  import { fade } from 'svelte/transition';
  import Liegeplatz from './hafen/Liegeplatz.svelte';
  import Manifest from './hafen/Manifest.svelte';
  import { atlas } from './state.svelte';

  type Where = 'stand' | 'konto' | 'schluessel' | 'datei';

  let where = $state<Where | null>(null);
  let profile = $state('');
  let key = $state('');
  let dragging = $state(false);
  let wide = $state(0);
  let sheet = $state<HTMLElement>();

  const steam = $derived(atlas.status?.steam);
  const lying = $derived(atlas.status?.problem && atlas.status.problem !== atlas.problem ? atlas.status.problem : null);
  const zurueck = $derived(atlas.meta ? `Zurück nach ${atlas.meta.short}` : 'Zurück auf die Karte');

  function read(file: File) {
    where = 'datei';
    void atlas.readFile(file);
  }
  function choose(account: string) {
    where = 'konto';
    void atlas.configure({ account });
  }
  async function store(e: SubmitEvent) {
    e.preventDefault();
    where = 'schluessel';
    const done = await atlas.configure({ ...(profile.trim() && { profile: profile.trim() }), ...(key.trim() && { key: key.trim() }) });
    if (done) key = '';
  }
  function refresh() {
    where = 'stand';
    void atlas.refresh();
  }

  function over(e: DragEvent) {
    if (!e.dataTransfer?.types.includes('Files')) return;
    e.preventDefault();
    dragging = true;
  }
  function drop(e: DragEvent) {
    e.preventDefault();
    dragging = false;
    const file = e.dataTransfer?.files[0];
    if (file) read(file);
  }

  // the chart moves into the free half, so one sees the islands take colour
  $effect(() => {
    atlas.engine.rig.inset.left = wide > 1100 && sheet ? sheet.offsetWidth / wide : 0;
    return () => (atlas.engine.rig.inset.left = 0);
  });
  $effect(() => sheet?.focus({ preventScroll: true }));
</script>

<svelte:window bind:innerWidth={wide} ondragover={over} ondrop={drop} ondragleave={(e) => !e.relatedTarget && (dragging = false)} />

{#snippet fehler(at: Where)}
  {#if atlas.problem && where === at}<p class="fehler" role="alert">{atlas.problem}</p>{/if}
  {#if atlas.busy && where === at}<p class="liest" role="status">Der Atlas liest.</p>{/if}
{/snippet}

<div class="hafen" class:zieht={dragging} transition:fade={{ duration: 200 }}>
  <div class="bogen" bind:this={sheet} tabindex="-1" role="region" aria-label="Steam verbinden">
    <button class="zurueck hinweis" onclick={() => atlas.back()}>{#if !atlas.touch}<kbd>Esc</kbd>{/if} {zurueck}</button>

    <header>
      <h1>Einklarieren</h1>
      <p>Zeig dem Atlas deine Papiere, dann färbt er ein, wo du schon warst.</p>
    </header>

    {#if atlas.problem && !where}<p class="fehler" role="alert">{atlas.problem}</p>{/if}
    {#if lying}<p class="fehler">{lying}</p>{/if}

    <section class="stand">
      {#if atlas.library}
        <Manifest />
        <div class="tun">
          {#if atlas.source === 'steam'}<button onclick={refresh} disabled={atlas.busy}>Neu einlesen</button>{/if}
          <button onclick={() => atlas.forget()}>{atlas.source === 'example' ? 'Beispielspieler verabschieden' : 'Trennen'}</button>
          <button class="weiter" onclick={() => atlas.go('report')}>Zur Auswertung</button>
        </div>
        {@render fehler('stand')}
      {:else}
        <p class="nichts">Noch liegt nichts an. Die Karte zeigt jede Welt in Farbe, nur deine Stunden fehlen.</p>
        {#if atlas.busy && !where}<p class="liest" role="status">Der Atlas liest.</p>{/if}
      {/if}
    </section>

    {#if atlas.server}
      <section>
        <h2>Auf diesem Rechner</h2>
        {#if steam?.found}
          <p class="text">Steam gefunden in <code>{steam.path}</code></p>
          {#if steam.accounts.length}
            <ul class="konten">
              {#each steam.accounts as a (a.id)}
                {@const on = atlas.status?.account === a.id && atlas.source === 'steam'}
                <li>
                  <button aria-pressed={on} disabled={atlas.busy} onclick={() => choose(a.id)}>
                    <i aria-hidden="true"></i>
                    <b>{a.name}</b>
                    <span>{on ? 'an Bord' : a.recent ? 'zuletzt angemeldet' : 'dieses Konto lesen'}</span>
                  </button>
                </li>
              {/each}
            </ul>
          {:else}
            <p class="text">In diesem Ordner war noch nie jemand angemeldet. Starte Steam einmal und lies dann neu ein.</p>
          {/if}
        {:else}
          <p class="text">Hier liegt kein Steam-Ordner, den der Atlas kennt. Du kannst deine Bibliothek unten mit einem Schlüssel holen oder eine Datei anlegen.</p>
        {/if}
        {@render fehler('konto')}
      </section>

      <section>
        <h2>Die ganze Bibliothek <small>freiwillig</small></h2>
        <p class="text">Mit einem eigenen Steam-Web-API-Schlüssel sieht der Atlas auch Spiele, die nie auf diesem Rechner waren, und deine Errungenschaften. Den Schlüssel gibt dir Steam unter <a href="https://steamcommunity.com/dev/apikey" target="_blank" rel="noopener">steamcommunity.com/dev/apikey</a>. Er bleibt in einer Datei auf diesem Rechner und geht von hier nur an Steam. Diese Seite erfährt nur, dass es ihn gibt.</p>
        {#if atlas.status?.key}
          <p class="hinterlegt">Ein Schlüssel ist hinterlegt. <button onclick={() => atlas.removeKey()}>Schlüssel löschen</button></p>
        {/if}
        <form onsubmit={store}>
          <label>
            <span>SteamID, Profil-Link oder Kurzname</span>
            <input bind:value={profile} autocomplete="off" spellcheck="false" placeholder={atlas.status?.account ?? 'steamcommunity.com/id/…'} />
          </label>
          <label>
            <span>{atlas.status?.key ? 'Neuer Schlüssel' : 'Schlüssel'}</span>
            <input type="password" bind:value={key} autocomplete="off" spellcheck="false" />
          </label>
          <button class="voll" disabled={atlas.busy || (!key.trim() && !profile.trim())}>{key.trim() || !profile.trim() ? 'Schlüssel hinterlegen' : 'Profil lesen'}</button>
        </form>
        {@render fehler('schluessel')}
      </section>

      <section>
        <h2>Von einem anderen Rechner</h2>
        <Liegeplatz onread={read} />
        {@render fehler('datei')}
      </section>
    {:else}
      <section>
        <h2>Eine Datei genügt</h2>
        <Liegeplatz onread={read} />
        {@render fehler('datei')}
      </section>

      <section>
        <h2>Mit dem kleinen Programm</h2>
        <p class="text">Läuft der Atlas auf deinem eigenen Rechner, findet er Steam von selbst, schreibt ein Logbuch und startet deine Spiele. Lade dir den Ordner des Atlas, installiere <b>Node.js 22.18</b> oder neuer und öffne darin mit Doppelklick <code>start.bat</code> (Windows), <code>start.command</code> (macOS) oder <code>start.sh</code> (Linux). Der Atlas öffnet sich dann im Browser unter <code>127.0.0.1:4747</code>.</p>
      </section>
    {/if}

    {#if atlas.source !== 'example'}
      <section class="probe">
        <h2>Nur mal schauen</h2>
        <p class="text">Ein Spieler, den es nicht gibt, mit ein paar tausend Stunden. Überall steht dabei, dass er erfunden ist.</p>
        <button class="linie" onclick={() => { where = 'stand'; atlas.example(); }}>Beispielspieler ansehen</button>
      </section>
    {/if}

    <footer>
      <p>Game Atlas ist ein Fan-Projekt ohne Verbindung zu den Studios, Verlagen oder zu Valve. Steam und alle Spieltitel sind Marken ihrer jeweiligen Inhaber.</p>
      <p>Höhendaten: Mapzen und Tilezen, Terrain Tiles auf AWS. <a href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md" target="_blank" rel="noopener">Die Quellen im Einzelnen</a>.</p>
      <p>Die Schriften stehen unter der SIL Open Font License.</p>
    </footer>
  </div>
</div>

<style>
  .hafen { position: fixed; inset: 0; pointer-events: none; }
  .bogen { pointer-events: auto; position: absolute; inset: 0 auto 0 0; width: min(760px, 100%); overflow-y: auto; overscroll-behavior: contain; outline: none !important; background: rgba(9, 13, 16, .97); border-right: 1px solid rgba(230, 224, 211, .5); padding: 22px clamp(18px, 4vw, 64px) calc(30px + env(safe-area-inset-bottom)); scrollbar-width: thin; scrollbar-color: var(--matt) transparent; }
  /* a chart edge: the chequered scale runs down the fold */
  .hafen::before { content: ''; position: absolute; top: 0; bottom: 0; left: min(760px, 100%); width: 7px; background: repeating-linear-gradient(180deg, var(--knochen) 0 40px, transparent 40px 80px); opacity: .7; }

  header { margin: 26px 0 30px; }
  h1 { font: 800 clamp(52px, 7vw, 92px)/.95 var(--satz); letter-spacing: -.015em; }
  header p { font: italic 500 22px/1.3 var(--satz); max-width: 24em; margin-top: 8px; }

  section { border-top: 1px solid rgba(230, 224, 211, .5); padding: 20px 0 30px; }
  .stand { border-top: 4px solid var(--knochen); }
  h2 { font: 700 31px/1.1 var(--satz); margin-bottom: 10px; }
  h2 small { font: italic 500 17px var(--satz); color: var(--matt); margin-left: 8px; }
  .text { font: 500 17px/1.45 var(--daten); max-width: 36em; }
  .text a, footer a { border-bottom: 2px solid var(--orange); }
  code { font: 700 17px var(--daten); letter-spacing: .02em; overflow-wrap: anywhere; }
  .nichts { font: 500 23px/1.3 var(--satz); max-width: 26em; }

  .tun { display: flex; flex-wrap: wrap; gap: 6px 28px; align-items: center; margin-top: 18px; }
  .tun button, .linie, .hinterlegt button { font: 700 18px var(--daten); min-height: 44px; border-bottom: 2px solid rgba(230, 224, 211, .6); }
  .tun button:hover, .linie:hover, .hinterlegt button:hover { border-bottom-color: var(--orange); color: #fff; }
  .tun .weiter { margin-left: auto; border-bottom: 3px solid var(--orange); }
  .linie { margin-top: 12px; }
  button:disabled { opacity: .45; cursor: default; }

  .konten { list-style: none; margin-top: 14px; }
  .konten button { display: grid; grid-template-columns: 22px 1fr auto; align-items: center; column-gap: 10px; width: 100%; min-height: 54px; border-bottom: 1px solid rgba(230, 224, 211, .25); }
  .konten i { width: 11px; height: 11px; rotate: 45deg; border: 1.5px solid var(--knochen); justify-self: center; }
  .konten button[aria-pressed='true'] i { background: var(--orange); border-color: var(--orange); }
  .konten b { font: 700 23px var(--satz); overflow-wrap: anywhere; }
  .konten span { font: 600 16px var(--daten); color: var(--matt); }
  .konten button:hover span { color: var(--orange); }

  .hinterlegt { font: 600 18px var(--daten); margin-top: 14px; display: flex; flex-wrap: wrap; gap: 4px 20px; align-items: center; }
  form { display: grid; gap: 14px; margin-top: 18px; max-width: 460px; }
  label span { display: block; font: italic 500 18px var(--satz); color: var(--matt); }
  input { width: 100%; font: 600 20px var(--daten); min-height: 44px; border-bottom: 2px solid var(--knochen); }
  input::placeholder { color: rgba(230, 224, 211, .38); }
  input:focus { border-bottom: 4px solid var(--orange); padding-top: 2px; outline: none !important; }
  .voll { justify-self: start; background: var(--orange); color: var(--tinte); font: 800 23px var(--satz); padding: 0 24px; min-height: 52px; }

  .fehler { font: 600 18px/1.35 var(--daten); margin: 14px 0; padding: 12px 16px; background: var(--orange); color: var(--tinte); max-width: 36em; }
  .liest { font: italic 500 19px var(--satz); margin-top: 14px; padding-bottom: 8px; width: 12em; background: linear-gradient(90deg, var(--orange) 40%, transparent 0) repeat-x bottom / 24px 3px; animation: ziehen .5s linear infinite; }
  @keyframes ziehen { to { background-position-x: 24px; } }

  footer { border-top: 4px solid var(--knochen); padding-top: 16px; font: 500 15px/1.45 var(--daten); color: var(--matt); }
  footer p { margin-bottom: 8px; max-width: 40em; }

  @media (max-width: 760px) {
    .hafen::before { display: none; }
    .bogen { border-right: 0; padding-top: max(10px, env(safe-area-inset-top)); }
    header { margin: 14px 0 22px; }
    header p { font-size: 19px; }
    .tun .weiter { margin-left: 0; }
  }
</style>
