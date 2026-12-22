<script lang="ts">
  /** Where a dropped localconfig.vdf is received, with the way to it for each system. */
  import { atlas } from '../state.svelte';

  let { onread }: { onread: (file: File) => void } = $props();

  const PATHS = {
    Windows: ['C:\\Program Files (x86)\\Steam\\userdata\\', '\\config\\localconfig.vdf'],
    macOS: ['~/Library/Application Support/Steam/userdata/', '/config/localconfig.vdf'],
    Linux: ['~/.local/share/Steam/userdata/', '/config/localconfig.vdf'],
  } as const;
  type System = keyof typeof PATHS;

  const agent = navigator.userAgent;
  let system = $state<System>(/Mac/.test(agent) ? 'macOS' : /Linux/.test(agent) && !/Android/.test(agent) ? 'Linux' : 'Windows');

  function chosen(e: Event) {
    const input = e.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    if (file) onread(file);
    input.value = '';
  }
</script>

<label class="platz">
  <span class="gross">{atlas.touch ? 'localconfig.vdf wählen' : 'localconfig.vdf hier anlegen'}</span>
  <span>{atlas.touch ? 'Tippen und die Datei aussuchen.' : 'Ins Fenster ziehen oder klicken und wählen.'} Sie bleibt in diesem Browser.</span>
  <input class="nurleser" type="file" accept=".vdf" onchange={chosen} />
</label>

<div class="wo">
  <p>Sie liegt im Steam-Ordner unter <i>userdata</i>, dann deine Kontonummer, dann <i>config</i>.</p>
  <div class="systeme" role="group" aria-label="Betriebssystem">
    {#each Object.keys(PATHS) as s (s)}
      <button aria-pressed={system === s} onclick={() => (system = s as System)}>{s}</button>
    {/each}
  </div>
  <code>{#each PATHS[system][0].split(/(?<=[\\/])/) as part, i (i)}{part}<wbr />{/each}<b>Kontonummer</b>{#each PATHS[system][1].split(/(?=[\\/])/) as part, i (i)}<wbr />{part}{/each}</code>
</div>

<style>
  .platz { display: flex; flex-direction: column; gap: 4px; padding: 26px 24px; cursor: pointer; border: 1.5px dashed var(--knochen); font: 500 16px var(--daten); color: var(--matt); transition: border-color .15s, background-color .15s; }
  .platz:hover, .platz:focus-within, :global(.zieht) .platz { border-color: var(--orange); background: rgba(242, 96, 12, .09); }
  .platz:focus-within { outline: 2px solid var(--orange); outline-offset: 4px; }
  .gross { font: 700 28px/1.1 var(--satz); color: var(--knochen); }
  .wo { margin-top: 14px; }
  p { font: 500 16px/1.4 var(--daten); }
  i { font: italic 500 17px var(--satz); }
  .systeme { display: flex; gap: 20px; margin: 10px 0 8px; }
  button { font: 600 16px var(--daten); color: var(--matt); min-height: 36px; border-bottom: 2px solid transparent; }
  button[aria-pressed='true'] { color: var(--knochen); border-bottom-color: var(--orange); }
  code { display: block; font: 500 16px/1.5 var(--daten); letter-spacing: .02em; overflow-wrap: break-word; user-select: all; border-bottom: 1px solid rgba(230, 224, 211, .25); padding-bottom: 10px; }
  code b { font-weight: 700; color: var(--orange); }
</style>
