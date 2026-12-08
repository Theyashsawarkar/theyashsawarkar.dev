#!/usr/bin/env bash
# Serves the site and walks it in a headless browser (tests/browser.mjs). SHOTS=dir to keep screenshots.
# BROWSER=chromium (default) | firefox | webkit. Needs playwright-core: npm i --prefix ~/.cache/vanmaya playwright-core
# (or set PW_DIR). The same on Linux, macOS and Windows (the CI runs all three).
set -euo pipefail
cd "$(dirname "$0")/.."
node tests/serve.mjs . 4179 >/dev/null 2>&1 &
trap 'kill $(jobs -p) 2>/dev/null || true' EXIT
# wait until it answers (not a fixed pause)
node -e '
(async () => { for (let i = 0; i < 100; i++) { if (await fetch("http://127.0.0.1:4179/").then((r) => r.ok, () => false)) return; await new Promise((r) => setTimeout(r, 100)); }
  console.error("the test server did not start"); process.exit(1); })();'
URL=http://127.0.0.1:4179/ node tests/browser.mjs
