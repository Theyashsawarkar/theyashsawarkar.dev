#!/usr/bin/env python3
"""The resume: /resume/ in the site's look, and a printed PDF of the same page (scripts/resume-pdf.sh).
Edit the lists below and rerun. Public details only: the public email and handles, never a phone number or an address,
and client products are never named (as on the Work page)."""
import html
import importlib.util
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
E = html.escape
spec = importlib.util.spec_from_file_location("wp", ROOT / "scripts/work-pages.py")
wp = importlib.util.module_from_spec(spec); spec.loader.exec_module(wp)

PDF = "/assets/yash-sawarkar-resume.pdf"
# (name that opens beside the icon, its colour, what a printed page shows (a handle or address someone can type), link,
#  icon; FILL marks a filled logo such as X's)
CONTACT = [
    ("Email", "#f7b07d", "theyashsawarkar@gmail.com", "mailto:theyashsawarkar@gmail.com", '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 7 8 6 8-6"/>'),
    ("Website", "#82ddd5", "theyashsawarkar.dev", "https://theyashsawarkar.dev/", '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>'),
    ("GitHub", "#f4f4f2", "github.com/Theyashsawarkar", "https://github.com/Theyashsawarkar", '<path d="M9 19c-4 1.3-4-2-6-2.5M15 21v-3.5a3 3 0 0 0-.9-2.3c3-.3 6.1-1.5 6.1-6.6a5.1 5.1 0 0 0-1.4-3.6 4.8 4.8 0 0 0-.1-3.6s-1.1-.3-3.7 1.4a12.7 12.7 0 0 0-6.7 0C5.7 1.1 4.6 1.4 4.6 1.4a4.8 4.8 0 0 0-.1 3.6A5.1 5.1 0 0 0 3 8.6c0 5.1 3.1 6.3 6.1 6.6a3 3 0 0 0-.9 2.3V21"/>'),
    ("LinkedIn", "#4ca3f0", "linkedin.com/in/theyashsawarkar", "https://www.linkedin.com/in/theyashsawarkar/", '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M8 10v7M8 7v.01M12 17v-4a2 2 0 0 1 4 0v4M12 10v7"/>'),
    ("X", "#f4f4f2", "x.com/theyashsawarkar", "https://x.com/theyashsawarkar", 'FILL<path d="M18.9 1.15h3.68l-8.04 9.19L24 22.85h-7.4l-5.8-7.58-6.64 7.58H.47l8.6-9.83L0 1.15h7.6l5.24 6.93Zm-1.29 19.5h2.04L6.49 3.24H4.3Z"/>'),
    ("Blog", "#d7b8ff", "blogs.theyashsawarkar.dev", "https://blogs.theyashsawarkar.dev/", '<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4Z"/><path d="m13.5 6.5 4 4"/>'),
]
# short, results first; numbers only where they are real
ROLE = {"title": "Software Engineer", "company": "Nimap Infotech LLP", "when": "Dec 2024 – Present", "length": "2 years"}
EXPERIENCE = [
    {"what": "Video challenge platform", "role": "Full stack · client product", "when": "Jun 2026 – Present", "state": ("done", "Live"),
     "href": "/work/challenge-platform/",
     "points": [
         "Cut cloud costs by 77% by moving production to ARM, with CI-built images and SSH-free deploys.",
         "Built a generative AI ad studio (text to image and video) behind one provider interface, with per-action metering and billing.",
         "Automated contest judging with Gemini across 8 scoring rubrics.",
         "Built fault-tolerant payments: Razorpay with PayU failover and server-verified webhooks.",
     ]},
    {"what": "AI agency workspace", "role": "Full stack · client product", "when": "Oct 2026 – Present", "state": ("wait", "Building"),
     "href": "/work/agency-workspace/",
     "points": [
         "Architected a typed monorepo: 5 apps on 11 shared packages, from database to UI.",
         "Built resumable uploads with type, malware and checksum checks, and versioned review workflows.",
         "Integrated an AI gateway for multi-model drafting and semantic asset search.",
         "Ran a security review on every release: 84 issues fixed before shipping.",
     ]},
    {"what": "Social video commerce", "role": "Backend · client product", "when": "Nov 2025 – May 2026", "state": ("done", "Shipped"),
     "href": "/work/social-commerce/",
     "points": [
         "Built a serverless video pipeline (S3, Lambda, MediaConvert, EventBridge), taking transcoding off the API servers.",
         "Designed feed ranking on BigQuery analytics, with freshness and creator-diversity rules.",
         "Shipped subscriptions across App Store, Google Play and Stripe, with VAT invoicing and GDPR deletion.",
     ]},
]

