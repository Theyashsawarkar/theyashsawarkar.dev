#!/usr/bin/env python3
"""Writes work/index.html and one page per project (work/<slug>/index.html) from the data below.

Client products are never named: each project is described by what it is. Numbers were counted from
the project's git history (work account, all branches, merges left out) or read from its own docs;
optimisations are shown as percentages, never as money. Run: python3 scripts/work-pages.py
"""
import html
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TECH = ROOT / "assets/tech"
E = html.escape

# logo file in assets/tech -> name shown on hover
T = {  # assets/tech/<key>.svg: the brands' own full-colour logos (Iconify "logos", official AWS icons, svgl, Wikimedia)
    "node": "Node.js", "express": "Express", "mongo": "MongoDB", "redis": "Redis", "react": "React", "rn": "React Native",
    "tailwind": "Tailwind CSS", "vite": "Vite", "flutter": "Flutter", "dart": "Dart", "gemini": "Gemini", "razorpay": "Razorpay",
    "payu": "PayU", "stripe": "Stripe", "appstore": "App Store subscriptions", "play": "Google Play Billing", "firebase": "Firebase",
    "bigquery": "BigQuery", "docker": "Docker", "gha": "GitHub Actions", "nginx": "Nginx", "ts": "TypeScript", "trpc": "tRPC",
    "drizzle": "Drizzle ORM", "pg": "PostgreSQL", "expo": "Expo", "tanstack": "TanStack Router", "astro": "Astro", "openrouter": "OpenRouter",
    "puppeteer": "Puppeteer", "clamav": "ClamAV", "aws": "AWS", "lambda": "AWS Lambda", "s3": "Amazon S3", "ec2": "EC2 on Graviton (ARM)",
    "mediaconvert": "AWS Elemental MediaConvert", "eventbridge": "Amazon EventBridge", "cloudwatch": "Amazon CloudWatch",
    "ssm": "AWS Systems Manager", "ecr": "Amazon ECR", "sns": "Amazon SNS", "cloudfront": "Amazon CloudFront",
}
FILE = {"rn": "react", "lambda": "aws-lambda", "s3": "aws-s3", "ec2": "aws-ec2", "mediaconvert": "aws-mediaconvert", "eventbridge": "aws-eventbridge",
        "cloudwatch": "aws-cloudwatch", "ssm": "aws-ssm", "ecr": "aws-ecr", "sns": "aws-sns", "cloudfront": "aws-cloudfront"}
MONO = {"express", "expo"}  # black-only brands: shown in their white, dark-mode form

CONTENT = json.loads((ROOT / "content/work.json").read_text())  # edited in the admin (Prabandh)
PROJECTS = CONTENT["projects"]

COVERS = CONTENT["covers"]
BACK = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M19 12H5M11 18l-6-6 6-6"/></svg>'
DOWN = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M6 13l6 6 6-6"/></svg>'
ARROW = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'


def svg_of(key):
    svg = (TECH / f"{FILE.get(key, key)}.svg").read_text()
    svg = re.sub(r"<\?xml.*?\?>|<!--.*?-->|<title>.*?</title>|<desc>.*?</desc>", "", svg, flags=re.S)
    svg = re.sub(r'(<svg[^>]*?)\s(width|height)="[^"]*"', r"\1", svg, count=1)
    svg = re.sub(r'(<svg[^>]*?)\s(width|height)="[^"]*"', r"\1", svg, count=1)
    # gradient ids must be unique per page: prefix them with the key
    ids = set(re.findall(r'id="([^"]+)"', svg))
    for i in ids:
        svg = svg.replace(f'id="{i}"', f'id="{key}-{i}"').replace(f"url(#{i})", f"url(#{key}-{i})").replace(f'href="#{i}"', f'href="#{key}-{key}-{i}"'.replace(f"{key}-{key}-", f"{key}-"))
    return svg.replace("<svg ", '<svg aria-hidden="true" focusable="false" ', 1).strip()


