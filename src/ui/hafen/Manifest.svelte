<script lang="ts">
  /** What is on board right now, written up like a ship's papers. */
  import { datum, zahl } from '../../steam/format';
  import { atlas } from '../state.svelte';

  const SOURCES = {
    'steam-ordner': 'Steam-Ordner auf diesem Rechner',
    web: 'Steam-Web-API',
    'steam-ordner+web': 'Steam-Ordner und Web-API',
    datei: 'Datei localconfig.vdf',
    beispiel: 'Beispielspieler, alles erfunden',
  } as const;

  const lib = $derived(atlas.library!);
  const worlds = $derived(Object.values(atlas.analysis?.worlds ?? {}).filter((w) => w.owned).length);
  const read = $derived(new Date(lib.at));
  const time = $derived(`${read.getHours()}:${String(read.getMinutes()).padStart(2, '0')} Uhr`);

  const rows = $derived<[string, string][]>([
    ['Unter dem Namen', lib.player?.name ?? 'ohne Namen'],
    ['Herkunft', SOURCES[lib.source]],
    ['An Bord', `${lib.games.length === 1 ? 'ein Spiel' : `${zahl(lib.games.length)} Spiele`}, davon ${zahl(worlds)} mit eigener Welt`],
    ['Gelesen', `${datum(read.getTime() / 1000)}, ${time}`],
  ]);
</script>

<div class="papier">
  <dl>
    {#each rows as [k, v] (k)}
      <div><dt>{k}</dt><dd>{v}</dd></div>
    {/each}
  </dl>
  {#key lib.at}
    <p class="stempel" class:probe={atlas.source === 'example'} aria-hidden="true">
      <b>{atlas.source === 'example' ? 'Zur Probe' : 'Einklariert'}</b>
      <span>{datum(read.getTime() / 1000)}</span>
    </p>
  {/key}
</div>

<style>
  .papier { position: relative; }
  dl > div { display: flex; align-items: baseline; gap: 10px; padding: 5px 0; }
  dt { flex: none; font: italic 500 19px var(--satz); color: var(--matt); }
  /* dotted leader between the two */
  dl > div::after { content: ''; order: 1; flex: 1; border-bottom: 2px dotted rgba(230, 224, 211, .3); translate: 0 -4px; min-width: 16px; }
  dd { order: 2; font: 600 19px/1.25 var(--daten); text-align: right; }
  .stempel { position: absolute; right: 0; bottom: calc(100% + 92px); rotate: -6deg; text-align: center; color: var(--orange); border: 3px solid var(--orange); outline: 1px solid var(--orange); outline-offset: 3px; padding: 6px 16px 8px; animation: stempeln .28s var(--zug) .25s backwards; }
  .stempel b { display: block; font: 800 27px/1 var(--satz); }
  .stempel span { font: 600 15px var(--daten); }
  @keyframes stempeln { from { opacity: 0; scale: 1.5; } }
  @media (max-width: 760px) {
    dl > div { display: block; }
    dd { text-align: left; }
    dt { font-size: 16px; }
    .stempel { position: static; display: inline-block; margin: 14px 4px 0; }
  }
</style>
