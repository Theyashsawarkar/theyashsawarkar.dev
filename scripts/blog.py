#!/usr/bin/env python3
"""The Blog page: the newest notes from Vāṅmaya (blogs.theyashsawarkar.dev), each opening on the blog.

Reads the blog's index.json (the local ~/personal/vanmaya/docs/index.json when it exists, else the live one)
and writes blog/index.html. The deploy workflow runs it before every upload and once a day, so new posts
show up here without touching this repo.

  python3 scripts/blog.py          real posts (an empty state while there are none)
  python3 scripts/blog.py --demo   made-up posts, written to blog-demo/index.html (git-ignored, never deployed)
  python3 scripts/blog.py --check  also load every cover and stop (exit 1) if one doesn't come back as an image;
                                   the deploy runs this, so a broken thumbnail never goes live
  --from FILE / --out FILE         read another index.json / write elsewhere (tests)

A post's cover (`i`) may be a full URL or a path on the blog (the blog writes "/media/<file>"). It is always
resolved against the blog's address: a bare "/media/..." in this page would load from theyashsawarkar.dev and
404 (it did, 2026-12-10). Only https covers on the blog's own host are shown; anything else gets the topic art.
"""
import datetime as dt
import html
import importlib.util
import json
import os
import sys
import urllib.parse
import urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import imgkit  # scripts/imgkit.py: a real preview under each cover

ROOT = Path(__file__).resolve().parent.parent
BLOG = os.environ.get("BLOG_URL", "https://blogs.theyashsawarkar.dev").rstrip("/")  # BLOG_URL: tests only
LOCAL = Path.home() / "personal/vanmaya/docs/index.json"
SHOW = 4  # one featured + three
E = html.escape

spec = importlib.util.spec_from_file_location("wp", ROOT / "scripts/work-pages.py")
wp = importlib.util.module_from_spec(spec); spec.loader.exec_module(wp)

CATS = {  # mirrors the blog's blog.toml
    "linux": ("Linux desktop", '<rect x="3" y="4" width="18" height="16" rx="4"/><path d="m7 10 3 2-3 2M12.5 14.5H16"/>'),
    "ai": ("AI agents", '<path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8Z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8Z"/>'),
    "backend": ("Backend & infra", '<rect x="3.5" y="4" width="17" height="7" rx="3"/><rect x="3.5" y="13" width="17" height="7" rx="3"/><path d="M7.5 7.5h.01M7.5 16.5h.01"/>'),
    "mobile": ("Mobile", '<rect x="6.5" y="2.5" width="11" height="19" rx="3.5"/><path d="M10.5 18.5h3"/>'),
    "devlog": ("Devlog", '<path d="M6 3.5h9.5L19 7v13.5H6Z" stroke-linejoin="round"/><path d="M9 11h7M9 15h5"/>'),
}
OUT = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M8.5 7H17v8.5"/></svg>'

DEMO = [  # made up, only for the preview
    {"s": "demo-1", "t": "A bar that never polls", "d": "Every widget on my desktop bar used to wake up once a second. Now nothing runs until something changes: how, and what it saved.", "c": "linux", "date": "2026-12-06", "m": 8},
    {"s": "demo-2", "t": "Letting an agent use my browser, safely", "d": "What an AI agent may click, what always comes back to me, and the one rule that made the rest simple.", "c": "ai", "date": "2026-12-03", "m": 11},
    {"s": "demo-3", "t": "Cutting a cloud bill by three quarters", "d": "Right-sizing, ARM and reserved capacity on a real production API, with the before and after.", "c": "backend", "date": "2026-11-29", "m": 9},
    {"s": "demo-4", "t": "True dark on Android, done properly", "d": "Pure black for OLED, panels that rise from it, and a light mode that never glares.", "c": "mobile", "date": "2026-11-24", "m": 6},
    {"s": "demo-5", "t": "Week 47: a phone and a laptop as one", "d": "Clipboard, calls and files across both, end to end encrypted.", "c": "devlog", "date": "2026-11-22", "m": 3},
]


def load(demo, src=None):
    if demo:
        return DEMO
    if src:
        return json.loads(Path(src).read_text())
    if LOCAL.exists():
        return json.loads(LOCAL.read_text())
    with urllib.request.urlopen(BLOG + "/index.json", timeout=20) as r:
        return json.loads(r.read())


def cover(i):
    """The cover's full URL on the blog, or None (then the card shows its topic art)."""
    if not isinstance(i, str) or not i.strip():
        return None
    u = urllib.parse.urljoin(BLOG + "/", i.strip())
    p, b = urllib.parse.urlsplit(u), urllib.parse.urlsplit(BLOG)
    return u if p.scheme == b.scheme and p.netloc == b.netloc and p.path not in ("", "/") else None


