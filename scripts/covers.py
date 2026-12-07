#!/usr/bin/env python3
"""Book covers for the Books page (and the EPUBs): drawn here, rendered to assets/books/<slug>.jpg.

The art speaks the books' own diagram language: colour always means one concern
(identity blue, network teal, data peach, compute lavender, events yellow).
  python3 scripts/covers.py        writes the HTML sources to scripts/.covers/ (git-ignored) and renders them with scripts/render-covers.mjs
"""
import math
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FONTS = (ROOT / "assets/fonts").as_uri()
C = {"identity": "#93c4ff", "network": "#82ddd5", "data": "#f7b07d", "compute": "#d7b8ff", "events": "#f3d47f"}
INK, MUTED = "#f4f4f2", "rgba(244,244,242,.56)"

BASE = f"""<!doctype html><meta charset="utf-8"><style>
@font-face{{font-family:S;src:url({FONTS}/instrument-serif.woff2)}}
@font-face{{font-family:S;font-style:italic;src:url({FONTS}/instrument-serif-italic.woff2)}}
@font-face{{font-family:I;src:url({FONTS}/inter.woff2);font-weight:100 900}}
@font-face{{font-family:M;src:url({FONTS}/jetbrains-mono.woff2);font-weight:100 800}}
*{{box-sizing:border-box;margin:0}}
html,body{{width:900px;height:1350px;overflow:hidden;background:#0c0d10}}
.c{{position:relative;width:900px;height:1350px;padding:74px 72px 76px;display:flex;flex-direction:column;color:{INK};font-family:I;-webkit-font-smoothing:antialiased;overflow:hidden}}
.c::before{{content:"";position:absolute;inset:0;background:var(--glow);z-index:-1}}
.top{{display:flex;justify-content:space-between;font:500 19px M;letter-spacing:.16em;text-transform:uppercase;color:{MUTED}}}
.art{{flex:1;display:grid;place-items:center}}
h1{{font:400 168px/.9 S;letter-spacing:-.025em}}
h1 em{{display:block;color:{MUTED};font-style:italic}}
.sub{{font:400 30px/1.4 I;color:rgba(244,244,242,.72);margin-top:30px;max-width:30ch}}
.legend{{display:flex;flex-wrap:wrap;gap:12px 26px;margin-top:40px;font:500 18px M;letter-spacing:.06em;color:{MUTED}}}
.legend span{{display:inline-flex;align-items:center;gap:10px}}
.legend i{{width:12px;height:12px;border-radius:50%;background:var(--k)}}
.rule{{width:64px;height:6px;border-radius:999px;background:{INK};margin-top:44px}}
</style>"""


def node(x, y, r, col, label, glyph, cx, cy):
    # a solid disc under the tint, so lines stop at the edge; the label sits on the far side from the centre
    dx, dy = x - cx, y - cy
    d = math.hypot(dx, dy) or 1
    lx, ly = x + dx / d * (r + 46), y + dy / d * (r + 46) + 6
    return (f'<g><circle cx="{x}" cy="{y}" r="{r}" fill="#0c0d10"/><circle cx="{x}" cy="{y}" r="{r}" fill="{col}" fill-opacity=".1" stroke="{col}" stroke-width="3"/>'
            f'<g transform="translate({x - 18} {y - 18}) scale(1.5)" fill="none" stroke="{col}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">{glyph}</g>'
            f'<text x="{lx:.0f}" y="{ly:.0f}" text-anchor="middle" font-family="M" font-size="17" letter-spacing="2" fill="{MUTED}">{label}</text></g>')


def aws():
    cx, cy = 378, 330
    G = {  # 24-unit line glyphs, one per concern
        "identity": '<circle cx="9" cy="12" r="4"/><path d="M13 12h8M18 12v3M21 12v2"/>',
        "network": '<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c2.5 2.3 3.5 5 3.5 8s-1 5.7-3.5 8c-2.5-2.3-3.5-5-3.5-8s1-5.7 3.5-8Z"/>',
        "data": '<ellipse cx="12" cy="6" rx="7" ry="2.6"/><path d="M5 6v12c0 1.4 3.1 2.6 7 2.6s7-1.2 7-2.6V6M5 12c0 1.4 3.1 2.6 7 2.6s7-1.2 7-2.6"/>',
        "compute": '<rect x="6" y="6" width="12" height="12" rx="2.5"/><path d="M9 2.5v3M15 2.5v3M9 18.5v3M15 18.5v3M2.5 9h3M2.5 15h3M18.5 9h3M18.5 15h3"/>',
        "events": '<path d="M13 2.5 5 13.5h6l-1 8 8-11h-6Z"/>',
    }
    pts = [("identity", 378, 120), ("network", 596, 272), ("data", 514, 532), ("compute", 242, 532), ("events", 160, 272)]
    lines = "".join(f'<path d="M{cx} {cy}L{x} {y}" stroke="{C[k]}" stroke-opacity=".55" stroke-width="2.5" stroke-dasharray="2 9" stroke-linecap="round"/>' for k, x, y in pts)
    ring = "".join(f'<path d="M{a[1]} {a[2]}L{b[1]} {b[2]}" stroke="rgba(244,244,242,.12)" stroke-width="2"/>' for a, b in zip(pts, pts[1:] + pts[:1]))
    nodes = "".join(node(x, y, 54, C[k], k.upper(), G[k], cx, cy) for k, x, y in pts)
    centre = (f'<circle cx="{cx}" cy="{cy}" r="120" fill="none" stroke="rgba(244,244,242,.08)" stroke-width="2"/>'
              f'<circle cx="{cx}" cy="{cy}" r="64" fill="{INK}"/><text x="{cx}" y="{cy + 9}" text-anchor="middle" font-family="M" font-size="22" font-weight="600" letter-spacing="1" fill="#0c0d10">API</text>')
    legend = "".join(f'<span style="--k:{C[k]}"><i></i>{k}</span>' for k in C)
    return BASE + f"""<div class="c" style="--glow:radial-gradient(700px 520px at 20% 22%,rgba(147,196,255,.16),transparent 65%),radial-gradient(640px 520px at 92% 78%,rgba(247,176,125,.12),transparent 65%)">
<div class="top"><span>Yash Sawarkar</span><span>A mental model</span></div>
<div class="art"><svg width="756" height="680" viewBox="0 0 756 680">{ring}{lines}{nodes}{centre}</svg></div>
<h1>AWS,<em>Understood.</em></h1>
<p class="sub">How the pieces fit together, and how one request crosses all of them.</p>
<div class="legend">{legend}</div></div>"""


