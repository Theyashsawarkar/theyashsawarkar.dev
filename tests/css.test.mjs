// The stylesheet must parse whole: one unclosed brace silently swallows every rule after it.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

test("src/styles.css braces balance", () => {
  const css = fs.readFileSync(new URL("../src/styles.css", import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  let depth = 0, line = 1;
  for (const ch of css) {
    if (ch === "\n") line++;
    if (ch === "{") depth++;
    if (ch === "}") { depth--; assert.ok(depth >= 0, `a closing brace with nothing open, line ${line}`); }
  }
  assert.equal(depth, 0, "a block is never closed: every rule after it is ignored");
});
