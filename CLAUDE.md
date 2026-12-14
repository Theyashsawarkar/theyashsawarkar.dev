# portfolio -- notes for agents

Yash Sawarkar's portfolio (plain HTML/CSS/ES modules, no build step; everything the owner can change lives in `content/*.json` and is edited in the admin (Prabandh), which re-runs the scripts on save: home, socials, headings, meta and Projects by `scripts/site.py` (runs last); work pages by `scripts/work-pages.py`, the Skills cards by `scripts/skills.py`, Books by `scripts/books.py`, the resume by `scripts/resume.py` and its PDF by `scripts/resume-pdf.sh`, which prints the page so the two never disagree).

Rules the user set:
- **Every animation is fluid, like water, and eases in and out.** One ease-in-out curve (`--fluid`/`--out`) and one calm pace (`--fluid-t`); JS motion uses critically damped springs (start from rest, settle without overshoot); anything that moves glides, nothing snaps or jumps. When an element grows, neighbours are pushed smoothly (keeping their gap), rows may wrap and boxes may grow taller, but never overlap and never flicker. Frame-rate independent JS easing (`1 - exp(-dt/τ)`), `prefers-reduced-motion` respected.
- Hover has intent: a tile opens only after the pointer rests ~200 ms, and closes ~140 ms after it leaves.
- Hover labels appear on the **right** of their icon. At the screen edge (the reach spheres, back to the top) the icon stays on the right and the name opens out to its left, as on the blog.
- Client products are never named; no money amounts; optimisations as percentages with Why and How.
- Tech logos are the brands' real full-colour logos (never tinted by us); black-only brands use their white dark-mode form.
- Contact: theyashsawarkar@gmail.com; handle theyashsawarkar everywhere. The resume carries only these public details (never a phone number or an address) and never names a client or employer.
- Books download when clicked (the cover and a Download button; files in `assets/books/`). Every scrolling page ends ~74px above the dock (above the reach row on phones).
- Spatial look: true black, graphite glass, very round, colour only for meaning (plus real brand logos).
- Glass in `<main>` is tinted, not live-blurred, and top-level cards keep only their lit rim (no deep drop shadow): behind them is only black and the soft light, so it looks the same, and Gecko (Zen) re-blurred and redrew them every frame (trips fell to ~35 fps). Only what floats over content (dock, tips, menus, toast) uses `backdrop-filter`. Measure Zen in a headless sway with a throwaway profile over WebDriver BiDi (`--remote-debugging-port`), and capture with grim: Gecko's own screenshots leave out backdrop blur.

- The site must look and move the same in every browser and system (Chromium, Firefox/Zen, Safari/WebKit; Linux, macOS, Windows, iOS): standard JS/CSS only, never a one-browser feature. Moving between pages never reloads (src/app.js: site-wide parts start once, page parts mount into #main and are taken down with their listeners via AbortController); the nav's pill travels and carries a dark copy of the tabs. Anything that must happen (showing the page, the pill, scroll glides) runs on `frame()`, never on requestAnimationFrame alone.

- The Blog page (`scripts/blog.py`, rebuilt by the hourly deploy) shows the blog's posts: a cover in the blog's index.json (`i`) is a path on the blog, always resolved against https://blogs.theyashsawarkar.dev (a bare `/media/...` here 404s). The deploy runs `blog.py --check` (loads every cover, stops if one fails) and `tests/blog.test.mjs` before uploading.

Tests: `npm test` (list logic, stylesheet braces), `scripts/test-browser.sh` (headless walk incl. a flicker sweep and page travel; `BROWSER=firefox`/`webkit`; CI runs all three on Linux, macOS and Windows in `.github/workflows/browsers.yml`; WebKit can't run on Arch, so run it locally in Docker with the `mcr.microsoft.com/playwright` image matching playwright-core). Test the look headless, never on the user's screen.