def k8s():
    pod = lambda x, y, col, bright=False: (f'<rect x="{x}" y="{y}" width="58" height="58" rx="18" fill="{INK if bright else col}" fill-opacity="{1 if bright else .14}" '
                                          f'stroke="{INK if bright else col}" stroke-width="2.5"/>')
    nodes = ""
    for i, (nx, pods) in enumerate([(70, [(1, 0), (0, 1), (1, 1)]), (290, [(0, 0), (1, 0), (0, 1)]), (510, [(0, 0), (1, 1)])]):
        nodes += (f'<rect x="{nx}" y="250" width="176" height="200" rx="34" fill="rgba(255,255,255,.035)" stroke="rgba(244,244,242,.2)" stroke-width="2"/>'
                  f'<text x="{nx + 24}" y="288" font-family="M" font-size="16" letter-spacing="2" fill="{MUTED}">NODE {i + 1}</text>')
        for (a, b) in pods:
            nodes += pod(nx + 24 + a * 70, 310 + b * 68, C["compute"], bright=(i == 1 and (a, b) == (1, 0)))
    ing = (f'<rect x="268" y="40" width="220" height="74" rx="37" fill="{C["network"]}" fill-opacity=".12" stroke="{C["network"]}" stroke-width="2.5"/>'
           f'<text x="378" y="86" text-anchor="middle" font-family="M" font-size="19" letter-spacing="2" fill="{C["network"]}">INGRESS</text>'
           f'<path d="M378 114V200" stroke="{C["network"]}" stroke-width="2.5" stroke-dasharray="2 9" stroke-linecap="round"/>'
           f'<path d="M370 188l8 12 8-12" fill="none" stroke="{C["network"]}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>')
    vol = (f'<g transform="translate(318 520)" fill="none" stroke="{C["data"]}" stroke-width="2.5"><ellipse cx="60" cy="14" rx="60" ry="14" fill="{C["data"]}" fill-opacity=".12"/>'
           f'<path d="M0 14v56c0 7.7 26.9 14 60 14s60-6.3 60-14V14"/></g>'
           f'<path d="M378 450V514" stroke="{C["data"]}" stroke-width="2.5" stroke-dasharray="2 9" stroke-linecap="round"/>'
           f'<text x="378" y="648" text-anchor="middle" font-family="M" font-size="16" letter-spacing="2" fill="{MUTED}">VOLUME</text>')
    cluster = '<rect x="40" y="210" width="676" height="470" rx="54" fill="none" stroke="rgba(244,244,242,.16)" stroke-width="2" stroke-dasharray="10 12"/>'
    legend = "".join(f'<span style="--k:{C[k]}"><i></i>{t}</span>' for k, t in [("network", "traffic"), ("compute", "pods"), ("data", "storage")])
    return BASE + f"""<div class="c" style="--glow:radial-gradient(700px 520px at 80% 20%,rgba(130,221,213,.14),transparent 65%),radial-gradient(640px 520px at 10% 80%,rgba(215,184,255,.13),transparent 65%)">
<div class="top"><span>Yash Sawarkar</span><span>A lab book</span></div>
<div class="art"><svg width="756" height="700" viewBox="0 0 756 700">{cluster}{ing}{nodes}{vol}</svg></div>
<h1>Kubernetes,<em>Hands-On.</em></h1>
<p class="sub">From a ten-minute lab to a real app running in a cluster.</p>
<div class="legend">{legend}</div></div>"""


def main():
    src = ROOT / "scripts/.covers"; src.mkdir(exist_ok=True)
    out = ROOT / "assets/books"; out.mkdir(exist_ok=True)
    for slug, fn in [("aws-understood", aws), ("kubernetes-hands-on", k8s)]:
        (src / f"{slug}.html").write_text(fn())
    subprocess.run(["node", str(ROOT / "scripts/render-covers.mjs"), str(src), str(out)], check=True)


if __name__ == "__main__":
    main()
