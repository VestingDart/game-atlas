<!-- Depth of the sea = hours played there. -->
<script lang="ts">
  const COAST = [[-7, -1], [-4, -5], [1, -4], [5, -5], [8, -1], [5, 1], [7, 4], [1, 5], [-3, 3], [-7, 4]];
  const ring = (grow: number): string =>
    `M${COAST.map(([x, y]) => `${(x! * (1 + grow / 8)).toFixed(1)} ${(y! * (1 + grow / 6)).toFixed(1)}`).join('L')}Z`;
  const STEPS = [
    { label: 'nie', rings: [] },
    { label: '10', rings: [3.4] },
    { label: '50', rings: [2.6, 5.2, 7.8] },
    { label: 'über 150 Std.', rings: [1.6, 3.2, 4.8, 6.4, 8, 9.6] },
  ];
</script>

<figure class="aufbild">
  <figcaption>Je tiefer die See, desto länger warst du dort</figcaption>
  <div>
    {#each STEPS as s (s.label)}
      <span>
        <svg width="70" height="34" viewBox="-35 -17 70 34" aria-hidden="true">
          {#each s.rings as r (r)}<path class="depth" d={ring(r)} />{/each}
          <path class={s.rings.length ? 'land' : 'drawn'} d={ring(0)} />
        </svg>
        {s.label}
      </span>
    {/each}
  </div>
</figure>

<style>
  figure { font-size: 14px; }
  figcaption { font: italic 400 16px var(--satz); margin-bottom: 3px; }
  div { display: flex; justify-content: space-between; border-top: 1px solid rgba(230, 224, 211, .4); padding-top: 3px; }
  span { display: flex; flex-direction: column; align-items: center; white-space: nowrap; }
  .depth { fill: none; stroke: var(--orange); stroke-width: 1; }
  .drawn { fill: var(--tinte); stroke: var(--orange); stroke-width: 1.3; }
  .land { fill: var(--knochen); }
</style>
