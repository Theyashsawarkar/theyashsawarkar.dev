#!/usr/bin/env python3
"""Writes work/index.html and one page per project (work/<slug>/index.html) from the data below.

Every number here was counted from the project's git history (the work account's commits, all branches,
merges left out) or read from the project's own docs. Run: python3 scripts/work-pages.py
"""
import html
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
E = html.escape

PROJECTS = [
    dict(
        slug="aura-arena", name="Aura Arena", status="Now", period="Jun 2026 – now", start=(2026, 6), end=None,
        role="Main backend developer · admin, AI studio, cloud", art="art-aura",
        pitch="A video challenge app: players compete, creators earn from every player, brands run AI ad contests. I built most of its backend and admin, its AI studio, and the cloud it runs on.",
        stats=[("1105", "", "commits", "across API, admin and app"), ("250", "", "pull requests", "merged"),
               ("77", "%", "lower server bill", "$96 → $22 a month"), ("169", "", "decision records", "every why, written down"),
               ("3", "", "apps", "API, admin, Flutter"), ("2", "", "payment gateways", "Razorpay, PayU on standby")],
        did=[
            ("An AI creator studio", "Creators go from script to images to video inside the app. Every AI action is metered and billed from provider prices that sync themselves, and storyboard keyframes are pinned one per scene.",
             ["Gemini judges each submission against 6–8 rubric categories with a strict output schema", "Brands write the categories themselves when the model fails", "Admins see an AI bill and the money behind every campaign"], None),
            ("Payments that never lose an order", "Brands pay through Razorpay; the webhook reads every payment back from Razorpay before it believes it, so a paid order is never dropped. PayU waits on standby, and an admin can switch it live in a click.",
             ["Full-page checkout and return for brand payments", "Credit ledger, payouts and prize coupons that add up"], None),
            ("A 77% smaller AWS bill", "Production moved to ARM (Graviton), builds moved off the server into GitHub Actions, and idle servers were removed, with a staged cutover and a rollback script.",
             ["$15.84 a month with a one-year reservation", "Monitoring added at $0, inside CloudWatch's free tier"], "cost"),
            ("Security, tightened", "Closed a full authentication bypass in an app-review sign-in shortcut, and made roles hold up everywhere.",
             ["Tokens refreshed with the new role on promotion; expired tokens refused on public reads", "Super admin and scoped admins, with audit logs", "Rate limits; blocked accounts stay hidden", "Deploys over AWS Systems Manager: no SSH open"], None),
            ("Observability", "Memory, disk and every container measured each minute, with alarms that wake someone before users notice.",
             ["5 CloudWatch alarms and a dashboard", "Structured logs through the media pipeline", "CI checks every deploy, alarms on failure and rolls back on its own"], None),
            ("The product around it", "A creator economy (Aura per player, a numbered Founding 1,000 badge), regional leaderboards, referrals, and engagement counters buffered in Redis.",
             [], None),
        ],
        stack=[("Backend", ["Node.js", "Express", "MongoDB", "Redis"]), ("Web", ["React 19", "Tailwind", "Vite"]),
               ("Mobile", ["Flutter", "Dart"]), ("AI", ["Gemini", "AI video", "Structured output"]),
               ("Payments", ["Razorpay", "PayU"]),
               ("Cloud", ["EC2 Graviton", "ECR", "Systems Manager", "S3", "MediaConvert", "Lambda", "CloudWatch", "SNS"]),
               ("Ship", ["Docker", "GitHub Actions", "Nginx"])],
    ),
    dict(
        slug="womaty", name="Womaty", status="Shipped", period="Nov 2025 – May 2026", start=(2025, 11), end=(2026, 5),
        role="Backend developer · payments, video, ranking", art="art-feed",
        pitch="A social commerce app with a short-video feed. I built how its videos are processed, how they are ranked, and how people pay, on phones and on the web.",
        stats=[("347", "", "commits", "backend, pipeline, messaging"), ("3", "", "payment rails", "App Store, Google Play, Stripe"),
               ("6", "", "ranking signals", "from BigQuery analytics"), ("36", " h", "freshness decay", "new videos get their chance"),
               ("0", "", "servers", "in the video pipeline"), ("7", "", "months", "Nov 2025 – May 2026")],
        did=[
            ("Payments on mobile and web", "Subscriptions through the App Store and Google Play, verified on the server, and Stripe on the web.",
             ["Restores that can't be transferred to another account", "Grace periods, and expiry reminders by cron", "Prices synced from both stores; free trials tied to the device",
              "Orders, payments and PDF invoices with VAT"], None),
            ("A serverless video pipeline", "Video processing moved off the API server into an event-driven pipeline that scales to zero.",
             ["HLS and MP4 outputs behind signed CDN cookies", "Retries, edge cases and clear logs"], "pipeline"),
            ("Analytics-based ranking", "Every video gets a hybrid score, computed by cron from BigQuery analytics and patched into Firebase for the feed.",
             ["Reports and hides pull a video down; under 80 views it is protected", "Recency decays over 36 hours", "Feed guardrails for freshness, creator diversity and language", "\"Not interested\" is respected"], "ranking"),
            ("Notifications and safety", "Push for likes and subscription events in every app language, including Brazilian Portuguese.",
             ["Forgot-password rate limiter on atomic Redis operations", "Permanent deletion for GDPR"], None),
        ],
        stack=[("Backend", ["Node.js", "Express", "MongoDB", "Redis"]), ("Payments", ["App Store Server API", "Google Play Billing", "Stripe"]),
               ("Video", ["S3", "Lambda", "MediaConvert", "EventBridge", "CDN signed cookies"]), ("Data", ["BigQuery", "Firebase"]),
               ("Other", ["FCM", "Puppeteer"])],
    ),
    dict(
        slug="onadssuper", name="OnadsSuper", status="Building", period="Oct 2026 – now", start=(2026, 10), end=None,
        role="Main developer · full stack", art="art-campaign",
        pitch="An AI-run workspace for an ad agency and its clients: Jira on steroids, where briefs, reviews and approvals are shared with the client and AI does the first draft.",
        stats=[("322", "", "commits", "most of the codebase"), ("24", "", "security reviews", "one per slice"),
               ("84", "", "findings", "fixed and confirmed"), ("5", "", "apps", "API, worker, web, docs, mobile"),
               ("11", "", "shared packages", "typed end to end"), ("2", "", "sides", "agency and client, one record")],
        did=[
            ("Client flows", "The client is in the room: either side writes the brief and the other decides, with discussions that are client-only, agency-only or shared.",
             ["Role-based home with next actions", "A workspace per client, opened by agency admins"], None),
            ("Jira on steroids", "A campaign workboard with assignments, dependencies and drag between columns, built around the campaign rather than the ticket.",
             ["Ideas with branches and recorded decisions", "Comments with mentions and change requests", "Activity feed and an inbox with importance levels"], None),
            ("AI in the loop", "OpenRouter as the AI gateway: briefs drafted with AI on both sides, and assets found by meaning, not just keywords.",
             [], None),
            ("Assets done right", "Resumable uploads, each scanned for its real type, malware and checksum, then versioned and reviewed in place.",
             ["Immutable versions with compare", "Review comments pinned to boxes, moments and quotes", "Channel variants, export packages and Google Drive import with rights"], None),
            ("Security by default", "Every slice ships with a written security review; every finding is fixed and confirmed at a commit before merge.",
             ["Least-privilege container networks", "Short-lived role credentials; staging on AWS with SSM deploys"], None),
        ],
        stack=[("API", ["TypeScript", "tRPC", "Drizzle", "PostgreSQL", "BullMQ"]), ("Web", ["React", "TanStack Router", "Vite"]),
               ("Mobile", ["Expo", "React Native"]), ("AI", ["OpenRouter", "Embeddings"]), ("Docs", ["Astro"]),
               ("Cloud", ["AWS ECR", "Systems Manager", "S3", "ClamAV"]), ("Ship", ["Docker", "Nginx", "GitHub Actions"])],
    ),
]

