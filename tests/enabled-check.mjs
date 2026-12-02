import { chromium } from "playwright";
import { serveDeck } from "./serve.mjs";

// Checks the `enabled` switch of the plugin.
//
// The project sets `revealjs-tabset: { enabled: true }`. A deck that sets
// `enabled: false` (or the string "False") overrides it, and the plugin adds
// nothing to that deck. A deck without the key starts the plugin.

const [enabledTarget, ...disabledTargets] = process.argv.slice(2);
if (!enabledTarget || disabledTargets.length === 0) {
  console.error(
    "Usage: node enabled-check.mjs <enabled-html-file> <disabled-html-file>...",
  );
  process.exit(2);
}

const failures = [];

function check(condition, message) {
  if (!condition) failures.push(message);
}

async function inspect(browser, target) {
  const { url, close } = await serveDeck(target);
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(url);
  await page.waitForFunction(() => window.Reveal?.isReady?.());
  const state = await page.evaluate(() => ({
    triggers: document.querySelectorAll(".panel-tabset-fragment-trigger").length,
    indexed: document.querySelectorAll("[data-fragment-index]").length,
    plugin: window.Reveal.hasPlugin("RevealJsTabset"),
  }));
  check(errors.length === 0, `${target}: page errors: ${errors.join("; ")}`);
  await page.close();
  await close();
  return state;
}

const browser = await chromium.launch();
const enabled = await inspect(browser, enabledTarget);
const disabled = [];
for (const target of disabledTargets) {
  disabled.push([target, await inspect(browser, target)]);
}
await browser.close();

check(enabled.triggers > 0, "enabled deck: expected fragment triggers");
check(enabled.indexed > 0, "enabled deck: expected fragment indices");

for (const [target, state] of disabled) {
  check(state.triggers === 0, `${target}: fragment triggers exist`);
  check(state.indexed === 0, `${target}: fragment indices exist`);
}

if (failures.length > 0) {
  for (const failure of failures) console.error(`FAIL: ${failure}`);
  process.exit(1);
}
console.log("OK: enabled switch behaves as expected.");
