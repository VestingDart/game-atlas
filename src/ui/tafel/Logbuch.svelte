<script lang="ts">
  /** The last weeks, one tally per quarter hour. */
  import { atlas, GAMES } from '../state.svelte';

  // edition names from Steam run long, a world has a short one
  const SHORT = new Map(GAMES.flatMap((g) => g.appIds.map((a) => [a, g.short] as const)));

  const WEEKS = 6;
  const days = $derived(atlas.log.filter((d) => Date.now() - Date.parse(d.day) < WEEKS * 7 * 86400000).reverse());
  const date = new Intl.DateTimeFormat('de-DE', { weekday: 'short', day: 'numeric', month: 'long' });
  const rows = $derived(days.flatMap((d) => d.entries.map((e, i) => ({ ...e, key: `${d.day}-${e.appId}`, date: i ? '' : date.format(new Date(`${d.day}T12:00`)), dateAll: date.format(new Date(`${d.day}T12:00`)) }))));
  let all = $state(false);
  const shown = $derived(all ? rows : rows.slice(0, 14));
  const clock = (m: number) => `${Math.floor(m / 60)}:${String(Math.round(m % 60)).padStart(2, '0')}`;
</script>

{#if rows.length}
  <p class="legende">Die letzten sechs Wochen. Ein Strich ist eine Viertelstunde.</p>
  <ul>
    {#each shown as r (r.key)}
      <li class:neu={r.date}>
        <span class="datum" title={r.dateAll}>{r.date}</span>
        <span class="spiel">{SHORT.get(r.appId) ?? r.name}</span>
        <span class="striche" aria-hidden="true">
          {#each { length: Math.max(1, Math.round(r.minutes / 15)) } as _, i (i)}<i></i>{/each}
        </span>
        <span class="zeit">{clock(r.minutes)} Std.</span>
      </li>
    {/each}
  </ul>
  {#if rows.length > shown.length}
    <button onclick={() => (all = true)}>Alle {rows.length} Einträge zeigen</button>
  {/if}
{:else}
  <p class="leer">
    {#if atlas.source === 'file'}
      Eine Datei kennt nur den heutigen Stand. Ein Logbuch führt der Atlas, wenn sein kleines Programm auf deinem Rechner läuft.
    {:else}
      Hier steht noch nichts. Ab heute schreibt der Atlas mit, jedes Mal wenn er läuft, und morgen weiß er, was du gestern gespielt hast.
    {/if}
  </p>
  <div class="linien" aria-hidden="true"><span></span><span></span><span></span></div>
{/if}

<style>
  .legende { font: italic 500 19px var(--satz); margin: 6px 0 12px; }
  ul { list-style: none; }
  li { display: grid; grid-template-columns: 190px minmax(150px, 300px) 1fr 90px; align-items: center; column-gap: 16px; min-height: 40px; border-top: 1px solid rgba(7, 9, 11, .3); padding: 7px 0; }
  li.neu { border-top-color: var(--tinte); }
  .datum { font: 600 17px var(--daten); }
  .spiel { font: 700 22px/1.1 var(--satz); }
  .striche { display: flex; flex-wrap: wrap; row-gap: 4px; }
  i { width: 7px; height: 22px; background: var(--tinte); margin-right: 5px; }
  i:nth-child(4n) { margin-right: 14px; }
  .zeit { font: 600 18px var(--daten); text-align: right; white-space: nowrap; }
  button { font: 700 17px var(--daten); margin-top: 14px; min-height: 44px; border-bottom: 3px solid var(--tinte); }
  .leer { font: 500 30px/1.2 var(--satz); max-width: 27em; margin: 16px 0 20px; text-wrap: balance; }
  .linien span { display: block; height: 40px; border-bottom: 1px solid rgba(7, 9, 11, .55); }
  @container (max-width: 700px) {
    li { grid-template-columns: 1fr auto; row-gap: 4px; }
    .datum { grid-column: 1; grid-row: 1; font-size: 15px; }
    .datum:empty { display: none; }
    .zeit { grid-column: 2; grid-row: 1 / span 2; align-self: center; }
    .spiel { grid-column: 1; font-size: 20px; }
    .striche { grid-column: 1 / 3; }
    .leer { font-size: 23px; }
  }
</style>
