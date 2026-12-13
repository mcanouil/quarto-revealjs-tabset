import { chromium } from "playwright";
import { serveDeck } from "./serve.mjs";

// Checks the value of `tabset-skip-pdf-clone`.
//
// The fixture sets `pdf-separate-fragments: false`, so a slide with a
// two-tab tabset prints as two PDF pages unless it opts out. The first two
// slides ("true" and an empty value) opt out and print as one page. The
// last three ("false", "False", "NO") do not and print as two pages.
// The second slide uses `=""` because Pandoc reads a bare
// `{tabset-skip-pdf-clone}` on a heading as text, not as an attribute.

const [target] = process.argv.slice(2);
if (!target) {
  console.error("Usage: node skip-clone-check.mjs <html-file>");
  process.exit(2);
}

const expected = [1, 1, 2, 2, 2];
const { url, close } = await serveDeck(target);
const browser = await chromium.launch();
const page = await browser.newPage();
const errors = [];
page.on("pageerror", (error) => errors.push(error.message));
await page.goto(`${url}?print-pdf`);
// The title page plus the expected pages of the five slides. On a timeout the
// check still reports the count of each slide.
const totalPages = 1 + expected.reduce((a, b) => a + b, 0);
await page
  .waitForFunction(
    (total) => document.querySelectorAll(".pdf-page").length >= total,
    totalPages,
    { timeout: 15000 },
  )
  .catch(() => {});
const perSlide = await page.evaluate(() => {
  const heads = Array.from(document.querySelectorAll(".pdf-page")).map(
    (p) => p.querySelector("h2")?.textContent.trim(),
  );
  const out = {};
  heads.forEach((h) => (out[h] = (out[h] || 0) + 1));
  return out;
});
await browser.close();
await close();

const failures = [];
if (errors.length > 0) failures.push(`page errors: ${errors.join("; ")}`);
expected.forEach((count, i) => {
  const title = Object.keys(perSlide).find((h) => h?.startsWith(`Slide ${i + 1}`));
  const got = perSlide[title] ?? 0;
  if (got !== count) failures.push(`slide ${i + 1}: expected ${count} PDF page(s), got ${got}`);
});
if (failures.length > 0) {
  for (const f of failures) console.error(`FAIL: ${f}`);
  process.exit(1);
}
console.log("OK: tabset-skip-pdf-clone values behave as expected.");
