// Every page folder (a top-level folder with an index.html) must be on the deploy's include list, or it 404s live
// (/resume/ did, 2026-12-09).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

test("every page folder is deployed", () => {
  const wf = fs.readFileSync(new URL("../.github/workflows/site-aws.yml", import.meta.url), "utf8");
  // git-ignored folders (blog-demo: made-up posts) are local previews, never deployed
  const ignored = fs.readFileSync(new URL("../.gitignore", import.meta.url), "utf8").split("\n").map((l) => l.trim().replace(/\/$/, "")).filter(Boolean);
  const pages = fs.readdirSync(new URL("..", import.meta.url), { withFileTypes: true })
    .filter((d) => d.isDirectory() && !d.name.startsWith(".") && !ignored.includes(d.name) && fs.existsSync(new URL(`../${d.name}/index.html`, import.meta.url)))
    .map((d) => d.name);
  const missing = pages.filter((p) => !wf.includes(`--include "${p}/*"`));
  assert.deepEqual(missing, [], "page folders not deployed: " + missing.join(", "));
});
