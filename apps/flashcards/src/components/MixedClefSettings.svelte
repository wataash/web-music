<!--
SPDX-FileCopyrightText: Copyright (c) 2026 Wataru Ashihara <wataash0607@gmail.com>
SPDX-License-Identifier: Apache-2.0
-->
<script lang="ts">
  import { CLEFS, CLEF_LABELS, formatPitch, pitchAtStaffStep, renderMixedStaffSvg, staffStep, type Clef } from "@web-music/music-staff-core";
  import { DEFAULT_MIXED_CLEFS, type MixedClefs } from "../lib/mixed-clefs";
  import { DEFAULT_STAFF_NOTE_SELECTION } from "../lib/staff-note-selection";
  import { sameSelection } from "../lib/setting-defaults";
  import SettingChange from "./SettingChange.svelte";
  import StaffNoteSettings from "./StaffNoteSettings.svelte";

  let { selection, onchange }: { selection: MixedClefs; onchange: (value: MixedClefs) => void } = $props();

  const clef = $derived(selection.clefs[0]);
  const range = $derived({
    ...DEFAULT_STAFF_NOTE_SELECTION,
    [clef]: selection.steps.map(step => formatPitch(pitchAtStaffStep(clef, step))),
  });

  function setClef(target: Clef, checked: boolean) {
    const clefs = CLEFS.filter(c => c === target ? checked : selection.clefs.includes(c));
    if (clefs.length) onchange({ ...selection, clefs });
  }
</script>

<SettingChange modified={!sameSelection(selection.clefs, DEFAULT_MIXED_CLEFS.clefs)}
  settingName="Mixed Clefs" onreset={() => onchange({ ...selection, clefs: DEFAULT_MIXED_CLEFS.clefs })}>
  {#snippet heading()}Mixed Clefs{/snippet}
  <div class="choices">
    {#each CLEFS as c}
      <label>
        <input type="checkbox" checked={selection.clefs.includes(c)}
          disabled={selection.clefs.length === 1 && c === clef} onchange={event => setClef(c, event.currentTarget.checked)} />
        {CLEF_LABELS[c]}
      </label>
    {/each}
  </div>
  <div class="preview" aria-hidden="true">{@html renderMixedStaffSvg(selection.clefs, 4, [4])}</div>
</SettingChange>

{#key clef}
  <StaffNoteSettings {clef} deckLabel={`Positions · ${CLEF_LABELS[clef]}`} selection={range}
    onchange={pitches => onchange({ ...selection, steps: pitches.map(pitch => staffStep(clef, pitch)) })} />
{/key}

<style>
  .choices { display:grid; grid-template-columns:1fr 1fr; }
  label { display:flex; gap:8px; align-items:center; min-height:44px; }
  .preview { width:min(100%, 240px); margin:auto; color:#f9fafb; background:#111827; border-radius:6px; }
</style>
