<!-- SPDX-FileCopyrightText: Copyright (c) 2026 Wataru Ashihara <wataash0607@gmail.com>
SPDX-License-Identifier: Apache-2.0 -->
<script lang="ts">
  import { chordSymbolsHtml } from "@web-music/music-notation/chord-symbols";
  import { chordTones, chordToneLabel } from "../../../../decks/music-staff/src/chord-tones";
  import { diatonicNotationPreference } from "../lib/diatonic-notation.svelte";
  import AnswerReference from "./AnswerReference.svelte";

  let { triads }: { triads: boolean } = $props();
  let root = $state("");
  let order = $state("frequency");
  const tones = $derived(triads ? chordTones.triads : chordTones.fourNote);
  const roots = $derived([...new Set(tones.map(t => t.root))].sort());
  const rows = $derived.by(() => {
    const result = tones.map((tone, i) => ({ ...tone, rank: i + 1 }))
      .filter(tone => !root || tone.root === root);
    if (order === "root") result.sort((a,b) => a.root.localeCompare(b.root));
    if (order === "quality") result.sort((a,b) => a.quality.localeCompare(b.quality));
    return result;
  });
</script>

<AnswerReference title="Chord reference">
  {#snippet controls()}
    <select aria-label="Reference root" bind:value={root}>
      <option value="">All roots</option>
      {#each roots as name}<option>{name}</option>{/each}
    </select>
    <select aria-label="Sort chords" bind:value={order}>
      <option value="frequency">By frequency</option>
      <option value="root">By root</option>
      <option value="quality">By type</option>
    </select>
  {/snippet}
  {#key root + order}
    <div class="rows">
      <table aria-label={triads ? "Triads" : "Four-note chords"}>
        <thead><tr><th scope="col" aria-label="Frequency rank">#</th><th>Chord</th><th>Notes</th></tr></thead>
        <tbody>
          {#each rows as tone}
            <tr>
              <th scope="row">{tone.rank}</th>
              <td>{@html chordSymbolsHtml(chordToneLabel(tone.root, tone.quality, diatonicNotationPreference.chords), true)}</td>
              <td class="answer"><div>{#each tone.notes as note}<span>{@html chordSymbolsHtml(note, true)}</span>{/each}</div></td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  {/key}
</AnswerReference>

<style>
  td div { display:flex; justify-content:space-evenly; }
  td div span { flex:1; }
  td.answer { width:55%; }
</style>
