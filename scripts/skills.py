#!/usr/bin/env python3
"""Rebuilds the cards on skills/index.html (a straight row, moved by scrolling, dragging or the arrow keys).
Logos come from assets/tech through scripts/work-pages.py. Run: python3 scripts/skills.py"""
import html
import importlib.util
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location("wp", ROOT / "scripts/work-pages.py"); wp = importlib.util.module_from_spec(spec); spec.loader.exec_module(wp)
E = html.escape
wp.T.update({"caddy": "Caddy", "kubernetes": "Kubernetes", "cloudflare": "Cloudflare", "claude": "Claude", "rust": "Rust", "mcp": "MCP", "go": "Go", "nextjs": "Next.js"})
wp.MONO.update({"rust", "mcp"})

CRAFTS = [
    ("Backend and APIs", "var(--blue)", '<path d="M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3Z"/><path d="M4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/>',
     "The part nobody sees and everybody depends on: schemas, APIs, payments, queues, and the security around them.",
     ["1,100+ commits of APIs across three client products", "Payments, leaderboards, feeds and rate limits that hold under load"],
     ["node", "express", "trpc", "pg", "mongo", "redis"], []),
    ("System design", "var(--teal)", '<rect x="3" y="3" width="7" height="6" rx="2"/><rect x="14" y="3" width="7" height="6" rx="2"/><rect x="8.5" y="15" width="7" height="6" rx="2"/><path d="M6.5 9v2.5h11V9M12 11.5V15"/>',
     "Shaping the whole before writing the parts: how services talk, where state lives, what happens when something fails, and why each choice was made.",
     ["169 architecture decision records on one platform", "An event-driven video pipeline and an analytics-driven feed, designed end to end"],
     ["redis", "aws", "docker"], ["Event-driven", "Caching", "Queues", "Monorepos", "Trade-offs"]),
    ("Web apps", "var(--blue)", '<rect x="3" y="4" width="18" height="14" rx="3"/><path d="M8 21h8M12 18v3M8 9l-2 2 2 2M16 9l2 2-2 2"/>',
     "Admin panels and product screens that stay fast, and honest about every number they show.",
     ["An admin panel and a brand portal shipped as one product", "A review tool where comments are pinned to the picture"],
     ["ts", "react", "nextjs", "tailwind", "tanstack", "vite"], []),
    ("Mobile apps", "var(--teal)", '<rect x="6" y="2.5" width="12" height="19" rx="3.5"/><path d="M10.5 18.5h3"/>',
     "Phone apps in React Native, and Flutter when the project calls for it: offline, smooth, and through store review.",
     ["Three apps of my own in React Native", "A Flutter app taken back through App Store review"],
     ["rn", "expo", "flutter", "dart"], []),
    ("DevOps and cloud", "var(--green)", '<path d="M7 18a4.5 4.5 0 0 1-.5-9 6 6 0 0 1 11.5 1.5A3.75 3.75 0 0 1 17.5 18Z"/><path d="m10 13 2-2 2 2M12 11v5"/>',
     "Containers built once, shipped by CI and rolled back on their own, on a cloud bill cut by 77%.",
     ["A production move to ARM, with deploys that need no SSH", "A serverless video pipeline, from upload to playback"],
     ["docker", "aws", "gha", "nginx", "caddy", "cloudflare", "kubernetes"], ["CI/CD"]),
    ("Generative AI", "var(--peach)", '<path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8Z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8Z"/>',
     "AI that earns its place in a product: text to image, text to video and image to video, metered, judged and accounted for.",
     ["A generative studio that turns a prompt into a finished advert", "Gemini judging with rubrics; search by meaning with embeddings"],
     ["gemini", "claude", "openrouter"], ["Embeddings", "RAG"]),
    ("AI agents and MCP", "var(--peach)", '<rect x="4" y="7" width="16" height="12" rx="4"/><path d="M12 3v4M9 13h.01M15 13h.01M9.5 16h5"/>',
     "Tools that let AI agents work on a real machine, and ask before anything risky.",
     ["Agents that drive a real browser and read and draft mail", "A gate for root commands; skills for every agent"],
     ["mcp", "claude", "ts", "go", "rust"], []),
]
LEARNING = {"kubernetes"}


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