ARROW = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'
BACK = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M19 12H5M11 18l-6-6 6-6"/></svg>'


COVERS = {
    "aura-arena": '''<div class="mini board glass"><div class="bh"><b>Leaderboard</b><small>This week · India</small></div><div class="row me"><span>1</span><i style="--h:22"></i><b>4,820</b></div><div class="row"><span>2</span><i style="--h:200"></i><b>4,610</b></div><div class="row"><span>3</span><i style="--h:320"></i><b>4,395</b></div><div class="row"><span>4</span><i style="--h:150"></i><b>3,980</b></div></div><div class="mini badge glass"><b>#0042</b><small>Founding 1,000</small></div>''',
    "womaty": '''<div class="mini reels"><i></i><i></i><i></i></div>''',
    "onadssuper": '''<div class="mini pins"><i style="--x:22%;--y:30%">1</i><i style="--x:64%;--y:52%">2</i><i style="--x:40%;--y:74%">3</i></div>''',
}


def visual(kind):
    if kind == "pipeline":
        steps = [("Upload", "S3, raw"), ("Start", "Lambda"), ("Transcode", "MediaConvert"), ("Done", "EventBridge"), ("Finish", "Lambda: DB + cleanup"), ("Play", "HLS + MP4 via CDN")]
        items = "".join(f'<li style="--k:{i}"><b>{E(a)}</b><small>{E(b)}</small></li>' for i, (a, b) in enumerate(steps))
        return f'<figure class="viz flow reveal" aria-label="Video pipeline"><ol>{items}</ol><figcaption>Every step is an event; nothing waits on a server.</figcaption></figure>'
    if kind == "ranking":
        w = [("Completion", 45), ("Watch time", 20), ("Likes", 15), ("Shares", 10), ("Rewatches", 10)]
        segs = "".join(f'<span style="--w:{p};--k:{i}"><b>{p}%</b><small>{E(n)}</small></span>' for i, (n, p) in enumerate(w))
        return f'<figure class="viz weights reveal" aria-label="Engagement weights"><div class="wbar">{segs}</div><figcaption>score = freshness × engagement − 2 × (reports, hides)</figcaption></figure>'
    if kind == "cost":
        rows = [("Before", 96.45, "t3.large + idle servers"), ("After the move", 21.82, "Graviton, builds in CI"), ("With a reservation", 15.84, "one-year term")]
        bars = "".join(f'<li style="--v:{v / 96.45:.4f};--k:{i}"><span>{E(a)}</span><i></i><b>${v:.2f}</b><small>{E(c)}</small></li>' for i, (a, v, c) in enumerate(rows))
        return f'<figure class="viz cost reveal" aria-label="Monthly server bill"><ol>{bars}</ol><figcaption>Monthly server bill, before tax</figcaption></figure>'
    return ""


