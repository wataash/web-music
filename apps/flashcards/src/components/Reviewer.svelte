<!--
SPDX-FileCopyrightText: Copyright (c) 2026 Wataru Ashihara <wataash0607@gmail.com>
SPDX-License-Identifier: Apache-2.0
-->
<script lang="ts">
  import { deckPathLabel } from "../lib/deck-labels";
  import { untrack } from "svelte";

  import { cardLayoutKey, cardLayoutFamily, cardLayoutSettings, keyboardLayout, withKeyboardLayout,
    layoutPartIsDefault, resetLayoutPart, initialCardLayout, resetCardLayout, loadCardLayouts, saveCardLayouts, type CardLayout } from "../lib/card-layout";
  import SettingChange from "./SettingChange.svelte";
  import { DEFAULT_FRETBOARD_FRET_COUNT } from "../lib/fretboard-card";
  import CardFrame from "./CardFrame.svelte";
  import DeckActionsSheet from "@web-music/practice-ui/DeckActionsSheet.svelte";
  import AppearanceDialog from "./AppearanceDialog.svelte";
  import { appearanceDeckFromHistoryState, historyStateForAppearanceDeck } from "../lib/navigation";
  import { isChordToneCard, chordToneDisplayFields } from "../lib/chord-tone-selection";
  import { diatonicNotationPreference } from "../lib/diatonic-notation.svelte";
  import { CARD_FONT_CSS } from "../lib/note-font-css";
  import ResetProgressDialog from "./ResetProgressDialog.svelte";
  import ExtraStudyDialog, {
    type ExtraStudySelection,
  } from "./ExtraStudyDialog.svelte";
  import NoteSettingsDialog from "./NoteSettingsDialog.svelte";
  import { type ProgressionSelection, isProgressionCard, progressionDisplayFields } from "../lib/progression-selection";
  import { withAnswerCircle } from "../lib/diatonic-circle";
  import { diatonicDirection, diatonicDisplayFields, type DiatonicSelections } from "../lib/diatonic-selection";
  import { arrangementSamples } from "../lib/arrangement-samples";
  import { mediaUrls as mediaUrlsFor } from "../lib/db";
  import { cardLayoutDebugText, recordCardLayoutDebug } from "../lib/card-layout-debug";
  import { effectiveHiddenDeckNames } from "../lib/deck-hiding";
  import {
    isCircleIntervalCard,
    isCircleNoteToCellCard,
    type CircleNoteSelection,
    type CircleNoteSettingsScope,
  } from "../lib/circle-note-selection";
  import {
    intervalAnswerNote,
    isIntervalCard,
  } from "../lib/interval-pair-selection";
  import {
    fretWindowVariables,
    isGuitarIntervalCard,
    type FretWindow,
  } from "../lib/guitar-interval-selection";
  import {
    deckSettingsTarget,
    hasAppearanceSettings,
    includesSelectedNote,
    type DeckSettingsTarget,
    type NoteSelections,
  } from "../lib/note-selection";
  import {
    staffCardVariables,
    staffSelectionForNote,
    type MovableDoStaffSelections,
    type StaffNoteSelection,
  } from "../lib/staff-note-selection";
  import {
    answerAnchorAt,
    cardLiveVariables,
    cardPartScales,
    defaultDeckCardSettings,
    formatCardScale,
    loadCardScales,
    loadCardSettingsByDeck,
    saveCardScales,
    SCREEN_WIDTH,
    stepCardRotation,
    MIN_REFERENCE_KEYBOARD_KEYS,
    MAX_REFERENCE_KEYBOARD_KEYS,
    MIN_KEYBOARD_KEYS,
    MAX_KEYBOARD_KEYS,
    KEYBOARD_KEYS_STEP,
    answerAnchorParts,
    ANSWER_ANCHOR_LABELS,
    CARD_PART_LABELS,
    DEFAULT_CARD_SCALES,
    type CardOffset,
    type CardPart,
    type CardRotation,
    type CardScale,
    type CardScales,
    type DeckCardSettings,
  } from "@web-music/practice-ui/card-scale";
  import {
    answerSound,
    tappedAnswerSound,
    type CardTap,
  } from "../lib/card-audio";
  import { playSemitones } from "@web-music/practice-ui/tones";
  import {
    addNewCardsForToday,
    answerButtonLabels,
    answerCard,
    deckCounts,
    type DeckCounts,
    extraStudyAvailability,
    type ExtraStudyAvailability,
    nextCard,
    type QueueItem,
    Rating,
    resetDeckProgress,
    resetPreview,
    type ResetPreview,
    EMPTY_RESET_PREVIEW,
  } from "../lib/study";
  import {
    buildCardDocument,
    mediaFilenamesIn,
    renderTemplate,
    resolveMediaReferences,
  } from "../lib/template";
  import type { Grade } from "../lib/scheduler";
  import {
    describeUndoOp,
    redo,
    subscribeUndoStatus,
    saveUndoEffect,
    undoableOp,
    undo,
    undoStatus,
    type UndoStatus,
  } from "../lib/undo";
  import {
    cardLayoutFromHistoryState,
    deckActionsFromHistoryState,
    extraStudyDeckFromHistoryState,
    historyStateForCardLayout,
    historyStateForDeckActions,
    historyStateForExtraStudyDeck,
    historyStateForResetDeck,
    historyStateForSettingsDeck,
    resetDeckFromHistoryState,
    settingsDeckFromHistoryState,
  } from "../lib/navigation";
  import { isFretboardCard, isFretboardNoteToPositionsCard } from "../lib/fretboard-card";
  import { isMovableDoDeck } from "../lib/movable-do-key-selection";
  import { noteTuning, type Tuning } from "../lib/guitar-tuning";
  import { mixedStaffFields } from "../lib/mixed-clefs";
  import { isPianoKeyboardCard, isStaffReadingCard } from "../lib/staff-card";

  let {
    deckName,
    decks,
    deckVersion = 0,
    hiddenDeckNames,
    importing = false,
    noteSelections,
    onclose,
    oncirclenoteselectionchange,
    onfretboardnoteselectionchange,
    onfretboardfretcountchange,
    onfretwindowchange,
    onguitardifficultychange,
    onguitaroverrideschange,
    onguitartuningchange,
    onintervalpairselectionchange,
    onmixedclefschange,
    onstaffnoteselectionchange,
    onmovabledokeyselectionchange,
    ondiatonicselectionchange,
    onprogressionselectionchange,
  }: {
    deckName: string;
    // Every deck there is, so a deck with decks under it can offer their
    // settings as well as its own.
    decks: readonly Readonly<{ name: string; hiddenByDefault: boolean }>[];
    // Bumped when the deck is imported again, which in development happens
    // whenever a deck file is regenerated: the card on screen was built from
    // the version before it.
    deckVersion?: number;
    // What the deck list is not showing: a deck turned off is not asked about
    // when its parent is studied either.
    hiddenDeckNames: readonly string[] | null;
    importing?: boolean;
    noteSelections: NoteSelections;
    onclose: () => void;
    oncirclenoteselectionchange: (
      scope: CircleNoteSettingsScope,
      selection: CircleNoteSelection,
    ) => void;
    onfretboardnoteselectionchange: (selection: readonly string[]) => void;
    onfretboardfretcountchange: (count: number) => void;
    onfretwindowchange: (selection: FretWindow) => void;
    onguitardifficultychange: (difficulty: number) => void;
    onguitaroverrideschange: (overrides: Readonly<Record<string, boolean>>) => void;
    onguitartuningchange: (tuning: Tuning) => void;
    onintervalpairselectionchange: (selection: readonly string[]) => void;
    onmixedclefschange: (selection: NoteSelections["mixedClefs"]) => void;
    onstaffnoteselectionchange: (selection: StaffNoteSelection, solfege: MovableDoStaffSelections) => void;
    onmovabledokeyselectionchange: (selection: readonly number[]) => void;
    ondiatonicselectionchange: (selection: DiatonicSelections) => void;
    onprogressionselectionchange: (selection: ProgressionSelection) => void;
  } = $props();

  let item = $state<QueueItem | null>(null);
  const harmonyCard = $derived(item !== null && (diatonicDirection(item.note) !== null || isChordToneCard(item.note) || isProgressionCard(item.note)));
  let counts = $state<DeckCounts>({ newCount: 0, learnCount: 0, dueCount: 0 });
  let phase = $state<"question" | "answer">("question");
  let labels = $state<Record<Grade, string> | null>(null);
  let mediaUrls = $state<ReadonlyMap<string, string>>(new Map());
  let finished = $state(false);
  let extraOptionsOpen = $state(false);
  let extraAvailability = $state<ExtraStudyAvailability>({
    newRemaining: 0,
    forgottenTodayKeys: [],
    aheadKeys: [],
  });
  let actionsOpen = $state(false);
  // Setting the card out rather than studying it: the parts are outlined and
  // dragged where the reader wants them, and nothing on the card answers.
  // Stepping them from the sheet meant setting a card that the sheet was
  // covering; here the card is the whole screen and the part is under the
  // finger that is moving it.
  let positioning = $state(false);
  let layoutAnswerPreview = $state(true);
  let cardFrame = $state<CardFrame>();
  let showLayoutMore = $state(false);
  let showLayoutHelp = $state(false);
  let collapsed = $state(false);
  let toolbarAtTop = $state<boolean | null>(null);
  let debugLogText = $state<string | null>(null);
  let debugLogCopied = $state(false);
  // The last part selected for layout controls.
  let arranged = $state<CardPart | "answer" | null>(null);
  // The screen the answer row is dragged around, so where it is let go can be
  // turned into one of the places it may sit.
  let screenElement = $state<HTMLElement | undefined>(undefined);
  // The queue is the collection's rather than this screen's, as it is in
  // Anki, so what it holds is asked for and subscribed to.
  let undoable = $state<UndoStatus>(undoStatus());
  $effect(() => subscribeUndoStatus(() => (undoable = undoStatus())));
  // What AnkiDroid says after the same press, and for about as long.
  let undoneNotice = $state<string | null>(null);
  let undoneTimer: number | undefined;
  $effect(() => () => clearTimeout(undoneTimer));
  const ROTATION_LABELS = {
    0: "Upright",
    90: "Clockwise",
    180: "Upside down",
    "-90": "Anticlockwise",
  } as const;
  // The deck's own colour behind the card, so whatever the app leaves around
  // it reads as part of it rather than as a band of app.
  let cardBackground = $state("");
  let globalScales = $state<CardScales>(loadCardScales());
  let layouts = $state(loadCardLayouts());
  type Edit = { layout: CardLayout; frets: number };
  let draft = $state.raw<Edit | null>(null);
  let past = $state.raw<Edit[]>([]);
  let future = $state.raw<Edit[]>([]);
  let gesture = $state.raw<Edit | null>(null);
  let dragging = $state(false);
  const fretCount = $derived(draft?.frets ?? noteSelections.fretboardFretCount);
  // Older deck preferences seed each layout independently; global zoom does not.
  const legacySettings = loadCardSettingsByDeck();
  const layoutKey = $derived(item ? cardLayoutKey(item) : "");
  const layoutFamily = $derived(item ? cardLayoutFamily(item) : deckName);
  const layout = $derived(item ? draft?.layout ?? layouts[layoutKey] ?? initialCardLayout(item, legacySettings) : null);
  const settingsDefaults = $derived(defaultDeckCardSettings(layoutFamily));
  const deckSettings = $derived(item && layout ? cardLayoutSettings(item, layout) : defaultDeckCardSettings(layoutFamily));
  const cardScales = $derived<CardScales>({ ...DEFAULT_CARD_SCALES,
    minimalAppBar: globalScales.minimalAppBar,
    ...(layout ? { board: layout.board, pianoKeys: layout.pianoKeys } : {}),
    keyboard: item && layout ? keyboardLayout(item, layout).scale : 1,
  });
  function saveLayout(next: CardLayout): void {
    if (!item) return;
    layouts = { ...layouts, [layoutKey]: next };
    saveCardLayouts(layouts);
  }
  function setLayout(next: CardLayout): void {
    if (positioning) editLayout(next, fretCount);
    else saveLayout(next);
  }
  function currentEdit(): Edit | null {
    return layout ? { layout, frets: fretCount } : null;
  }

  function remember(before: Edit, after: Edit): void {
    if (before.frets === after.frets && JSON.stringify(before.layout) === JSON.stringify(after.layout)) return;
    past = [...past.slice(-99), before];
    future = [];
  }

  function editLayout(next: CardLayout, frets: number): void {
    const before = currentEdit();
    draft = { layout: next, frets };
    if (before && !gesture) remember(before, draft);
  }

  // A pinch, twist and subsequent single-finger drag form one gesture.
  function beginGesture(fade = true): void {
    if (!positioning || gesture) return;
    gesture = currentEdit();
    dragging = fade;
  }

  function startSlider(event: PointerEvent): void {
    (event.currentTarget as HTMLInputElement).setPointerCapture(event.pointerId);
    beginGesture(false);
  }

  function endGesture(): void {
    if (gesture && draft) remember(gesture, draft);
    gesture = null;
    dragging = false;
  }

  function stepEdit(redo: boolean): void {
    const current = currentEdit();
    const target = (redo ? future : past).at(-1);
    if (!current || !target || gesture) return;
    past = redo ? [...past, current] : past.slice(0, -1);
    future = redo ? future.slice(0, -1) : [...future, current];
    draft = target;
  }

  const rotation = $derived(deckSettings.rotation);
  const answerAnchor = $derived(deckSettings.answerAnchor);
  const answerPlace = $derived(answerAnchorParts(answerAnchor));
  let moreRoomAbove = $state(false);
  const layoutToolbarAtTop = $derived(toolbarAtTop ?? (answerAnchor === "bottom"
    ? moreRoomAbove
    : answerPlace.edge === "bottom" || answerPlace.end === "bottom"));
  // Down a side the buttons stand on end. Beside a card on its side they face
  // the way it does, so the two are read the same way round; beside an upright
  // one there is no such card to follow, and they stand on the edge they are
  // on as though it were the foot of the screen — the phone turned to bring
  // that edge down reads them straight, AGAIN where the left of the row lands.
  const answerTurn = $derived.by(() => {
    const { edge } = answerPlace;
    if (edge !== "left" && edge !== "right") return 0;
    if (rotation === 90 || rotation === -90) return rotation;
    return edge === "left" ? 90 : -90;
  });

  function setScale(
    kind: "keyboard" | "board",
    scale: CardScale,
  ): void {
    if (!item || !layout) return;
    if (kind === "keyboard") setLayout(withKeyboardLayout(item, layout, { scale }));
    else setLayout({ ...layout, [kind]: scale });
  }

  // Each card layout owns its sizes; keyboard zoom and position also follow key count.
  const partScales = $derived(cardPartScales(cardScales, deckSettings));

  function selectPart(part: CardPart | null): void {
    showLayoutHelp = false;
    arranged = part;
  }

  function setPartScale(part: CardPart, scale: number): void {
    selectPart(part);
    if (part === "keyboard" || part === "board") setScale(part, scale);
    else setDeckSettings({ [part]: scale });
  }

  function setMinimalAppBar(value: boolean): void {
    globalScales = { ...globalScales, minimalAppBar: value };
    saveCardScales(globalScales);
  }

  function setPianoKeys(keys: number): void {
    if (layout) setLayout({ ...layout, pianoKeys: keys });
  }

  function moveCardPart(part: CardPart, offset: CardOffset): void {
    arranged = part;
    setDeckSettings({ offsets: { ...deckSettings.offsets, [part]: offset } });
  }

  // Everything this mode sets, back to how the deck draws it: where the parts
  // are, how large, which way the card is turned and where it is answered.
  function resetCardParts(): void {
    logCardLayout("reset-before");
    arranged = null;
    if (layout) setLayout(resetCardLayout(layout, layoutFamily));
    recordCardLayoutDebug("reset-after");
  }

  function logCardLayout(action: string): void {
    recordCardLayoutDebug(action, {
      deck: deckName,
      staffX: deckSettings.offsets.staff.x,
      staffY: deckSettings.offsets.staff.y,
      keyboardX: deckSettings.offsets.keyboard.x,
      keyboardY: deckSettings.offsets.keyboard.y,
      staffScale: deckSettings.staff,
      keyboardScale: cardScales.keyboard,
      rotation,
    });
  }

  async function copyCardLayoutDebug(): Promise<void> {
    debugLogText = cardLayoutDebugText();
    debugLogCopied = false;
    try {
      await navigator.clipboard.writeText(debugLogText);
      debugLogCopied = true;
    } catch {
      // Keep the selectable text visible when clipboard access is denied.
    }
  }

  function logOuterPointerDown(event: PointerEvent): void {
    if (!positioning) return;
    const target = event.target as Element;
    recordCardLayoutDebug("outer-pointerdown", {
      pointerType: event.pointerType,
      target: target.tagName,
      toolbar: target.closest(".laying-out") !== null,
      iframe: target.tagName === "IFRAME",
    });
  }

  function turnCard(steps: 1 | -1): void {
    showLayoutHelp = false;
    setDeckSettings({ rotation: stepCardRotation(rotation, steps) });
  }

  // Dragged rather than pointed at on a screen of its own: where it is let go
  // decides which edge it lies along and which end of it it is at.
  function startAnswerDrag(event: PointerEvent): void {
    if (!positioning) return;
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    event.preventDefault();
    beginGesture();
    dragAnswerTo(event);
  }

  function dragAnswerTo(event: PointerEvent): void {
    if (!positioning || screenElement === undefined) return;
    if (!(event.currentTarget as HTMLElement).hasPointerCapture(event.pointerId)) {
      return;
    }
    const box = screenElement.getBoundingClientRect();
    toolbarAtTop = null;
    arranged = "answer";
    setDeckSettings(
      {
        answerAnchor: answerAnchorAt(
          { x: event.clientX - box.left, y: event.clientY - box.top },
          { width: box.width, height: box.height },
        ),
      },
    );
  }

  // Turned off, a card says nothing: not the answer, not what is under a
  // finger. Kept per deck, since a staff card's answer is a note's name and
  // hearing it every time is practice at a skill the deck is not teaching.
  function sound(
    semitones: readonly number[],
    instrument: "piano" | "guitar",
  ): void {
    if (!deckSettings.sound || semitones.length === 0) return;
    playSemitones(semitones, instrument);
  }

  // Every card sounds what a finger lands on, and the answer as it is turned
  // over: a tap on a keyboard is both a guess to hear and the answer to hear
  // it against.
  function handleCardTap(
    taps: readonly CardTap[],
    onDiagram: boolean,
  ): void {
    if (item === null) return;
    const revealing = phase === "question" && (
      taps.some((tap) => tap.kind === "key") ||
      (onDiagram && revealAnswerOnDiagramTap)
    );
    const answer = revealing ? answerSound(item.note) : null;
    const played = tappedAnswerSound(
      taps,
      answer,
      isIntervalCard(item.note) || isGuitarIntervalCard(item.note),
      noteTuning(item.note),
    );
    sound(played.semitones, played.instrument);
    if (revealing) showAnswer(false);
  }

  function setDeckSettings(
    changes: Partial<DeckCardSettings>,
  ): void {
    if (!item || !layout) return;
    let next = { ...layout, settings: { ...layout.settings, ...changes } };
    if (changes.offsets) next = withKeyboardLayout(item, next, { offset: changes.offsets.keyboard });
    setLayout(next);
  }
  let resetOpen = $state(false);
  let resetPreviewCounts = $state<ResetPreview>(EMPTY_RESET_PREVIEW);
  let resetPreviewLoading = $state(false);
  let sessionNew = $state(0);
  let sessionReview = $state(0);
  let loadingExtraAvailability = $state(false);
  let appearanceOpen = $state(untrack(() => appearanceDeckFromHistoryState(history.state) === deckName));
  function openAppearance(): void {
    openOverDeckActions(historyStateForAppearanceDeck);
    appearanceOpen = true;
  }
  function closeAppearance(): void {
    if (appearanceDeckFromHistoryState(history.state) === deckName) history.back();
    else appearanceOpen = false;
  }

  let settingsOpen = $state(
    untrack(() => settingsDeckFromHistoryState(history.state) === deckName),
  );
  let answering = false;
  const extraReviewKeys = new Set<string>();
  const completedExtraReviewKeys = new Set<string>();

  const nightMode = window.matchMedia("(prefers-color-scheme: dark)").matches;

  // Which queue the current card came from, for the underlined count à la
  // AnkiDroid: no state → new, learning → learn, review → due.
  const currentQueue = $derived(
    item === null
      ? null
      : item.state === undefined
        ? "new"
        : item.extraReview
          ? "due"
          : item.state.stateKind === "learning"
          ? "learn"
          : "due",
  );

  const canStudyMore = $derived(
    extraAvailability.newRemaining > 0 ||
      extraAvailability.forgottenTodayKeys.length > 0 ||
      extraAvailability.aheadKeys.length > 0,
  );
  // Today's new cards are done while the session still has cards to loop: the
  // point at which "ten more" is worth offering, and worth knowing whether
  // the deck has any left to give.
  const newExhausted = $derived(
    !finished &&
      counts.newCount === 0 &&
      (counts.learnCount > 0 || counts.dueCount > 0),
  );
  const canAddNewNow = $derived(
    newExhausted && extraAvailability.newRemaining > 0,
  );
  // The deck's own settings, and those of every deck under it that is being
  // asked: studying Staff → Note asks all four clefs, so the gear offers all
  // four. A deck the reader has turned off is not asked and is not offered.
  const settingsTargets = $derived.by(() => {
    const hidden = new Set(effectiveHiddenDeckNames(hiddenDeckNames, decks));
    return decks
      .filter(
        ({ name }) =>
          (name === deckName || name.startsWith(`${deckName}::`)) &&
          !hidden.has(name),
      )
      .flatMap(({ name }) => deckSettingsTarget(name) ?? []);
  });
  // The clefs this deck asks, which is what the staff cards are cropped to:
  // one clef's notes must not decide the framing of another's, or the staff
  // would move as the deck went from one to the next.
  const staffClefs = $derived(
    settingsTargets.flatMap((target) =>
      target.kind === "staff" ? [target.setting.clef] : [],
    ),
  );
  // What the settings dialog is dragging, before it is applied: only the
  // drawing follows it, so the card on screen does not change under the
  // reader while they look at what a window does.
  let previewFretWindow = $state<FretWindow | null>(null);
  const drawnFretWindow = $derived(
    previewFretWindow ?? noteSelections.fretWindow,
  );

  const staffOrIntervalCard = $derived(item !== null && (
    item.note.tags === "mixed-clefs" || isStaffReadingCard(item.note) ||
    isGuitarIntervalCard(item.note) || isIntervalCard(item.note)
  ));
  const revealAnswerOnDiagramTap = $derived(
    item !== null && (staffOrIntervalCard || isCircleNoteToCellCard(item.note) ||
      isCircleIntervalCard(item.note) || isFretboardNoteToPositionsCard(item.note)),
  );
  const canPreviewAnswer = $derived(harmonyCard || staffOrIntervalCard);

  // What an interval keyboard marks before the card is turned over. The
  // question names the root, so it is marked; the answer is not, unless the
  // reader is naming the interval between two notes and wants to see both.
  const cardSwitches = $derived.by(() => {
    // The bar above the card is the app's, not the deck's, so this row is
    // offered whatever is being studied — and first, because a screen with no
    // room is what sends a reader to this sheet in the first place.
    const appBar = [
      // What a deck sounds is the deck's: a staff card answers with a note's
      // name, and it starts silent so a reader is not drilled at naming
      // pitches by ear without having asked to be.
      {
        label: "Sound",
        modified: deckSettings.sound !== settingsDefaults.sound,
        onreset: () => setDeckSettings({ sound: settingsDefaults.sound }),
        on: deckSettings.sound,
        ontoggle: () => setDeckSettings({ sound: !deckSettings.sound }),
      },
      {
        label: "Minimize app bar",
        on: cardScales.minimalAppBar,
        ontoggle: () => setMinimalAppBar(!globalScales.minimalAppBar),
        modified: globalScales.minimalAppBar !== DEFAULT_CARD_SCALES.minimalAppBar,
        onreset: () => setMinimalAppBar(DEFAULT_CARD_SCALES.minimalAppBar),
      },
      ...(item !== null && (isFretboardCard(item.note) || isMovableDoDeck(layoutFamily) ||
          layoutFamily === "(Experimental) Circle of Fifths" || layoutFamily.startsWith("(Experimental) Circle of Fifths::"))
        ? [{
            label: "Keyboard",
        modified: deckSettings.showKeyboard !== settingsDefaults.showKeyboard,
        onreset: () => setDeckSettings({ showKeyboard: settingsDefaults.showKeyboard }),
            on: deckSettings.showKeyboard,
            ontoggle: () => setDeckSettings({ showKeyboard: !deckSettings.showKeyboard }),
          }]
        : []),
    ];
    if (item && isCircleNoteToCellCard(item.note)) {
      appBar.push({
        label: "Show all notes on the back",
        modified: deckSettings.showCircleNotes !== settingsDefaults.showCircleNotes,
        onreset: () => setDeckSettings({ showCircleNotes: settingsDefaults.showCircleNotes }),
        on: deckSettings.showCircleNotes,
        ontoggle: () => setDeckSettings({ showCircleNotes: !deckSettings.showCircleNotes }),
      });
    }
    if (item === null || !isIntervalCard(item.note)) return appBar;
    return [
      ...appBar,
      {
        label: "Front: root note",
        modified: deckSettings.frontRoot !== settingsDefaults.frontRoot,
        onreset: () => setDeckSettings({ frontRoot: settingsDefaults.frontRoot }),
        on: deckSettings.frontRoot,
        ontoggle: () => setDeckSettings({ frontRoot: !deckSettings.frontRoot }),
      },
      {
        label: "Front: answer note",
        modified: deckSettings.frontAnswer !== settingsDefaults.frontAnswer,
        onreset: () => setDeckSettings({ frontAnswer: settingsDefaults.frontAnswer }),
        on: deckSettings.frontAnswer,
        ontoggle: () =>
          setDeckSettings({ frontAnswer: !deckSettings.frontAnswer }),
      },
    ];
  });

  let examples = $state.raw<Awaited<ReturnType<typeof arrangementSamples>> | null>(null);
  let sampleIndex = $state(0);
  // A background package refresh can replace the queue object for the same card.
  const sampleCardId = $derived(positioning ? item?.card.id : undefined);
  const sampleCount = $derived(1 + (examples?.samples.length ?? 0));
  const editingPart = $derived(arranged !== null && arranged !== "answer");
  $effect(() => {
    examples = null;
    sampleIndex = 0;
    if (sampleCardId === undefined) return;
    const source = untrack(() => item);
    if (!source) return;
    let active = true;
    arrangementSamples(source, { ...noteSelections, fretboardFretCount: fretCount })
      .then(result => { if (active) examples = result; })
      .catch(error => console.warn("Cannot preview arrangement samples", error));
    return () => { active = false; };
  });

  const doc = $derived.by(() => {
    if (!item) return "";
    const sample = positioning && sampleIndex ? examples?.samples[sampleIndex - 1] : undefined;
    const note = sample ?? item.note;
    const fields: Record<string, string> = {};
    item.model.fieldNames.forEach((name, i) => {
      fields[name] = note.fields[i] ?? "";
    });
    Object.assign(fields, mixedStaffFields(note, noteSelections.mixedClefs));
    Object.assign(fields, chordToneDisplayFields(note, diatonicNotationPreference.chords), diatonicDisplayFields(note, diatonicNotationPreference.value, diatonicNotationPreference.chords), progressionDisplayFields(note, diatonicNotationPreference.value, diatonicNotationPreference.chords));
    const direction = diatonicDirection(note);
    const showCircle = direction ? noteSelections.diatonic[direction].showCircle
      : isProgressionCard(note) && noteSelections.progressions.showCircle;
    const front = renderTemplate(item.template.qfmt, fields);
    const question = positioning ? !layoutAnswerPreview : phase === "question";
    const html = question
        ? front
        : renderTemplate(item.template.afmt, {
            ...fields,
            FrontSide: front,
          });
    return buildCardDocument({
      html: resolveMediaReferences(withAnswerCircle(html, note, showCircle), sample && examples ? examples.urls : mediaUrls),
      css: item.model.css + CARD_FONT_CSS,
      nightMode,
      keyboardKeys: deckSettings.keyboardKeys,
      referenceKeyboardKeys: deckSettings.referenceKeyboardKeys,
      pianoKeys: cardScales.pianoKeys,
      showKeyboard: deckSettings.showKeyboard,
      showCircleNotes: deckSettings.showCircleNotes,
      // Only the question is the reader's to strip down or fill in; the answer
      // marks what it always marks.
      intervalRoot: !question || deckSettings.frontRoot,
      intervalAnswerNote:
        question &&
        deckSettings.frontAnswer &&
        isIntervalCard(note)
          ? intervalAnswerNote(note)
          : undefined,
      variables: {
        "--progression-relative-display": noteSelections.progressions.relativeMajor ? "block" : "none",
        "--diatonic-relative-display": direction && noteSelections.diatonic[direction].relativeMajor ? "block" : "none",
        ...fretWindowVariables(drawnFretWindow),
        // Keep an already visible card drawable until the queue selects an
        // in-range card after Apply.
        "--fretboard-fret-count": String(isFretboardCard(note) &&
          !isFretboardNoteToPositionsCard(note)
            ? Math.max(fretCount, Number(note.fields[3]) || 0)
            : fretCount),
        ...staffCardVariables(note, staffSelectionForNote(note, noteSelections.staff, noteSelections.movableDoStaff), staffClefs),
      },
    });
  });

  async function advance(): Promise<void> {
    const now = new Date();
    const [next, freshCounts] = await Promise.all([
      nextCard(deckName, now, {
        extraReviewKeys,
            hiddenDeckNames,
            includeNote: (note) => includesSelectedNote(note, noteSelections),
      }),
      deckCounts(deckName, now, {
            hiddenDeckNames,
            includeNote: (note) => includesSelectedNote(note, noteSelections),
      }),
    ]);
    // The media first, so the card is never rendered with unresolved <img
    // src>, and the counts with it: a count for a card that is not on screen
    // yet says the reviewer is ready when it is not.
    if (next) {
      mediaUrls = await mediaUrlsFor(
        mediaFilenamesIn(next.note.fields.join("\n")),
      );
    }
    counts = withExtraReviews(freshCounts);
    item = next;
    phase = "question";
    labels = next ? answerButtonLabels(next) : null;
    finished = next === null;
    if (finished) await loadExtraAvailability(now);
  }

  function withExtraReviews(fresh: DeckCounts): DeckCounts {
    return { ...fresh, dueCount: fresh.dueCount + extraReviewKeys.size };
  }

  // Counts only, keeping the card on screen: used after pulling in more cards
  // mid-session.
  async function refreshCounts(now = new Date()): Promise<void> {
    counts = withExtraReviews(
      await deckCounts(deckName, now, {
            hiddenDeckNames,
            includeNote: (note) => includesSelectedNote(note, noteSelections),
      }),
    );
  }

  async function loadExtraAvailability(now = new Date()): Promise<void> {
    loadingExtraAvailability = true;
    try {
      extraAvailability = await extraStudyAvailability(
        deckName,
        new Set([...completedExtraReviewKeys, ...extraReviewKeys]),
        now,
        {
                hiddenDeckNames,
                includeNote: (note) => includesSelectedNote(note, noteSelections),
        },
      );
    } finally {
      loadingExtraAvailability = false;
    }
  }

  // Display-only hints must not reset the current question or its revealed side.
  const studySelectionKey = $derived(JSON.stringify(noteSelections, (key, value) =>
    key === "relativeMajor" || key === "showCircle" ? undefined : value instanceof Set ? [...value] : value));

  $effect(() => {
    void deckName;
    void deckVersion;
    void studySelectionKey;
    untrack(() => {
      applyExtraOptionsHistory(history.state);
      applyResetHistory(history.state);
      applyCardLayoutHistory(history.state);
    });
    void advance();
  });

  // Loaded before the sheet is opened rather than when it is: a row that
  // appears a moment late is a row pressed by accident.
  $effect(() => {
    if (!newExhausted) return;
    untrack(() => void loadExtraAvailability());
  });

  function sayUndone(text: string): void {
    undoneNotice = text;
    clearTimeout(undoneTimer);
    undoneTimer = window.setTimeout(() => (undoneNotice = null), 3000);
  }

  // The card the operation was on comes back with it: the queue is asked
  // again, and what it hands back is what was just put back.
  async function undoLast(): Promise<void> {
    const op = await undo();
    if (op === null) return;
    sayUndone(`${describeUndoOp(op)} undone`);
    await advance();
  }

  async function redoLast(): Promise<void> {
    const op = await redo();
    if (op === null) return;
    sayUndone(`${describeUndoOp(op)} redone`);
    await advance();
  }

  // The answer sounds as it is shown — except where the tap that showed it has
  // already played it along with what was under the finger.
  function showAnswer(sounded = true): void {
    if (!item) return;
    phase = "answer";
    const answer = sounded ? answerSound(item.note) : null;
    if (answer !== null) sound(answer.semitones, answer.instrument);
  }

  async function rate(grade: Grade): Promise<void> {
    if (!item || answering) return;
    answering = true;
    try {
      const wasNew = item.state === undefined;
      const wasReview = item.extraReview || item.state?.stateKind === "review";
      const answered = item;
      const updateSession = (direction: 1 | -1): void => {
        if (wasNew) sessionNew += direction;
        if (wasReview) sessionReview += direction;
        if (answered.extraReview) {
          if (direction === 1) {
            extraReviewKeys.delete(answered.card.key);
            completedExtraReviewKeys.add(answered.card.key);
          } else {
            completedExtraReviewKeys.delete(answered.card.key);
            extraReviewKeys.add(answered.card.key);
          }
        }
      };
      await undoableOp("answerCard", async () => {
        await answerCard(answered, grade);
        updateSession(1);
        saveUndoEffect(() => updateSession(-1), () => updateSession(1));
      });
      await advance();
    } finally {
      answering = false;
    }
  }

  // Pushed onto the history stack like the note settings, so the back button
  // closes the dialog instead of leaving the deck.
  async function openExtraOptions(): Promise<void> {
    openOverDeckActions(historyStateForExtraStudyDeck);
    extraOptionsOpen = true;
    await loadExtraAvailability();
  }

  function closeExtraOptions(): void {
    if (extraStudyDeckFromHistoryState(history.state) === deckName) {
      history.back();
    } else {
      extraOptionsOpen = false;
    }
  }

  // Every dialog and sheet is a history entry, so the back button closes the
  // one on screen rather than the card behind it.
  function openDeckActions(): void {
    history.pushState(historyStateForDeckActions(history.state, deckName), "");
    actionsOpen = true;
  }

  // Closed first, then the entry dropped: the sheet listens for Escape itself
  // as well, and two calls must not walk two entries back.
  function closeDeckActions(): void {
    if (!actionsOpen) return;
    actionsOpen = false;
    if (deckActionsFromHistoryState(history.state) === deckName) history.back();
  }

  // Every screen the back button should close is a history entry. One opened
  // from the sheet takes the entry the sheet is on rather than pushing a
  // second: the sheet is gone the moment it hands over, and an entry with
  // nothing on it is a press of the back button that does nothing.
  function openOverDeckActions(
    write: (state: unknown, deckName: string) => Record<string, unknown>,
  ): void {
    const state = write(
      historyStateForDeckActions(history.state, null),
      deckName,
    );
    if (actionsOpen) history.replaceState(state, "");
    else history.pushState(state, "");
    actionsOpen = false;
  }

  function openCardLayout(): void {
    logCardLayout("open");
    openOverDeckActions(historyStateForCardLayout);
    arranged = null;
    layoutAnswerPreview = canPreviewAnswer || phase === "answer";
    moreRoomAbove = cardFrame?.moreRoomAbove(rotation) ?? false;
    positioning = true;
  }

  function applyCardLayout(): void {
    endGesture();
    if (draft && past.length) saveLayout(draft.layout);
    if (fretCount !== noteSelections.fretboardFretCount) {
      onfretboardfretcountchange(fretCount);
    }
    closeCardLayout();
  }

  function closeCardLayout(): void {
    logCardLayout("close");
    if (cardLayoutFromHistoryState(history.state) === deckName) {
      history.back();
    } else {
      applyCardLayoutHistory(history.state);
    }
  }

  async function openResetDialog(): Promise<void> {
    openOverDeckActions(historyStateForResetDeck);
    resetOpen = true;
    resetPreviewCounts = EMPTY_RESET_PREVIEW;
    resetPreviewLoading = true;
    try {
      resetPreviewCounts = await resetPreview(deckName);
    } finally {
      resetPreviewLoading = false;
    }
  }

  function closeResetDialog(): void {
    if (resetDeckFromHistoryState(history.state) === deckName) {
      history.back();
    } else {
      resetOpen = false;
    }
  }

  async function confirmReset(): Promise<void> {
    closeResetDialog();
    await resetDeckProgress(deckName);
    extraReviewKeys.clear();
    completedExtraReviewKeys.clear();
    await advance();
  }

  function applyResetHistory(state: unknown): void {
    resetOpen = resetDeckFromHistoryState(state) === deckName;
  }

  function applyCardLayoutHistory(state: unknown): void {
    positioning = cardLayoutFromHistoryState(state) === deckName;
    if (!positioning) {
      collapsed = false;
      showLayoutHelp = showLayoutMore = false;
      toolbarAtTop = null;
      draft = gesture = null;
      past = future = [];
      dragging = false;
      arranged = null;
    }
  }

  function applyExtraOptionsHistory(state: unknown): void {
    const open = extraStudyDeckFromHistoryState(state) === deckName;
    if (open === extraOptionsOpen) return;
    extraOptionsOpen = open;
    if (open) void loadExtraAvailability();
  }

  async function startExtraStudy(
    selection: ExtraStudySelection,
  ): Promise<void> {
    closeExtraOptions();
    if (selection.new > 0) await addNewCardsForToday(deckName, selection.new);
    for (const key of [
      ...extraAvailability.forgottenTodayKeys.slice(0, selection.forgotten),
      ...extraAvailability.aheadKeys.slice(0, selection.ahead),
    ]) {
      extraReviewKeys.add(key);
    }
    // Mid-session the current card stays on screen; only the counts move.
    if (finished) {
      finished = false;
      await advance();
    } else {
      await refreshCounts();
    }
  }

  // Sheet shortcut: the common case is "just give me ten more new cards".
  async function addNewCardsNow(amount: number): Promise<void> {
    await addNewCardsForToday(deckName, amount);
    await refreshCounts();
  }

  function openNoteSettings(): void {
    openOverDeckActions(historyStateForSettingsDeck);
    settingsOpen = true;
  }

  function closeNoteSettings(): void {
    previewFretWindow = null;
    if (settingsDeckFromHistoryState(history.state) === deckName) {
      history.back();
    } else {
      settingsOpen = false;
    }
  }

  function handlePopState(event: PopStateEvent): void {
    appearanceOpen = appearanceDeckFromHistoryState(event.state) === deckName;
    settingsOpen = settingsDeckFromHistoryState(event.state) === deckName;
    actionsOpen = deckActionsFromHistoryState(event.state) === deckName;
    applyExtraOptionsHistory(event.state);
    applyResetHistory(event.state);
    applyCardLayoutHistory(event.state);
  }

  function handleKey(event: KeyboardEvent): void {
    if (event.repeat || appearanceOpen) return;
    if (positioning) {
      if (event.key === "Escape") closeCardLayout();
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z") {
        event.preventDefault();
        stepEdit(event.shiftKey);
      }
      return;
    }
    if (settingsOpen) {
      if (event.key === "Escape") closeNoteSettings();
      return;
    }
    if (extraOptionsOpen) {
      if (event.key === "Escape") closeExtraOptions();
      return;
    }
    if (resetOpen) {
      if (event.key === "Escape") closeResetDialog();
      return;
    }
    if (actionsOpen) {
      if (event.key === "Escape") closeDeckActions();
      return;
    }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z") {
      event.preventDefault();
      void (event.shiftKey ? redoLast() : undoLast());
      return;
    }
    if (event.key === " " || event.key === "Enter") {
      event.preventDefault();
      if (phase === "question") showAnswer();
      else void rate(Rating.Good);
    } else if (phase === "answer" && ["1", "2", "3", "4"].includes(event.key)) {
      event.preventDefault();
      void rate(Number(event.key) as Grade);
    } else if (event.key === "Escape") {
      onclose();
    }
  }
