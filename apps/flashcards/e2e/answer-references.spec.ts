// SPDX-FileCopyrightText: Copyright (c) 2026 Wataru Ashihara <wataash0607@gmail.com>
// SPDX-License-Identifier: Apache-2.0
import type { Page } from "@playwright/test";
import { expect, openDeckSettings, test } from "./fixtures";

test.use({ viewport: { width: 390, height: 844 } });

async function open(page: Page, deck: string, title: string) {
  await page.addInitScript(() => {
    if (window.top === window) localStorage.setItem("music-flashcards:hidden-decks", "[]");
  });
  await page.goto("/");
  await openDeckSettings(page.locator(`[data-deck="${deck}"]`));
  const ref = page.locator("details.reference").filter({ hasText: title });
  await expect(ref).not.toHaveAttribute("open");
  await ref.locator("summary").click();
  await expect(ref.getByRole("table")).toBeVisible();
  await expect(ref.getByRole("columnheader").first()).toBeInViewport();
  return ref;
}

test("mixed clef reference follows the draft and moves without editing it", async ({ page, shot }) => {
  const ref = await open(page, "Music Staff::Mixed Clefs", "Clef reference");
  const notes = ref.locator(".mixed-answers text");
  await expect(notes).toHaveText(["B4", "D3"]);
  for (const clef of ["Alto", "Tenor"]) await page.getByLabel(clef, { exact: true }).check();
  await expect(notes).toHaveText(["B4", "D3", "C4", "A3"]);
  await ref.scrollIntoViewIfNeeded();
  await shot("mixed");
  await ref.getByRole("button", { name: "Raise note" }).click();
  await expect(notes).toHaveText(["C5", "E3", "D4", "B3"]);
  // The position button extends over the row, including its last pitch.
  const cell = await ref.getByRole("row", { name: /Line 3 / }).locator("td").last().boundingBox();
  await page.mouse.click(cell!.x + cell!.width / 2, cell!.y + cell!.height / 2);
  await expect(notes).toHaveText(["B4", "D3", "C4", "A3"]);
  await expect(ref.locator("tbody tr")).toHaveCount(33);
  await page.getByRole("button", { name: "CANCEL" }).click();
  await expect(ref).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem("music-flashcards:mixed-clefs"))).toBeNull();
});

for (const [kind, first, notes] of [["Triads", "C", "CEG"], ["Four-note Chords", "C7", "CEGB♭"]]) {
  test(`${kind} filter preserves the original frequency ranks`, async ({ page, shot }) => {
    const ref = await open(page, `Chord Tones (${kind})`, "Chord reference");
    const row = ref.locator("tbody tr").first();
    await expect(row.locator("td")).toHaveText([first, notes]);
    await shot(kind === "Triads" ? "triads" : "four");
    await ref.getByLabel("Reference root").selectOption({ label: "F" });
    await expect(row.locator("th")).toHaveText(first === "C" ? "2" : "5");
    await ref.getByLabel("Sort chords").selectOption("quality");
    await expect(row.locator("td").first()).toHaveText(/^F/);
    await ref.getByLabel("Reference root").selectOption("");
    await ref.getByLabel("Sort chords").selectOption("root");
    await expect(row.locator("td").first()).toHaveText(/^A/);
  });
}

test("diatonic reference shows minor origins and follows uncommitted keys", async ({ page, shot }) => {
  const ref = await open(page, "Diatonic Chords", "Chord reference");
  await ref.getByLabel("Reference key").selectOption({ label: "A minor" });
  const rows = ref.locator("tbody tr");
  await expect(rows).toHaveCount(9);
  await expect(rows.nth(5).locator("td")).toHaveText(["V7", "Harmonic / melodic", "E7"]);
  await ref.scrollIntoViewIfNeeded();
  await shot("diatonic");
  await page.getByRole("button", { name: "A minor", exact: true }).click();
  await expect(ref.getByLabel("Reference key")).not.toHaveValue("A minor");
  await ref.getByLabel("Reference scope").selectOption({ label: "All" });
  await ref.getByLabel("Reference key").selectOption({ label: "A minor" });
  await expect(rows).toHaveCount(15);
});

test("progression reference can show all keys without selecting them", async ({ page, shot }) => {
  const ref = await open(page, "II–V–I Progressions", "Progression reference");
  const rows = ref.locator("tbody tr");
  await expect(rows).toHaveCount(11);
  await ref.getByLabel("Reference mode").selectOption("minor");
  await expect(rows.filter({ hasText: "Am7" }).first().locator("td")).toHaveText(["A", "Bø7", "E7", "Am7"]);
  await shot("progression");
  await ref.getByLabel("Reference scope").selectOption({ label: "All keys" });
  await expect(rows).toHaveCount(15);
  await ref.getByLabel("Reference scope").selectOption({ label: "Selected keys" });
  await expect(rows).toHaveCount(11);
});

test("narrow references follow Appearance without clipping the dialog", async ({ page }) => {
  await page.setViewportSize({width:320, height:680});
  await page.addInitScript(() => {
    if (window.top === window) localStorage.setItem("music-flashcards:chord-notation", JSON.stringify({ minor:"min7", halfDiminished:"m7(♭5)" }));
  });
  const ref = await open(page, "II–V–I Progressions", "Progression reference");
  await ref.getByLabel("Reference mode").selectOption("minor");
  await expect(ref.locator("tbody tr").filter({hasText:"Amin7"}).first().locator("td")).toHaveText(["A","Bm7(♭5)","E7","Amin7"]);
  expect(await ref.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
});
