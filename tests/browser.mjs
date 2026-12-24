// Walks every page in a headless browser: no console errors, the arc turns, tools search/filter/sort, the work sheet,
// and moving between pages without reloading. BROWSER=chromium (default) | firefox | webkit; the CI runs all three on
// Linux, macOS and Windows (.github/workflows/browsers.yml).
// Run with scripts/test-browser.sh; SHOTS=dir keeps screenshots.
import { createRequire } from "node:module";
import assert from "node:assert/strict";
// PW_DIR is where playwright-core was installed (npm i --prefix PW_DIR), as on the blog; its node_modules is found from there
const require = createRequire((process.env.PW_DIR || `${process.env.HOME}/.cache/vanmaya`) + "/");
const pw = require("playwright-core");
import fs from "node:fs";
const ENGINE = process.env.BROWSER || "chromium";
const BASE = (process.env.URL || "http://127.0.0.1:4173/").replace(/\/$/, "");
const SHOTS = process.env.SHOTS;
const local = process.env.CHROMIUM || (fs.existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined);
const browser = ENGINE === "chromium"
  ? await pw.chromium.launch({ executablePath: local, args: local ? ["--use-angle=vulkan", "--enable-features=Vulkan", "--ignore-gpu-blocklist", "--enable-gpu"] : [] })
  : await pw[ENGINE].launch();
