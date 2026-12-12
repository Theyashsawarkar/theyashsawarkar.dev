#!/usr/bin/env python3
"""The resume: /resume/ in the site's look, and a printed PDF of the same page (scripts/resume-pdf.sh).
Edit the lists below and rerun. Public details only: the public email and handles, never a phone number or an address,
and client products are never named (as on the Work page)."""
import html
import json
import importlib.util
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
E = html.escape
spec = importlib.util.spec_from_file_location("wp", ROOT / "scripts/work-pages.py")
wp = importlib.util.module_from_spec(spec); spec.loader.exec_module(wp)

PDF = "/assets/yash-sawarkar-resume.pdf"
# (name that opens beside the icon, its colour, what a printed page shows (a handle or address someone can type), link,
#  icon; FILL marks a filled logo such as X's)
CONTENT = json.loads((ROOT / "content/resume.json").read_text())  # edited in the admin (Prabandh)
CONTACT = CONTENT["contact"]
# short, results first; numbers only where they are real
ROLE = CONTENT["role"]
EXPERIENCE = CONTENT["experience"]

# products I made and run: what each is, why, and the numbers; the site's address beside each name
PRODUCTS = CONTENT["products"]
WRITING = CONTENT["writing"]
EDUCATION = CONTENT["education"]

# by kind: a language is a language, a database a database, a practice a practice. An item may carry a detail
# (shown small after it on screen, in brackets on paper). Learning is drawn apart (dashed).
SKILLS = CONTENT["skills"]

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
