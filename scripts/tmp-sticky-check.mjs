import { chromium } from "playwright";

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
await page.goto("https://bethel-boapetglobal-9012.vercel.app/bible", {
  waitUntil: "networkidle",
});

const before = await page.getByTestId("bible-testament-tabs").boundingBox();
await page.evaluate(() => window.scrollTo(0, 700));
await page.waitForTimeout(600);

const translation = await page.getByTestId("bible-translation-bar").boundingBox();
const tabs = await page.getByTestId("bible-testament-tabs").boundingBox();
const newTestament = await page.getByRole("link", { name: "New Testament" }).isVisible();

console.log(JSON.stringify({ before, translation, tabs, newTestament }, null, 2));
if (translation && tabs) {
  const gap = tabs.y - (translation.y + translation.height);
  console.log("gap between translation and tabs:", gap.toFixed(1));
  console.log("translation pinned at top:", translation.y.toFixed(1));
  console.log("tabs pinned below translation:", (gap >= -2 && gap <= 6).toString());
}

await page.screenshot({
  path: "C:/Users/US/AppData/Local/Temp/opencode/bible-sticky.png",
  fullPage: false,
});
await browser.close();
