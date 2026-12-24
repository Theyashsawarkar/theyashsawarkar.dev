# Design: the portfolio (the house standard)

The portfolio is the reference every Vayu site copies: its dock, buttons and
motion. Look: **Spatial**. True black, graphite glass, a soft light behind,
near-white for "where you are", colour only for meaning (red danger, green
done, yellow waiting, peach look here) plus the real brand logos. Very round.
Type: Instrument Serif for display, Inter for text, JetBrains Mono for labels.

## Layout

- **One screen per page, then reading pages.** Home is a single screen: the
  name, a brief, three actions, a verse of the Gītā above the horizon, the reach
  row and the dock. Inner pages are reading pages under a big serif heading.
- **Phones** get the phone layout up to 700 px wide, and also on any portrait
  screen up to 1100 px (aspect 4:5 or taller): a phone set to a small display
  size reports ~720 px and must not get the desktop layout.
- **Wide phones** show the home larger, not emptier: the hero and verse scale by
  width/400 (capped by height/860 and 1.85) with `tan(atan2(100vw,400px))`, so
  a 720 px phone looks like the 390 px design, bigger. The dock and the reach row
  keep their size: the dock places its pill from on-screen measures. A browser
  without `tan()` keeps the 390 px size.
- **Phones on their side** (up to 500 px tall, 3:2 or wider) keep the home on one
  screen by dropping the label and the skills line; below 700 px wide (reach
  row above the dock) the verse is left out too.

- **Pictures** never load in pieces: each glides in once decoded, over a tiny
  preview of itself (covers), and our rasters come as right-sized AVIF/WebP.

## Decisions (owner: Yash; plugins: treat as settled)

- Motion: navigation, the dock's gliding lens and names that open use
  cubic-bezier(.65,0,.35,1) at about 1 s; control feedback stays under 300 ms.
- Look: Spatial (graphite glass, near-white "where you are", colour only for
  meaning).
- Blur: only on what floats over content (dock, tips, menus, toast); glass in
  `<main>` is tinted, never live-blurred.
- Corners: every visible corner is rounded.
- Caret: only in real fields; everything else is read-only.
- The ambient light (`.ambient i`, large soft gradients) is the background's
  light, not an empty picture.
- Home is one screen, not a landing strip: no "6-9 sections", no "fill the
  first screen", no 80-words-per-screen rule on reading pages (Work, Skills,
  Projects are read, not skimmed).
- The dock's dark copy of the tabs (`.dock-pill .tabs.pill-ink`) is clipped by
  the pill on purpose and hidden from assistive tech by the pill's
  `aria-hidden`.

## Hallmark waivers (sloplint)

- `waive 34`: the `.pill-ink` copy inside the dock pill (clipped by design, see above).
- `waive 81`: the ambient light gradients.
- `waive 44a 44c 58 59 77 79`: one-screen home and reading pages (see Decisions).
