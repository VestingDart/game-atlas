<script lang="ts">
  /** The computed sentences, set like marginal notes of different weight. */
  import type { Insight } from '../../steam/analyse';
  import { hinfliegen, kurz } from './stift';

  let { insights }: { insights: Insight[] } = $props();

  // a sentence that opens with a number carries it large
  const parts = $derived(
    insights.map((i) => {
      const m = /^(\d[\d.]*) (.*)$/s.exec(i.text);
      return { ...i, zahl: m?.[1] ?? null, rest: m?.[2] ?? i.text };
    }),
  );
</script>

<div class="saetze">
  {#each parts as s, i (s.id)}
    <p class="s{i % 7}">
      {#if s.zahl}<b>{s.zahl}</b> {/if}{s.rest}
      {#if s.world}
        <a href="#{s.world}" onclick={(e) => hinfliegen(e, s.world!)}>Nach {kurz(s.world)}</a>
      {/if}
    </p>
  {/each}
</div>

<style>
  .saetze { display: grid; grid-template-columns: repeat(12, 1fr); column-gap: 24px; row-gap: 56px; align-items: start; }
  p { font: 500 28px/1.16 var(--satz); text-wrap: balance; }
  b { display: block; font: 800 clamp(120px, 14cqw, 210px)/.82 var(--satz); letter-spacing: -.04em; margin: 0 0 8px -5px; }
  a { display: block; width: max-content; font: 700 16px/1.2 var(--daten); margin-top: 10px; border-bottom: 3px solid var(--tinte); padding-bottom: 1px; }
  a:hover { background: var(--tinte); color: var(--orange); }
  .s0 { grid-column: 1 / 8; font-size: 46px; line-height: 1.08; }
  .s1 { grid-column: 9 / 13; margin-top: 84px; }
  .s2 { grid-column: 2 / 6; }
  .s3 { grid-column: 7 / 13; font-size: 40px; }
  .s4 { grid-column: 1 / 5; }
  .s5 { grid-column: 6 / 9; font-size: 24px; margin-top: 46px; }
  .s6 { grid-column: 9 / 13; }
  @container (max-width: 940px) {
    .saetze { display: block; }
    p { margin: 0 0 36px; }
    .s0 { font-size: 36px; }
    .s3 { font-size: 30px; }
  }
</style>
