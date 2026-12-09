#!/usr/bin/env python3
"""The Books page: books I make to learn, built for Vāgdevī (my phone reader). Edit BOOKS and rerun."""
import html
import importlib.util
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
E = html.escape
spec = importlib.util.spec_from_file_location("wp", ROOT / "scripts/work-pages.py")
wp = importlib.util.module_from_spec(spec); spec.loader.exec_module(wp)
VAGDEVI = "https://vagdevi.theyashsawarkar.dev/"
OUT = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M8.5 7H17v8.5"/></svg>'

BOOKS = [
    {"title": "AWS,", "em": "Understood.", "cover": "aws-understood", "art": "art-linux", "status": ("done", "Finished"),
     "pitch": "A concept-first book about how AWS's pieces fit together: who may do what, where traffic can go, where state lives, "
              "and how one request crosses all of it. A mental model, not a list of buttons.",
     "nums": [("23", "chapters"), ("7", "parts"), ("45", "diagrams")],
     "parts": ["The shape of AWS", "Identity", "Networking", "Compute and data", "How parts talk", "Running it", "All together"],
     "format": "EPUB · diagrams drawn for the phone", "file": "aws-understood.epub", "kind": "EPUB"},
    {"title": "Kubernetes,", "em": "Hands-On.", "cover": "kubernetes-hands-on", "art": "art-backend", "status": ("wait", "Learning"),
     "pitch": "From a ten-minute local lab to a real app in a cluster: pods, deployments, services, storage, ingress, "
              "health checks, RBAC, and a playbook for when things break.",
     "nums": [("18", "chapters"), ("1", "real app deployed"), ("10", "min to a lab")],
     "parts": ["Lab setup", "Pods and deployments", "Services and ingress", "Config and storage", "Security", "Debugging"],
     "format": "Web book · hands-on", "file": "kubernetes-hands-on.html", "kind": "Web book",
     "note": "One page that opens in any browser, offline"},
]

STEPS = [
    ("The question", "What I want to understand, and the order it clicks in.",
     '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>'),
    ("Chapters", "Drafted with AI, concept first, checked against systems I really run.",
     '<path d="M6 3.5h9.5L19 7v13.5H6Z"/><path d="M9 11h7M9 15h5"/>'),
    ("Diagrams", "Drawn in code from a small Python language; colour always means the same thing.",
     '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/><path d="M10 6.5h4a2.5 2.5 0 0 1 2.5 2.5v5"/>'),
    ("Built for the phone", "Figures rendered sharp at 3×, everything packed into one EPUB.",
     '<path d="M12 3v12M7 10l5 5 5-5"/><path d="M4 17v1.5A2.5 2.5 0 0 0 6.5 21h11a2.5 2.5 0 0 0 2.5-2.5V17"/>'),
    ("Read on Vāgdevī", "My own phone reader: offline, and pages that turn like paper.",
     '<rect x="6.5" y="2.5" width="11" height="19" rx="3.5"/><path d="M10.5 18.5h3"/>'),
]


def ic(path, s=20):
    return f'<svg width="{s}" height="{s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{path}</svg>'


DOWN = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v12M6.5 10.5 12 16l5.5-5.5M5 20h14"/></svg>'


def size(name):
    n = (ROOT / "assets/books" / name).stat().st_size
    return f"{n / 1048576:.1f} MB" if n >= 1048576 else f"{max(1, round(n / 1024))} KB"


def book(b):
    st, label = b["status"]
    name = f'{b["title"]} {b["em"]}'.replace(",", "").rstrip(".")
    href, sz = f'/assets/books/{b["file"]}', size(b["file"])
    nums = "".join(f'<span><b>{E(n)}</b><small>{E(t)}</small></span>' for n, t in b["nums"])
    parts = "".join(f"<li>{E(p)}</li>" for p in b["parts"])
    return f'''<article class="bk glass lit reveal">
  <a class="bk-art {b["art"]}" href="{href}" download data-book="{E(name)}" aria-label="Download {E(name)} ({E(b["kind"])}, {sz})"><div class="bk-3d"><img class="bk-cover" src="/assets/books/{b["cover"]}.jpg" alt="" width="900" height="1350" loading="lazy" decoding="async"><div class="bk-pages"></div></div><span class="bk-dl" aria-hidden="true">{DOWN} Download</span></a>
  <div class="bk-body">
    <span class="cat">{E(b["format"])} · <span class="st st-{st}">{E(label)}</span></span>
    <h2>{E(b["title"])} <em>{E(b["em"])}</em></h2>
    <p>{E(b["pitch"])}</p>
    <div class="wnums">{nums}</div>
    <ul class="bk-parts" aria-label="What's inside">{parts}</ul>
    <div class="bk-get"><a class="go" href="{href}" download data-book="{E(name)}">Download {E(b["kind"])} <i>{DOWN}</i></a><small>{sz}{" · " + E(b["note"]) if b.get("note") else " · opens in any e-reader"}</small></div>
  </div>
</article>'''


def page():
    steps = "".join(f'<li class="reveal"><span class="sn">{i:02d}</span><span class="si glass">{ic(p)}</span><b>{E(t)}</b><p>{E(d)}</p></li>'
                    for i, (t, d, p) in enumerate(STEPS, 1))
    return f'''<header class="p-head"><h1 class="big">Books I write <em>to learn.</em></h1>
<p class="lede">When I want to really understand something, I make a book of it: concept first, diagrams everywhere, built to be read on my phone in Vāgdevī, the reader I made.</p></header>
<section class="shelf">{"".join(book(b) for b in BOOKS)}
</section>
<section class="howbook">
  <h2 class="reveal">How a book <em>is made.</em></h2>
  <ol class="steps">{steps}</ol>
  <a class="ball glass lit reveal" href="{VAGDEVI}"><span class="vg"><img src="/assets/logos/vagdevi.svg" alt="" width="48" height="48"></span><span class="vt"><small>Vāgdevī · वाग्देवी</small><b>The reader <em>they're made for.</em></b></span><span class="wgo" aria-hidden="true">{OUT}</span></a>
</section>'''


def main():
    out = wp.shell("/books/", "Books · Yash Sawarkar",
                   "Books Yash Sawarkar writes to learn, concept first with diagrams, built for Vāgdevī, his phone reader.",
                   page(), "inner books-index")
    out = out.replace('<a href="/work/" class="on" aria-current="page"><span class=ind></span>', '<a href="/work/">')
    out = out.replace('<a href="/books/">', '<a href="/books/" class="on" aria-current="page"><span class=ind></span>')
    (ROOT / "books").mkdir(exist_ok=True)
    (ROOT / "books/index.html").write_text(out)
    print("wrote books/index.html")


if __name__ == "__main__":
    main()