def project_page(p, nxt):
    stats = "".join(
        f'<div class="kpi reveal"><b><span data-count="{E(n)}">{int(n):,}</span>{E(suf)}</b><span>{E(lbl)}</span><small>{E(sub)}</small></div>'
        for n, suf, lbl, sub in p["stats"])
    did = ""
    for i, (title, text, points, viz) in enumerate(p["did"], 1):
        pts = "".join(f"<li>{E(x)}</li>" for x in points)
        did += f'''
    <section class="did reveal">
      <span class="no">{i:02d}</span>
      <div>
        <h3>{E(title)}</h3>
        <p>{E(text)}</p>
        {visual(viz) if viz else ""}
        {f'<ul>{pts}</ul>' if pts else ''}
      </div>
    </section>'''
    stack = "".join(f'<div class="sg"><h4>{E(g)}</h4><p class="stack">{"".join(f"<span>{E(x)}</span>" for x in xs)}</p></div>' for g, xs in p["stack"])
    return f'''<article class="proj">
  <a class="back pill glass" href="/work/">{BACK} All work</a>
  <header class="p-hero">
    <p class="eyebrow">{E(p["period"])} · <span class="st st-{p["status"].lower()}">{E(p["status"])}</span></p>
    <h1 class="big">{E(p["name"])}</h1>
    <p class="role">{E(p["role"])}</p>
    <p class="lede">{E(p["pitch"])}</p>
  </header>
  <div class="cover p-cover {p["art"]} reveal" aria-hidden="true">{COVERS[p["slug"]]}</div>
  <section class="kpis" aria-label="In numbers">{stats}</section>
  <h2 class="p-h reveal">What I did</h2>
  {did}
  <h2 class="p-h reveal">Stack</h2>
  <section class="stackgrid glass reveal">{stack}</section>
  <a class="next glass lit reveal" href="/work/{nxt["slug"]}/"><small>Next project</small><b>{E(nxt["name"])}</b><span class="go">Open <i>{ARROW}</i></span></a>
</article>'''


