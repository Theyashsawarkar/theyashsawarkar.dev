// Renders each cover's HTML (scripts/.covers/*.html) to a 900x1350 JPEG in assets/books/.
import { createRequire } from "node:module";
import { readdirSync } from "node:fs";
import { join, basename } from "node:path";
const require = createRequire(`${process.env.HOME}/.cache/vanmaya/node_modules/`);
const { chromium } = require("playwright-core");
const [src, out] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: "/usr/bin/chromium", args: ["--allow-file-access-from-files"] });
const p = await b.newPage({ viewport: { width: 900, height: 1350 } });
for (const f of readdirSync(src).filter((f) => f.endsWith(".html"))) {
  await p.goto("file://" + join(src, f)); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
  await p.screenshot({ path: join(out, basename(f, ".html") + ".jpg"), type: "jpeg", quality: 88 });
  console.log("cover", basename(f, ".html"));
}
await b.close();
