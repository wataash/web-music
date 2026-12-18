// SPDX-FileCopyrightText: Copyright (c) 2026 Wataru Ashihara <wataash0607@gmail.com>
// SPDX-License-Identifier: Apache-2.0

import { HIGHEST_STAFF_STEP, LOWEST_STAFF_STEP, TOP_STAFF_STEP } from "@web-music/music-staff-core";
import type { WebDeckData } from "./apkg";

const base = 1_960_000_000_000;
const template = '<main class="mixed-card"><div data-card-part="staff">{{Diagram}}</div></main>';

export function createMixedClefsDeck(): WebDeckData {
  const steps = Array.from({ length: HIGHEST_STAFF_STEP - LOWEST_STAFF_STEP + 1 }, (_, i) => LOWEST_STAFF_STEP + i);
  const distance = (step: number) => Math.abs(step - TOP_STAFF_STEP / 2);
  const notes = steps.sort((a, b) => distance(a) - distance(b)).map(step => ({
    id: base + 100 + step, guid: `mixed-clefs-${step}`, mid: base + 1,
    fields: [String(step), ""], tags: "mixed-clefs",
  }));
  return {
    decks: [{ did: base, name: "Music Staff::Mixed Clefs" }],
    models: [{
      mid: base + 1, name: "Mixed Clefs", fieldNames: ["Step", "Diagram"],
      templates: [{ name: "Card 1", ord: 0, qfmt: template.replace("mixed-card", "mixed-card front"), afmt: template }],
      css: `
        .card { margin:0; background:#111827 }
        .mixed-card { min-height:100vh; display:grid; place-items:center; grid-template-columns:100%; }
        .mixed-card > div { width:calc(min(100vw, 560px) * var(--staff-scale, 1)); }
        .mixed-staff { display:block; width:100%; overflow:visible; }
        .mixed-answers text { font-size:calc(1em * var(--answer-scale, 1)); }
        .front .mixed-answers { visibility:hidden }
      `,
    }],
    notes, cards: notes.map(({ id }, i) => ({ id: id + 1000, nid: id, did: base, ord: 0, newOrder: 1000 + i })),
    media: [], rootDeckNames: [],
  };
}
