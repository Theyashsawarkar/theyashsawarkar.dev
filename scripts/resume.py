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
CONTACT = [
    ("theyashsawarkar@gmail.com", "mailto:theyashsawarkar@gmail.com"),
    ("theyashsawarkar.dev", "https://theyashsawarkar.dev/"),
    ("github.com/Theyashsawarkar", "https://github.com/Theyashsawarkar"),
    ("linkedin.com/in/yash-sawarkar", "https://www.linkedin.com/in/yash-sawarkar-2b6890396/"),
    ("x.com/theyashsawarkar", "https://x.com/theyashsawarkar"),
    ("blogs.theyashsawarkar.dev", "https://blogs.theyashsawarkar.dev/"),
]
SUMMARY = ("Full-stack developer who takes products from a client's business idea to production: APIs and payments, "
           "web and mobile apps, cloud and CI, and generative AI that earns its place. 1,774 commits across three client "
           "products, and a desktop of 37 open-source tools I use every day.")

EXPERIENCE = [
    {"what": "Video challenge platform", "role": "Full-stack developer · client product", "when": "Jun 2026 – now", "state": ("done", "Live"),
     "href": "/work/challenge-platform/",
     "points": [
         "Built a generative ad studio: text to image, text to video and image to video through Higgsfield, Seedance and fal.ai behind one provider interface, with every AI action metered and billed.",
         "Gemini judges each contest entry on up to 8 rubric categories, held to a strict output schema.",
         "Payments through Razorpay with PayU on standby; webhooks are read back from the gateway, so a paid order is never lost.",
         "Moved production to ARM with CI-built images and deploys that need no SSH: the same traffic for 77% less.",
     ]},
    {"what": "AI agency workspace", "role": "Full-stack developer · client product", "when": "Oct 2026 – now", "state": ("wait", "Building"),
     "href": "/work/agency-workspace/",
     "points": [
         "One typed monorepo from database to screen: 5 apps (API, worker, web, docs, mobile) on 11 shared packages, with 74 pages of documentation.",
         "Resumable uploads checked for real type, malware and checksum; immutable versions with side-by-side compare and review comments pinned to the picture.",
         "One AI gateway in front of every model; briefs drafted with AI and assets found by meaning.",
         "A written security review for every slice: 24 reviews, 84 findings fixed and confirmed before merge.",
     ]},
    {"what": "Social video commerce", "role": "Backend developer · client product", "when": "Nov 2025 – May 2026", "state": ("done", "Shipped"),
     "href": "/work/social-commerce/",
     "points": [
         "A serverless video pipeline (S3, Lambda, MediaConvert, EventBridge) that took transcoding off the API server; HLS and MP4 behind signed CDN cookies.",
         "A hybrid feed ranking from BigQuery analytics pushed to Firebase, with guardrails for freshness, creator diversity and language.",
         "Store subscriptions, 3 payment rails and VAT invoices, with integration tests around payments; GDPR account deletion.",
     ]},
]

OPEN_SOURCE = [
    ("Vayu", "https://vayu.theyashsawarkar.dev/",
     "A keyboard-driven Arch Linux desktop rebuilt with one command: 37 tools, each with its own repo, site and release, "
     "and MCP servers that let AI agents use mail, a real browser and a phone, asking before anything risky."),
]
WRITING = [
    ("AWS, Understood", "/books/", "a concept-first book: 23 chapters, 45 diagrams"),
    ("Kubernetes, Hands-On", "/books/", "a hands-on web book, in progress"),
    ("The blog", "https://blogs.theyashsawarkar.dev/", "notes from building Vayu and client work"),
]
SKILLS = [
    ("Backend", "Node.js, Express, tRPC, PostgreSQL, MongoDB, Redis"),
    ("Web", "TypeScript, React, Next.js, Tailwind CSS, Vite"),
    ("Mobile", "React Native, Expo, Flutter"),
    ("Cloud and DevOps", "AWS, Docker, GitHub Actions, Nginx, Cloudflare, Kubernetes (learning)"),
    ("System design", "Event-driven services, queues, caching, decision records"),
    ("Generative AI", "Gemini, Claude, OpenRouter, embeddings, RAG"),
    ("AI agents", "MCP servers, Go, Rust"),
]

DOWN = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v12M6.5 10.5 12 16l5.5-5.5M5 20h14"/></svg>'


def link(text, href):
    away = ' target="_blank" rel="noopener"' if href.startswith("http") else ""
    return f'<a href="{E(href)}"{away}>{E(text)}</a>'


def page():
    contact = "".join(f"<li>{link(t, h)}</li>" for t, h in CONTACT)
    jobs = "".join(f'''<article class="rv-job">
      <header><h3>{link(j["what"], j["href"])}</h3><span class="rv-when">{E(j["when"])} · <span class="st st-{j["state"][0]}">{E(j["state"][1])}</span></span></header>
      <p class="rv-role">{E(j["role"])}</p>
      <ul>{"".join(f"<li>{E(p)}</li>" for p in j["points"])}</ul>
    </article>''' for j in EXPERIENCE)
    oss = "".join(f'<p class="rv-line"><b>{link(n, h)}</b> {E(d)}</p>' for n, h, d in OPEN_SOURCE)
    writing = "".join(f'<li><b>{link(n, h)}</b>, {E(d)}</li>' for n, h, d in WRITING)
    skills = "".join(f"<div><dt>{E(k)}</dt><dd>{E(v)}</dd></div>" for k, v in SKILLS)
    return f'''<header class="p-head rv-head">
  <span class="cat">Resume</span>
  <h1 class="big">Yash <em>Sawarkar.</em></h1>
  <p class="lede">Full-stack developer: APIs, apps, cloud and AI, from a client's idea to production.</p>
  <div class="cta rv-acts"><a class="go" href="{PDF}" download data-book="the resume">Download PDF <i>{DOWN}</i></a><a class="pill glass" href="/contact/">Say hello</a></div>
</header>
<article class="rv-sheet glass reveal" aria-label="Resume">
  <div class="rv-top">
    <div><h2 class="rv-name">Yash Sawarkar</h2><p class="rv-title">Full-stack developer</p></div>
    <ul class="rv-contact">{contact}</ul>
  </div>
  <p class="rv-summary">{E(SUMMARY)}</p>
  <div class="rv-cols">
    <div class="rv-main">
      <section><h2 class="rv-h">Experience</h2>{jobs}</section>
      <section><h2 class="rv-h">Open source</h2>{oss}</section>
    </div>
    <aside class="rv-side">
      <section><h2 class="rv-h">Skills</h2><dl class="rv-skills">{skills}</dl></section>
      <section><h2 class="rv-h">Writing</h2><ul class="rv-list">{writing}</ul></section>
    </aside>
  </div>
</article>'''


def main():
    out = wp.shell("/resume/", "Resume · Yash Sawarkar",
                   "The resume of Yash Sawarkar, full-stack developer: client products, open source, skills and writing.",
                   page(), "inner resume")
    out = out.replace('<a href="/work/" class="on" aria-current="page"><span class=ind></span>', '<a href="/work/">')
    (ROOT / "resume").mkdir(exist_ok=True)
    (ROOT / "resume/index.html").write_text(out)
    print("wrote resume/index.html")


if __name__ == "__main__":
    main()
