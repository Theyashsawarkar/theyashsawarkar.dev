#!/usr/bin/env bash
# Serves the site and walks it in headless Chromium (tests/browser.mjs). SHOTS=dir to keep screenshots.
# Needs playwright-core: npm i --prefix ~/.cache/vanmaya playwright-core (or set PW_DIR).
set -euo pipefail
cd "$(dirname "$0")/.."
python3 -m http.server 4179 --bind 127.0.0.1 >/dev/null 2>&1 &
trap 'kill $! 2>/dev/null || true' EXIT
sleep 0.6
URL=http://127.0.0.1:4179/ node tests/browser.mjs
