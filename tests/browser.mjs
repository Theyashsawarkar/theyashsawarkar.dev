// Walks every page in headless Chromium: no console errors, the arc turns, tools search/filter/sort, the work sheet.
// Run with scripts/test-browser.sh; SHOTS=dir keeps screenshots.
import { createRequire } from "node:module";
import assert from "node:assert/strict";
const require = createRequire(process.env.PW_DIR || `${process.env.HOME}/.cache/vanmaya/node_modules/`);
const { chromium } = require("playwright-core");
const BASE = (process.env.URL || "http://127.0.0.1:4173/").replace(/\/$/, "");
const SHOTS = process.env.SHOTS;
const browser = await chromium.launch({ executablePath: "/usr/bin/chromium", args: ["--use-angle=vulkan", "--enable-features=Vulkan", "--ignore-gpu-blocklist", "--enable-gpu"] });
const errors = [];
for (const [name, vp] of [["desktop", { width: 1440, height: 900 }], ["phone", { width: 390, height: 844 }]]) {
  const page = await browser.newPage({ viewport: vp, deviceScaleFactor: name === "phone" ? 2 : 1 });
  page.on("console", (m) => m.type() === "error" && errors.push(`${name} ${page.url()}: ${m.text()}`));
  page.on("pageerror", (e) => errors.push(`${name} ${page.url()}: ${e.message}`));
  const shot = (n) => SHOTS && page.screenshot({ path: `${SHOTS}/${name}-${n}.png` });

  // home: name, brief, verse; nothing scrolls
  await page.goto(BASE + "/", { waitUntil: "networkidle" }); await page.waitForTimeout(1800);
  assert.match(await page.textContent("h1"), /Yash\s+Sawarkar/);
  assert.match(await page.textContent(".shloka blockquote"), /कर्मण्येवाधिकारस्ते/);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "no sideways overflow");
  await shot("home");

  // what I do: arrows and dots move the arc
  await page.goto(BASE + "/what-i-do/", { waitUntil: "networkidle" }); await page.waitForTimeout(1600);
  const on = () => page.evaluate(() => document.querySelector(".slot.on")?.dataset.i);
  assert.equal(await on(), "0");
  await shot("what");
  await page.keyboard.press("ArrowRight"); await page.waitForTimeout(1600);
  assert.equal(await on(), "1");
  await page.click('#dots button[data-i="4"]'); await page.waitForTimeout(2400);
  assert.equal(await on(), "4");
  await shot("what-4");

  // projects: tools search is case-insensitive, words any order; empty state names it; filter + sort combine
  await page.goto(BASE + "/projects/", { waitUntil: "networkidle" }); await page.waitForTimeout(800);
  assert.ok(await page.isHidden("#library"), "the full list waits behind a button");
  await shot("projects-top");
  await page.locator("#open-lib").scrollIntoViewIfNeeded(); await page.waitForTimeout(700);
  await shot("toolbox");
  await page.click("#open-lib"); await page.waitForTimeout(900);
  assert.ok(await page.isVisible("#library"));
  assert.equal(await page.evaluate(() => document.activeElement.id), "q", "search is focused");
  await shot("library");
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
  await page.click('#groups [data-g="all"]');
  await page.fill("#q", "phone"); await page.waitForTimeout(900);
  await shot("library-search");
  await page.fill("#q", "");
  await page.keyboard.press("Escape"); await page.waitForTimeout(700);
  assert.ok(await page.isHidden("#library"), "Escape closes the library");
  await page.keyboard.press("/"); await page.waitForTimeout(800);
  assert.ok(await page.isVisible("#library"), "/ opens the library");
  await page.keyboard.press("Escape"); await page.waitForTimeout(600);

  // work: a card opens its details, Escape closes them
  await page.goto(BASE + "/work/", { waitUntil: "networkidle" }); await page.waitForTimeout(800);
  await shot("work");
  if (name === "desktop") { // the wheel glides to where it was sent
    await page.mouse.move(700, 400); await page.mouse.wheel(0, 300); await page.waitForTimeout(150);
    const mid = await page.evaluate(() => scrollY);
    await page.waitForTimeout(1500);
    const end = await page.evaluate(() => scrollY);
    assert.ok(end > 280 && end < 320, `wheel landed at ${end}`);
    assert.ok(mid < end, "the scroll eases in, not jumps");
    await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(300);
  }
  await page.click('[data-work="aura"]'); await page.waitForTimeout(700);
  assert.ok(await page.isVisible("#detail"));
  assert.match(await page.textContent("#detail h2"), /challenge platform/);
  await page.keyboard.press("Escape"); await page.waitForTimeout(600);
  assert.ok(await page.isHidden("#detail"));

  await page.goto(BASE + "/contact/", { waitUntil: "networkidle" }); await page.waitForTimeout(1000);
  assert.match(await page.textContent("h1"), /build/);
  await shot("contact");
  // the email opens a menu at once; copy confirms; Escape closes
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]).catch(() => {});
  await page.click(".contact [data-email]"); await page.waitForTimeout(450);
  assert.ok(await page.isVisible(".mailmenu.on"), "email menu opens");
  await shot("mailmenu");
  await page.click('.mailmenu [data-act="copy"]'); await page.waitForTimeout(200);
  assert.match(await page.textContent('.mailmenu [data-act="copy"]'), /Copied/);
  await page.waitForTimeout(1400);
  assert.ok(!(await page.isVisible(".mailmenu.on")), "menu closes after copying");
  await page.click(".contact [data-email]"); await page.waitForTimeout(300);
  await page.keyboard.press("Escape"); await page.waitForTimeout(500);
  assert.ok(!(await page.isVisible(".mailmenu.on")), "Escape closes the menu");
  await page.close();
}
await browser.close();
assert.deepEqual(errors, [], errors.join("\n"));
console.log("browser walk ok");
