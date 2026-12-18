// SPDX-FileCopyrightText: Copyright (c) 2026 Wataru Ashihara <wataash0607@gmail.com>
// SPDX-License-Identifier: Apache-2.0
import { expect, openDeckSettings, test } from "./fixtures";

test.use({ viewport: { width: 390, height: 844 }, colorScheme: "dark" });

test("Mixed Clefs reads one staff position in the selected clefs", async ({ page, shot }) => {
  const row = page.locator('[data-deck="Music Staff::Mixed Clefs"]');
  const card = page.frameLocator('iframe[title="card"]');
  const staff = card.locator(".mixed-staff");
  const answers = staff.locator(".mixed-answers text");

  async function study(pitches: string[]) {
    await row.locator(".deck-study").click({ position: { x: 20, y: 20 } });
    await expect(staff.locator(".staff__line")).toHaveCount(5);
    await expect(staff.locator(".staff__note-head")).toHaveCount(1);
    await expect(staff.locator(".staff__clef")).toHaveCount(pitches.length);
    await expect(answers.first()).toBeHidden();
    const before = await staff.boundingBox();
    await shot("question");
    await page.getByRole("button", { name: "Show answer" }).click();
    await expect(answers.first()).toBeVisible();
    await expect(answers).toHaveText(pitches);
    expect(await staff.boundingBox()).toEqual(before);
    await shot("answer");
  }

  await page.goto("/");
  await study(["B4", "D3"]);
  await page.getByRole("button", { name: "Back", exact: true }).click();
  await openDeckSettings(row);
  await page.getByLabel("Tenor", { exact: true }).check();
  await page.getByLabel("Alto", { exact: true }).check();
  await shot("settings");
  await page.getByRole("button", { name: "APPLY", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.reload();
  await study(["B4", "D3", "C4", "A3"]);
});

test("answer preview leaves the study question untouched", async ({ page }) => {
  await page.goto("/");
  await page.locator('[data-deck="Music Staff::Mixed Clefs"] .deck-study').click();
  const answer = page.frameLocator('iframe[title="card"]').locator(".mixed-answers text").first();
  await expect(answer).toBeAttached();
  await page.getByRole("button", { name: "Deck actions" }).click();
  await page.getByRole("menuitem", { name: "Arrange card" }).click();
  await expect(answer).toBeVisible();
  const preview = page.getByRole("checkbox", { name: "Preview answer" });
  await preview.uncheck();
  await expect(answer).toBeHidden();
  await expect(page.getByRole("group", { name: "Answer size" })).toHaveCount(0);
  await preview.check();
  await expect(answer).toBeVisible();
  await page.getByRole("button", { name: "DONE" }).click();
  await expect(answer).toBeHidden();
  await expect(page.getByRole("button", { name: "SHOW ANSWER" })).toBeVisible();
});
