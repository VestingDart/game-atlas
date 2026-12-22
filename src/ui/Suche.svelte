<!-- "Wohin?": one field over everything, games and places, the answer flies there. -->
<script lang="ts">
  import { seit } from '../steam/format';
  import { worldById } from '../worlds';
  import { atlas } from './state.svelte';
  import { entries, playOf, score, type Entry } from './text';
  import { ui } from './ui.svelte';

  const LIMIT = 40;

  let query = $state('');
  let at = $state(0);
  let list = $state<HTMLElement>();

  const recent = $derived.by(() => {
    const games = entries().filter((e) => e.place === null);
    const played = games.filter((e) => playOf(e.id)?.last).sort((a, b) => playOf(b.id)!.last! - playOf(a.id)!.last!);
    return (played.length ? played : games).slice(0, played.length ? 9 : games.length);
  });
  const found = $derived(
    query.trim()
      ? entries()
          .map((e) => ({ e, s: score(e, query) }))
          .filter((r) => r.s > 0)
          .sort((a, b) => b.s - a.s || (a.e.place === null ? 0 : 1) - (b.e.place === null ? 0 : 1))
          .map((r) => r.e)
      : recent,
  );
  const shown = $derived(found.slice(0, LIMIT));
  const heading = $derived(
    query.trim()
      ? found.length === 0 ? 'Nichts gefunden' : found.length === 1 ? '1 Treffer' : `${found.length} Treffer${found.length > LIMIT ? `, die ersten ${LIMIT}` : ''}`
      : recent.some((e) => playOf(e.id)?.last) ? 'Zuletzt gespielt' : 'Alle Welten',
  );

  function fly(e: Entry): void {
    ui.suche = false;
    atlas.open(e.id, e.place);
  }

  function step(by: number): void {
    at = (at + by + shown.length) % Math.max(1, shown.length);
    list?.children[at]?.scrollIntoView({ block: 'nearest' });
  }

  function key(e: KeyboardEvent): void {
    if (e.key === 'ArrowDown') step(1);
    else if (e.key === 'ArrowUp') step(-1);
    else if (e.key === 'Enter' && shown[at]) fly(shown[at]!);
    else return;
    e.preventDefault();
  }

  const focus = (node: HTMLInputElement) => node.focus();
</script>

<div class="suche" role="dialog" aria-modal="true" aria-label="Wohin?">
  <button class="away" aria-label="Suche schließen" tabindex="-1" onclick={() => (ui.suche = false)}></button>
  <div class="blatt">
    <header>
      <label for="wohin">Wohin?</label>
      <input id="wohin" type="search" autocomplete="off" spellcheck="false" placeholder="Spiel oder Ort" bind:value={query} use:focus onkeydown={key} oninput={() => (at = 0)} />
      <button class="hinweis close" onclick={() => (ui.suche = false)}>{#if !ui.compact}<kbd>Esc</kbd>{/if}Schließen</button>
    </header>
    <p class="count" aria-live="polite">{heading}</p>
    <ul bind:this={list}>
      {#each shown as e, i (e.key)}
        {@const m = worldById.get(e.id)!.meta}
        <li>
          <button class:on={i === at} class:game={e.place === null} onclick={() => fly(e)} onpointermove={() => (at = i)} onfocus={() => (at = i)}>
            <i style:background={m.tint}></i>
            <span class="name">{e.name}{#if e.orig && e.place !== null}<em>{e.orig}</em>{/if}</span>
            <span class="where">{e.place === null ? (playOf(e.id)?.last ? seit(playOf(e.id)!.last) : m.released.slice(0, 4)) : m.short}</span>
            <span class="field">{e.field}</span>
          </button>
        </li>
      {/each}
    </ul>
    {#if query.trim() && !found.length}<p class="none">Kein Spiel und kein Ort heißt so. Versuch es mit dem englischen Namen oder nur mit dem Anfang.</p>{/if}
  </div>
</div>

<style>
  .suche { position: fixed; inset: 0; z-index: 5; animation: in .2s var(--zug) both; }
  @keyframes in { from { opacity: 0; } }
  :global(#ui) .away { position: absolute; inset: 0; width: 100%; background: linear-gradient(90deg, rgba(7, 9, 11, .96), rgba(7, 9, 11, .92) 55%, rgba(7, 9, 11, .6)); cursor: default; }
  .blatt { position: absolute; left: var(--rand); top: 40px; bottom: 0; width: min(860px, calc(100% - 2 * var(--rand))); display: flex; flex-direction: column; animation: up .35s var(--zug) both; }
  @keyframes up { from { transform: translateY(-14px); } }
  header { display: flex; align-items: flex-end; gap: 22px; border-bottom: 1.5px solid var(--knochen); padding-bottom: 8px; }
  label { font: italic 400 46px/1 var(--satz); white-space: nowrap; }
  :global(#ui) input { flex: 1; min-width: 0; font: 600 40px/1.1 var(--satz); outline: 0; caret-color: var(--orange); }
  input::placeholder { color: var(--matt); font-weight: 400; }
  input::-webkit-search-cancel-button { display: none; }
  .count { font: italic 400 17px var(--satz); color: var(--matt); margin: 12px 0 6px; }
  ul { flex: 1; overflow-y: auto; scrollbar-width: thin; scrollbar-color: var(--matt) transparent; padding-bottom: 32px; }
  :global(#ui) li button { display: grid; grid-template-columns: 8px 1fr 150px 48px; align-items: center; gap: 14px; width: 100%; min-height: 40px; padding: 4px 10px; border-bottom: 1px solid rgba(230, 224, 211, .14); font-size: 18px; }
  li i { width: 8px; height: 8px; transform: rotate(45deg); }
  .game .name { font: 600 22px var(--satz); }
  em { margin-left: 10px; font: italic 400 16px var(--satz); color: var(--matt); }
  .where { color: var(--matt); font-size: 16px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .field { text-align: right; font-weight: 600; white-space: nowrap; }
  :global(#ui) li button.on { background: var(--orange); color: var(--tinte); }
  li button.on em, li button.on .where { color: var(--tinte); }
  li button.on i { background: var(--tinte) !important; }
  .none { font: 400 20px/1.4 var(--satz); max-width: 460px; }

  @media (max-width: 759px), (max-height: 500px) {
    .blatt { top: calc(12px + env(safe-area-inset-top)); left: 16px; width: calc(100% - 32px); }
    header { gap: 12px; }
    label { display: none; }
    :global(#ui) input { font-size: 28px; }
    .close { min-height: 44px; }
    :global(#ui) li button { grid-template-columns: 8px 1fr 40px; min-height: 48px; padding: 4px; gap: 10px; }
    .where { display: none; }
    :global(#ui) .away { background: rgba(7, 9, 11, .96); }
  }
</style>
