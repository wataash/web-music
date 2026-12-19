<!-- SPDX-FileCopyrightText: Copyright (c) 2026 Wataru Ashihara <wataash0607@gmail.com>
SPDX-License-Identifier: Apache-2.0 -->
<script lang="ts">
  import { MAJOR_KEYS } from "@web-music/music-staff-core";
  import { chordSymbolsHtml } from "@web-music/music-notation/chord-symbols";
  import {
    DIATONIC_VARIANTS, chordQualityLabel, contextSelected, diatonicChord,
    diatonicDegreeLabel, diatonicKey, diatonicOrigin, type DiatonicSelection, type Tonality,
  } from "../lib/diatonic-selection";
  import { iiVIProgression, type ProgressionSelection } from "../lib/progression-selection";
  import { diatonicNotationPreference as notation } from "../lib/diatonic-notation.svelte";
  import AnswerReference from "./AnswerReference.svelte";

  let { selection }: { selection: DiatonicSelection | ProgressionSelection } = $props();
  const diatonic = $derived("minorChords" in selection ? selection : null);
  const fifths = MAJOR_KEYS.map(key => key.fifths).sort((a,b) => a - b);
  const keys = (["major", "minor"] as const).flatMap(mode =>
    fifths.map(n => ({ mode, fifths: n, name: `${diatonicKey(n, mode)} ${mode}` })));
  let all = $state(false);
  let mode = $state<Tonality>("major");
  let keyName = $state("C major");
  const options = $derived(keys.filter(k => all || selection[k.mode === "major" ? "majorKeys" : "minorKeys"].includes(k.fifths)));
  const key = $derived(options.find(k => k.name === keyName) ?? options[0]);
  const variants = $derived(DIATONIC_VARIANTS.filter(v => key && v.mode === key.mode &&
    (all || (diatonic && contextSelected({ fifths: key.fifths, variant: v.id }, diatonic))))
    .sort((a,b) => a.degree - b.degree || a.offset - b.offset));
  const progressions = $derived(options.filter(k => k.mode === mode)
    .map(k => iiVIProgression(k.fifths, mode, notation.value, notation.chords)));
</script>

<AnswerReference title={diatonic ? "Chord reference" : "Progression reference"}>
  {#snippet controls()}
    {#if diatonic}
      <select aria-label="Reference key" disabled={!key} value={key?.name} onchange={e => keyName = e.currentTarget.value}>
        {#each options as option}<option>{option.name}</option>{/each}
      </select>
    {:else}
      <select aria-label="Reference mode" bind:value={mode}>
        <option value="major">Major</option><option value="minor">Minor</option>
      </select>
    {/if}
    <select aria-label="Reference scope" bind:value={all}>
      <option value={false}>{diatonic ? "Selected" : "Selected keys"}</option>
      <option value={true}>{diatonic ? "All" : "All keys"}</option>
    </select>
  {/snippet}
  {#if diatonic && key}
    <div class="rows">
      <table aria-label={key.name}>
        <thead><tr><th>Degree</th>{#if key.mode === "minor"}<th>Source</th>{/if}<th>Chord</th></tr></thead>
        <tbody>
          {#each variants as variant}
            {@const root = diatonicChord(key.fifths, variant).notes[0]}
            <tr>
              <td>{@html chordSymbolsHtml(diatonicDegreeLabel(variant, notation.value, notation.chords))}</td>
              {#if key.mode === "minor"}<td class="source">{diatonicOrigin(variant).replace(" minor", "") || "Natural"}</td>{/if}
              <td class="answer">{@html chordSymbolsHtml(root + chordQualityLabel(variant.quality, notation.chords))}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  {:else if !diatonic && progressions.length}
    <div class="rows">
      <table aria-label={mode + " progressions"}>
        <thead><tr><th>Key</th>{#each progressions[0].degrees as degree}<th>{@html chordSymbolsHtml(degree)}</th>{/each}</tr></thead>
        <tbody>
          {#each progressions as progression}
            <tr>
              <td>{@html chordSymbolsHtml(progression.key.split(" ")[0], true)}</td>
              {#each progression.chords as chord}<td class="answer">{@html chordSymbolsHtml(chord)}</td>{/each}
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  {:else}
    <p>No {diatonic ? "" : mode} keys selected.</p>
  {/if}
</AnswerReference>

<style>
  .rows table .source { font-family:inherit; font-size:var(--ui-font-size-secondary); color:var(--on-surface-muted); }
</style>