def check(posts):
    """Load every cover the page shows; return the ones that aren't a working image."""
    bad = []
    for p in posts[:SHOW]:
        u = cover(p.get("i"))
        if not u:
            continue
        try:
            with urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": "portfolio-blog-check"}), timeout=20) as r:
                ok = r.status == 200 and r.headers.get_content_maintype() == "image" and r.read(1)
        except Exception as e:  # noqa: BLE001 -- any failure is a broken thumbnail
            ok, u = False, f"{u} ({e})"
        if not ok:
            bad.append(u)
    return bad


def date(s):
    d = dt.date.fromisoformat(s)
    return f"{d.day} {d.strftime('%b %Y')}"


def glyph(c):
    return f'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">{CATS.get(c, CATS["devlog"])[1]}</svg>'


def lq_style(img):
    """The cover's real preview under it while it loads (nothing when it can't be made: the cover still fades in)."""
    lq = imgkit.lqip(img) if img else ""
    return f' style="--lq:url({lq})"' if lq else ""


def card(p, featured=False):
    cat = p.get("ct") or CATS.get(p["c"], (p["c"],))[0]
    cls = "bcard glass lit reveal" + (" feat" if featured else "")
    img = cover(p.get("i"))
    load = 'loading="eager" fetchpriority="high"' if featured else 'loading="lazy"'
    return (f'<a class="{cls}" href="{BLOG}/p/{E(p["s"])}/" aria-label="{E(p["t"])}, on the blog">'
            + (f'<div class="bcover has-img sm-lq" aria-hidden="true" {lq_style(img)}><img class="sm" src="{E(img)}" alt="" width="1600" height="900" '
               f'{load} decoding="async"></div>' if img else
               f'<div class="bcover art-{E(p["c"])}" aria-hidden="true"><span class="bglyph glass">{glyph(p["c"])}</span></div>')
            + f'<div class="bbody"><span class="cat">{E(cat)}</span><h2>{E(p["t"])}</h2><p>{E(p["d"])}</p>'
            f'<span class="bmeta"><time datetime="{E(p["date"])}">{date(p["date"])}</time><i></i>{p["m"]} min read</span></div>'
            f'<span class="wgo" aria-hidden="true">{OUT}</span></a>')


def cats():
    return "".join(f'<a class="bcat glass" href="{BLOG}/c/{k}/"><span class="ic">{glyph(k)}</span>{E(t)}</a>' for k, (t, _) in CATS.items())


def page(posts):
    head = (f'<header class="p-head"><h1 class="big">Notes from <em>the build.</em></h1>'
            f'<p class="lede">What I build, written down: the problem, how it was solved, the code and the numbers.</p>'
            f'<div class="cta"><a class="go mag" href="{BLOG}/">Read the blog <i>{OUT}</i></a></div></header>')
    if not posts:
        return head + f'''
<section class="bempty glass lit reveal">
  <span class="bglyph glass">{glyph("devlog")}</span>
  <h2>The first notes are <em>on their way.</em></h2>
  <p>They'll cover these five things. Each new post shows up here on its own.</p>
  <nav class="bcats" aria-label="Topics">{cats()}</nav>
</section>'''
    latest = posts[:SHOW]
    more = len(posts) - len(latest)
    all_txt = f"All {len(posts)} notes" if len(posts) > 1 else "The blog"
    return head + f'''
<section class="bgrid">{card(latest[0], True)}{"".join(card(p) for p in latest[1:])}
</section>
<section class="bfoot reveal">
  <nav class="bcats" aria-label="Topics">{cats()}</nav>
  <a class="ball glass lit" href="{BLOG}/"><span><small>{"And " + str(more) + " more" if more > 0 else "Everything I've written"}</small><b>{all_txt} <em>on the blog.</em></b></span><span class="wgo" aria-hidden="true">{OUT}</span></a>
</section>'''


def arg(name):
    return sys.argv[sys.argv.index(name) + 1] if name in sys.argv else None


def main():
    demo = "--demo" in sys.argv
    posts = sorted(load(demo, arg("--from")), key=lambda p: (p["date"], p["s"]), reverse=True)
    html_ = wp.shell("/blog/", "Blog · Yash Sawarkar",
                     "Notes by Yash Sawarkar from building his own desktop, tools and agents, and running things in production.",
                     page(posts), "inner blog-index")
    # the dock: Blog is where you are
    html_ = html_.replace('<a href="/work/" class="on" aria-current="page"><span class=ind></span>', '<a href="/work/">')
    html_ = html_.replace('<a href="/blog/">', '<a href="/blog/" class="on" aria-current="page"><span class=ind></span>')
    if "--check" in sys.argv and (bad := check(posts)):
        print("covers that don't load (the page was not written):\n  " + "\n  ".join(bad), file=sys.stderr)
        return 1
    out = Path(arg("--out")) if arg("--out") else ROOT / ("blog-demo" if demo else "blog") / "index.html"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(html_)
    print(f"wrote {out} ({len(posts)} posts{', demo' if demo else ''})")
    return 0


if __name__ == "__main__":
    sys.exit(main())
