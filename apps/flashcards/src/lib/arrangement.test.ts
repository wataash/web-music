// SPDX-FileCopyrightText: Copyright (c) 2026 Wataru Ashihara <wataash0607@gmail.com>
// SPDX-License-Identifier: Apache-2.0

import { expect, it } from "vitest";
import { snapAxis } from "./arrangement";

it("leaves a grab area on either edge, even for enlarged and tiny drawings", () => {
  for (const size of [22, 100, 900]) {
    const visible = Math.min(44, size);
    expect(snapAxis(200, -999, [], size, 400).delta + 200 + size / 2).toBe(visible);
    expect(snapAxis(200, 999, [], size, 400).delta + 200 - size / 2).toBe(400 - visible);
  }
  expect(snapAxis(200, 48, [250], 900, 400)).toEqual({ delta: 50, guide: 250 });
});
