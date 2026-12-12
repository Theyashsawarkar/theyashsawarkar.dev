#!/usr/bin/env python3
"""Rebuilds the cards on skills/index.html (a straight row, moved by scrolling, dragging or the arrow keys).
Logos come from assets/tech through scripts/work-pages.py. Run: python3 scripts/skills.py"""
import html
import json
import importlib.util
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location("wp", ROOT / "scripts/work-pages.py"); wp = importlib.util.module_from_spec(spec); spec.loader.exec_module(wp)
E = html.escape
wp.T.update({"caddy": "Caddy", "kubernetes": "Kubernetes", "cloudflare": "Cloudflare", "claude": "Claude", "rust": "Rust", "mcp": "MCP", "go": "Go", "nextjs": "Next.js"})
wp.MONO.update({"rust", "mcp"})

CONTENT = json.loads((ROOT / "content/skills.json").read_text())  # edited in the admin (Prabandh)
CRAFTS = CONTENT["crafts"]
LEARNING = set(CONTENT["learning"])


def chip(k):
    tag = '<em>learning</em>' if k in LEARNING else ""
    return f'<li class="chip{" mono" if k in wp.MONO else ""}{" learn" if tag else ""}"><span class="ci">{wp.svg_of(k)}</span><b>{E(wp.T[k])}</b>{tag}</li>'


def card(i, c):
    title, color, ic, text, proofs, keys, words = c
    chips = "".join(chip(k) for k in keys) + "".join(f'<li class="chip word"><b>{E(w)}</b></li>' for w in words)
    return f'''
      <li class="slot" data-i="{i}"><article class="craft" style="--c:{color}" aria-label="{E(title)}">
        <div class="c-top"><span class="ic"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">{ic}</svg></span><span class="no">0{i + 1} / 0{len(CRAFTS)}</span></div>
        <span class="numeral" aria-hidden="true">0{i + 1}</span>
        <h2>{E(title)}</h2>
        <p>{E(text)}</p>
        <ul class="proof">{"".join(f"<li>{E(x)}</li>" for x in proofs)}</ul>
        <ul class="chips">{chips}</ul>
      </article></li>'''


def main():
    f = ROOT / "skills/index.html"
    s = f.read_text()
    track = '<ol class="track">' + "".join(card(i, c) for i, c in enumerate(CRAFTS)) + "\n  </ol>"
    s = re.sub(r'<ol class="track">.*?</ol>', lambda m: track, s, count=1, flags=re.S)
    s = re.sub(r'\n<div class="arc-nav">.*?\n</div>', "", s, count=1, flags=re.S)  # no arrows, no dots: motion only
    s = re.sub(r'\s*<p class="(hint|sub)">.*?</p>', "", s, count=1, flags=re.S)  # no instructions: motion speaks
    s = re.sub(r'<h1 class="big">.*?</h1>', '<h1 class="big">Seven crafts. <em>One engineer.</em></h1>', s, count=1, flags=re.S)
    f.write_text(s)
    print("cards:", len(CRAFTS))


if __name__ == "__main__":
    main()
