// SPDX-FileCopyrightText: Copyright (c) 2026 Wataru Ashihara <wataash0607@gmail.com>
// SPDX-License-Identifier: Apache-2.0

import type { CardOffset, CardPart } from "@web-music/practice-ui/card-scale";

// Cache the centres once at the start of a drag, in the iframe's own axes.
export function alignmentTargets(doc: Document, part: CardPart) {
  const root = doc.documentElement;
  const x = [root.clientWidth / 2], y = [root.clientHeight / 2];
  let origin: (CardOffset & { width: number; height: number }) | undefined;
  for (const row of doc.querySelectorAll<HTMLElement>("[data-card-part]")) {
    const drawing = row.querySelector(":scope > :is(svg, img, .keyboard-frame, .fret-window)") ?? row;
    const rect = drawing.getBoundingClientRect();
    if (!rect.width || !rect.height) continue;
    const cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2;
    if (row.dataset.cardPart === part) origin ??= { x: cx, y: cy, width: rect.width, height: rect.height };
    else {
      x.push(cx);
      y.push(cy);
    }
  }
  return { origin, x, y };
}

// Leave a grab area on both axes even when the drawing is wider than the card.
export function snapAxis(origin: number | undefined, delta: number, targets: number[], size: number, viewport: number) {
  if (origin === undefined) return { delta };
  const centre = origin + delta;
  let guide: number | undefined;
  let distance = 6;
  for (const target of targets) {
    const gap = Math.abs(target - centre);
    if (gap <= distance) {
      distance = gap;
      guide = target;
    }
  }
  // Don't shift a stationary axis just because it started near a guide.
  if (delta === 0 && distance > 1) return { delta };
  const margin = Math.min(44, size, viewport / 2) - size / 2;
  const position = Math.max(margin, Math.min(viewport - margin, guide ?? centre));
  return { delta: position - origin, guide: position === guide ? guide : undefined };
}
