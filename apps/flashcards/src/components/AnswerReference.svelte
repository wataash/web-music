<!-- SPDX-FileCopyrightText: Copyright (c) 2026 Wataru Ashihara <wataash0607@gmail.com>
SPDX-License-Identifier: Apache-2.0 -->
<script lang="ts">
  import type { Snippet } from "svelte";
  import { CHORD_FONT_CSS } from "@web-music/music-notation/chord-font";
  import { CHORD_SYMBOL_CSS } from "@web-music/music-notation/chord-symbols";
  import ReferenceSection from "./ReferenceSection.svelte";

  let { title, controls, children }: { title: string; controls: Snippet; children: Snippet } = $props();

  function reveal(node: HTMLElement) {
    node.closest("details")?.scrollIntoView({ block: "nearest" });
  }
</script>

<ReferenceSection {title} lazy>
  {@html `<style>${CHORD_FONT_CSS}${CHORD_SYMBOL_CSS}</style>`}
  <div class="answers" use:reveal>
    <div class="controls">{@render controls()}</div>
    {@render children()}
  </div>
</ReferenceSection>

<style>
  .answers { container-type:inline-size; }
  .controls { display:flex; align-items:center; gap:8px; padding:0 10px 12px; }
  .controls :global(select) {
    flex:1; min-width:0; min-height:44px; padding:6px;
    background:var(--surface); color:inherit; border:1px solid var(--divider); border-radius:5px;
    font:inherit; font-size:var(--ui-font-size-label);
  }
  .answers :global(.rows) { overflow:auto; max-height:min(60dvh, 504px); }
  .answers :global(table) { width:100%; border-collapse:separate; border-spacing:0; text-align:center; }
  .answers :global(:is(td,th)) { border-top:1px solid var(--divider); height:42px; padding:4px; }
  .answers :global(th) { font-size:var(--ui-font-size-secondary); color:var(--on-surface-muted); font-weight:400; }
  .answers :global(thead th) { position:sticky; top:0; background:var(--surface); z-index:1; }
  .answers :global(td) { font:clamp(17px,6.5cqi,23px) "Flashcard Chords",serif; }
  .answers :global(.answer) { color:#865100; }
  @media (prefers-color-scheme:dark) { .answers :global(.answer) { color:#fcd34d; } }
  .answers :global(.reading) { position:absolute; width:1px; height:1px; overflow:hidden; clip-path:inset(50%); }
  .answers :global(p) { margin:0 14px 14px; }
  @container (width < 300px) {
    .answers :global(:is(td,th)) { padding-inline:2px; }
  }
</style>
