<script lang="ts">
  /** The worlds that have rested longest. */
  import { datum, stunden, zahl } from '../../steam/format';
  import type { WorldPlay } from '../../steam/analyse';
  import Titel from '../Titel.svelte';
  import { hinfliegen, tageSeit } from './stift';

  let { worlds, width }: { worlds: WorldPlay[]; width: number } = $props();
</script>

<ul>
  {#each worlds as p (p.id)}
    <li>
      <span class="tage"><b>{zahl(tageSeit(p.last) ?? 0)}</b> Tage</span>
      <span class="titel"><Titel id={p.id} size={30} max={Math.min(340, width < 700 ? width : width * 0.32)} compact align="left" /></span>
      <span class="stand">Zuletzt am {datum(p.last!)}{p.minutes ? `, nach ${stunden(p.minutes)}`.replace(/\.$/, '') : ''}</span>
      <a href="#{p.id}" onclick={(e) => hinfliegen(e, p.id)}>Hinfliegen</a>
    </li>
  {/each}
</ul>

<style>
  ul { list-style: none; }
  li { display: grid; grid-template-columns: minmax(230px, 1fr) minmax(0, 1.5fr) minmax(0, 1.3fr) auto; align-items: center; column-gap: 24px; border-top: 1px solid var(--tinte); min-height: 100px; padding: 18px 0; }
  .tage { font: 600 19px var(--daten); white-space: nowrap; }
  b { font: 800 66px/1 var(--satz); letter-spacing: -.02em; margin-right: 6px; }
  .titel { line-height: 1; }
  .stand { font: 600 17px/1.25 var(--daten); }
  a { font: 700 22px/1 var(--satz); background: var(--tinte); color: var(--orange); padding: 12px 18px 13px; min-height: 46px; }
  a:hover { color: var(--knochen); }
  @container (max-width: 700px) {
    li { grid-template-columns: 1fr auto; row-gap: 4px; padding: 14px 0; }
    .titel { grid-row: 1; grid-column: 1 / 3; }
    .tage { grid-row: 2; }
    b { font-size: 44px; }
    a { grid-row: 2 / 4; grid-column: 2; align-self: center; }
    .stand { grid-row: 3; }
  }
</style>
