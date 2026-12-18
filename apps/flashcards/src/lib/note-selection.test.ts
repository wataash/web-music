// SPDX-FileCopyrightText: Copyright (c) 2026 Wataru Ashihara <wataash0607@gmail.com>
// SPDX-License-Identifier: Apache-2.0

import { DEFAULT_MIXED_CLEFS } from "./mixed-clefs";
import { describe, expect, it } from "vitest";

import { DEFAULT_CIRCLE_NOTE_SELECTION } from "./circle-note-selection";
import { DEFAULT_FRETBOARD_FRET_COUNT, DEFAULT_FRETBOARD_NOTE_SELECTION, parseFretboardFretCount } from "./fretboard-card";
import { DEFAULT_FRET_WINDOW } from "./guitar-interval-selection";
import { DEFAULT_GUITAR_TUNING } from "./guitar-tuning";
import { DEFAULT_INTERVAL_PAIR_SELECTION } from "./interval-pair-selection";
import { deckSettingsTarget, includesSelectedNote } from "./note-selection";
import { DEFAULT_MOVABLE_DO_KEYS, parseMovableDoKeys } from "./movable-do-key-selection";
import { parseDiatonicSelections } from "./diatonic-selection";
import {
  ALL_STAFF_NOTES,
  parseMovableDoStaffSelections,
  DEFAULT_STAFF_NOTE_SELECTION,
} from "./staff-note-selection";

const selections = {
  circle: {
    noteToCell: DEFAULT_CIRCLE_NOTE_SELECTION,
    intervals: DEFAULT_CIRCLE_NOTE_SELECTION,
  },
  fretboardNotes: new Set(DEFAULT_FRETBOARD_NOTE_SELECTION),
  fretboardFretCount: DEFAULT_FRETBOARD_FRET_COUNT,
  fretWindow: DEFAULT_FRET_WINDOW,
  guitarDifficulty: 10, guitarOverrides: {},
  guitarTuning: DEFAULT_GUITAR_TUNING,
  intervalPairs: new Set(DEFAULT_INTERVAL_PAIR_SELECTION),
  staff: DEFAULT_STAFF_NOTE_SELECTION,
  mixedClefs: DEFAULT_MIXED_CLEFS,
  movableDoStaff: parseMovableDoStaffSelections(null),
  movableDoKeys: new Set(DEFAULT_MOVABLE_DO_KEYS),
  diatonic: parseDiatonicSelections(null),
  progressions: { majorKeys: [0], minorKeys: [0], showCircle: true, relativeMajor:true },
};

