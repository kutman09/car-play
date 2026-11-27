import { test, expect } from "@playwright/test";
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem("apex-velocity-save"))
      localStorage.setItem(
        "apex-velocity-save",
        JSON.stringify({
          version: 2,
          profile: {
            credits: 10000,
            owned: ["vortex-s1"],
            selected: "vortex-s1",
          },
          settings: { quality: "low", volume: 0 },
        }),
      );
  });
});
test("production menu, all catalogs, save import, buying, tuning and persistence", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await expect(
    page.getByRole("button", { name: "RACE NOW", exact: true }),
  ).toBeVisible();
  await expect(page.locator("canvas")).toBeVisible();
  await expect(page.locator(".credits")).toContainText("10,000");
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  const save = {
    version: 2,
    profile: { credits: 30000, owned: ["vortex-s1"], selected: "vortex-s1" },
    settings: { quality: "low", volume: 0 },
  };
  await page
    .getByLabel("Import progress JSON")
    .setInputFiles({
      name: "progress.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(save)),
    });
  await expect(page.locator(".notice[role=status]")).toContainText(
    "Progress imported",
  );
  await page.getByRole("button", { name: "BACK", exact: true }).click();
  await page.getByRole("button", { name: "RACE NOW", exact: true }).click();
  await expect(page.getByRole("button", { name: /^Preview / })).toHaveCount(12);
  await page
    .getByRole("button", { name: "Preview Falcon GT", exact: true })
    .click();
  await page.getByRole("button", { name: /BUY CAR/ }).click();
  await expect(page.locator(".notice[role=status]")).toContainText(
    "Added to your garage",
  );
  await page.getByRole("button", { name: "SELECT CAR", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "SELECTED", exact: true }),
  ).toBeDisabled();
  await page.reload();
  await expect(page.locator(".car-callout")).toContainText("FALCON GT");
  await expect(page.locator(".credits")).toContainText("18,000");
  await page
    .getByRole("button", { name: /^02GARAGE$|^02 GARAGE$|^GARAGE$/ })
    .click();
  await page.getByRole("button", { name: "TUNING", exact: true }).click();
  await page
    .locator(".upgrade")
    .filter({ hasText: "Engine" })
    .getByRole("button")
    .click();
  await expect(page.locator(".notice[role=status]")).toContainText(
    "Engine upgraded",
  );
  await expect(page.locator(".credits")).toContainText("16,500");
  await page.getByRole("button", { name: "CLOSE ×", exact: true }).click();
  await page.getByRole("button", { name: "PAINT", exact: true }).click();
  await page.getByLabel("color", { exact: true }).fill("#ff6633");
  await expect(page.getByLabel("color", { exact: true })).toHaveValue(
    "#ff6633",
  );
  await page.getByRole("button", { name: "CLOSE ×", exact: true }).click();
  await page.getByRole("button", { name: "BACK", exact: true }).click();
  await page
    .getByRole("button", {
      name: /^04LEADERBOARD$|^04 LEADERBOARD$|^LEADERBOARD$/,
    })
    .click();
  await expect(page.getByText("NO RECORDS YET")).toBeVisible();
  await page.getByRole("button", { name: "BACK", exact: true }).click();
  await page
    .getByRole("button", { name: /^03CAREER$|^03 CAREER$|^CAREER$/ })
    .first()
    .click();
  await expect(page.locator(".career-card")).toHaveCount(20);
  await expect(page.locator(".career-card:disabled")).toHaveCount(19);
  expect(errors).toEqual([]);
  expect(await page.evaluate(() => window.__APEX_TEST__)).toBeUndefined();
});
test("real keyboard driving, nitro, pause, recovery, restart, cameras and exit", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await page.getByRole("button", { name: "RACE NOW", exact: true }).click();
  await page.getByRole("button", { name: "CONTINUE", exact: true }).click();
  await expect(page.locator(".track-card")).toHaveCount(5);
  await page.getByLabel("Race mode").selectOption("Time Trial");
  await page.getByLabel("Laps", { exact: true }).selectOption("1");
  await page.getByRole("button", { name: "START RACE", exact: true }).click();
  await expect(page.locator(".countdown:not(.go)")).not.toBeVisible({
    timeout: 60000,
  });
  await page.keyboard.down("KeyW");
  await expect
    .poll(
      async () => Number(await page.locator(".speed-number").textContent()),
      { timeout: 30000 },
    )
    .toBeGreaterThan(15);
  await page.keyboard.down("ShiftLeft");
  await expect(page.locator(".speed-caption")).toContainText("NITRO ENGAGED");
  await page.waitForTimeout(600);
  await page.keyboard.up("ShiftLeft");
  await page.keyboard.up("KeyW");
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("heading", { name: "RACE PAUSED.", exact: true }),
  ).toBeVisible();
  const time = await page.locator(".time-info>strong").textContent();
  await page.waitForTimeout(800);
  expect(await page.locator(".time-info>strong").textContent()).toBe(time);
  await page.getByRole("button", { name: "RESUME RACE", exact: true }).click();
  await page.getByRole("button", { name: "Recover car" }).click();
  await expect
    .poll(async () => Number(await page.locator(".speed-number").textContent()))
    .toBeLessThan(8);
  for (let i = 0; i < 5; i++)
    await page.getByRole("button", { name: "Switch camera" }).click();
  await page.getByRole("button", { name: "Pause race" }).click();
  await page.getByRole("button", { name: "RESTART RACE", exact: true }).click();
  await expect(page.locator(".countdown:not(.go)")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "EXIT TO MENU", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "RACE NOW", exact: true }),
  ).toBeVisible();
  expect(errors).toEqual([]);
});
test("Russian and Kyrgyz primary navigation, export and reset confirmation", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await page.getByLabel("LANGUAGE", { exact: true }).selectOption("ru");
  await expect(page.locator(".section-title h1")).toContainText("НАСТРОЙКИ");
  await page.getByLabel("LANGUAGE", { exact: true }).selectOption("ky");
  await expect(page.locator(".section-title h1")).toContainText("ЖӨНДӨӨЛӨР");
  await page.getByLabel("LANGUAGE", { exact: true }).selectOption("en");
  const downloaded = page.waitForEvent("download");
  await page.getByRole("button", { name: "EXPORT SAVE", exact: true }).click();
  expect((await downloaded).suggestedFilename()).toBe(
    "apex-velocity-save.json",
  );
  await page
    .getByRole("button", { name: "RESET PROGRESS", exact: true })
    .click();
  await expect(
    page.getByText("RESET YOUR LEGACY?", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "CANCEL", exact: true }).click();
  await expect(
    page.getByText("RESET YOUR LEGACY?", { exact: true }),
  ).not.toBeVisible();
});
test("mobile portrait layout and landscape touch gas control", async ({
  browser,
}) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();
  await page.addInitScript(() =>
    localStorage.setItem(
      "apex-velocity-save",
      JSON.stringify({
        version: 2,
        profile: { credits: 10000, owned: ["vortex-s1"] },
        settings: { quality: "low", volume: 0 },
      }),
    ),
  );
  await page.goto("/");
  await expect(
    page.getByRole("button", { name: "RACE NOW", exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({ path: "artifacts/screenshots/mobile-menu.png" });
  await page.getByRole("button", { name: "RACE NOW", exact: true }).click();
  await page.getByRole("button", { name: "CONTINUE", exact: true }).click();
  await page.getByLabel("Race mode").selectOption("Time Trial");
  await page.getByLabel("Laps", { exact: true }).selectOption("1");
  await page.setViewportSize({ width: 844, height: 390 });
  await page.getByRole("button", { name: "START RACE", exact: true }).click();
  await expect(page.locator(".countdown:not(.go)")).not.toBeVisible({
    timeout: 60000,
  });
  await expect(
    page.getByRole("button", { name: "GAS", exact: true }),
  ).toBeVisible();
  const gas = await page
    .getByRole("button", { name: "GAS", exact: true })
    .boundingBox();
  expect(gas).toBeTruthy();
  await page.mouse.move(gas!.x + gas!.width / 2, gas!.y + gas!.height / 2);
  await page.mouse.down();
  await expect
    .poll(
      async () => Number(await page.locator(".speed-number").textContent()),
      { timeout: 30000 },
    )
    .toBeGreaterThan(10);
  await page.mouse.up();
  await page.screenshot({ path: "artifacts/screenshots/mobile-race.png" });
  await context.close();
});
