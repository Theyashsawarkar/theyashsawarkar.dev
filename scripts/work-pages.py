#!/usr/bin/env python3
"""Writes work/index.html and one page per project (work/<slug>/index.html) from the data below.

Client products are never named: each project is described by what it is. Numbers were counted from
the project's git history (work account, all branches, merges left out) or read from its own docs;
optimisations are shown as percentages, never as money. Run: python3 scripts/work-pages.py
"""
import html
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

PROJECTS = [
    dict(
        slug="challenge-platform", title="Video challenge", em="platform.", status="Live", period="Jun 2026 – now", art="art-challenge",
        badges=["AI-driven", "Test-driven", "Fully documented", "Idea to production"],
        pitch="A creator economy built on video: players take on challenges, creators earn from every play, brands commission AI-generated ad contests, and a daily arcade keeps everyone coming back.",
        stats=[("4", "", "", "generative AI modes", "text and image into video", "ai"),
               ("77", "−", "%", "cloud cost", "same app, same traffic", "cost"),
               ("16", "", "", "arcade games", "scored on the server", "games"),
               ("990", "", "", "test files", "API, admin and app", "craft"),
               ("169", "", "", "decision records", "every why, written down", "craft"),
               ("2", "", "", "payment gateways", "one-click failover", "payments"),
               ("5", "", "", "alarms, every minute", "memory, disk, containers", "observability"),
               ("1", "", "", "critical bypass closed", "found in review", "security")],
        did=[
            dict(id="owned", title="From business idea to production", viz="owned",
                 text="I worked directly with the client: sat in on the business idea, shaped it into a specification and a decision record, wrote the tests first, built it, shipped it, and stayed with it in production."),
            dict(id="ai", title="A generative AI studio", viz="modes",
                 text="Creators turn a prompt into a finished advert inside the app. Text becomes images, text becomes video, a still becomes motion, and a reference keeps a brand's look across every shot.",
                 why=["Brands wanted ad contests without hiring a production team", "Every generation costs real money, so every action has to be accounted for"],
                 how=["Video generation through Higgsfield, Seedance and fal.ai behind one provider interface",
                      "Every AI action metered and billed from provider prices that keep themselves in sync",
                      "Gemini judges each entry on up to 8 rubric categories, held to a strict output schema",
                      "Storyboards with one keyframe pinned per scene, and a time estimate while videos render"]),
            dict(id="games", title="A daily arcade", text="Sixteen reflex games that bring players back every day, from Flash Tap to Catch the Aura, each with search, sort and a personal best.",
                 points=["Scores verified on the server, so a best can't be forged", "A new personal best earns Aura, the app's own currency", "Built into Home, one tap from any section"]),
            dict(id="payments", title="Payments that never lose an order", text="Brand payments run through Razorpay, with PayU held in reserve.",
                 why=["A paid order must survive a webhook that arrives twice, late or never", "One gateway going down shouldn't stop a brand from paying"],
                 how=["The webhook reads every payment back from Razorpay before trusting it", "Razorpay's own record decides a purchase, so a paid order is always kept",
                      "PayU wired in as a standby gateway that an admin switches live in one click"]),
            dict(id="cost", title="77% lower cloud cost", text="The same application on the same traffic, for under a quarter of what it cost before.", viz="cost",
                 why=["Docker builds ran on the production server: CPU hit 100% and the build cache filled 96% of the disk",
                      "An idle server and a stopped one were still being billed, with no traffic for two weeks",
                      "The x86 server cost more than an ARM one of the same size doing the same work"],
                 how=["Moved production to ARM (AWS Graviton) and shipped prebuilt images", "Moved builds into GitHub Actions, so the server only runs the app",
                      "Retired the idle servers, keeping their disks as snapshots for a month",
                      "Staged the new server first, then switched with one cutover script and a rollback ready"]),
            dict(id="security", title="Security, hardened", text="Found and closed a critical authentication bypass, then made roles hold everywhere.",
                 why=["A sign-in shortcut meant for app-store reviewers could be used to skip authentication entirely"],
                 how=["Closed the shortcut, and refused expired tokens even on public reads", "Promotion issues fresh tokens carrying the new role",
                      "Super admin and scoped admins, with a full audit log", "Rate limits; blocked accounts stay hidden", "Deploys over AWS Systems Manager, so no SSH port is open"]),
            dict(id="observability", title="Problems seen before users see them", text="Every minute the server reports its memory, its disk and each container, and five alarms stand watch.",
                 why=["Builds were quietly filling the disk, and nobody knew until something broke"],
                 how=["Memory, disk and container metrics every minute, with a dashboard, at no extra cost", "5 CloudWatch alarms",
                      "Structured logs through the media pipeline", "CI checks every deploy, alarms on failure and rolls back on its own"]),
            dict(id="craft", title="AI-driven, test-driven, fully documented", text="Built AI-first, with agents working inside written guardrails; tests written before the code; and every decision recorded so the next engineer knows why.",
                 points=["990 test files across the API, the admin panel and the Flutter app", "169 architecture decision records and 213 documentation pages",
                         "1,105 commits and 250 pull requests, each through CI before it merged"]),
        ],
        stack=[("Backend", ["node", "express", "mongo", "redis"]), ("Web", ["react", "tailwind", "vite"]), ("Mobile", ["flutter", "dart"]),
               ("AI", ["gemini"]), ("Payments", ["razorpay", "payu"]), ("Ship", ["docker", "gha", "nginx"])],
        aws=[("Run", ["ec2", "ecr", "ssm"]), ("Media", ["s3", "mediaconvert", "lambda"]), ("Watch", ["cloudwatch", "sns"])],
    ),
    dict(
        slug="social-commerce", title="Social", em="video commerce.", status="Shipped", period="Nov 2025 – May 2026", art="art-feed",
        pitch="A social commerce app whose heart is a short-video feed: every clip uploaded, transcoded, ranked by how people actually watch, and paid for, on phones and on the web.",
        stats=[("3", "", "", "payment rails", "App Store, Google Play, Stripe", "payments"),
               ("0", "", "", "servers in the video path", "fully event-driven", "pipeline"),
               ("6", "", "", "ranking signals", "from real viewing data", "ranking"),
               ("45", "", "%", "of a video's score", "is whether people finish it", "ranking"),
               ("80", "", "", "view cold-start shield", "new videos get a fair chance", "ranking"),
               ("347", "", "", "commits in 7 months", "backend, pipeline, messaging", "craft")],
        did=[
            dict(id="payments", title="Payments on mobile and web", text="Subscriptions through the App Store and Google Play, verified on the server, and Stripe on the web.",
                 points=["Restores that can't be moved to another account", "Grace periods, and reminders before a subscription ends",
                         "Prices synced from both stores; free trials tied to the device", "Orders, payments and PDF invoices with VAT"]),
            dict(id="pipeline", title="A serverless video pipeline", text="Video processing moved off the API server into a pipeline that runs only when a video arrives.", viz="pipeline",
                 why=["Transcoding on the API server tied it up and didn't scale with uploads", "A failed video job shouldn't affect the app"],
                 how=["Uploads land in S3; a Lambda starts a MediaConvert job", "EventBridge reports the result to a second Lambda that updates the database and deletes the raw file",
                      "HLS and MP4 outputs served through signed CDN cookies", "Retries, edge cases and clear logs at every step"]),
            dict(id="ranking", title="Analytics-based ranking", text="Every video gets a hybrid score, computed on a schedule from BigQuery analytics and pushed to Firebase for the feed.", viz="ranking",
                 why=["Sorting by newest buries good videos; sorting by likes rewards the few that are already popular"],
                 how=["Engagement: completion 45%, watch time 20%, likes 15%, shares 10%, rewatches 10%", "Reports and hides pull a video down; under 80 views it is shielded",
                      "Freshness fades over about a day and a half", "Feed guardrails for freshness, creator diversity and language; \"not interested\" is respected"]),
            dict(id="safety", title="Notifications and safety", text="Push for likes and subscription events in every app language, including Brazilian Portuguese.",
                 points=["Forgot-password rate limiter on atomic Redis operations", "Permanent account deletion for GDPR"]),
            dict(id="craft", title="How it was built", text="Seven months on the backend, the video pipeline and messaging, with integration tests around payments.",
                 points=["347 commits", "Over 500 files touched across the backend"]),
        ],
        stack=[("Backend", ["node", "express", "mongo", "redis"]), ("Payments", ["appstore", "play", "stripe"]),
               ("Data", ["bigquery", "firebase"]), ("Documents", ["puppeteer"])],
        stack_cols="1.2fr 1.45fr .8fr .8fr",
        aws=[("Media", ["s3", "mediaconvert"]), ("Events", ["lambda", "eventbridge"]), ("Delivery", ["cloudfront"])],
    ),
    dict(
        slug="agency-workspace", title="AI agency", em="workspace.", status="Building", period="Oct 2026 – now", art="art-campaign",
        badges=["AI-driven", "Test-driven", "Fully documented", "Idea to production"],
        pitch="Jira on steroids for an advertising agency and its clients: briefs, reviews and approvals in one shared, versioned record, with AI drafting the first word.",
        stats=[("24", "", "", "security reviews", "one for every slice", "security"),
               ("84", "", "", "findings fixed", "each confirmed at a commit", "security"),
               ("2", "", "", "sides, one record", "agency and client", "flows"),
               ("3", "", "", "checks on every upload", "type, malware, checksum", "assets"),
               ("5", "", "", "apps, one monorepo", "API, worker, web, docs, mobile", "craft"),
               ("74", "", "", "documentation pages", "architecture to runbooks", "craft")],
        did=[
            dict(id="owned", title="From business idea to production", viz="owned",
                 text="I work with the client directly: each feature starts as their business idea, becomes a slice with its own decision record and tests, and only ships once its security review is closed."),
            dict(id="flows", title="Client flows", text="The client is in the room: either side writes the brief and the other decides, with nothing lost between versions.",
                 points=["Discussions that are client-only, agency-only or shared", "A role-based home with the next actions", "A workspace per client, opened by agency admins"]),
            dict(id="board", title="Jira on steroids", text="A campaign workboard with assignments, dependencies and drag between columns, organised around the campaign rather than the ticket.",
                 points=["Ideas with branches and recorded decisions", "Comments with mentions and change requests", "An activity feed and an inbox with importance levels"]),
            dict(id="ai", title="AI in the loop", text="One AI gateway in front of every model: briefs drafted with AI on both sides of the table, and assets found by meaning, not only by keywords."),
            dict(id="assets", title="Assets, handled properly", text="Every upload is resumable, and checked before anyone sees it.",
                 why=["Client files come from anywhere, and a bad one should never reach anyone's screen"],
                 how=["Each upload checked for its real type, for malware and against its checksum", "Immutable versions with side-by-side compare",
                      "Review comments pinned to boxes, moments and quotes", "Channel variants, export packages and Google Drive import with usage rights"]),
            dict(id="security", title="Security by default", text="Every slice ships with a written security review, and every finding is fixed and confirmed at a commit before it merges.",
                 why=["Briefs, files and approvals belong to the client; a leak costs trust, not just time"],
                 how=["24 reviews so far, 84 findings fixed and confirmed", "Least-privilege container networks", "Short-lived role credentials; staging deploys over SSM"]),
            dict(id="craft", title="AI-driven, test-driven, fully documented", text="One typed monorepo from the database to the screen, built AI-first inside written guardrails, with tests first and a documentation site that ships with the code.",
                 points=["5 apps (API, worker, web, docs, mobile) on 11 shared packages", "74 documentation pages, from architecture to runbooks", "Phase 2 of the plan, delivered slice by slice"]),
        ],
        stack=[("API", ["ts", "trpc", "drizzle", "pg", "redis"]), ("Web", ["react", "tanstack", "vite"]), ("Mobile", ["expo", "rn"]),
               ("AI", ["openrouter"]), ("Docs", ["astro"]), ("Security", ["clamav"]), ("Ship", ["docker", "nginx", "gha"], 2)],
        stack_cols="1.4fr 1.25fr 1fr .9fr",
        aws=[("Run", ["ecr", "ssm"]), ("Storage", ["s3"])],
    ),
]

COVERS = {
    "challenge-platform": '<div class="mini board glass"><div class="bh"><b>Leaderboard</b><small>This week</small></div><div class="row me"><span>1</span><i style="--h:22"></i><b>4,820</b></div><div class="row"><span>2</span><i style="--h:200"></i><b>4,610</b></div><div class="row"><span>3</span><i style="--h:320"></i><b>4,395</b></div><div class="row"><span>4</span><i style="--h:150"></i><b>3,980</b></div></div><div class="mini badge glass"><b>#0042</b><small>Founding creator</small></div>',
    "social-commerce": '<div class="mini reels"><i></i><i></i><i></i></div>',
    "agency-workspace": '<div class="mini pins"><i style="--x:22%;--y:30%">1</i><i style="--x:64%;--y:52%">2</i><i style="--x:40%;--y:74%">3</i></div>',
}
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
               "property=\"og:url\"": "https://portfolio.theyashsawarkar.dev" + path}[attr]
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