# products I made and run: what each is, why, and the numbers; the site's address beside each name
PRODUCTS = [
    {"what": "Vayu", "href": "https://vayu.theyashsawarkar.dev/", "meta": "Open source · since Jun 2026",
     "points": [
         "A keyboard-driven Linux desktop of 37 tools I built and open-sourced, each with its own repo, website and versioned release; one command rebuilds it on any machine.",
         "Ekatva is its hub, connecting the phone to the laptop: SMS, calls, files and clipboard, end-to-end encrypted, from any network.",
         "MCP servers let AI agents read mail, drive a real browser and request root, each step behind user approval.",
     ]},
    {"what": "Sārathi", "href": "https://sarathi.theyashsawarkar.dev/", "meta": "Open source · v0.3",
     "points": [
         "An AI life planner: plans each day from goals, calendar and feedback, and re-plans every night at 23:00.",
         "Chat and voice (local Whisper and Piper), an Android app with widgets, and two-way Google Calendar sync.",
         "Tracks money, training (150+ exercises) and habits; its AI falls back across models and stays under a daily cost cap.",
     ]},
    {"what": "Sambandh", "href": "https://sambandh.app/", "meta": "Live · since Dec 2026",
     "points": [
         "A link-building service with its own software: finds the right sites, runs the outreach, keeps every link live.",
         "Serverless from day one: static site on S3 and CloudFront, API on Cloudflare Workers and D1.",
         "Next: a React client portal and an Expo phone app on one shared API.",
     ]},
]
WRITING = [
    ("AWS, Understood", "/books/", "a 45-diagram guide to how AWS fits together"),
    ("Kubernetes, Hands-On", "/books/", "a hands-on book, in progress"),
    ("Blog", "https://blogs.theyashsawarkar.dev/", "engineering notes"),
]
EDUCATION = [("BE, Aeronautical Engineering", "Priyadarshini College of Engineering, Nagpur", "2023")]

# by kind: a language is a language, a database a database, a practice a practice. An item may carry a detail
# (shown small after it on screen, in brackets on paper). Learning is drawn apart (dashed).
SKILLS = [
    ("Languages", ["TypeScript", "JavaScript", "SQL", "Go", "Python", "C++", "Dart"]),
    ("Backend", ["Node.js", "Express", "REST APIs", "GraphQL", "gRPC", "tRPC"]),
    ("Frontend", ["React", "Next.js", "TanStack Router", "Tailwind CSS", "Sass/SCSS", "Vite"]),
    ("Mobile", ["React Native", "Expo", "Flutter"]),
    ("Databases", ["PostgreSQL", "Supabase", "Neon", "MySQL", "SQLite", "MongoDB", "Cassandra", "Redis", "pgvector", "Pinecone", "BigQuery", "Firebase"]),
    ("ORMs and ODMs", ["Prisma", "Sequelize", "Drizzle ORM", "Mongoose"]),
    ("Cloud and DevOps", ["AWS", "GCP", "Docker", "GitHub Actions", "Nginx", "Caddy", "Cloudflare"]),
    ("Observability", ["Sentry", "Prometheus", "Grafana", "SigNoz"]),
    ("Payments", ["Stripe", "Razorpay", "PayU", "App Store and Google Play billing"]),
    ("AI", ["LangChain", "LangGraph", "LangSmith", "LangServe", "Gemini API", "Claude API", "OpenRouter", "Embeddings and RAG", "MCP servers"]),
    ("Practices", ["TDD", "AI-driven development", "Event-driven design", "Caching", "Architecture decision records", "Security reviews"]),
    ("Learning", ["Kubernetes", "Rust"]),
]

DOWN = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v12M6.5 10.5 12 16l5.5-5.5M5 20h14"/></svg>'


def icon(p, size=17):
    if p.startswith("FILL"):
        return f'<svg width="{size - 2}" height="{size - 2}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">{p[4:]}</svg>'
    return (f'<svg width="{size}" height="{size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" '
            f'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{p}</svg>')


def link(text, href):
    away = ' target="_blank" rel="noopener"' if href.startswith("http") else ""
    return f'<a href="{E(href)}"{away}>{E(text)}</a>'


GLOBE = '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>'
GO = '<path d="M7 17 17 7M9 7h8v8"/>'


def site_pill(href):
    """A product's address as a small glass pill: globe, the domain, an arrow that nudges on hover."""
    domain = href.split("://", 1)[-1].rstrip("/")
    return (f'<a class="rv-url" href="{E(href)}" target="_blank" rel="noopener" aria-label="{E(domain)} (opens in a new tab)">'
            f'{icon(GLOBE, 13)}<span>{E(domain)}</span><span class="rv-go" aria-hidden="true">{icon(GO, 12)}</span></a>')


