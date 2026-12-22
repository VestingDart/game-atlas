<script lang="ts">
  import Auswertung from './Auswertung.svelte';
  import Karte from './Karte.svelte';
  import Kompass from './Kompass.svelte';
  import Register from './Register.svelte';
  import { atlas } from './state.svelte';
  import Steam from './Steam.svelte';
  import Welt from './Welt.svelte';
</script>

{#if atlas.view === 'map'}<Karte />{/if}
{#if atlas.world}<Welt />{/if}
{#if atlas.view === 'index'}<Register />{/if}
{#if atlas.view === 'report'}<Auswertung />{/if}
{#if atlas.view === 'compass'}<Kompass />{/if}
{#if atlas.view === 'steam'}<Steam />{/if}
