// SPDX-FileCopyrightText: Copyright (c) 2026 Wataru Ashihara <wataash0607@gmail.com>
// SPDX-License-Identifier: Apache-2.0

import { CLEFS, staffStep } from "@web-music/music-staff-core";
import { db, mediaUrls, type NoteRow } from "./db";
import { includesSelectedNote, type NoteSelections } from "./note-selection";
import type { QueueItem } from "./study";
import { mediaFilenamesIn } from "./template";

// Use the same template and subdeck as the study card. Never ask the scheduler
// for another card: the review, its grade buttons and its queue stay intact.
export async function arrangementSamples(item: QueueItem, selections: NoteSelections) {
  const cards = await db.cards.where("did").equals(item.card.did).toArray();
  const notes = await db.notes.bulkGet(cards.filter(c => c.ord === item.card.ord).map(c => c.nid));
  const eligible = notes.filter((n): n is NoteRow =>
    !!n && n.mid === item.note.mid && n.id !== item.note.id && includesSelectedNote(n, selections));
  const samples = pickSamples(eligible, item.model.fieldNames);
  const urls = await mediaUrls(mediaFilenamesIn(samples.flatMap(n => n.fields).join("\n")));
  return { samples, urls };
}

export function pickSamples(notes: NoteRow[], fields: readonly string[]): NoteRow[] {
  const picked = new Set<NoteRow>();
  const pitch = fields.indexOf("Pitch");
  const position = fields.findIndex(name => ["Step", "Fret", "FretOffset"].includes(name));
  const text = fields.flatMap((name, i) =>
    ["Question", "Answer", "Root", "Note", "Key", "Chord", "Chords", "Degree", "RelativeDegree", "Notes", "Solfege"].includes(name) ? [i] : []);
  const ranked = notes.map(note => {
    const clef = CLEFS.find(c => c === note.fields[1]);
    const level = pitch >= 0 && clef ? staffStep(clef, note.fields[pitch]) : Number(note.fields[position] ?? 0);
    const label = text.map(i => note.fields[i]).join(" ").replace(/<[^>]*>/g, "");
    return { note, level, length: [...label].length, accidentals: label.match(/[𝄪𝄫]|##|bb|♯♯|♭♭/gu)?.length ?? 0 };
  });
  function addBest(score: (entry: typeof ranked[number]) => number) {
    let best = -Infinity;
    let choice: NoteRow | undefined;
    for (const entry of ranked) {
      if (picked.has(entry.note)) continue;
      const value = score(entry);
      if (value > best) { best = value; choice = entry.note; }
    }
    if (choice) picked.add(choice);
  }
  if (pitch >= 0 || position >= 0) {
    addBest(e => -e.level);
    addBest(e => e.level);
  }
  addBest(e => e.length);
  addBest(e => e.accidentals);
  addBest(e => -e.length);
  addBest(e => e.note.id);
  return [...picked].slice(0, 4);
}
