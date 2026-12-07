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
  assert.ok((await page.textContent("#cloud a.cl >> nth=0 >> .xf-label")).trim().length > 0, "each logo carries its name");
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
    if (name === "desktop") { // a hovered logo grows with its name on the right; the next one is pushed, keeping the gap
      await page.locator(".tech >> nth=1").scrollIntoViewIfNeeded(); await page.waitForTimeout(600);
      { // hover intent: a quick pass doesn't open a tile
        const q = await page.locator(".tech >> nth=2").boundingBox();
        await page.mouse.move(q.x + q.width / 2, q.y + q.height / 2); await page.waitForTimeout(90); await page.mouse.move(5, 5); await page.waitForTimeout(400);
        assert.ok(!(await page.locator(".tech >> nth=2").evaluate((el) => el.classList.contains("open"))), "a quick pass doesn't open it");
      }
      await page.hover(".tech >> nth=0"); await page.waitForTimeout(2400);
      assert.ok(await page.locator(".tech >> nth=0 >> .xf-label").isVisible(), "the name slides out on hover");
      const [r0, r1] = await page.evaluate(() => [...document.querySelectorAll(".tech")].slice(0, 2).map((t) => { const r = t.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top }; }));
      assert.ok(r1.t > r0.t + 10 || r1.l >= r0.r + 11, `pushed, not covered (${JSON.stringify([r0, r1])})`);
      if (SHOTS && slug === "challenge-platform") await page.screenshot({ path: `${SHOTS}/${name}-stack-hover.png` });
      // sweep the pointer slowly across a row: hover only ever moves forward (a bounce back is the flicker)
      const a = await page.locator(".tech >> nth=0").boundingBox();
      const seen = [];
      for (let x = a.x + 10; x <= a.x + 520; x += 5) {
        await page.mouse.move(x, a.y + a.height / 2); await page.waitForTimeout(45);
        const i = await page.evaluate(() => [...document.querySelectorAll(".tech")].findIndex((t) => t.classList.contains("open")));
        if (i >= 0 && seen.at(-1) !== i) seen.push(i);
      }
      assert.deepEqual(seen, [...seen].sort((x, y) => x - y), `hover moved forward only: ${seen}`);
      // rest the pointer on the last logo of a full row: it may wrap, but it must settle, not toggle
      const groups = await page.locator(".techs").count();
      for (let g = 0; g < groups; g++) {
        const last = page.locator(".techs").nth(g).locator(".tech").last();
        const b = await last.boundingBox(); if (!b) continue;
        await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
        let toggles = 0, prev = null;
        for (let t = 0; t < 40; t++) { const o = await last.evaluate((el) => el.classList.contains("open")); if (prev !== null && o !== prev) toggles++; prev = o; await page.waitForTimeout(40); }
        assert.ok(toggles <= 1, `group ${g}: settled (${toggles} toggles)`);
      }
      await page.mouse.move(5, 5); await page.waitForTimeout(800);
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
