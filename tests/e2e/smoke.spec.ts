import { expect, test } from "@playwright/test";

const PUBLIC_ROUTES = [
  { path: "/", heading: /Good (morning|afternoon|evening)/ },
  { path: "/bible", heading: "Bible" },
  { path: "/prayer", heading: "Prayer" },
  { path: "/media", heading: "Media" },
  { path: "/events", heading: "Events" },

  { path: "/login", heading: "Welcome back" },
  { path: "/register", heading: "Create your account" },
  { path: "/forgot-password", heading: "Reset your password" },
  { path: "/offline", heading: "You are offline" },
];

for (const route of PUBLIC_ROUTES) {
  test(`${route.path} renders cleanly`, async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error") consoleErrors.push(message.text());
    });
    page.on("pageerror", (error) => consoleErrors.push(error.message));

    const response = await page.goto(route.path, { waitUntil: "domcontentloaded" });
    expect(response?.status(), `HTTP status for ${route.path}`).toBeLessThan(400);

    await expect(page.getByRole("heading", { name: route.heading }).first()).toBeVisible();

    // No horizontal overflow: the failure that produces clipped date strips and
    // tab bars sitting over content in the reference app.
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, `horizontal overflow on ${route.path}`).toBeLessThanOrEqual(1);

    expect(consoleErrors, `console errors on ${route.path}`).toEqual([]);
  });
}

test("mobile shows five bottom tabs, desktop shows the rail", async ({ page }, testInfo) => {
  await page.goto("/");

  const bottomNav = page.getByTestId("bottom-nav");
  const rail = page.getByTestId("nav-rail");

  if (testInfo.project.name === "mobile") {
    await expect(bottomNav).toBeVisible();
    await expect(rail).toBeHidden();
    for (const label of ["Home", "Bible", "Prayer", "Media", "Profile"]) {
      await expect(bottomNav.getByText(label, { exact: true })).toBeVisible();
    }
    // Tab bar must sit at the bottom, not overlap the scroll area.
    const box = await bottomNav.boundingBox();
    const viewport = page.viewportSize();
    expect(box && viewport && box.y + box.height).toBeTruthy();
    expect(Math.round((box?.y ?? 0) + (box?.height ?? 0))).toBeGreaterThanOrEqual(
      (viewport?.height ?? 0) - 2,
    );
  } else {
    await expect(rail).toBeVisible();
    await expect(bottomNav).toBeHidden();
  }
});

test("content clears the fixed tab bar on mobile", async ({ page }) => {
  await page.goto("/");
  const footer = page.locator("footer");
  await footer.scrollIntoViewIfNeeded();

  const footerBox = await footer.boundingBox();
  const viewport = page.viewportSize();
  // The footer's bottom must not be hidden behind the tab bar: the shell inset
  // is what guarantees this.
  expect(footerBox).toBeTruthy();
  expect(viewport).toBeTruthy();
  expect(Math.round((footerBox?.y ?? 0) + (footerBox?.height ?? 0))).toBeLessThanOrEqual(
    viewport?.height ?? 0,
  );
});

test("admin requires sign-in rather than showing fabricated data", async ({ page }) => {
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/login\?next=%2Fadmin/);
  await expect(page.getByRole("heading", { name: "Welcome back" })).toBeVisible();
});

test("private routes redirect to sign-in with a safe next target", async ({ page }) => {
  await page.goto("/profile");
  await expect(page).toHaveURL(/\/login\?next=%2Fprofile/);
  await expect(page.getByRole("heading", { name: "Welcome back" })).toBeVisible();
});

test("manifest and service worker are served", async ({ request }) => {
  const manifest = await request.get("/manifest.webmanifest");
  expect(manifest.status()).toBe(200);
  const body = await manifest.json();
  expect(body.name).toContain("Christ Mission at Bethel");
  expect(body.icons.length).toBeGreaterThanOrEqual(3);

  const sw = await request.get("/sw.js");
  expect(sw.status()).toBe(200);
  expect(await sw.text()).toContain("CACHE_VERSION");
});

test("security headers are applied", async ({ request }) => {
  const response = await request.get("/");
  expect(response.headers()["x-content-type-options"]).toBe("nosniff");
  expect(response.headers()["x-frame-options"]).toBe("DENY");
  expect(response.headers()["referrer-policy"]).toBe("strict-origin-when-cross-origin");
});
