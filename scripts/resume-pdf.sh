#!/usr/bin/env bash
# Prints /resume/?pdf to assets/yash-sawarkar-resume.pdf with the page's print styles (white A4), so the PDF and a printed
# copy look the same; ?pdf points the site's own links at theyashsawarkar.dev, so every link works from the file. Rerun after scripts/resume.py. Needs node and any Chromium-based browser (CHROME= to pick one).
set -euo pipefail
cd "$(dirname "$0")/.."
python3 scripts/resume.py
port=4199
node tests/serve.mjs . $port >/dev/null 2>&1 & srv=$!
trap 'kill $srv 2>/dev/null' EXIT
for _ in $(seq 50); do curl -fs "http://127.0.0.1:$port/resume/" >/dev/null && break; sleep 0.1; done
chrome=${CHROME:-$(command -v chromium || command -v google-chrome-stable || command -v google-chrome)}
"$chrome" --headless=new --disable-gpu --no-pdf-header-footer --run-all-compositor-stages-before-draw --virtual-time-budget=4000 \
  --print-to-pdf=assets/yash-sawarkar-resume.pdf "http://127.0.0.1:$port/resume/?pdf" 2>/dev/null
echo "wrote assets/yash-sawarkar-resume.pdf ($(du -h assets/yash-sawarkar-resume.pdf | cut -f1))"
