import { test } from "@playwright/test";

/**
 * Captures the Phase 1 surfaces for review. These are artefacts, not
 * assertions: visual regression baselines arrive with real content in Phase 2,
 * because screenshotting empty states has low value.
 */
test("capture the branded splash", async ({ page }, testInfo) => {
  await page.goto("/");
  await page.waitForTimeout(650);
  await page.screenshot({ path: `test-results/screens/splash-${testInfo.project.name}.png` });
});

test("capture screens", async ({ page, context }, testInfo) => {
  const suffix = testInfo.project.name;

  await page.goto("/");
  await page.waitForTimeout(2200); // let the splash finish, once
  await page.screenshot({ path: `test-results/screens/home-${suffix}.png`, fullPage: true });

  await page.goto("/bible");
  await page.screenshot({ path: `test-results/screens/bible-${suffix}.png`, fullPage: true });

  await page.goto("/login");
  await page.screenshot({ path: `test-results/screens/login-${suffix}.png`, fullPage: true });

  await page.goto("/admin");
  await page.screenshot({ path: `test-results/screens/admin-${suffix}.png`, fullPage: true });

  await context.addCookies([
    { name: "bethel-theme", value: "dark", url: "http://localhost:3100" },
  ]);
  await page.goto("/");
  await page.waitForTimeout(2200);
  await page.screenshot({ path: `test-results/screens/home-dark-${suffix}.png`, fullPage: true });
});
