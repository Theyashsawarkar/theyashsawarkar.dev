# portfolio

Yash Sawarkar's portfolio: <https://portfolio.theyashsawarkar.dev/>

Plain HTML, CSS and ES modules in Vayu's Spatial look, no build step. GitHub Pages serves the repo root.

- `npm test`: tests for the tools list's search, filter and sort (`src/list.js`)
- `python3 scripts/gather-tools.py`: refreshes `src/tools.js` and `assets/logos/` from each tool's `site.toml` in `~/personal`
- Local preview: `python3 -m http.server 4173`, then open http://127.0.0.1:4173/