SHORT = {"ec2": "EC2 Graviton", "ecr": "ECR", "ssm": "Systems Manager", "s3": "S3", "mediaconvert": "MediaConvert", "lambda": "Lambda",
         "cloudwatch": "CloudWatch", "sns": "SNS", "eventbridge": "EventBridge", "cloudfront": "CloudFront"}


def icon(key, short=False):
    name = SHORT.get(key, T[key]) if short else T[key]
    return f'<li class="chip{" mono" if key in MONO else ""}" title="{E(T[key])}"><span class="ci">{svg_of(key)}</span><b>{E(name)}</b></li>'


def visual(kind):
    if kind == "pipeline":
        steps = [("Upload", "S3", "s3"), ("Start", "Lambda", "lambda"), ("Transcode", "MediaConvert", "mediaconvert"), ("Report", "EventBridge", "eventbridge"),
                 ("Finish", "Lambda: DB + cleanup", "lambda"), ("Play", "HLS + MP4 via CDN", "cloudfront")]
        items = ""
        for i, (a, b, k) in enumerate(steps):
            items += f'<li style="--k:{i}"><span class="fi">{svg_of(k)}</span><b>{E(a)}</b><small>{E(b)}</small></li>'
        return f'<figure class="viz flow" aria-label="Video pipeline"><ol>{items}</ol><figcaption>Each step is an event; nothing waits on a server.</figcaption></figure>'
    if kind == "modes":
        modes = [("Text", "Image"), ("Text", "Video"), ("Image", "Video"), ("Reference", "Video")]
        items = "".join(f'<li style="--k:{i}"><span>{a}</span><i>→</i><b>{b}</b></li>' for i, (a, b) in enumerate(modes))
        return f'<figure class="viz modes" aria-label="Generation modes"><ol>{items}</ol><figcaption>Four ways in, one finished advert out</figcaption></figure>'
    if kind == "owned":
        steps = [("Business idea", "with the client"), ("Specification", "and a decision record"), ("Tests first", "then the code"), ("Review", "code and security"), ("Production", "and watched there")]
        items = "".join(f'<li style="--k:{i}"><b>{E(a)}</b><small>{E(b)}</small></li>' for i, (a, b) in enumerate(steps))
        return f'<figure class="viz flow owned" aria-label="From idea to production"><ol>{items}</ol></figure>'
    if kind == "ranking":
        w = [("Completion", 45), ("Watch time", 20), ("Likes", 15), ("Shares", 10), ("Rewatches", 10)]
        segs = "".join(f'<span style="--w:{p};--k:{i}"><b>{p}%</b><small>{E(n)}</small></span>' for i, (n, p) in enumerate(w))
        return f'<figure class="viz weights" aria-label="Engagement weights"><div class="wbar">{segs}</div><figcaption>score = freshness × engagement − penalty for reports and hides</figcaption></figure>'
    if kind == "cost":
        return '''<figure class="viz shrink" aria-label="Cloud cost, before and after">
  <div class="sh-row"><span>Before</span><i style="--v:1"></i><b>100%</b></div>
  <div class="sh-row now"><span>After</span><i style="--v:.23"></i><b>23%</b></div>
  <figcaption>Monthly cloud bill for the same app and traffic, as a share of before</figcaption></figure>'''
    return ""


