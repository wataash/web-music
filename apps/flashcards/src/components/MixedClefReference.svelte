<!-- SPDX-FileCopyrightText: Copyright (c) 2026 Wataru Ashihara <wataash0607@gmail.com>
SPDX-License-Identifier: Apache-2.0 -->
<script lang="ts">
  import {
    CLEF_LABELS, HIGHEST_STAFF_STEP, LOWEST_STAFF_STEP, TOP_STAFF_STEP,
    formatPitch, pitchAtStaffStep, renderMixedStaffSvg,
  } from "@web-music/music-staff-core";
  import type { MixedClefs } from "../lib/mixed-clefs";
  import AnswerReference from "./AnswerReference.svelte";

  let { selection }: { selection: MixedClefs } = $props();
  const steps = Array.from({ length: HIGHEST_STAFF_STEP - LOWEST_STAFF_STEP + 1 }, (_, i) => HIGHEST_STAFF_STEP - i);
  let step = $state(TOP_STAFF_STEP / 2);
  let rows = $state<HTMLDivElement>();

  function position(n: number) {
    const kind = n % 2 ? "Space" : "Line";
    if (n < 0) return `${kind} ↓${Math.ceil(-n / 2)}`;
    if (n > TOP_STAFF_STEP) return `${kind} ↑${Math.ceil((n - TOP_STAFF_STEP) / 2)}`;
    return `${kind} ${Math.floor(n / 2) + 1}`;
  }

  $effect(() => {
    const row = rows?.querySelector<HTMLElement>(`[data-step="${step}"]`);
    if (rows && row) {
      const header = rows.querySelector("thead")!.offsetHeight;
      rows.scrollTop = row.offsetTop - (rows.clientHeight + header - row.offsetHeight) / 2;
    }
  });
</script>

<AnswerReference title="Clef reference">
  {#snippet controls()}
    <button aria-label="Lower note" disabled={step === LOWEST_STAFF_STEP} onclick={() => step--}>−</button>
    <output>{position(step)}</output>
    <button aria-label="Raise note" disabled={step === HIGHEST_STAFF_STEP} onclick={() => step++}>+</button>
  {/snippet}
  <div class="diagram">{@html renderMixedStaffSvg(selection.clefs, step, [step])}</div>
  <div class="rows" bind:this={rows}>
    <table aria-label="Pitches by clef">
      <thead><tr><th>Position</th>{#each selection.clefs as clef}<th>{CLEF_LABELS[clef]}</th>{/each}</tr></thead>
      <tbody>
        {#each steps as n}
          <tr data-step={n} class:current={step === n} class:muted={!selection.steps.includes(n)}>
            <th scope="row"><button aria-pressed={step === n} onclick={() => step = n}>{position(n)}</button></th>
            {#each selection.clefs as clef}
              <td class="answer">{formatPitch(pitchAtStaffStep(clef, n))}</td>
            {/each}
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
</AnswerReference>

<style>
  output { flex:1; text-align:center; }
  button { min-width:44px; min-height:44px; color:var(--text-accent); font-size:24px; }
  button:disabled { opacity:.4; }
  .diagram { background:#111827; font-family:"Flashcard Chords",serif; }
  .diagram :global(svg) { display:block; margin:auto; width:100%; height:clamp(120px,22dvh,200px); }
  .rows.rows { position:relative; max-height:min(42dvh, 380px); }
  .rows tbody th { padding-block:0; }
  tbody tr { position:relative; }
  tbody button { font:inherit; color:inherit; }
  tbody button::after { content:""; position:absolute; inset:0; }
  .current { background:color-mix(in srgb,var(--count-new) 18%,transparent); }
  .current th { box-shadow:inset 3px 0 var(--count-new); color:var(--on-surface); }
  .muted:not(.current) { opacity:.55; }
  @container (width < 300px) {
    .rows table th { font-size:14px; padding-inline:1px; }
  }
</style>