console.log("engine " + ENGINE + " " + browser.version());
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
  // a phone that reports a wide screen (a small display size: 1080 px at 1.5x is 720 px) still gets the phone
  // layout, the home scaled up: the name fills the width, the reach row sits above the dock, nothing overlaps
  if (name === "phone") {
    const wide = await browser.newPage({ viewport: { width: 720, height: 1595 }, deviceScaleFactor: 1.5 });
    await wide.goto(BASE + "/", { waitUntil: "networkidle" });
    // measure the verse at rest: its rise (scaled with it) ends ~3.3 s in, later than a fixed wait in a slow browser
    await wide.waitForFunction(() => document.documentElement.classList.contains("ready") && !document.querySelector(".shloka").getAnimations().length);
    const w = await wide.evaluate(() => { const r = (q) => document.querySelector(q).getBoundingClientRect();
      const name = r(".name"), hello = r(".hello"), shloka = r(".shloka"), reach = r(".reach"), dock = r("nav.dock");
      return { fill: name.width / innerWidth, inside: name.left >= 0 && name.right <= innerWidth, row: reach.width > reach.height,
        stack: hello.bottom <= shloka.top && shloka.bottom <= reach.top && reach.bottom <= dock.top, over: document.documentElement.scrollWidth <= innerWidth }; });
    assert.ok(w.fill > 0.75 && w.inside && w.row && w.stack && w.over, "a wide phone gets the phone layout, scaled " + JSON.stringify(w));
    await wide.close();
    // with reduced motion (Android "Remove animations") the dock stays centred and whole: resetting its transform
    // once slid it half off the screen and the page's tab showed as a clipped white sphere
    const still = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, reducedMotion: "reduce" });
    await still.goto(BASE + "/blog/", { waitUntil: "networkidle" }); await still.waitForTimeout(800);
    const d = await still.evaluate(() => { const r = document.querySelector("nav.dock").getBoundingClientRect(), on = document.querySelector("nav.dock .tabs a.on").getBoundingClientRect();
      return { inside: r.left >= 0 && r.right <= innerWidth, centred: Math.abs(r.left + r.width / 2 - innerWidth / 2) <= 1, onInside: on.left >= r.left && on.right <= r.right }; });
    assert.ok(d.inside && d.centred && d.onInside, "with reduced motion the dock stays centred, its tab inside " + JSON.stringify(d));
    await still.close();
    // the dock is kept across pages, so markup a page ships in its tabs stays after you leave it: load each page, go to
    // another, and no tab you're not on may paint a near-white disc (a stale <span class=ind> once covered the icon)
    for (const motion of ["no-preference", "reduce"]) {
      const tab = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: motion });
      for (const from of ["/skills/", "/work/", "/projects/", "/blog/", "/books/", "/contact/"]) {
        await tab.goto(BASE + from, { waitUntil: "networkidle" });
        const to = from === "/work/" ? "/skills/" : "/work/";
        await tab.click(`nav.dock .tabs:not(.pill-ink) a[href="${to}"]`);
        await tab.waitForFunction((to) => location.pathname === to, to); await tab.waitForTimeout(400);
        const lit = await tab.evaluate(() => [...document.querySelectorAll("nav.dock .tabs:not(.pill-ink) a:not(.on)")].flatMap((a) => [a, ...a.querySelectorAll("*")])
          .filter((el) => { const m = getComputedStyle(el).backgroundColor.match(/[\d.]+/g); return m && +(m[3] ?? 1) > 0.5 && +m[0] > 200; })
          .map((el) => el.closest("a").getAttribute("href") + " " + el.tagName + "." + (el.getAttribute("class") || "")));
        assert.deepEqual(lit, [], `${motion}: after ${from} -> ${to} a tab you left still paints white`);
      }
      await tab.close();
    }
    // a phone on its side: the name and its buttons stay on screen and above the verse
    const side = await browser.newPage({ viewport: { width: 844, height: 390 } });
    await side.goto(BASE + "/", { waitUntil: "networkidle" });
    await side.waitForFunction(() => document.documentElement.classList.contains("ready") && !document.querySelector(".shloka").getAnimations().length);
    const s = await side.evaluate(() => { const h = document.querySelector(".hello").getBoundingClientRect(), v = document.querySelector(".shloka").getBoundingClientRect();
      return { top: Math.round(h.top), bottom: Math.round(h.bottom), verse: Math.round(v.top) }; });
    assert.ok(s.top >= 0 && s.bottom <= s.verse + 2, "a phone on its side keeps the hero above the verse " + JSON.stringify(s));
    await side.close();
  }

  // moving between pages never reloads: the nav, its pill and the background stay; the pill travels; Back works
  if (name === "desktop") {
    await page.evaluate(() => { window.__alive = 1; });
    const tab = page.locator("nav.dock .tabs:not(.pill-ink) a").first(), href = await tab.getAttribute("href");
    // read the state 400 ms after the click reaches the page (how long Playwright's click takes to return varies)
    await page.evaluate(() => addEventListener("click", () => setTimeout(() => { window.__mid = { leaving: document.documentElement.classList.contains("leaving"), path: location.pathname }; }, 400), { capture: true, once: true }));
    await tab.click();
    await page.waitForFunction(() => window.__mid, null, { timeout: 4000, polling: 50 });
    const mid = await page.evaluate(() => window.__mid);
    await page.waitForFunction((h) => location.pathname === h && !document.documentElement.classList.contains("leaving"), href, { timeout: 6000, polling: 100 });
    // the pill settles on its tab (polled: headless WebKit steps on 40 ms timers, slower than a screen's frames)
    await page.waitForFunction(() => { const on = document.querySelector("nav.dock .tabs:not(.pill-ink) a.on"), pill = document.querySelector("nav.dock .dock-pill");
      if (!on || !pill) return false; const a = on.getBoundingClientRect(), b = pill.getBoundingClientRect();
      return Math.abs(a.left - b.left) + Math.abs(a.width - b.width) <= 2; }, null, { timeout: 4000, polling: 100 }).catch(() => {});
    const there = await page.evaluate(() => { const on = document.querySelector("nav.dock .tabs:not(.pill-ink) a.on"), pill = document.querySelector("nav.dock .dock-pill");
      const a = on && on.getBoundingClientRect(), b = pill && pill.getBoundingClientRect();
      return { alive: window.__alive === 1, on: on && on.getAttribute("href"), fit: a && b ? Math.round(Math.abs(a.left - b.left) + Math.abs(a.width - b.width)) : -1, h1: !!document.querySelector("main h1, main h2") }; });
    assert.ok(mid.leaving && mid.path === "/", "a tab click glides out before arriving " + JSON.stringify(mid));
    assert.ok(there.alive && there.on === href && there.fit <= 2 && there.h1, "a tab opens its page without reloading, the pill on its tab " + JSON.stringify(there));
    await page.goBack();
    await page.waitForFunction(() => location.pathname === "/" && !document.documentElement.classList.contains("leaving"), null, { timeout: 6000, polling: 100 });
    await page.waitForTimeout(600);
    const home = await page.evaluate(() => ({ alive: window.__alive === 1, brandOn: document.querySelector("nav.dock .brand")?.classList.contains("on"), h1: document.querySelector("h1")?.textContent }));
    assert.ok(home.alive && home.brandOn && /Yash/.test(home.h1), "Back returns home without reloading " + JSON.stringify(home));
    assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--fluid").trim()), "cubic-bezier(.65,0,.35,1)", "one ease-in-out curve");
    // pointing at a tab opens its name inside the bar, as on the blog
    { await page.goto(BASE + "/contact/", { waitUntil: "networkidle" }); await page.waitForTimeout(1500);
      const t = (await page.$$("nav.dock .tabs:not(.pill-ink) a:not(.on)"))[0]; await t.hover();
      await page.waitForFunction((a) => +getComputedStyle(a.querySelector(".lb")).opacity > 0.9, t, { timeout: 4000, polling: 100 }).catch(() => {});
      const op = await t.evaluate((a) => +getComputedStyle(a.querySelector(".lb")).opacity);
      assert.ok(op > 0.9, "hovering a tab opens its name in the bar " + JSON.stringify({ op }));
      await page.mouse.move(5, 300); }
    // the latest click wins: a second tab clicked during a trip is where you land, and the pill ends on it
    const t = page.locator("nav.dock .tabs:not(.pill-ink) a"), second = await t.last().getAttribute("href");
    await t.nth(1).click(); await page.waitForTimeout(200); await t.last().click();
    const landed = await page.waitForFunction((h) => location.pathname === h && !document.documentElement.classList.contains("leaving"), second, { timeout: 6000, polling: 100 }).then(() => true, () => false);
    if (!landed) assert.fail("the latest click never landed " + JSON.stringify(await page.evaluate(() => ({ path: location.pathname, cls: document.documentElement.className,
      on: document.querySelector("nav.dock .tabs:not(.pill-ink) a.on")?.getAttribute("href"), h1: document.querySelector("main h1")?.textContent?.slice(0, 40), main: document.getElementById("main")?.childElementCount }))) + " want " + second);
    // the pill settles on a spring; slow engines take longer, so wait until it fits (or 5 s)
    await page.waitForFunction(() => { const on = document.querySelector("nav.dock .tabs:not(.pill-ink) a.on"), p = document.querySelector("nav.dock .dock-pill");
      return on && p && Math.abs(on.getBoundingClientRect().left - p.getBoundingClientRect().left) <= 2; }, null, { timeout: 5000, polling: 100 }).catch(() => {});
    const end = await page.evaluate(() => { const on = document.querySelector("nav.dock .tabs:not(.pill-ink) a.on"), p = document.querySelector("nav.dock .dock-pill");
      return { path: location.pathname, fit: on && p ? Math.round(Math.abs(on.getBoundingClientRect().left - p.getBoundingClientRect().left)) : -1 }; });
    assert.ok(end.path === second && end.fit <= 2, "the latest click wins and the pill ends on its tab " + JSON.stringify(end));
  }

  // what I do: arrows and dots move the arc
  await page.goto(BASE + "/skills/", { waitUntil: "networkidle" }); await page.waitForTimeout(1600);
  const on = () => page.evaluate(() => document.querySelector(".slot.on")?.dataset.i);
  assert.equal(await on(), "0");
  await shot("what");
  await page.keyboard.press("ArrowRight"); await page.waitForTimeout(1600);
  assert.equal(await on(), "1");
  assert.equal(await page.locator("#dots, .arc-nav").count(), 0, "no arrows or dots: motion only");
  for (let k = 0; k < 3; k++) { await page.keyboard.press("ArrowRight"); await page.waitForTimeout(700); }
  await page.waitForTimeout(1200);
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
    if (name === "desktop") { // the stack: every logo named; hover only lightens, nothing moves
      assert.ok((await page.locator(".stackgrid .chip").count()) >= 8, "named chips");
      assert.ok((await page.locator(".stackgrid .sg.aws .chip").count()) >= 1, "AWS has its own card");
      const chips = page.locator(".stackgrid .chip");
      await chips.nth(0).scrollIntoViewIfNeeded(); await page.waitForTimeout(900);
      const before = await page.evaluate(() => [...document.querySelectorAll(".stackgrid .chip")].map((c) => { const r = c.getBoundingClientRect(); return [Math.round(r.x), Math.round(r.y)]; }));
      const n = Math.min(await chips.count(), 10);
      for (let k = 0; k < n; k++) { await chips.nth(k).hover(); await page.waitForTimeout(80); }
      const after = await page.evaluate(() => [...document.querySelectorAll(".stackgrid .chip")].map((c) => { const r = c.getBoundingClientRect(); return [Math.round(r.x), Math.round(r.y)]; }));
      assert.deepEqual(after, before, "hovering moves nothing");
      if (SHOTS) await page.locator(".stackgrid").screenshot({ path: `${SHOTS}/${name}-stack-${slug}.png` });
      await page.evaluate(() => scrollTo({ top: document.body.scrollHeight, behavior: "instant" })); await page.waitForTimeout(500);
      assert.ok(await page.isVisible("#totop.on"), "back-to-top shows after scrolling");
      await page.click("#totop"); await page.waitForFunction(() => scrollY < 5, null, { timeout: 4000, polling: 100 }).catch(() => {});   // the glide takes up to 2.2 s
      assert.ok((await page.evaluate(() => scrollY)) < 5, "back at the top");
    }
  }
  await page.goto(BASE + "/work/", { waitUntil: "networkidle" });
  await page.click('a.wcard[href="/work/challenge-platform/"] h2'); await page.waitForURL(/\/work\/challenge-platform\/$/);
  assert.match(await page.textContent("h1"), /challenge/i);
  // the pager: arrows, keys, and the order loops
  assert.equal(await page.locator(".pnav").count(), 1, "previous and next at the end of the page");
  assert.match(await page.textContent(".pnav .count"), /1 \/ 3/);
  assert.equal(await page.locator('.pnav [rel="prev"]').count(), 0, "the first project has no previous");
  await page.keyboard.press("ArrowLeft"); await page.waitForTimeout(500);
  assert.match(page.url(), /\/work\/challenge-platform\/$/, "← on the first project stays put");
  await page.keyboard.press("ArrowRight"); await page.waitForURL(/\/work\/social-commerce\/$/);
  await page.keyboard.press("ArrowLeft"); await page.waitForURL(/\/work\/challenge-platform\/$/);
  await page.locator('.pnav [rel="next"]').scrollIntoViewIfNeeded(); await page.click('.pnav [rel="next"]'); await page.waitForURL(/\/work\/social-commerce\/$/);
  await page.locator('.pnav [rel="next"]').scrollIntoViewIfNeeded(); await page.click('.pnav [rel="next"]'); await page.waitForURL(/\/work\/agency-workspace\/$/);
  assert.equal(await page.locator('.pnav [rel="next"]').count(), 0, "the last project has no next");
  await page.keyboard.press("ArrowRight"); await page.waitForTimeout(500);
  assert.match(page.url(), /\/work\/agency-workspace\/$/, "→ on the last project stays put");
  if (name === "desktop") {
    await page.locator(".pnav").scrollIntoViewIfNeeded(); await page.waitForTimeout(1200);
    assert.match(await page.textContent(".pnav .pn.prev"), /Social/, "previous names the project");
    await shot("pnav");
  }
  await page.goto(BASE + "/work/challenge-platform/", { waitUntil: "networkidle" }); await page.waitForTimeout(800);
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
  { // right after a reload, hovering an icon must not make the row slide in from somewhere else
    await page.reload({ waitUntil: "networkidle" }); await page.waitForTimeout(1900);
    const icons = page.locator(".profiles a");
    const before = await icons.evaluateAll((els) => els.map((e) => e.getBoundingClientRect().top));
    const last = await icons.last().boundingBox();
    await page.mouse.move(last.x + last.width / 2, last.y + last.height / 2); await page.waitForTimeout(450);
    const during = await icons.evaluateAll((els) => els.map((e) => e.getBoundingClientRect().top));
    during.forEach((t, i) => assert.ok(Math.abs(t - before[i]) < 2, `icon ${i} stayed on its row (${before[i]} → ${t})`));
    await page.mouse.move(5, 5); await page.waitForTimeout(600);
  }
  // the email button becomes its choices in place; nothing covers the icons; copy confirms; Escape brings it back
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]).catch(() => {});
  await page.click("#em"); await page.waitForTimeout(800);
  assert.ok(await page.isVisible("#acts"), "the choices appear");
  const ab = await page.locator("#acts").boundingBox(), ib = await page.locator(".profiles").boundingBox();
  assert.ok(ab.y + ab.height <= ib.y, "the choices don't cover the icons");
  await shot("contact-open");
  await page.click('#acts [data-act="copy"]'); await page.waitForTimeout(200);
  assert.match(await page.textContent('#acts [data-act="copy"]'), /Copied/);
  await page.keyboard.press("Escape"); await page.waitForTimeout(800);
  assert.ok(await page.isHidden("#acts"), "Escape brings the address back");

  // books: the cover and the button download the book (a real file, served), and a message says so
  await page.goto(BASE + "/books/", { waitUntil: "networkidle" }); await page.waitForTimeout(1200);
  const books = await page.$$eval(".bk", (els) => els.map((b) => ({ cover: b.querySelector("a.bk-art[download]")?.getAttribute("href"), button: b.querySelector(".bk-get a[download]")?.getAttribute("href") })));
  assert.ok(books.length >= 2 && books.every((b) => b.cover && b.cover === b.button), "every book's cover and button download it " + JSON.stringify(books));
  for (const b of books) assert.equal((await page.request.get(BASE + b.cover)).status(), 200, b.cover + " is served");
  const [dl] = await Promise.all([page.waitForEvent("download", { timeout: 8000 }), page.click(".bk .bk-get a[download]")]);
  assert.match(dl.suggestedFilename(), /\.(epub|html)$/, "a click downloads the book file");
  assert.match(await page.textContent("#toast"), /Downloading/, "a message says it is downloading");
  assert.equal(new URL(page.url()).pathname, "/books/", "downloading never leaves the page");

  // blog: every post's thumbnail really loads (they once pointed at this site's /media/ and all 404'd)
  await page.goto(BASE + "/blog/", { waitUntil: "networkidle" }); await page.waitForTimeout(800);
  const thumbs = await page.$$eval(".bcover img", (imgs) => Promise.all(imgs.map(async (img) => {
    img.loading = "eager";  // lazy ones below the fold load too
    try { await img.decode(); } catch { /* reported below */ }
    return { src: img.currentSrc || img.src, w: img.naturalWidth };
  })));
  for (const t of thumbs) {
    assert.equal(new URL(t.src).host, "blogs.theyashsawarkar.dev", "a thumbnail comes from the blog: " + t.src);
    assert.ok(t.w > 0, "the thumbnail loads: " + t.src);
  }

  // resume: the page, its PDF, and the button to it on Home
  await page.goto(BASE + "/resume/", { waitUntil: "networkidle" }); await page.waitForTimeout(1200);
  assert.match(await page.textContent(".rv-name"), /Yash Sawarkar/);
  assert.ok(await page.evaluate(() => document.querySelectorAll(".rv-job").length >= 3), "the resume lists the work");
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "the resume has no sideways overflow");
  const pdf = await page.getAttribute(".rv-acts a[download]", "href");
  const pr = await page.request.get(BASE + pdf);
  assert.ok(pr.status() === 200 && (await pr.body()).subarray(0, 5).toString() === "%PDF-", "the resume PDF is served");
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  assert.ok(await page.$('main a[href="/resume/"]'), "Home has a button to the resume");
  await page.close();
}
await browser.close();
assert.deepEqual(errors, [], errors.join("\n"));
console.log("browser walk ok");
