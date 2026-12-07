# portfolio

Yash Sawarkar's portfolio: <https://theyashsawarkar.dev/>

Five pages (Home, Skills, Work, Projects, Contact) in plain HTML, CSS and ES modules in Vayu's Spatial look on true black (the same glass and fonts as the blog, Vāṅmaya), no build step. Hosted on AWS (S3 + CloudFront) with the other theyashsawarkar.dev sites; `.github/workflows/site-aws.yml` uploads the site on every push to main.

- Work pages are generated: edit `scripts/work-pages.py` and rerun it (the Skills cards: `scripts/skills.py`)
- `npm test`: tests for the tools list's search, filter and sort (`src/list.js`)
- `scripts/test-browser.sh`: walks the page in headless Chromium (search, filter, sort, work details, search sheet, no console errors); `SHOTS=dir` keeps screenshots
- Client work is described without client names; its numbers (commits, dates) come from the work GitHub account
- `python3 scripts/gather-tools.py`: refreshes `src/tools.js` and `assets/logos/` from each tool's `site.toml` in `~/personal`
- Local preview: `python3 -m http.server 4173`, then open http://127.0.0.1:4173/