def project_page(p, nxt):
    stats = "".join(
        f'<a class="kpi reveal" href="#{E(tid)}" data-goto="{E(tid)}"><b>{E(pre)}<span data-count="{E(n)}">{int(n):,}</span>{E(suf)}</b>'
        f'<span>{E(lbl)}</span><small>{E(sub)}</small><em>{DOWN} how</em></a>'
        for n, pre, suf, lbl, sub, tid in p["stats"])
    did = ""
    for i, d in enumerate(p["did"], 1):
        pts = "".join(f"<li>{E(x)}</li>" for x in d.get("points", []))
        wh = ""
        if d.get("why") or d.get("how"):
            wh = '<div class="wh">' + "".join(
                f'<div class="wh-col"><h4>{lab}</h4><ul>{"".join(f"<li>{E(x)}</li>" for x in d[key])}</ul></div>'
                for lab, key in (("Why", "why"), ("How", "how")) if d.get(key)) + "</div>"
        did += f'''
    <section class="did reveal" id="{E(d["id"])}">
      <span class="no">{i:02d}</span>
      <div>
        <h3>{E(d["title"])}</h3>
        <p>{E(d["text"])}</p>
        {visual(d.get("viz")) if d.get("viz") else ""}
        {wh}
        {f'<ul class="pts">{pts}</ul>' if pts else ''}
      </div>
    </section>'''
    stack = "".join(f'<div class="sg"{f' style="grid-column:span {grp[2]}"' if len(grp) > 2 else ""}><h4>{E(grp[0])}</h4><ul class="chips">{"".join(icon(k) for k in grp[1])}</ul></div>' for grp in p["stack"])
    stack += ('<div class="sg aws"><h4><span class="awsl">' + svg_of("aws") + '</span>Cloud</h4><div class="awsg">'
              + "".join(f'<div><small>{E(g)}</small><ul class="chips">{"".join(icon(k, True) for k in ks)}</ul></div>' for g, ks in p["aws"]) + "</div></div>")
    return f'''<article class="proj">
  <a class="back pill glass" href="/work/">{BACK} All work</a>
  <header class="p-hero">
    <p class="eyebrow">Client project · {E(p["period"])} · <span class="st st-{p["status"].lower()}">{E(p["status"])}</span></p>
    <h1 class="big">{E(p["title"])} <em>{E(p["em"])}</em></h1>
    <p class="lede">{E(p["pitch"])}</p>
    {('<ul class="badges">' + "".join(f"<li>{E(b)}</li>" for b in p.get("badges", [])) + "</ul>") if p.get("badges") else ""}
  </header>
  <div class="cover p-cover {p["art"]} reveal" aria-hidden="true">{COVERS[p["slug"]]}</div>
  <section class="kpis{" k4" if len(p["stats"]) == 8 else ""}" aria-label="In numbers">{stats}</section>
  <h2 class="p-h reveal">What I did</h2>
  {did}
  <h2 class="p-h reveal">Stack</h2>
  <section class="stackgrid glass reveal"{f' style="--cols:{p["stack_cols"]}"' if p.get("stack_cols") else ""}>{stack}</section>
  {pager(p)}
</article>'''


PREV_ICON = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M19 12H5M11 18l-6-6 6-6"/></svg>'


def pager(p):
    """The end of a project page: where to go next. Not circular: the ends lead back to all work."""
    i = PROJECTS.index(p); n = len(PROJECTS)
    prv = PROJECTS[i - 1] if i > 0 else None
    nxt = PROJECTS[i + 1] if i < n - 1 else None
    def side(q, rel, word, icon):
        if not q:
            return (f'<a class="pn {rel} all" href="/work/"><small>{icon if rel == "prev" else ""}All work{icon if rel == "next" else ""}</small>'
                    f'<b>Back to <em>every project.</em></b></a>')
        arrow_l = icon if rel == "prev" else ""
        arrow_r = icon if rel == "next" else ""
        return (f'<a class="pn {rel}" rel="{rel}" href="/work/{q["slug"]}/" aria-label="{word} project: {E(q["title"])} {E(q["em"].rstrip("."))}">'
                f'<span class="cover th {q["art"]}" aria-hidden="true"><span class="th-in">{COVERS[q["slug"]]}</span></span>'
                f'<span class="pn-t"><small>{arrow_l}{word}{arrow_r}</small><b>{E(q["title"])} <em>{E(q["em"])}</em></b></span></a>')
    dots = "".join(f'<a href="/work/{q["slug"]}/" class="{"on" if q is p else ""}" aria-label="{E(q["title"])} {E(q["em"].rstrip("."))}"{" aria-current=page" if q is p else ""}></a>' for q in PROJECTS)
    return (f'<nav class="pnav reveal" aria-label="More projects">{side(prv, "prev", "Previous", PREV_ICON)}'
            f'<div class="pn-mid"><span class="dots">{dots}</span><span class="count">{i + 1} / {n}</span></div>'
            f'{side(nxt, "next", "Next", ARROW)}</nav>')


