import { chromium } from "playwright";
import { serveDeck } from "./serve.mjs";

// Checks a deck where some tabsets carry the class `.tabset-fragments`.
//
// A Quarto version with its own `tabset-fragments` option loads its plugin as
// soon as one tabset carries the class. The extension must still step every
// tabset, open the `tab-active` tab, and print one page for each tab.
// On an older Quarto version the same checks pass without that plugin.

const [target] = process.argv.slice(2);
if (!target) {
  console.error("Usage: node class-check.mjs <html-file>");
  process.exit(2);
}

const failures = [];
const expect = (name, got, want) => {
  if (JSON.stringify(got) !== JSON.stringify(want)) {
    failures.push(`${name}: expected ${JSON.stringify(want)}, got ${JSON.stringify(got)}`);
  }
};

const { url, close } = await serveDeck(target);
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  page.on("pageerror", (error) => failures.push(`page error: ${error.message}`));
  await page.goto(url);
  await page.waitForFunction(() => window.Reveal?.isReady());
  await page.waitForTimeout(200);
  console.log(
    `Quarto's own plugin is ${(await page.evaluate(() => Reveal.hasPlugin("QuartoTabsetFragments"))) ? "loaded" : "absent"}.`,
  );
  const slides = await page.evaluate(() => {
    const open = () =>
      Reveal.getCurrentSlide().querySelector(".panel-tabset-tabby [aria-selected='true']").textContent.trim();
    return [1, 2, 3, 4, 5].map((h) => {
      Reveal.slide(h, 0, -1);
      const before = open();
      Reveal.next();
      return Reveal.getIndices().h === h ? [before, open()] : [before];
    });
  });
  expect("open tab before and after one step", slides, [
    ["One", "Two"],
    ["One", "Two"],
    ["Two"],
    ["One", "Two"],
    ["One", "Two"],
  ]);

  const print = await browser.newPage();
  print.on("pageerror", (error) => failures.push(`page error in print: ${error.message}`));
  await print.goto(`${url}?print-pdf`);
  await print.locator(".pdf-page").first().waitFor({ state: "attached" });
  await print.waitForTimeout(1000);
  const pages = await print.evaluate(() =>
    [1, 2, 3, 4, 5].map((n) =>
      Array.from(document.querySelectorAll(".pdf-page"))
        .filter((p) => p.querySelector("h2")?.textContent.trim() === `Slide ${n}`)
        .map((p) =>
          Array.from(p.querySelectorAll(".tab-content > div"))
            .filter((pane) => getComputedStyle(pane).display !== "none")
            .map((pane) => pane.textContent.trim())
            .join(" + "),
        ),
    ),
  );
  expect("tab on each PDF page", pages, [
    ["First tab.", "Second tab."],
    ["First tab.", "Second tab."],
    ["Second tab."],
    ["First tab."],
    ["First tab.", "Second tab."],
  ]);
} finally {
  await browser.close();
  await close();
}

if (failures.length > 0) {
  for (const f of failures) console.error(`FAIL: ${f}`);
  process.exit(1);
}
console.log("OK: every tabset steps when some carry the class.");
