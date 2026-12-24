#!/usr/bin/env python3
"""The Books page: books I make to learn, built for Vāgdevī (my phone reader). Edit BOOKS and rerun."""
import html
import importlib.util
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import imgkit

ROOT = Path(__file__).resolve().parent.parent
E = html.escape
spec = importlib.util.spec_from_file_location("wp", ROOT / "scripts/work-pages.py")
wp = importlib.util.module_from_spec(spec); spec.loader.exec_module(wp)
VAGDEVI = "https://vagdevi.theyashsawarkar.dev/"
OUT = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M8.5 7H17v8.5"/></svg>'

CONTENT = json.loads((ROOT / "content/books.json").read_text())  # edited in the admin (Prabandh)
BOOKS = CONTENT["books"]

STEPS = CONTENT["steps"]


def ic(path, s=20):
    return f'<svg width="{s}" height="{s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{path}</svg>'


DOWN = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v12M6.5 10.5 12 16l5.5-5.5M5 20h14"/></svg>'


def size(name):
    n = (ROOT / "assets/books" / name).stat().st_size
    return f"{n / 1048576:.1f} MB" if n >= 1048576 else f"{max(1, round(n / 1024))} KB"


def cover_img(slug, first):
    """The cover as a picture: AVIF and WebP at the width the screen needs (shown at 200 px), the JPEG as the
    fallback; it glides in once decoded over the preview the .bk-3d carries (imgkit, class sm)."""
    jpg, v = f"/assets/books/{slug}.jpg", imgkit.variants(f"/assets/books/{slug}.jpg")
    load = 'loading="eager" fetchpriority="high"' if first else 'loading="lazy"'
    srcs = "".join(f'<source type="image/{t}" srcset="{v[t]}" sizes="200px">' for t in ("avif", "webp") if v[t])
    return (f'<picture>{srcs}<img class="bk-cover sm" src="{jpg}" alt="" width="900" height="1350" {load} '
            f'decoding="async"></picture>')


def book(b, first=False):
    lq = imgkit.lqip(f"/assets/books/{b['cover']}.jpg")
    st, label = b["status"]
    name = f'{b["title"]} {b["em"]}'.replace(",", "").rstrip(".")
    href, sz = f'/assets/books/{b["file"]}', size(b["file"])
    nums = "".join(f'<span><b>{E(n)}</b><small>{E(t)}</small></span>' for n, t in b["nums"])
    parts = "".join(f"<li>{E(p)}</li>" for p in b["parts"])
    return f'''<article class="bk glass lit reveal">
  <a class="bk-art {b["art"]}" href="{href}" download data-book="{E(name)}" aria-label="Download {E(name)} ({E(b["kind"])}, {sz})"><div class="bk-3d sm-lq" style="--lq:url({lq})">{cover_img(b["cover"], first)}<div class="bk-pages"></div></div></a>
  <div class="bk-body">
    <span class="cat">{E(b["format"])} · <span class="st st-{st}">{E(label)}</span></span>
    <h2>{E(b["title"])} <em>{E(b["em"])}</em></h2>
    <p>{E(b["pitch"])}</p>
    <div class="wnums">{nums}</div>
    <ul class="bk-parts" aria-label="What's inside">{parts}</ul>
    <div class="bk-get"><a class="tipx" href="{href}" download data-book="{E(name)}"><span>Download {E(b["kind"])}</span><i>{DOWN}</i></a><small>{sz}{" · " + E(b["note"]) if b.get("note") else " · opens in any e-reader"}</small></div>
  </div>
</article>'''


def page():
    def step(i, t, d, p):
        inner = f'<span class="sn">{i:02d}</span><span class="si glass">{ic(p)}</span><b>{E(t)}</b><p>{E(d)}</p>'
        if i == len(STEPS):   # the last step is the reader: on phones it is the wide lit tile that opens Vāgdevī
            inner = f'<a class="s-go" href="{VAGDEVI}">{inner}<span class="wgo" aria-hidden="true">{OUT}</span></a>'
        return f'<li class="reveal" style="--n:{i - 1}">{inner}</li>'
    steps = "".join(step(i, t, d, p) for i, (t, d, p) in enumerate(STEPS, 1))
    return f'''<header class="p-head"><h1 class="big">Books I write <em>to learn.</em></h1>
<p class="lede">When I want to really understand something, I make a book of it: concept first, diagrams everywhere, built to be read on my phone in Vāgdevī, the reader I made.</p></header>
<section class="shelf">{"".join(book(b, i == 0) for i, b in enumerate(BOOKS))}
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
    out = out.replace('<a href="/work/" class="on" aria-current="page">', '<a href="/work/">')
    out = out.replace('<a href="/books/">', '<a href="/books/" class="on" aria-current="page">')
    (ROOT / "books").mkdir(exist_ok=True)
    (ROOT / "books/index.html").write_text(out)
    print("wrote books/index.html")


if __name__ == "__main__":
    main()