def cards():
    out = ""
    for i, p in enumerate(PROJECTS):
        nums = "".join(f'<span><b>{E(pre)}{int(n):,}{E(s)}</b><small>{E(l)}</small></span>' for n, pre, s, l, _, _ in p["stats"][:3])
        out += f'''
  <a class="wcard glass lit reveal{" wide" if i == 0 else ""}" href="/work/{p["slug"]}/" aria-label="{E(p["title"])} {E(p["em"])}">
    <div class="cover {p["art"]}" aria-hidden="true">{COVERS[p["slug"]]}</div>
    <div class="wbody">
      <span class="cat">{E(p["period"])} · <span class="st st-{p["status"].lower()}">{E(p["status"])}</span></span>
      <h2>{E(p["title"])} <em>{E(p["em"])}</em></h2>
      <p>{E(p["pitch"])}</p>
      <div class="wnums">{nums}</div>
    </div>
    <span class="wgo" aria-hidden="true">{ARROW}</span>
  </a>'''
    return out


def shell(path, title, desc, body, cls):
    tpl = (ROOT / "work/index.html").read_text()
    head, rest = tpl.split('<main id="main" class="wrap">', 1)
    tail = rest.split("</main>", 1)[1]
    head = re.sub(r'<body class="[^"]*">', f'<body class="{cls}">', head)
    head = re.sub(r"<title>.*?</title>", f"<title>{E(title)}</title>", head)
    for attr in ('name="description"', 'property="og:title"', 'property="og:description"', 'property="og:url"'):
        val = {"name=\"description\"": desc, "property=\"og:title\"": title, "property=\"og:description\"": desc,
               "property=\"og:url\"": "https://theyashsawarkar.dev" + path}[attr]
        head = re.sub(rf'(<meta {attr} content=")[^"]*', lambda m: m.group(1) + E(val), head)
    return head + '<main id="main" class="wrap">\n' + body + "\n</main>" + tail


def main():
    total = 1105 + 347 + 322
    work = f'''<header class="p-head"><h1 class="big">Client <em>work.</em></h1><p class="lede">{total:,} commits across three products, each taken from a client's business idea to production: a video challenge platform, a social video commerce app and an AI workspace for an ad agency.</p></header>
<section class="wgrid">{cards()}
</section>'''
    index = shell("/work/", "Work · Yash Sawarkar", "Client work by Yash Sawarkar: a video challenge platform, a social video commerce app and an AI agency workspace.", work, "inner work-index")
    for old in (ROOT / "work").iterdir():  # pages for slugs that no longer exist
        if old.is_dir() and old.name not in {p["slug"] for p in PROJECTS}:
            for f in old.iterdir(): f.unlink()
            old.rmdir()
    for i, p in enumerate(PROJECTS):
        nxt = PROJECTS[(i + 1) % len(PROJECTS)]
        page = shell(f"/work/{p['slug']}/", f"{p['title']} {p['em'].rstrip('.')} · Yash Sawarkar", p["pitch"], project_page(p, nxt), "inner project")
        out = ROOT / "work" / p["slug"] / "index.html"
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(page)
    (ROOT / "work/index.html").write_text(index)
    print("wrote", 1 + len(PROJECTS), "pages")


if __name__ == "__main__":
    main()
