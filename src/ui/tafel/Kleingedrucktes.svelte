<script lang="ts">
  /** Everything in the library that has no world here, set as small print one likes to read. */
  import { stunden, zahl } from '../../steam/format';
  import type { Game } from '../../steam/types';

  let { games }: { games: Game[] } = $props();

  const MOST = 160;
  const played = $derived(games.filter((g) => g.minutes > 0));
  const never = $derived(games.filter((g) => !g.minutes && !g.last).length);
  const shown = $derived((played.length ? played : games).slice(0, MOST));
  const rest = $derived(games.length - shown.length);
  const time = $derived(played.reduce((n, g) => n + g.minutes, 0));
</script>

<p class="vorweg">
  {games.length === 1 ? 'Ein Spiel' : `${zahl(games.length)} Spiele`} in deiner Bibliothek {games.length === 1 ? 'hat' : 'haben'} hier keine Welt{time >= 60 ? `. Zusammen sind das ${stunden(time)}`.replace(/\.$/, '') : ''}.{never ? ` ${never === games.length ? 'Noch keines' : `${zahl(never)} davon`} ${never === 1 ? 'hast du nie gestartet' : 'hast du nie gestartet'}.` : ''}
</p>
<p class="klein">
  {#each shown as g (g.appId)}
    <span><i>{g.name}</i>{g.minutes >= 60 ? ` ${zahl(Math.round(g.minutes / 60))}` : ''}</span>{' '}
  {/each}
  {#if rest}<span>und {zahl(rest)} weitere.</span>{/if}
</p>
{#if played.length}<p class="fuss">Die Zahl hinter dem Namen sind Stunden.</p>{/if}

<style>
  .vorweg { font: 600 24px/1.2 var(--satz); max-width: 34em; margin: 12px 0 18px; text-wrap: balance; }
  .klein { columns: auto; font: 500 15px/1.7 var(--daten);  }
  .klein span { white-space: nowrap; }
  .klein span:not(:last-child)::after { content: ''; display: inline-block; width: 5px; height: 5px; background: var(--tinte); rotate: 45deg; margin: 0 6px 3px 10px; }
  i { font: 500 17px var(--satz); font-style: normal; }
  .fuss { font: italic 500 16px var(--satz); margin-top: 10px; }
</style>