def page():
    # on screen: round icons that open their name; the PDF: the same icons, linked; printed on paper: the handles
    contact = "".join(f'<li><a href="{E(h)}"{"" if h.startswith("mailto") else " target=\"_blank\" rel=\"noopener\""} aria-label="{E(n)}: {E(t)}" style="--b:{c}">'
                      f'{icon(p)}'
                      f'<span class="lb" aria-hidden="true">{E(n)}</span><span class="rv-addr">{E(t)}</span></a></li>' for n, c, t, h, p in CONTACT)
    role = (f'<div class="rv-co"><h3>{E(ROLE["title"])}<span class="rv-at"> · {E(ROLE["company"])}</span>'
            f'<span class="rv-yrs">{E(ROLE["length"])}</span></h3><span class="rv-when">{E(ROLE["when"])}</span></div>')
    jobs = role + "".join(f'''<article class="rv-job rv-proj">
      <header><h4>{link(j["what"], j["href"])}</h4><span class="rv-when">{E(j["when"])} · <span class="st st-{j["state"][0]}">{E(j["state"][1])}</span></span></header>
      <p class="rv-role">{E(j["role"])}</p>
      <ul>{"".join(f"<li>{E(p)}</li>" for p in j["points"])}</ul>
    </article>''' for j in EXPERIENCE)
    oss = "".join(f'''<article class="rv-job">
      <header><h3>{E(p["what"])}</h3>{site_pill(p["href"])}<span class="rv-when">{E(p["meta"])}</span></header>
      <ul>{"".join(f"<li>{E(x)}</li>" for x in p["points"])}</ul>
    </article>''' for p in PRODUCTS)
    edu = "".join(f'<div class="rv-edu"><b>{E(d)}, {E(y)}</b><span>{E(c)}</span></div>' for d, c, y in EDUCATION)
    writing = "".join(f'<li><b>{link(n, h)}</b>, {E(d)}</li>' for n, h, d in WRITING)
    def chip(x):
        if isinstance(x, tuple):
            return f'<span>{E(x[0])} <small>{E(x[1])}</small></span>'
        return f"<span>{E(x)}</span>"
    skills = "".join(f'<div{" class=\"learn\"" if k == "Learning" else ""}><dt>{E(k)}</dt><dd>{"".join(chip(x) for x in v)}</dd></div>' for k, v in SKILLS)
    return f'''<header class="p-head rv-head">
  <span class="cat">Resume</span>
  <h1 class="big">Yash <em>Sawarkar.</em></h1>
  <div class="cta rv-acts"><a class="tipx" href="{PDF}" download data-book="the resume"><span>Download PDF</span><i>{DOWN}</i></a><button class="tipx dark" type="button" data-print><span>Print</span><i><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6.5 8.5V4a1.5 1.5 0 0 1 1.5-1.5h8A1.5 1.5 0 0 1 17.5 4v4.5"/><path d="M6.5 17.5H5A2.5 2.5 0 0 1 2.5 15v-4A2.5 2.5 0 0 1 5 8.5h14a2.5 2.5 0 0 1 2.5 2.5v4a2.5 2.5 0 0 1-2.5 2.5h-1.5"/><path d="M7.5 14h9v6.5a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1Z"/><path d="M17.5 11.5h.01"/></svg></i></button></div>
</header>
<article class="rv-sheet glass reveal" aria-label="Resume">
  <div class="rv-top">
    <div><h2 class="rv-name">Yash Sawarkar</h2><p class="rv-title">Full Stack Engineer (MERN + Next.js) · React Native &amp; Flutter<span class="rv-br"> · </span>GenAI · DevOps · System Design</p></div>
    <ul class="rv-contact">{contact}</ul>
  </div>
  <div class="rv-cols">
    <div class="rv-main">
      <section class="rv-s-exp"><h2 class="rv-h">Experience</h2>{jobs}</section>
      <section class="rv-s-prod"><h2 class="rv-h">Products</h2>{oss}</section>
      <section class="rv-s-edu"><h2 class="rv-h">Education</h2>{edu}</section>
    </div>
    <aside class="rv-side">
      <section class="rv-s-skills"><h2 class="rv-h">Skills</h2><dl class="rv-skills">{skills}</dl></section>
      <section class="rv-s-wr"><h2 class="rv-h">Writing</h2><ul class="rv-list">{writing}</ul></section>
    </aside>
  </div>
</article>'''


def main():
    out = wp.shell("/resume/", "Yash Sawarkar – Full Stack Engineer – Resume",
                   "The resume of Yash Sawarkar, full stack engineer: client work, products, skills, education and writing.",
                   page(), "inner resume")
    out = out.replace('<a href="/work/" class="on" aria-current="page"><span class=ind></span>', '<a href="/work/">')
    (ROOT / "resume").mkdir(exist_ok=True)
    (ROOT / "resume/index.html").write_text(out)
    print("wrote resume/index.html")


if __name__ == "__main__":
    main()
