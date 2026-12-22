<script lang="ts" generics="T extends string">
  /** A row of words; the chosen one carries the mark. */
  interface Props {
    label: string;
    options: { value: T; text: string }[];
    value: T;
    onchange: (value: T) => void;
  }
  let { label, options, value, onchange }: Props = $props();
</script>

<div class="wahl" role="group" aria-label={label}>
  {#each options as o (o.value)}
    <button aria-pressed={o.value === value} onclick={() => onchange(o.value)}>{o.text}</button>
  {/each}
</div>

<style>
  .wahl { display: flex; justify-content: center; align-items: stretch; pointer-events: auto; }
  button { position: relative; font: 600 18px/1 var(--daten); color: var(--matt); min-height: 40px; padding: 0 14px; white-space: nowrap; border-bottom: 1px solid rgba(230, 224, 211, .3); transition: color .15s; }
  button:hover { color: #fff; }
  button[aria-pressed='true'] { color: var(--knochen); border-bottom-color: var(--orange); box-shadow: inset 0 -2px 0 var(--orange); }
  button[aria-pressed='true']::after { content: ''; position: absolute; left: 50%; bottom: -5px; width: 8px; height: 8px; background: var(--orange); transform: translateX(-50%) rotate(45deg); }
  @media (pointer: coarse) { button { min-height: 44px; } }
</style>
