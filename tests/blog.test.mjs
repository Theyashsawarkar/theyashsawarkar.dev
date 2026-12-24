// The Blog page's thumbnails. The blog's index.json gives each cover (`i`) as a path on the blog ("/media/x.png");
// copied as is, the page asked theyashsawarkar.dev/media/x.png and every thumbnail 404'd (2026-12-10).
// scripts/blog.py resolves `i` against the blog, and `--check` (run by the deploy) loads each cover first.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { execFile } from "node:child_process";

const ROOT = new URL("..", import.meta.url).pathname;
const BLOG = "https://blogs.theyashsawarkar.dev";
const PY = process.env.PY || (process.platform === "win32" ? "python" : "python3");

const post = (s, i, date = "2026-12-01") => ({ s, t: `Made-up ${s}`, d: "A made-up note.", c: "backend", date, m: 3, ...(i === undefined ? {} : { i }) });
const srcs = (html) => [...html.matchAll(/<div class="bcover[^"]*"[^>]*><img[^>]*?\ssrc="([^"]*)"/g)].map((m) => m[1].replaceAll("&amp;", "&"));

function run(posts, { env = {}, args = [] } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "blog-test-"));
  const from = path.join(dir, "index.json"), out = path.join(dir, "out", "index.html");
  fs.writeFileSync(from, JSON.stringify(posts));
  return new Promise((done) => execFile(PY, ["scripts/blog.py", "--from", from, "--out", out, ...args],
    { cwd: ROOT, env: { ...process.env, ...env } },
    (err, stdout, stderr) => done({ code: err ? err.code : 0, stderr, html: fs.existsSync(out) ? fs.readFileSync(out, "utf8") : null })));
}

test("every form of a cover path loads from the blog, never from the portfolio", async () => {
  const { code, html } = await run([
    post("root", "/media/root.png", "2026-12-04"),           // what the blog writes now
    post("bare", "media/bare.png", "2026-12-03"),
    post("full", `${BLOG}/media/full.png`, "2026-12-02"),   // what it wrote before
    post("spaced", " /media/a b.png ", "2026-12-01"),
  ]);
  assert.equal(code, 0);
  assert.deepEqual(srcs(html), [`${BLOG}/media/root.png`, `${BLOG}/media/bare.png`, `${BLOG}/media/full.png`, `${BLOG}/media/a b.png`]);
});

test("a cover off the blog, not https or empty gets the topic art, never a broken image", async () => {
  const { code, html } = await run([
    post("other-host", "https://example.com/x.png", "2026-12-04"),
    post("http", "http://blogs.theyashsawarkar.dev/media/x.png", "2026-12-03"),
    post("script", "javascript:alert(1)", "2026-12-02"),
    post("empty", "", "2026-12-01"),
  ]);
  assert.equal(code, 0);
  assert.deepEqual(srcs(html), []);
  assert.equal((html.match(/class="bcover art-backend"/g) || []).length, 4);
  assert.doesNotMatch(html, /javascript:|example\.com/);
});

test("the built Blog page (what the deploy uploads) only shows covers from the blog's own /media/", () => {
  const html = fs.readFileSync(path.join(ROOT, "blog/index.html"), "utf8");
  for (const s of srcs(html)) assert.ok(s.startsWith(`${BLOG}/media/`), `thumbnail not on the blog: ${s}`);
  // and no image anywhere on the page points at a /media/ the portfolio doesn't have
  for (const [, s] of html.matchAll(/<img[^>]*?\ssrc="([^"]*)"/g)) assert.ok(!s.startsWith("/media/"), `root-relative cover: ${s}`);
});

test("--check stops before writing when a cover doesn't load as an image", async (t) => {
  const server = http.createServer((req, res) => {
    if (req.url === "/media/ok.png") { res.writeHead(200, { "content-type": "image/png" }); return res.end(Buffer.from("\x89PNG")); }
    if (req.url === "/media/page.png") { res.writeHead(200, { "content-type": "text/html" }); return res.end("<html>"); }
    res.writeHead(404); res.end();
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  t.after(() => server.close());
  const env = { BLOG_URL: `http://127.0.0.1:${server.address().port}` };

  const good = await run([post("ok", "/media/ok.png")], { env, args: ["--check"] });
  assert.equal(good.code, 0, good.stderr);
  assert.deepEqual(srcs(good.html), [`${env.BLOG_URL}/media/ok.png`]);

  const gone = await run([post("ok", "/media/ok.png", "2026-12-02"), post("gone", "/media/gone.png")], { env, args: ["--check"] });
  assert.equal(gone.code, 1);
  assert.match(gone.stderr, /media\/gone\.png/);
  assert.equal(gone.html, null, "a page with a broken thumbnail must not be written");

  const notImage = await run([post("page", "/media/page.png")], { env, args: ["--check"] });
  assert.equal(notImage.code, 1);
  assert.match(notImage.stderr, /media\/page\.png/);
});
