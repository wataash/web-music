<!--
SPDX-FileCopyrightText: Copyright (c) 2026 Wataru Ashihara <wataash0607@gmail.com>
SPDX-License-Identifier: Apache-2.0
-->
<script lang="ts">
  import type { Snippet } from "svelte";
  // What a deck row offers on a long press, and what the reviewer's ⋮ opens.
  // A sheet rather than a row of buttons: it costs no width in the deck list,
  // where the counts already take most of it.

  let {
    deckLabel,
    undo,
    redo,
    onstudymore,
    onnotesettings,
    onappearance,
    switches = [],
    arrange,
    onreset,
    onclose,
    children,
    settingRow,
  }: {
    deckLabel: string;
    // The last operation, named, and the one undoing it would put back —
    // offered only while there is one, since a row that does nothing is worse
    // than no row at all.
    undo?: Readonly<{ label: string; onchoose: () => void }>;
    redo?: Readonly<{ label: string; onchoose: () => void }>;
    // Only the reviewer offers this: the deck list has nothing on screen to
    // add cards to.
    onstudymore?: () => void;
    onnotesettings?: () => void;
    onappearance?: () => void;
    // What the card draws or leaves out, each a row that stays where it is
    // when pressed: the card behind the sheet is the answer to it.
    switches?: readonly Readonly<{
      label: string;
      on: boolean;
      ontoggle: () => void;
      modified?: boolean;
      onreset?: () => void;
    }>[];
    // Where the parts of the card sit, how large they are drawn and which way
    // the card is turned — set on the card itself rather than stepped from
    // here: a sheet tall enough to hold a row for each is a sheet covering the
    // card those rows are setting.
    arrange?: Readonly<{ onopen: () => void }>;
    onreset?: () => void;
    onclose: () => void;
    children?: Snippet;
    settingRow?: Snippet<[Snippet, boolean, string, () => void]>;
  } = $props();

  function handleKey(event: KeyboardEvent): void {
    if (event.key === "Escape") onclose();
  }
</script>

<svelte:window onkeydown={handleKey} />

<!-- Closing on a scrim click is decided by the target, so the sheet itself
     needs no click handler of its own. -->
<div
  class="scrim"
  role="presentation"
  onclick={(event) => {
    if (event.target === event.currentTarget) onclose();
  }}
>
  <div class="sheet" role="menu" tabindex="-1" aria-label={`${deckLabel} actions`}>
    <p class="deck-label">{deckLabel}</p>
    {#if children}{@render children()}{/if}
    {#if undo || redo}
      <div class="history">
        {#if undo}
          <button class="action" role="menuitem" aria-label={undo.label} title={undo.label} onclick={undo.onchoose}>
            <span class="icon" aria-hidden="true">↶</span>{redo ? "Undo" : undo.label}
          </button>
        {/if}
        {#if redo}
          <button class="action" role="menuitem" aria-label={redo.label} title={redo.label} onclick={redo.onchoose}>
            <span class="icon" aria-hidden="true">↷</span>{undo ? "Redo" : redo.label}
          </button>
        {/if}
      </div>
    {/if}
    {#if onstudymore}
      <button class="action" role="menuitem" onclick={onstudymore}>
        <span class="icon" aria-hidden="true">⊕</span>Study more today
      </button>
    {/if}
    {#if onnotesettings}
      <button class="action" role="menuitem" onclick={onnotesettings}>
        <span class="icon" aria-hidden="true">?</span>What to ask
      </button>
    {/if}
    {#if onappearance}
      <button class="action" role="menuitem" onclick={onappearance}>
        <span class="icon" aria-hidden="true">Aa</span>Appearance
      </button>
    {/if}
    {#if arrange}
      <button class="action" role="menuitem" onclick={arrange.onopen}>
        <span class="icon" aria-hidden="true">✥</span>Arrange card
      </button>
    {/if}
    {#if arrange && switches.length}<hr />{/if}
    {#each switches as option (option.label)}
      {#snippet switchControl()}
      <button
        class="action"
        role="menuitemcheckbox"
        aria-checked={option.on}
        onclick={option.ontoggle}
      >
        <span class="icon" aria-hidden="true">{option.on ? "☑" : "☐"}</span
        >{option.label}
      </button>
      {/snippet}
      {#if settingRow && option.onreset}
        {@render settingRow(switchControl, option.modified ?? false, option.label, option.onreset)}
      {:else}
        {@render switchControl()}
      {/if}
    {/each}
    {#if onreset}
    <button class="action danger" role="menuitem" onclick={onreset}>
      <span class="icon" aria-hidden="true">↺</span>Reset study progress
    </button>
    {/if}
  </div>
</div>

<style>
  .scrim {
    position: fixed;
    inset: 0;
    z-index: 10;
    display: flex;
    align-items: flex-end;
    justify-content: center;
    background: rgb(0 0 0 / 0.55);
  }

  .sheet {
    width: min(100%, 520px);
    /* A phone on its side has room for three or four of these rows, and a
       sheet taller than the screen would otherwise run off the top of it with
       no way to reach what is up there. */
    max-height: 100%;
    overflow-y: auto;
    overscroll-behavior: contain;
    padding: 8px 0 env(safe-area-inset-bottom, 8px);
    border-radius: 12px 12px 0 0;
    background: var(--surface);
    color: var(--on-surface);
    box-shadow: 0 -8px 24px rgb(0 0 0 / 0.4);
  }

  .deck-label {
    margin: 0;
    padding: 12px 20px;
    border-bottom: 1px solid var(--divider);
    color: var(--on-surface-muted);
    font-size: var(--ui-font-size-secondary, 13px);
    overflow-wrap: anywhere;
  }

  .action {
    display: flex;
    align-items: center;
    gap: 16px;
    width: 100%;
    min-height: 52px;
    padding: 0 20px;
    text-align: left;
    font-size: var(--ui-font-size-label, 15px);
  }

  .action:active {
    background: var(--bg);
  }

  .action.danger {
    color: var(--ease-again);
  }

  .icon {
    width: 20px;
    text-align: center;
    font-size: 17px;
  }

  .history {
    display: flex;
    border-bottom: 1px solid var(--divider);
  }

  .history button { justify-content: center; gap: 8px; }
  .history button + button { border-left: 1px solid var(--divider); }
  hr { margin: 4px 20px; border: 0; border-top: 1px solid var(--divider); }
</style>
