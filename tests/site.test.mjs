// scripts/site.py: everything the admin edits outside the projects, crafts, books and resume reaches the pages
// (home, contact, every page's heading and meta, the social links on every page, the Projects page), unsafe
// text is escaped, and content it can't draw stops the build instead of breaking a page. Made-up content only.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";

const ROOT = new URL("..", import.meta.url).pathname;
const PY = process.env.PY || (process.platform === "win32" ? "python" : "python3");

function copy() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "site-test-"));
  for (const p of ["content", "scripts", "src", "index.html", "skills", "work", "projects", "books", "blog", "contact", "resume", "what-i-do"])
    fs.cpSync(path.join(ROOT, p), path.join(dir, p), { recursive: true });
  return dir;
}
const read = (d, f) => fs.readFileSync(path.join(d, f), "utf8");
const edit = (d, f, fn) => { const p = path.join(d, "content", f); const j = JSON.parse(fs.readFileSync(p, "utf8")); fn(j); fs.writeFileSync(p, JSON.stringify(j)); };
const build = (d) => spawnSync(PY, ["scripts/site.py"], { cwd: d, encoding: "utf8" });

test("as checked in, the content builds the pages exactly as they are", () => {
  const d = copy();
  assert.equal(build(d).status, 0);
  for (const f of ["index.html", "contact/index.html", "projects/index.html", "work/index.html", "skills/index.html", "src/tools.js"])
    assert.equal(read(d, f), read(ROOT, f), f);
});

test("every edit reaches its page: name, role, skills line, shloka, socials, email, headings, meta, Projects", () => {
  const d = copy();
  edit(d, "site.json", (s) => {
    Object.assign(s.identity, { first: "Made", last: "Up", role: "Made-up role", email: "made-up@example.com" });
    s.home.skills = ["Alpha", "Beta & Gamma"];
    s.home.shloka.verses = [{ sanskrit: "पहली पंक्ति\nदूसरी पंक्ति", meaning: "A made-up meaning.", source: "A made-up source" },
      { sanskrit: "तीसरी पंक्ति\nचौथी पंक्ति", meaning: "A second made-up meaning.", source: "A second made-up source" }];
    s.socials = [{ name: "Made Up Video", url: "https://example.com/v", label: "Videos", icon: "youtube", reach: true, contact: true },
      { name: "Only On Contact", url: "https://example.com/c", icon: "website", reach: false, contact: true }];
    s.pages.work = { ...s.pages.work, heading: "Made-up", em: "heading.", lede: "A made-up <intro>.", title: "Made-up Work Title" };
    s.pages.home.description = "A made-up \"description\".";
  });
  edit(d, "projects.json", (p) => { p.featured.title = "Made Up Desktop"; p.featured.pillars = [{ title: "One", text: "Only one." }]; p.picks = [p.tools[0].name]; });
  const r = build(d);
  assert.equal(r.status, 0, r.stderr);
  const home = read(d, "index.html");
  assert.match(home, /aria-label="Made Up"><span class="w">Made<\/span> <span class="w"><em>Up<\/em><\/span>/);
  assert.match(home, /<p class="eyebrow">Made-up role<\/p>/);
  assert.match(home, /<li>Alpha<\/li><li>Beta &amp; Gamma<\/li>\n/);
  assert.match(home, /<blockquote lang="sa">पहली पंक्ति<br>दूसरी पंक्ति<\/blockquote>/);
  assert.match(home, /<cite>A made-up source<\/cite>/);
  assert.match(home, /<figure class="shloka" data-swap="2.5" data-stay="35">/);   // more than one verse: they take turns
  assert.match(home, /<div class="verse" aria-hidden="true">\n    <blockquote lang="sa">तीसरी पंक्ति<br>चौथी पंक्ति<\/blockquote>/);
  assert.match(home, /content="A made-up &quot;description&quot;\."/, "attributes are escaped");
  for (const f of ["index.html", "work/index.html", "skills/index.html", "blog/index.html"]) {
    const s = read(d, f);
    assert.match(s, /aria-label="Videos" data-tip="Made Up Video">/, `${f}: the new social is in the reach row`);
    assert.doesNotMatch(s, /Only On Contact|github\.com\/Theyashsawarkar"/, `${f}: removed and contact-only socials aren't`);
    assert.match(s, /href="mailto:made-up@example\.com"/, f);
  }
  const c = read(d, "contact/index.html");
  assert.match(c, /data-tip="Only On Contact"/);
  assert.equal((c.match(/made-up@example\.com/g) ?? []).length >= 4, true, "every email on the contact page follows");
  assert.doesNotMatch(c, /theyashsawarkar@gmail\.com/);
  const w = read(d, "work/index.html");
  assert.match(w, /<h1 class="big">Made-up <em>heading\.<\/em><\/h1><p class="lede">A made-up &lt;intro&gt;\.<\/p>/);
  assert.match(w, /<title>Made-up Work Title<\/title>/);
  const p = read(d, "projects/index.html");
  assert.match(p, /<h2>Made Up Desktop <span class="deva">/);
  assert.match(p, /<ul class="pillars">\n        <li><b>One<\/b><span>Only one\.<\/span><\/li>\n      <\/ul>/);
  assert.match(read(d, "src/tools.js"), /export const PICKS = \["[a-z]+"\];/);
});

test("the shloka can be hidden, and comes back", () => {
  const d = copy();
  edit(d, "site.json", (s) => { s.home.shloka.show = false; });
  assert.equal(build(d).status, 0);
  assert.doesNotMatch(read(d, "index.html"), /class="shloka"/);
  edit(d, "site.json", (s) => { s.home.shloka.show = true; });
  assert.equal(build(d).status, 0);
  assert.equal(read(d, "index.html"), read(ROOT, "index.html"));
});

test("content the site can't draw stops the build with a reason", () => {
  for (const [fn, why] of [
    [(s) => { s.socials[0].icon = "made-up-icon"; }, /icon/],
    [(s) => { s.socials[0].url = "javascript:alert(1)"; }, /https:\/\/ or mailto:/],
  ]) {
    const d = copy(); edit(d, "site.json", fn);
    const r = build(d);
    assert.notEqual(r.status, 0); assert.match(r.stderr, why);
  }
  const d = copy(); edit(d, "projects.json", (p) => { p.picks = ["not-a-tool"]; });
  assert.match(build(d).stderr, /picks not in the tool list/);
});
