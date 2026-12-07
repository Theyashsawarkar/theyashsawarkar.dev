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

  // projects: every tool is in the cloud, as a link with its name
  await page.goto(BASE + "/projects/", { waitUntil: "networkidle" }); await page.waitForTimeout(800);
  await shot("projects-top");
  await page.locator("#cloud").scrollIntoViewIfNeeded(); await page.waitForTimeout(900);
  const logos = await page.locator("#cloud a.cl").count();
  assert.ok(logos >= 30, `logos in the cloud: ${logos}`);
  assert.match(await page.getAttribute("#cloud a.cl >> nth=0", "href"), /^https:\/\/\w+\.theyashsawarkar\.dev\/$/);
  assert.ok((await page.textContent("#cloud a.cl >> nth=0 >> .xp-label")).trim().length > 0, "each logo carries its name");
  await shot("toolbox");

  // work: a timeline and a card per project; each card opens the project's own page
  await page.goto(BASE + "/work/", { waitUntil: "networkidle" }); await page.waitForTimeout(1200);
  await shot("work");
  assert.equal(await page.locator(".tl-row").count(), 0, "no timeline");
  assert.equal(await page.locator("a.wcard").count(), 3);
  if (name === "desktop") { // the wheel glides to where it was sent
    await page.mouse.move(700, 400); await page.mouse.wheel(0, 300); await page.waitForTimeout(150);
    const mid = await page.evaluate(() => scrollY);
    await page.waitForTimeout(1500);
    const end = await page.evaluate(() => scrollY);
    assert.ok(end > 280 && end < 320, `wheel landed at ${end}`);
    assert.ok(mid < end, "the scroll eases in, not jumps");
    await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(300);
  }
  for (const slug of ["challenge-platform", "social-commerce", "agency-workspace"]) {
    await page.goto(BASE + `/work/${slug}/`, { waitUntil: "networkidle" }); await page.waitForTimeout(1200);
    assert.ok((await page.locator(".kpi").count()) >= 4, `${slug} shows its numbers`);
    await shot(`p-${slug}`);
    await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { scrollTo({ top: y, behavior: "instant" }); await new Promise((r) => setTimeout(r, 80)); } });
    await page.waitForTimeout(1800);
    const first = await page.locator(".kpi [data-count]").first();
    assert.equal(await first.textContent(), Number(await first.getAttribute("data-count")).toLocaleString("en-US"), "the count lands on the real number");
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}-p-${slug}-full.png`, fullPage: true });
    if (name === "desktop") { // hovering a logo never moves its neighbours
      const next = page.locator(".tech >> nth=1");
      await page.locator(".tech >> nth=1").scrollIntoViewIfNeeded(); await page.waitForTimeout(600);
      const before = await next.boundingBox();
      await page.hover(".tech >> nth=0"); await page.waitForTimeout(500);
      const during = await next.boundingBox();
      assert.ok(Math.abs(before.x - during.x) < 0.5 && Math.abs(before.y - during.y) < 0.5, "neighbour stays put on hover");
      assert.ok(await page.locator(".tech >> nth=0 >> .xp-label").isVisible(), "the name slides out on hover");
      if (SHOTS && slug === "challenge-platform") await page.screenshot({ path: `${SHOTS}/${name}-stack-hover.png` });
      // sweep the pointer slowly across a row: hover must never bounce back to an earlier tile (that bounce is the flicker)
      const a = await page.locator(".tech >> nth=0").boundingBox(), b = await page.locator(".tech >> nth=3").boundingBox();
      const seen = [];
      for (let x = a.x + 10; x <= b.x + b.width - 10; x += 4) {
        await page.mouse.move(x, a.y + a.height / 2); await page.waitForTimeout(25);
        const i = await page.evaluate(() => [...document.querySelectorAll(".tech")].findIndex((t) => t.matches(":hover")));
        if (i >= 0 && seen.at(-1) !== i) seen.push(i);
      }
      assert.deepEqual(seen, [...seen].sort((x, y) => x - y), `hover moved forward only: ${seen}`);
      await page.evaluate(() => scrollTo({ top: document.body.scrollHeight, behavior: "instant" })); await page.waitForTimeout(500);
      assert.ok(await page.isVisible("#totop.on"), "back-to-top shows after scrolling");
      await page.click("#totop"); await page.waitForTimeout(1600);
      assert.ok((await page.evaluate(() => scrollY)) < 5, "back at the top");
    }
  }
  await page.goto(BASE + "/work/", { waitUntil: "networkidle" });
  await page.click('a.wcard[href="/work/challenge-platform/"] h2'); await page.waitForURL(/\/work\/challenge-platform\/$/);
  assert.match(await page.textContent("h1"), /challenge/i);
  // a number leads to its story
  await page.waitForTimeout(800);
  await page.click('.kpi[data-goto="cost"]'); await page.waitForTimeout(1800);
  const top = await page.evaluate(() => document.getElementById("cost").getBoundingClientRect().top);
  assert.ok(top > 0 && top < 120, `the cost story is at the top (${top})`);
  await shot("p-cost-jump");
  const body = await page.content();
  assert.ok(!/\$\s?\d/.test(body.replace(/<script[\s\S]*?<\/script>/g, "")), "no dollar amounts on the page");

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