def timeline():
    first, last = (2025, 11), (2026, 12)
    months = (last[0] - first[0]) * 12 + last[1] - first[1] + 1
    idx = lambda ym: (ym[0] - first[0]) * 12 + ym[1] - first[1]
    names = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
    ticks = ""
    for m in range(months):
        y, mo = first[0] + (first[1] - 1 + m) // 12, (first[1] - 1 + m) % 12
        ticks += f'<span>{names[mo]}{f"<em>{y}</em>" if mo == 0 or m == 0 else ""}</span>'
    rows = ""
    for i, p in enumerate(sorted(PROJECTS, key=lambda p: p["start"])):
        a = idx(p["start"]); b = idx(p["end"] or last) + 1
        rows += f'<a class="tl-row" href="/work/{p["slug"]}/" style="--a:{a};--b:{b};--k:{i}"><i class="{"live" if not p["end"] else ""}"><b>{E(p["name"])}</b><small>{E(p["period"])}</small></i></a>'
    return f'<section class="timeline glass reveal" aria-label="Timeline" style="--n:{months}"><div class="tl-ticks">{ticks}</div><div class="tl-rows">{rows}</div></section>'


def cards():
    out = ""
    for i, p in enumerate(PROJECTS):
        top = p["stats"][:3]
        nums = "".join(f'<span><b>{int(n):,}{E(s)}</b><small>{E(l)}</small></span>' for n, s, l, _ in top)
        out += f'''
  <a class="wcard glass lit reveal{" wide" if i == 0 else ""}" href="/work/{p["slug"]}/">
    <div class="cover {p["art"]}" aria-hidden="true">{COVERS[p["slug"]]}</div>
    <div class="wbody">
      <span class="cat">{E(p["period"])} · <span class="st st-{p["status"].lower()}">{E(p["status"])}</span></span>
      <h2>{E(p["name"])}</h2>
      <p>{E(p["pitch"])}</p>
      <div class="wnums">{nums}</div>
      <span class="go">Open project <i>{ARROW}</i></span>
    </div>
  </a>'''
    return out


def shell(path, title, desc, body, cls):
    tpl = (ROOT / "work/index.html").read_text() if (ROOT / "work/index.html").exists() else None
    head, rest = tpl.split('<main id="main" class="wrap">', 1)
    tail = rest.split("</main>", 1)[1]
    head = head.replace('<body class="inner">', f'<body class="{cls}">')
    import re
    head = re.sub(r"<title>.*?</title>", f"<title>{E(title)}</title>", head)
    head = re.sub(r'(<meta name="description" content=")[^"]*', lambda m: m.group(1) + E(desc), head)
    head = re.sub(r'(<meta property="og:title" content=")[^"]*', lambda m: m.group(1) + E(title), head)
    head = re.sub(r'(<meta property="og:description" content=")[^"]*', lambda m: m.group(1) + E(desc), head)
    head = re.sub(r'(<meta property="og:url" content=")[^"]*', lambda m: m.group(1) + "https://portfolio.theyashsawarkar.dev" + path, head)
    # the old details sheet and its scrim are gone: projects are pages now
    import re as _re
    tail = _re.sub(r"<!-- work details -->.*?(?=<div class=\"toast)", "", tail, flags=_re.S)
    return head + '<main id="main" class="wrap">\n' + body + "\n</main>" + tail


def main():
    total = sum(int(p["stats"][0][0]) for p in PROJECTS)
    work = f'''<header class="p-head"><h1 class="big">Client <em>work.</em></h1><p class="lede">{total:,} commits across three products, from a short-video feed to an AI ad agency. Open one for the numbers and the story.</p></header>
{timeline()}
<section class="wgrid">{cards()}
</section>'''
    index = shell("/work/", "Work · Yash Sawarkar", f"Client work by Yash Sawarkar: {', '.join(p['name'] for p in PROJECTS)}.", work, "inner work-index")
    for i, p in enumerate(PROJECTS):
        nxt = PROJECTS[(i + 1) % len(PROJECTS)]
        page = shell(f"/work/{p['slug']}/", f"{p['name']} · Yash Sawarkar", p["pitch"], project_page(p, nxt), "inner project")
        out = ROOT / "work" / p["slug"] / "index.html"
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(page.replace('<a href="/work/"><span>Work</span></a>', '<a href="/work/" class="on" aria-current="page"><span class=ind></span><span>Work</span></a>') if 'class="on" aria-current="page"><span class=ind></span><span>Work' not in page else page)
    (ROOT / "work/index.html").write_text(index)
    print("wrote", 1 + len(PROJECTS), "pages")


if __name__ == "__main__":
    main()
