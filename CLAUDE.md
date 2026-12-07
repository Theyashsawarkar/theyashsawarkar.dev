# portfolio -- notes for agents

Yash Sawarkar's portfolio (plain HTML/CSS/ES modules, no build step; work pages by `scripts/work-pages.py`, the Skills cards by `scripts/skills.py`).

Rules the user set:
- **Every animation is fluid, like water, and eases in and out.** One ease-in-out curve (`--fluid`/`--out`) and one calm pace (`--fluid-t`); JS motion uses critically damped springs (start from rest, settle without overshoot); anything that moves glides, nothing snaps or jumps. When an element grows, neighbours are pushed smoothly (keeping their gap), rows may wrap and boxes may grow taller, but never overlap and never flicker. Frame-rate independent JS easing (`1 - exp(-dt/τ)`), `prefers-reduced-motion` respected.
- Hover has intent: a tile opens only after the pointer rests ~200 ms, and closes ~140 ms after it leaves.
- Hover labels appear on the **right** of their icon. At the screen edge the pill grows left and the icon leads.
- Client products are never named; no money amounts; optimisations as percentages with Why and How.
- Tech logos are the brands' real full-colour logos (never tinted by us); black-only brands use their white dark-mode form.
- Contact: theyashsawarkar@gmail.com; handle theyashsawarkar everywhere.
- Spatial look: true black, graphite glass, very round, colour only for meaning (plus real brand logos).

Tests: `npm test` (list logic), `scripts/test-browser.sh` (headless walk incl. a flicker sweep). Test the look headless, never on the user's screen.
