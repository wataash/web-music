// SPDX-FileCopyrightText: Copyright (c) 2026 Wataru Ashihara <wataash0607@gmail.com>
// SPDX-License-Identifier: Apache-2.0

import { POSITIONS, formatNoteName, pointAtClockAngle } from "@circle-of-fifths/core";
import { MAJOR_KEYS } from "@web-music/music-staff-core";
import type { NoteRow } from "./db";
import { DIATONIC_VARIANTS, diatonicChord, diatonicDirection, type DiatonicContext } from "./diatonic-selection";
import { iiVIGroups, isProgressionCard } from "./progression-selection";

function circleContext(note: Pick<NoteRow, "fields" | "tags">) {
  if (isProgressionCard(note)) {
    const mode = note.fields[1];
    if (mode === "major" || mode === "minor") {
      return { fifths: Number(note.fields[2]), answers: iiVIGroups(mode) };
    }
  }
  if (!diatonicDirection(note)) return;
  try {
    const context: DiatonicContext = JSON.parse(note.fields[7])[0];
    const answer = DIATONIC_VARIANTS.find(v => v.id === context.variant);
    if (answer) return { fifths: context.fifths, answers: [answer] };
  } catch { return; }
}

// Each natural degree belongs to one of the seven cells around the key signature.
const majorDegrees = [3, 0, 4];
const minorDegrees = [1, 5, 2, 6];
const natural = DIATONIC_VARIANTS.filter(v => v.mode === "major");

function sector(inner: number, outer: number, angle: number) {
  const point = (radius: number, delta: number) => {
    const { x, y } = pointAtClockAngle(0, radius, angle + delta);
    return `${x.toFixed(2)} ${y.toFixed(2)}`;
  };
  return `M${point(outer,-15)} A${outer} ${outer} 0 0 1 ${point(outer,15)} L${point(inner,15)} A${inner} ${inner} 0 0 0 ${point(inner,-15)}Z`;
}

export function withAnswerCircle(html: string, note: Pick<NoteRow, "fields" | "tags">, enabled = false): string {
  if (!enabled) return html;
  const context = circleContext(note);
  if (!context || !MAJOR_KEYS.some(key => key.fifths === context.fifths)) return html;
  const { fifths, answers } = context;
  const roots = natural.map(variant => diatonicChord(fifths, variant).notes[0]);
  let cells = "";
  let callout = "";
  for (const [index, position] of POSITIONS.entries()) {
    const angle = index * 30;
    // Offset zero is the column immediately counterclockwise from the tonic major.
    const offset = (index - fifths + 13) % 12;
    for (const inner of [false, true]) {
      const degree = (inner ? minorDegrees : majorDegrees)[offset];
      const answer = answers.find(v => (v.degree + (v.mode === "minor" ? 5 : 0)) % 7 === degree);
      const fallback = inner ? position.minor : position.major;
      const root = roots[degree] ?? formatNoteName(fallback.length === 2 && fifths >= 0 ? fallback[0] : fallback[1]);
      const label = inner && answer?.quality !== "7" ? root.toLowerCase() : root;
      const target = answer && diatonicChord(fifths, answer).notes[0];
      const selected = target === root;
      const tone = selected ? "selected" : degree !== undefined ? "member" : "other";
      const { x, y } = pointAtClockAngle(0, inner ? 108 : 153, angle);
      const size = (inner ? 26 : 30) - (label.length - 1) * 3;
      cells += `<g class="${tone}"><path d="${sector(inner ? 85 : 130, inner ? 130 : 176, angle)}"/><text x="${x}" y="${y + size * .31}" font-size="${size}">${label}</text></g>`;
      if (target && !selected) {
        const tip = pointAtClockAngle(0, 176, angle);
        const badge = pointAtClockAngle(0, 201, angle);
        callout = `<g class="selected raised" transform="translate(${badge.x} ${badge.y})">
          <line x2="${tip.x - badge.x}" y2="${tip.y - badge.y}" stroke="#fcd34d" stroke-width="3"/>
          <rect x="-30" y="-17" width="60" height="34" rx="8"/><text y="8" font-size="24">${target}</text></g>`;
      }
    }
  }
  const svg = `<svg class="answer-circle" data-card-part="board" viewBox="-232 -220 464 440" text-anchor="middle" aria-hidden="true">${cells}${callout}</svg>`;
  return circleStyle + html.replace("</main>", svg + "</main>");
}

const circleStyle = `<style>
  .diatonic-card:has(.answer-circle) {
    display:grid; grid-template-columns:100%; place-items:center; align-content:center;
    padding:10px 0; gap:4px; overflow:hidden;
  }
  .diatonic-card:has(.answer-circle) .diatonic-question {
    padding:0 10px; box-sizing:border-box; font-size:calc(min(13vw,7vh) * var(--text-scale,1));
  }
  .diatonic-card:has(.answer-circle) .diatonic-key { margin-bottom:4px }
  .answer-circle {
    grid-area:2/1; width:min(100%,61vh); scale:var(--board-scale,1);
    fill:#111827; color:#939fb2;
  }
  .card:not(.nightMode):not(.night_mode) .answer-circle { fill:#f1f5f9; color:#53647a }
  .answer-circle path { stroke:#77869b; stroke-width:1.2 }
  .answer-circle text { fill:currentColor }
  .answer-circle .member { fill:#34465e; color:white }
  .answer-circle .selected { fill:#fcd34d; color:#111827 }
  .diatonic-card--front .answer-circle { visibility:hidden }
  .diatonic-card:not(.progression-card):has(.answer-circle) .diatonic-answer {
    grid-area:2/1; z-index:1; font-size:calc(min(10vw,6vh) * var(--text-scale,1));
  }
  .diatonic-card:has(.answer-circle) .diatonic-answer .chord-symbol:has(.chord-quality-text) { font-size:.78em }
  .diatonic-card:has(.answer-circle) .diatonic-answer .chord-symbol:has(.chord-modifier) { font-size:.55em }
  .diatonic-card.progression-card:has(.answer-circle) :is(.diatonic-question,.diatonic-answer) { font-size:calc(min(8vw,4.6vh) * var(--text-scale,1)) }
  .progression-card .answer-circle { grid-row:3; width:min(100%,53vh) }
  @media(max-height:440px) and (orientation:landscape) {
    .diatonic-card:has(.answer-circle) { grid-template-columns:44% 56%; padding-top:38px }
    .diatonic-card:has(.answer-circle) .answer-circle { grid-area:1/2; width:min(100%,80vh) }
    .diatonic-card:not(.progression-card):has(.answer-circle) .diatonic-answer { grid-area:1/2 }
    .progression-card:has(.answer-circle) .diatonic-answer { grid-area:2/1 }
    .progression-card:has(.answer-circle) .answer-circle { grid-row:1/3 }
  }
</style>`;