describe("note selection", () => {
  it("filters Solfege by its own key range instead of the regular staff range", () => {
    const selected = {
      ...selections,
      staff: { ...ALL_STAFF_NOTES, treble: ["D7"] },
      movableDoStaff: parseMovableDoStaffSelections({
        [-1]: { ...ALL_STAFF_NOTES, treble: ["A4"] },
        [-2]: { ...ALL_STAFF_NOTES, treble: ["C5"] },
      }),
    };
    const note = (fifths: number, pitch: string) => ({
      fields: ["id", "treble", pitch, String(fifths)],
      tags: "clef::treble mode::major",
    });
    expect(includesSelectedNote(note(-1, "A4"), selected)).toBe(true);
    expect(includesSelectedNote(note(-2, "A4"), selected)).toBe(false);
    expect(includesSelectedNote(note(-1, "D7"), selected)).toBe(false);
    expect(includesSelectedNote(note(-2, "C5"), selected)).toBe(true);
  });
  it("limits Position → Note without removing the full deck or other cards", () => {
    const position = (fret: number) => ({
      fields: ["id", "natural", "1", String(fret), "E"],
      tags: "direction::position-to-note",
    });
    const selected = { ...selections, fretboardFretCount: 12 };
    expect(includesSelectedNote(position(12), selected)).toBe(true);
    expect(includesSelectedNote(position(13), selected)).toBe(false);
    expect(includesSelectedNote(position(24), selections)).toBe(true);
    expect(includesSelectedNote({ fields: ["id"], tags: "" }, selected)).toBe(true);
    expect(parseFretboardFretCount(12)).toBe(12);
    expect(parseFretboardFretCount(24)).toBe(24);
    expect(parseFretboardFretCount(25)).toBe(24);
    expect(parseFretboardFretCount("12")).toBe(24);
  });
  it("applies every deck's own filter and passes the rest through", () => {
    const staffCard = {
      fields: ["id", "treble", "G4", "G", "4", "", "", ""],
      tags: "clef::treble direction::staff-to-note",
    };
    const fretboardCard = {
      fields: ["id", "enharmonic", "3", "1", "G♯A♭"],
      tags: "spelling::enharmonic direction::position-to-note",
    };

    expect(includesSelectedNote(staffCard, selections)).toBe(true);
    expect(includesSelectedNote(fretboardCard, selections)).toBe(true);
    // Note → Positions ships asking only for the naturals.
    expect(
      includesSelectedNote(
        {
          fields: ["id", "natural", "1", "", "E", "", "", "1-0 1-12 1-24"],
          tags: "spelling::natural direction::note-to-positions",
        },
        selections,
      ),
    ).toBe(true);
    expect(
      includesSelectedNote(
        {
          fields: ["id", "enharmonic", "1", "", "A♯B♭", "", "", "1-5 1-17"],
          tags: "spelling::enharmonic direction::note-to-positions",
        },
        selections,
      ),
    ).toBe(false);
    expect(
      includesSelectedNote(
        { fields: ["id", "interval", "C", "m3"], tags: "" },
        { ...selections, intervalPairs: new Set(["C M3"]) },
      ),
    ).toBe(false);
    expect(
      includesSelectedNote(
        { fields: ["id", "identification", "C♭", "M3"], tags: "" },
        selections,
      ),
    ).toBe(false);
    expect(
      includesSelectedNote(staffCard, {
        ...selections,
        staff: { ...ALL_STAFF_NOTES, treble: ["A4"] },
      }),
    ).toBe(false);
  });

  it("routes each deck's gear to its own panel", () => {
    expect(deckSettingsTarget("Music Staff (Movable Do)")?.kind).toBe("movable-do-keys");
    expect(deckSettingsTarget("Music Staff (Movable Do)::Staff → Solfege")?.kind).toBe("movable-do-keys");
    expect(deckSettingsTarget("Music Staff (Movable Do)::Staff → Solfege::Treble Clef")).toEqual({
      kind: "staff", setting: { clef: "treble", deckLabel: "Treble Clef", movableDo: true },
    });
    expect(
      deckSettingsTarget(
        "Music Staff (with Octave Numbers)::Note → Staff::Alto Clef",
      ),
    ).toEqual({
      kind: "staff",
      setting: { clef: "alto", deckLabel: "Alto Clef" },
    });
    expect(
      deckSettingsTarget(
        "(Experimental) Circle of Fifths::Note → Cell::Note → Outer (Major) Cell",
      )?.kind,
    ).toBe("circle");
    expect(deckSettingsTarget("Intervals")).toEqual({
      kind: "interval",
      setting: { deckLabel: "Intervals" },
    });
    expect(deckSettingsTarget("Interval Identification")).toEqual({
      kind: "interval",
      setting: { deckLabel: "Interval Identification" },
    });
    expect(
      deckSettingsTarget("Guitar Fretboard::Note → Positions"),
    ).toEqual({
      kind: "fretboard-note",
      setting: { deckLabel: "Note → Positions" },
    });
    expect(deckSettingsTarget("Guitar Fretboard")).toBeNull();
  });

  it("selects multiple movable-do keys without filtering other decks", () => {
    const movable = (fifths: number) => ({
      fields: ["id", "treble", "G4", String(fifths), "G", "ソ", "G4", "treble|G4"],
      tags: `clef::treble mode::major key-fifths::${fifths}`,
    });
    const chosen = { ...selections, movableDoKeys: new Set([0, -2]) };
    expect(includesSelectedNote(movable(0), chosen)).toBe(true);
    expect(includesSelectedNote(movable(-2), chosen)).toBe(true);
    expect(includesSelectedNote(movable(1), chosen)).toBe(false);
    expect(includesSelectedNote(movable(7), { ...selections, movableDoKeys: new Set([7, -7]) })).toBe(true);
    expect(includesSelectedNote(movable(-7), { ...selections, movableDoKeys: new Set([7, -7]) })).toBe(true);
    expect(includesSelectedNote({ fields: ["id"], tags: "" }, chosen)).toBe(true);
    expect(parseMovableDoKeys([1, 1, 0, 99, "-2"])).toEqual([0, 1]);
    expect(parseMovableDoKeys([])).toEqual([]);
    expect(parseMovableDoKeys(null)).toEqual(DEFAULT_MOVABLE_DO_KEYS);
    expect(DEFAULT_MOVABLE_DO_KEYS).toHaveLength(15);
  });
});
