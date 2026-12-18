// SPDX-FileCopyrightText: Copyright (c) 2026 Wataru Ashihara <wataash0607@gmail.com>
// SPDX-License-Identifier: Apache-2.0

import { CLEFS, LOWEST_STAFF_STEP, HIGHEST_STAFF_STEP, renderMixedStaffSvg, staffStep, type Clef } from "@web-music/music-staff-core";
import { DEFAULT_STAFF_NOTE_SELECTION } from "./staff-note-selection";
import type { NoteRow } from "./db";

export const MIXED_CLEFS_KEY = "music-flashcards:mixed-clefs";
export type MixedClefs = Readonly<{ clefs: readonly Clef[]; steps: readonly number[] }>;
export const DEFAULT_MIXED_CLEFS: MixedClefs = {
  clefs: ["treble", "bass"],
  steps: DEFAULT_STAFF_NOTE_SELECTION.treble.map(pitch => staffStep("treble", pitch)),
};

export function loadMixedClefs(): MixedClefs {
  try {
    const saved = JSON.parse(localStorage.getItem(MIXED_CLEFS_KEY) ?? "null");
    const clefs = CLEFS.filter(clef => Array.isArray(saved?.clefs) && saved.clefs.includes(clef));
    const steps = Array.isArray(saved?.steps)
      ? saved.steps.filter((step: number) => Number.isInteger(step) && step >= LOWEST_STAFF_STEP && step <= HIGHEST_STAFF_STEP)
      : DEFAULT_MIXED_CLEFS.steps;
    return { clefs: clefs.length ? clefs : DEFAULT_MIXED_CLEFS.clefs, steps };
  } catch {
    return DEFAULT_MIXED_CLEFS;
  }
}

export function mixedStaffFields(note: Pick<NoteRow, "tags" | "fields">, selection = DEFAULT_MIXED_CLEFS) {
  if (note.tags !== "mixed-clefs") return {};
  return { Diagram: renderMixedStaffSvg(selection.clefs, Number(note.fields[0]), selection.steps) };
}