</script>

<svelte:window onkeydown={handleKey} onpopstate={handlePopState} />

<div class="screen" bind:this={screenElement}>
  <header class="appbar" class:minimal={cardScales.minimalAppBar}>
    <button
      class="appbar-action"
      title="Back"
      aria-label="Back"
      onclick={onclose}><span aria-hidden="true">←</span></button
    >
    <h1>{deckPathLabel(deckName).split("::").at(-1) ?? deckName}</h1>
    {#if importing}
      <span class="importing" role="status">Updating…</span>
    {/if}
    <button
      class="appbar-action"
      title="Deck actions"
      aria-label="Deck actions"
      onclick={openDeckActions}
      ><span aria-hidden="true">⋮</span></button
    >
  </header>

  <main class="card-area" onpointerdown={logOuterPointerDown}>
    {#if finished}
      <div class="congrats">
        <p class="congrats-title">Done for today</p>
        <p class="session-summary">
          {sessionNew} new · {sessionReview} review
        </p>
        {#if loadingExtraAvailability}
          <p>Checking for more cards…</p>
        {:else if canStudyMore}
          <button
            class="primary-action study-more"
            onclick={() => void openExtraOptions()}
          >
            STUDY MORE
          </button>
        {:else}
          <p>No more cards available.</p>
        {/if}
      </div>
    {:else if item}
      <div
        class="card-rotator"
        class:clockwise={rotation === 90}
        class:anticlockwise={rotation === -90}
        class:upside-down={rotation === 180}
      >
        <!-- The card fills its frame, and what the reader wanted pushed down
             the screen is pushed there part by part, inside the card itself:
             the question can come down to the thumb without the keyboard
             following it off the bottom. -->
        <div class="card-turn" style:background={cardBackground}>
          <CardFrame
            bind:this={cardFrame}
            {doc}
            {positioning}
            {collapsed}
            selectedPart={arranged === "answer" ? null : arranged}
            offsets={deckSettings.offsets}
            scales={partScales}
            variables={cardLiveVariables(cardScales, deckSettings)}
            onbackground={(color) => (cardBackground = color)}
            oncardkeydown={handleKey}
            oncardtap={handleCardTap}
            ongesture={(active) => active ? beginGesture() : endGesture()}
            onselectpart={selectPart}
            onpartmove={moveCardPart}
            onpartscale={setPartScale}
            oncardturn={turnCard}
          />
        </div>
      </div>
    {/if}
    {#if undoneNotice}
      <p class="undone" role="status">{undoneNotice}</p>
    {/if}
    {#if positioning}
      <!-- Over the card rather than beside it: the card is the whole screen
           while it is being set out, and this says so and gets out of the
           way. -->
      <!-- Out of the way of the row it is talking about: the answer buttons
           are dragged like a part of the card, and a bar sitting on top of
           them is a bar that cannot be dragged out from under. -->
      <div
        class="laying-out"
        class:dragging
        class:collapsed
        class:high={layoutToolbarAtTop}
        role="group"
        aria-label="Arrange card"
      >
        <div class="layout-heading">
          <button
            class="fold"
            aria-label={collapsed ? "Expand toolbar" : "Collapse toolbar"}
            aria-expanded={!collapsed}
            onclick={() => (collapsed = !collapsed)}
          >
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <path d={collapsed === layoutToolbarAtTop ? "M4 7l6 6 6-6" : "M4 13l6-6 6 6"} stroke="currentColor" stroke-width="2" />
            </svg>
          </button>
          <details class="layout-help" bind:open={showLayoutHelp}>
            <summary>Help</summary>
            <p>Tap a part to edit it. Drag to move, pinch to size, twist to turn. Use the arrows to preview other cards.</p>
            <button class="debug-copy" onclick={() => void copyCardLayoutDebug()}>
              {debugLogCopied ? "Copied debug log" : "Copy debug log"}
            </button>
            {#if debugLogText !== null}
              <textarea aria-label="Layout debug log" readonly value={debugLogText}></textarea>
            {/if}
          </details>
          {#if past.length || future.length}
            <button class="history" disabled={!past.length} onclick={() => stepEdit(false)}>Undo</button>
            <button class="history" disabled={!future.length} onclick={() => stepEdit(true)}>Redo</button>
          {:else if !collapsed && !showLayoutHelp}
            <span class="layout-tip">Drag · Pinch to resize</span>
          {/if}
          {#if collapsed}
            <button class="done" onclick={applyCardLayout}>DONE</button>
          {:else}
            <button aria-expanded={showLayoutMore} onclick={() => (showLayoutMore = !showLayoutMore)}>More</button>
          {/if}
        </div>
        {#if !collapsed}
        {#if editingPart}
          <button class="return-card" onclick={() => (arranged = null)}>‹ Card</button>
        {/if}
        {#if arranged !== null && item && layout}
          <div class="arrange-part">
            <SettingChange modified={!layoutPartIsDefault(item, layout, arranged)} settingName={arranged === "answer" ? "Answer buttons" : CARD_PART_LABELS[arranged]} onreset={() => { if (item && layout && arranged) setLayout(resetLayoutPart(item, layout, arranged)); }}>
              {#snippet heading()}
                <span>{#if arranged === "answer"}Answer buttons {ANSWER_ANCHOR_LABELS[answerAnchor]}{:else if arranged !== null}{CARD_PART_LABELS[arranged]} {formatCardScale(partScales[arranged])}{/if}</span>
              {/snippet}
            </SettingChange>
          </div>
        {/if}
        {#if arranged === "keyboard" || arranged === "board"}
          <!-- Not a multiple of anything, so a pinch cannot reach it. -->
          <button onclick={() => setScale(arranged as "keyboard" | "board", SCREEN_WIDTH)}>
            Screen width
          </button>
        {/if}
        {#if showLayoutMore}
          <div class="arrange-control">
            <SettingChange modified={rotation !== 0} settingName="Rotation" onreset={() => setDeckSettings({rotation: 0})}>
              {#snippet heading()}
                <div class="step-controls">
                  <button aria-label="Rotate anticlockwise" title={ROTATION_LABELS[rotation]} onclick={() => turnCard(-1)}><span aria-hidden="true">⟲</span></button>
                  <button aria-label="Rotate clockwise" title={ROTATION_LABELS[rotation]} onclick={() => turnCard(1)}><span aria-hidden="true">⟳</span></button>
                </div>
              {/snippet}
            </SettingChange>
          </div>
          <button onclick={resetCardParts}>Reset</button>
        {/if}
        {#if !editingPart}
          {#if item && isFretboardCard(item.note)}
            <button onclick={() => selectPart("board")}>Fretboard</button>
          {/if}
          {#if item && (isPianoKeyboardCard(item.note) || isIntervalCard(item.note) || deckSettings.showKeyboard)}
            <button onclick={() => selectPart("keyboard")}>Keyboard</button>
          {/if}
          <div class="sample-row">
            {#if sampleCount > 1}
              <button aria-label="Previous sample" onclick={() => (sampleIndex = (sampleIndex + sampleCount - 1) % sampleCount)}>‹</button>
              <span aria-live="polite">Sample {sampleIndex + 1}/{sampleCount}</span>
              <button aria-label="Next sample" onclick={() => (sampleIndex = (sampleIndex + 1) % sampleCount)}>›</button>
            {/if}
            <label class="board-height"><input type="checkbox" bind:checked={layoutAnswerPreview} />Preview answer</label>
          </div>
        {/if}
        {#if arranged === "board" && item && isFretboardCard(item.note)}
          <div class="arrange-control">
            <SettingChange modified={fretCount !== DEFAULT_FRETBOARD_FRET_COUNT} settingName="Fretboard frets" onreset={() => { if (layout) editLayout(layout, DEFAULT_FRETBOARD_FRET_COUNT); }}>
              {#snippet heading()}
          <label class="board-height">Frets
            <select aria-label="Fretboard frets" value={fretCount} onchange={(event) => {
              arranged = "board";
              if (layout) editLayout(layout, Number(event.currentTarget.value));
            }}>
              {#each Array.from({ length: 13 }, (_, index) => index + 12) as count}
                <option value={count}>{count}</option>
              {/each}
            </select>
          </label>
              {/snippet}
            </SettingChange>
          </div>
          <div class="arrange-control">
            <SettingChange modified={deckSettings.boardHeight !== settingsDefaults.boardHeight} settingName="Fretboard height" onreset={() => setDeckSettings({boardHeight: settingsDefaults.boardHeight})}>
              {#snippet heading()}
          <label class="board-height">Height
            <input aria-label="Fretboard height" type="range" onpointerdown={startSlider} onlostpointercapture={endGesture} min="0.5" max="2" step="0.05" value={deckSettings.boardHeight} oninput={(event) => setDeckSettings({ boardHeight: Number(event.currentTarget.value) })} />
          </label>
              {/snippet}
            </SettingChange>
          </div>
        {/if}
        {#if arranged === "keyboard" && item && isPianoKeyboardCard(item.note)}
          <div class="arrange-control">
            <SettingChange modified={cardScales.pianoKeys !== DEFAULT_CARD_SCALES.pianoKeys} settingName="Piano keys" onreset={() => setPianoKeys(DEFAULT_CARD_SCALES.pianoKeys)}>
              {#snippet heading()}
          <label class="board-height">Piano keys
            <select aria-label="Piano keys" value={cardScales.pianoKeys} onchange={(event) => setPianoKeys(Number(event.currentTarget.value))}>
              {#each [49, 61, 76, 88] as count}
                <option value={count}>{count}</option>
              {/each}
            </select>
          </label>
              {/snippet}
            </SettingChange>
          </div>
        {:else if arranged === "keyboard" && item && isIntervalCard(item.note)}
          <div class="arrange-control">
            <SettingChange modified={deckSettings.keyboardKeys !== settingsDefaults.keyboardKeys} settingName="Keyboard keys" onreset={() => setDeckSettings({keyboardKeys: settingsDefaults.keyboardKeys})}>
              {#snippet heading()}
          <label class="board-height">Keyboard keys
            <select aria-label="Keyboard keys" value={deckSettings.keyboardKeys} onchange={(event) => setDeckSettings({ keyboardKeys: Number(event.currentTarget.value) })}>
              {#each Array.from({ length: (MAX_KEYBOARD_KEYS - MIN_KEYBOARD_KEYS) / KEYBOARD_KEYS_STEP + 1 }, (_, index) => MIN_KEYBOARD_KEYS + index * KEYBOARD_KEYS_STEP) as count}
                <option value={count}>{count}</option>
              {/each}
            </select>
          </label>
              {/snippet}
            </SettingChange>
          </div>
        {:else if arranged === "keyboard" && deckSettings.showKeyboard}
          <div class="arrange-control">
            <SettingChange modified={deckSettings.referenceKeyboardKeys !== settingsDefaults.referenceKeyboardKeys} settingName="Keyboard range" onreset={() => setDeckSettings({referenceKeyboardKeys: settingsDefaults.referenceKeyboardKeys})}>
              {#snippet heading()}
          <label class="board-height">Keyboard range
            <input aria-label="Reference keyboard keys" type="range" onpointerdown={startSlider} onlostpointercapture={endGesture} min={MIN_REFERENCE_KEYBOARD_KEYS} max={MAX_REFERENCE_KEYBOARD_KEYS} step="2" value={deckSettings.referenceKeyboardKeys} oninput={(event) => setDeckSettings({ referenceKeyboardKeys: Number(event.currentTarget.value) })} />
            <output>{deckSettings.referenceKeyboardKeys} keys</output>
          </label>
              {/snippet}
            </SettingChange>
          </div>
        {/if}
        <div class="layout-actions">
          <button
            aria-label={layoutToolbarAtTop ? "Move toolbar to bottom" : "Move toolbar to top"}
            onclick={() => (toolbarAtTop = !layoutToolbarAtTop)}
          ><span class="move-label">Move</span>{layoutToolbarAtTop ? "↓" : "↑"}</button>
          <button class="cancel" onclick={closeCardLayout}>Cancel</button>
          <button class="done" onclick={applyCardLayout}>DONE</button>
        </div>
        {/if}
      </div>
    {/if}
  </main>

  {#if !finished}
    <footer
      class="bottom"
      class:arranging={positioning}
      class:outlined={positioning && !collapsed}
      class:selected={arranged === "answer"}
      onpointerdown={startAnswerDrag}
      onpointermove={dragAnswerTo}
      onlostpointercapture={endGesture}
      class:anchored={answerAnchor !== "bottom"}
      class:left={answerPlace.edge === "left" || answerPlace.end === "left"}
      class:right={answerPlace.edge === "right" || answerPlace.end === "right"}
      class:top={answerPlace.edge === "top" || answerPlace.end === "top"}
      class:full={answerPlace.end === undefined}
      class:turned={answerTurn !== 0}
      class:anticlockwise={answerTurn === -90}
    >
      <div class="counts">
        <span class="counts-body">
          <span class="count new" class:current={currentQueue === "new"}>
            {counts.newCount}
          </span>
          <span class="count learn" class:current={currentQueue === "learn"}>
            {counts.learnCount}
          </span>
          <span class="count due" class:current={currentQueue === "due"}>
            {counts.dueCount}
          </span>
        </span>
      </div>
      {#if phase === "question"}
        <button class="show-answer" onclick={() => showAnswer()}>
          <span class="answer-label">SHOW ANSWER</span>
        </button>
      {:else if labels}
        <div class="eases">
          <button class="ease again" onclick={() => rate(Rating.Again)}>
            <span class="ease-body">
              <span class="ivl">{labels[Rating.Again]}</span>
              <span class="ease-label">AGAIN</span>
            </span>
          </button>
          <button class="ease hard" onclick={() => rate(Rating.Hard)}>
            <span class="ease-body">
              <span class="ivl">{labels[Rating.Hard]}</span>
              <span class="ease-label">HARD</span>
            </span>
          </button>
          <button class="ease good" onclick={() => rate(Rating.Good)}>
            <span class="ease-body">
              <span class="ivl">{labels[Rating.Good]}</span>
              <span class="ease-label">GOOD</span>
            </span>
          </button>
          <button class="ease easy" onclick={() => rate(Rating.Easy)}>
            <span class="ease-body">
              <span class="ivl">{labels[Rating.Easy]}</span>
              <span class="ease-label">EASY</span>
            </span>
          </button>
        </div>
      {/if}
    </footer>
  {:else}
    <footer class="bottom">
      <button class="show-answer" onclick={onclose}>BACK TO DECKS</button>
    </footer>
  {/if}
</div>

{#if actionsOpen}
  <DeckActionsSheet
    deckLabel={deckPathLabel(deckName)}
    undo={undoable.undo === null
      ? undefined
      : {
          label: `Undo ${describeUndoOp(undoable.undo)}`,
          onchoose: () => {
            closeDeckActions();
            void undoLast();
          },
        }}
    redo={undoable.redo === null
      ? undefined
      : {
          label: `Redo ${describeUndoOp(undoable.redo)}`,
          onchoose: () => {
            closeDeckActions();
            void redoLast();
          },
        }}
    onaddnew={canAddNewNow
      ? () => {
          closeDeckActions();
          void addNewCardsNow(10);
        }
      : undefined}
    onstudymore={() => void openExtraOptions()}
    onnotesettings={settingsTargets.length === 0
      ? undefined
      : openNoteSettings}
    onappearance={hasAppearanceSettings(deckName) ? openAppearance : undefined}
    arrange={{ onopen: openCardLayout }}
    switches={cardSwitches}
    onreset={() => void openResetDialog()}
    onclose={closeDeckActions}
  >
    {#snippet settingRow(content, modified, name, onreset)}
      <div class="menu-setting"><SettingChange {modified} settingName={name} {onreset}>{#snippet heading()}{@render content()}{/snippet}</SettingChange></div>
    {/snippet}

  </DeckActionsSheet>
{/if}

{#if appearanceOpen}
  <AppearanceDialog {deckName} preview={item} {noteSelections} {ondiatonicselectionchange} {onprogressionselectionchange} onclose={closeAppearance} />
{/if}

{#if resetOpen}
  <ResetProgressDialog
    {deckName}
    preview={resetPreviewCounts}
    loading={resetPreviewLoading}
    onconfirm={() => void confirmReset()}
    oncancel={closeResetDialog}
  />
{/if}

{#if extraOptionsOpen}
  <ExtraStudyDialog
    deckLabel={deckPathLabel(deckName).split("::").at(-1) ?? deckName}
    availability={extraAvailability}
    loading={loadingExtraAvailability}
    onstart={(selection) => void startExtraStudy(selection)}
    oncancel={closeExtraOptions}
  />
{/if}

{#if settingsOpen && settingsTargets.length > 0}
  <NoteSettingsDialog
    targets={settingsTargets}
    {noteSelections}
    onpreviewfretwindow={(selection) => (previewFretWindow = selection)}
    {oncirclenoteselectionchange}
    {onfretboardnoteselectionchange}
    {onfretboardfretcountchange}
    {onfretwindowchange}
    {onguitardifficultychange}
    {onguitaroverrideschange}
    {onguitartuningchange}
    {onintervalpairselectionchange}
    {onmixedclefschange}
    {onstaffnoteselectionchange}
    {onmovabledokeyselectionchange}
    {ondiatonicselectionchange}
    {onprogressionselectionchange}
    onclose={closeNoteSettings}
  />
{/if}

<style>
  .menu-setting { padding: 0 12px 0 8px; }
  .menu-setting :global(.action) { padding-inline: 8px 0; }
  .arrange-part { flex: 1 1 160px; min-width: 0; }
  .arrange-control { max-width: 100%; }
  .step-controls { display: flex; align-items: center; gap: 8px; }
  .step-controls button { margin-left: 0; padding: 0; width: 40px; }
  .laying-out :global(.reset-setting) { pointer-events: auto; }
  .board-height input[type="range"] { width: min(130px, 32vw); }

  .screen {
    height: 100%;
    display: flex;
    flex-direction: column;
    /* The minimized bar hangs over the card rather than sitting above it. */
    position: relative;
    --minimal-bar: 36px;
    --app-bar: 56px;
  }

  .appbar {
    display: flex;
    align-items: center;
    gap: 4px;
    padding: 0 8px;
    height: var(--app-bar);
    background: var(--primary);
    color: var(--on-primary);
    box-shadow: 0 2px 4px rgb(0 0 0 / 0.25);
    flex: none;
  }

  /* Cut down for a screen with no height to spare: the bar comes out of the
     column altogether and its two buttons hang over the top corners of the
     card, so the whole screen is the card's. The name of the deck goes — the
     reader chose it a moment ago, and the sheet still carries it — but its
     heading stays in the row, hidden, to hold the buttons at the two ends.

     Nothing but the buttons takes a tap: the card underneath is answered by
     tapping what it draws, and a strip across the top of it that swallowed
     that would cost more than the bar did. */
  .appbar.minimal {
    position: absolute;
    top: 0;
    right: 0;
    left: 0;
    z-index: 5;
    height: var(--minimal-bar);
    background: transparent;
    box-shadow: none;
    pointer-events: none;
  }

  .appbar.minimal h1 {
    visibility: hidden;
  }

  .appbar.minimal .appbar-action {
    width: var(--minimal-bar);
    height: var(--minimal-bar);
    /* Its own ground, since what is behind it is now the card and not the
       bar's colour. */
    background: rgb(0 0 0 / 0.4);
    color: #fff;
    font-size: 17px;
    pointer-events: auto;
  }

  /* Cut down, the bar is two buttons over the top corners of the card rather
     than a row above it, and that is all a strip down the edge has to start
     below. */
  .appbar.minimal ~ .bottom {
    --app-bar: var(--minimal-bar);
  }

  .appbar.minimal .importing {
    border-radius: 10px;
    padding: 2px 8px;
    background: rgb(0 0 0 / 0.4);
    color: #fff;
  }

  .appbar h1 {
    flex: 1;
    margin: 0;
    font-size: 20px;
    font-weight: 500;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .appbar-action {
    width: 48px;
    height: 48px;
    font-size: 22px;
    color: var(--on-primary);
    border-radius: 50%;
    flex: none;
  }

  .importing {
    flex: none;
    padding-right: 4px;
    font-size: var(--ui-font-size-secondary);
    opacity: 0.85;
  }

  .card-area {
    position: relative;
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    background: var(--surface);
  }

  .card-area :global(iframe) {
    flex: 1;
    min-height: 0;
    height: auto;
  }

  /* Only the card turns; the app bar and the answer buttons stay where the
     hands are. What the turn overruns is cropped here, in the area's own
     shape. */
  .card-rotator {
    position: relative;
    flex: 1;
    min-height: 0;
    container-type: size;
    overflow: hidden;
  }

  /* The card and the space above it, in the card's own frame: upright it is
     the area, turned it is the area laid on its side, which is what `cq`
     units name — so a sideways card fills the space rather than being
     cropped by it. */
  .card-turn {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    container-type: size;
  }

  .card-turn :global(iframe) {
    flex: 1;
    width: 100%;
    min-height: 0;
  }

  .card-rotator.clockwise .card-turn,
  .card-rotator.anticlockwise .card-turn {
    inset: auto;
    top: 50%;
    left: 50%;
    width: 100cqh;
    height: 100cqw;
    translate: -50% -50%;
  }

  .card-rotator.clockwise .card-turn {
    rotate: 90deg;
  }

  /* Standing on its head needs no resizing: the card's own sides are still
     the area's. */
  .card-rotator.upside-down .card-turn {
    rotate: 180deg;
  }

  .card-rotator.anticlockwise .card-turn {
    rotate: -90deg;
  }

  .congrats {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    color: var(--on-surface-muted);
    text-align: center;
    padding: 16px;
    overflow-y: auto;
  }

  .congrats-title {
    font-size: 20px;
    color: var(--on-surface);
    margin: 0 0 8px;
  }

  .session-summary {
    margin: 0;
  }

  .study-more {
    margin-top: 24px;
  }

  .primary-action {
    min-height: 44px;
    padding: 0 18px;
    border-radius: 4px;
    background: var(--count-new);
    color: #0b1720;
    font-size: var(--ui-font-size-secondary);
    font-weight: 500;
    letter-spacing: 0.04em;
  }

  .bottom {
    flex: none;
    background: var(--surface);
    border-top: 1px solid var(--divider);
    padding-bottom: env(safe-area-inset-bottom, 0);
  }

  /* What was undone, said over the foot of the card for a moment and then
     gone. It is the card's own area rather than the screen's, so it sits
     above the answer buttons rather than over them, and it takes no tap. */
  .undone {
    position: absolute;
    right: 8px;
    bottom: 8px;
    left: 8px;
    z-index: 6;
    margin: 0;
    border-radius: 10px;
    padding: 10px 14px;
    background: rgb(0 0 0 / 0.8);
    color: #fff;
    font-size: var(--ui-font-size-secondary);
    text-align: center;
    pointer-events: none;
  }

  /* What is said while the card is being set out, over the foot of the card
     as the undo notice is: the card keeps the size it is studied at, so a part
     is put where it will be, and nothing else takes a tap meant for a part. */
  .laying-out {
    container-type: inline-size;
    box-sizing: border-box;
    max-height: calc(100% - 16px);
    overflow: auto;
    position: absolute;
    right: 8px;
    bottom: 8px;
    left: 8px;
    z-index: 6;
    /* Only what it says takes a tap: a drag begun over the rest of it is one
       on whatever is underneath. */
    pointer-events: none;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 12px;
    border-radius: 12px;
    padding: 8px 14px;
    background: rgb(0 0 0 / 0.72);
    color: #fff;
    font-size: var(--ui-font-size-secondary);
  }

  .laying-out.dragging {
    opacity: 0;
  }

  .laying-out.dragging :global(*) { pointer-events: none; }

  .laying-out button.fold {
    display: grid;
    place-items: center;
    width: 40px;
    padding: 0;
    margin: 0;
  }
  .collapsed .layout-help { display: none; }
  .collapsed .layout-heading button.done { margin-left: auto; }
  .move-label { margin-right: 4px; }
  @container (width < 320px) {
    .move-label { display: none; }
  }

  .laying-out button.history { padding: 0 9px; }
  .laying-out button:disabled { opacity: 0.45; }
  .layout-help[open] { order: -1; flex-basis: 100%; }

  .laying-out.high {
    top: 8px;
    bottom: auto;
  }

  .laying-out p {
    flex: 1 0 100%;
    margin: 0;
  }

  .layout-heading {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
    flex: 1 0 100%;
  }

  .layout-tip {
    flex: 1;
    min-width: 100px;
    text-align: center;
    line-height: 1.2;
  }

  .layout-help {
    margin-right: auto;
  }

  .layout-help :is(summary, textarea) {
    pointer-events: auto;
  }

  .layout-help summary {
    list-style: none;
    color: var(--count-new);
    width: fit-content;
    cursor: pointer;
    min-height: 32px;
    align-content: center;
  }

  .layout-help textarea {
    box-sizing: border-box;
    width: 100%;
    max-height: 25vh;
    margin-top: 8px;
    color: #fff;
    background: #111827;
    font-size: var(--ui-font-size-caption);
  }

  .laying-out button {
    pointer-events: auto;
    flex: none;
    min-height: 40px;
    padding: 0 14px;
    margin-left: auto;
    border-radius: 20px;
    background: rgb(255 255 255 / 0.15);
    color: #fff;
    font-size: var(--ui-font-size-secondary);
    font-weight: 500;
    letter-spacing: 0.04em;
  }

  .board-height {
    pointer-events: auto;
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 44px;
  }

  .board-height input {
    min-height: 44px;
    margin: 0;
    touch-action: none;
  }

  .board-height select {
    min-height: 44px;
    color: #fff;
    background: #263238;
    border: 1px solid #78909c;
    border-radius: 6px;
    padding: 0 8px;
    font: inherit;
  }

  .laying-out button ~ button {
    margin-left: 0;
  }

  .sample-row {
    flex: 1 1 auto;
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 4px;
  }
  .sample-row button { margin: 0; width: 40px; padding: 0; font-size: 24px; }
  .sample-row label { margin-left: auto; }
  .laying-out button.return-card { margin: 0; }

  .layout-actions {
    flex: 1 0 100%;
    display: flex;
    gap: 8px;
  }

  .layout-actions button:first-child { margin: 0 auto 0 0; }
  .layout-actions button.cancel { background: transparent; }

  .laying-out button.done {
    background: var(--count-new);
    color: #0b1720;
  }

  .laying-out button:active {
    filter: brightness(0.9);
  }

  /* Anchored to an edge rather than lying across the foot of the screen.
     Like the minimized bar, the row comes out of the column and hangs over
     the card, so the card keeps the height the bar would have cost. */
  .bottom.anchored {
    position: absolute;
    right: 0;
    bottom: 0;
    left: 0;
    z-index: 5;
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: 8px;
    padding: 8px;
    padding-bottom: calc(8px + env(safe-area-inset-bottom, 0px));
    background: transparent;
    border-top: none;
    /* Only the buttons take a tap: the rest of the row is the card. */
    pointer-events: none;
  }

  .bottom.anchored > * {
    pointer-events: auto;
  }

  /* Each control carries its own ground, since what is behind it is now the
     card and not the bar's colour. */
  .bottom.anchored .counts {
    padding: 2px 8px;
    border-radius: 10px;
    background: rgb(0 0 0 / 0.4);
  }

  .bottom.anchored .show-answer {
    width: auto;
    height: 44px;
    padding: 0 20px;
    border-radius: 22px;
    background: rgb(0 0 0 / 0.4);
    color: #fff;
  }

  .bottom.anchored .eases {
    border-radius: 12px;
    overflow: hidden;
    background: rgb(0 0 0 / 0.4);
  }

  .bottom.anchored .ease {
    flex: none;
    width: 60px;
    height: 54px;
    border-left-color: rgb(255 255 255 / 0.3);
  }

  .bottom.anchored .ivl {
    color: rgb(255 255 255 / 0.7);
  }

  .bottom.anchored .show-answer:active,
  .bottom.anchored .ease:active {
    background: rgb(0 0 0 / 0.55);
  }

  /* The counts keep the far end of the edge, so the buttons keep the hand's. */
  .bottom.anchored.left {
    flex-direction: row-reverse;
  }

  .bottom.anchored.top {
    top: var(--app-bar);
    bottom: auto;
    align-items: flex-start;
    padding-bottom: 8px;
  }

  /* Down a side: the row stands up into a strip from under the app bar to the
     foot of the screen, and its labels stand with it. A phone held upright can
     then be answered beside a card on its side, without the two facing
     different ways. */
  .bottom.anchored.turned {
    top: var(--app-bar);
    bottom: 0;
    flex-direction: column;
    align-items: flex-start;
  }

  /* Which end of the strip the buttons are at; the counts take the other. */
  .bottom.anchored.turned.top {
    flex-direction: column-reverse;
  }

  .bottom.anchored.turned.left {
    right: auto;
    left: 0;
  }

  .bottom.anchored.turned.right {
    right: 0;
    left: auto;
    align-items: flex-end;
  }

  /* AGAIN to EASY runs the way it does on the card: down the strip beside a
     card turned clockwise, up it beside one turned the other way. */
  .bottom.anchored.turned .eases {
    flex-direction: column;
  }

  .bottom.anchored.turned.anticlockwise .eases {
    flex-direction: column-reverse;
  }

  .bottom.anchored.turned .ease {
    height: 64px;
    border-left: none;
    border-top: 1px solid rgb(255 255 255 / 0.3);
  }

  .bottom.anchored.turned .ease:first-child {
    border-top: none;
  }

  /* Stacked the other way up, it is the last button that is at the top of the
     strip and wants no line above it. */
  .bottom.anchored.turned.anticlockwise .ease:first-child {
    border-top: 1px solid rgb(255 255 255 / 0.3);
  }

  .bottom.anchored.turned.anticlockwise .ease:last-child {
    border-top: none;
  }

  .bottom.anchored.turned .show-answer {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 60px;
    height: 170px;
    padding: 0;
    border-radius: 30px;
  }

  .bottom.anchored.turned .ease-body,
  .bottom.anchored.turned .counts-body,
  .bottom.anchored.turned .answer-label {
    rotate: 90deg;
  }

  .bottom.anchored.turned.anticlockwise .ease-body,
  .bottom.anchored.turned.anticlockwise .counts-body,
  .bottom.anchored.turned.anticlockwise .answer-label {
    rotate: -90deg;
  }

  /* The ground goes on the numbers themselves once they are turned: a box the
     size the row left behind would sit crooked behind them. */
  .bottom.anchored.turned .counts {
    align-items: center;
    width: 2.2em;
    height: 5.5em;
    padding: 0;
    background: none;
  }

  .bottom.anchored.turned .counts-body {
    padding: 2px 8px;
    border-radius: 10px;
    background: rgb(0 0 0 / 0.4);
  }

  /* An edge on its own rather than one end of it: the buttons spread along the
     whole of it, as they do across the foot of the screen, and the counts take
     the near end. */
  .bottom.anchored.turned.full .eases,
  .bottom.anchored.turned.full .ease,
  .bottom.anchored.turned.full .show-answer {
    flex: 1;
    height: auto;
  }

  /* Taken hold of like a part of the card: it lies along an edge rather than
     anywhere the finger stops, so what it takes is the drag itself and not the
     press of an answer. Anchored to an edge it hands its taps to its buttons;
     while it is being arranged it keeps them, or there would be nothing left
     to take hold of. */
  .bottom.outlined {
    outline: 1px dashed rgb(148 163 184 / 0.65);
    outline-offset: -2px;
  }
  .bottom.outlined.selected { outline: 2px solid #42a5f5; }

  .bottom.arranging {
    touch-action: none;
    pointer-events: auto;
  }

  .bottom.arranging > * {
    pointer-events: none;
  }

  .counts {
    display: flex;
    justify-content: center;
    padding: 4px 0 0;
    font-size: var(--ui-font-size-secondary);
    font-variant-numeric: tabular-nums;
  }

  /* The three numbers as one block, so a strip down the edge turns them
     together, the way it turns an ease's two lines. */
  .counts-body {
    display: flex;
    gap: 12px;
  }

  .count.new {
    color: var(--count-new);
  }

  .count.learn {
    color: var(--count-learn);
  }

  .count.due {
    color: var(--count-due);
  }

  .count.current {
    text-decoration: underline;
  }

  .answer-label {
    display: block;
    white-space: nowrap;
  }

  .show-answer {
    display: block;
    width: 100%;
    /* Match the rating row so revealing an answer keeps the iframe viewport,
       including height-dependent diagram sizes and offsets, unchanged. */
    height: 60px;
    font-size: var(--ui-font-size-label);
    font-weight: 500;
    letter-spacing: 0.05em;
    color: var(--on-surface);
  }

  .show-answer:active,
  .ease:active {
    filter: brightness(0.92);
    background: var(--bg);
  }

  .eases {
    display: flex;
  }

  .ease {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    height: 60px;
    border-left: 1px solid var(--divider);
  }

  /* The interval and the label as one block, so a strip down the edge turns
     the two together. */
  .ease-body {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
  }

  .ease:first-child {
    border-left: none;
  }

  .ivl {
    font-size: var(--ui-font-size-secondary);
    color: var(--on-surface-muted);
  }

  .ease-label {
    font-size: var(--ui-font-size-label);
    font-weight: 500;
    letter-spacing: 0.05em;
  }

  .ease.again .ease-label {
    color: var(--ease-again);
  }

  .ease.hard .ease-label {
    color: var(--ease-hard);
  }

  .ease.good .ease-label {
    color: var(--ease-good);
  }

  .ease.easy .ease-label {
    color: var(--ease-easy);
  }
</style>
