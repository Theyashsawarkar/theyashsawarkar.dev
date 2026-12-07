// Walks the site in headless Chromium: no console errors, search/filter/sort, the work sheet, the search sheet; screenshots to $SHOTS.
// Run with scripts/test-browser.sh.
import { createRequire } from "node:module";
import assert from "node:assert/strict";
const require = createRequire(process.env.PW_DIR || `${process.env.HOME}/.cache/vanmaya/node_modules/`);
const { chromium } = require("playwright-core");
const URL = process.env.URL || "http://127.0.0.1:4173/";
const SHOTS = process.env.SHOTS;
const browser = await chromium.launch({ executablePath: "/usr/bin/chromium", args: ["--use-angle=vulkan", "--enable-features=Vulkan", "--ignore-gpu-blocklist", "--enable-gpu"] });
const errors = [];
for (const [name, vp] of [["desktop", { width: 1440, height: 900 }], ["phone", { width: 390, height: 844 }]]) {
  const page = await browser.newPage({ viewport: vp, deviceScaleFactor: name === "phone" ? 2 : 1 });
  page.on("console", (m) => m.type() === "error" && errors.push(`${name}: ${m.text()}`));
  page.on("pageerror", (e) => errors.push(`${name}: ${e.message}`));
  await page.goto(URL, { waitUntil: "networkidle" });
  await page.waitForTimeout(1600);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}-hero.png` });
  // reveal everything, then a full-page shot
  await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 500) { scrollTo({ top: y, behavior: "instant" }); await new Promise((r) => setTimeout(r, 60)); } scrollTo({ top: 0, behavior: "instant" }); });
  await page.waitForTimeout(1400);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}-full.png`, fullPage: true });

  // tools: search is case-insensitive, words any order; empty state names the search; filter + sort combine
  const count = () => page.locator("#grid li").count();
  const total = await count();
  assert.ok(total >= 30, `tools listed: ${total}`);
  await page.fill("#q", "TERMINAL mail");
  assert.ok((await count()) >= 1 && (await count()) < total);
  await page.fill("#q", "zzqx nothing");
  assert.equal(await count(), 0);
  assert.ok(await page.isVisible("#empty"));
  assert.match(await page.textContent("#empty-q"), /zzqx nothing/);
  await page.click("#clear");
  assert.equal(await count(), total);
  await page.click('#groups [data-g="agents"]');
  const agents = await count();
  assert.ok(agents > 0 && agents < total);
  await page.click("#sort-btn"); await page.click('#sort-menu [data-s="az"]');
  const names = await page.locator("#grid .nm b").allTextContents();
  assert.deepEqual(names, [...names].sort((a, b) => a.localeCompare(b)));
  assert.equal(await page.textContent("#sort-label"), "Name A–Z");
  await page.click('#groups [data-g="all"]');
  if (name === "desktop" && SHOTS) { await page.locator("#tools").scrollIntoViewIfNeeded(); await page.fill("#q", "phone"); await page.waitForTimeout(600); await page.screenshot({ path: `${SHOTS}/${name}-tools.png` }); await page.fill("#q", ""); }

  // the work sheet opens, shows details, closes on Escape
  await page.locator('[data-work="aura"]').scrollIntoViewIfNeeded();
  await page.click('[data-work="aura"]');
  await page.waitForTimeout(700);
  assert.ok(await page.isVisible("#detail"));
  assert.match(await page.textContent("#detail h2"), /challenge platform/);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}-detail.png` });
  await page.keyboard.press("Escape"); await page.waitForTimeout(600);
  assert.ok(await page.isHidden("#detail"));

  // search everything: "/" opens it; a stack word finds work
  await page.keyboard.press("/"); await page.waitForTimeout(500);
  assert.ok(await page.isVisible("#sheet"));
  await page.keyboard.type("redis");
  assert.ok(await page.locator(".res").count() >= 1);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}-search.png` });
  await page.keyboard.press("Enter"); await page.waitForTimeout(700);
  assert.ok(await page.isVisible("#detail"), "Enter on a work hit opens its details");
  await page.keyboard.press("Escape");
  await page.close();
}
await browser.close();
assert.deepEqual(errors, [], errors.join("\n"));
console.log("browser walk ok");
