#!/usr/bin/env python3
"""Everything on the site that isn't a project, a craft, a book or the resume, from content/site.json and
content/projects.json (both edited in the admin, Prabandh): each page's title and description, the home page
(name, role, skills line, the shloka), the social links on every page and the contact page, every page's
heading and intro, and the Projects page (the featured project, the picks and the tool list in src/tools.js).

Run it after the other scripts: it has the last word on the parts it owns.
  python3 scripts/site.py
"""
import html
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = json.loads((ROOT / "content/site.json").read_text())        # edited in the admin (Prabandh)
PROJ = json.loads((ROOT / "content/projects.json").read_text())    # edited in the admin (Prabandh)
T = lambda s: html.escape(str(s), quote=False)                     # text
A = lambda s: html.escape(str(s), quote=True)                      # attribute

PAGES = {"home": "index.html", "skills": "skills/index.html", "work": "work/index.html", "projects": "projects/index.html",
         "books": "books/index.html", "blog": "blog/index.html", "contact": "contact/index.html"}

_S = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'
ICONS = {
    "github": _S + '<path d="M9 19c-4.3 1.4-4.3-2.5-6-3m12 5v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1.1-.3-3.5 1.3a12.3 12.3 0 0 0-6.2 0C6.5 2.8 5.4 3.1 5.4 3.1a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 9.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21"/></svg>',
    "linkedin": _S + '<rect x="3" y="3" width="18" height="18" rx="5"/><path d="M8 10.5V16M8 7.5v.01M12 16v-3.2a2.3 2.3 0 0 1 4.6 0V16M12 10.5V16"/></svg>',
    "x": '<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.9 1.15h3.68l-8.04 9.19L24 22.85h-7.4l-5.8-7.58-6.64 7.58H.47l8.6-9.83L0 1.15h7.6l5.24 6.93Zm-1.29 19.5h2.04L6.49 3.24H4.3Z"/></svg>',
    "blog": _S + '<path d="M12.67 19a2 2 0 0 0 1.42-.59l6.15-6.17a6 6 0 0 0-8.49-8.49L5.59 9.91A2 2 0 0 0 5 11.33V18a1 1 0 0 0 1 1Z"/><path d="M16 8 2 22M17.5 15H9"/></svg>',
    "email": '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="4"/><path d="m4 7 8 6 8-6"/></svg>',
    "youtube": _S + '<rect x="2.5" y="5" width="19" height="14" rx="5"/><path d="m10 9 5 3-5 3Z"/></svg>',
    "instagram": _S + '<rect x="3" y="3" width="18" height="18" rx="5.5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5v.01"/></svg>',
    "website": _S + '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>',
    "mastodon": _S + '<path d="M20 13.5c-.3 1.6-2.6 3.3-5.3 3.6-1.4.2-2.8.3-4.2.2-2.4-.1-4.3-.6-4.3-.6v.7c.3 2.3 2.3 2.4 4.1 2.5 1.9 0 3.6-.5 3.6-.5l.1 1.7s-1.3.7-3.7.9c-1.3.1-2.9 0-4.8-.5C1.6 20.2.9 16 .8 11.7V8.2C.8 3.8 3.7 2.5 3.7 2.5 5.1 1.8 7.7 1.5 10.4 1.5h.1c2.7 0 5.3.3 6.7 1 0 0 2.9 1.3 2.9 5.7 0 0 0 3.2-.1 5.3Z"/><path d="M16.5 7.7v5.4M7.5 13.1V8.5a2.1 2.1 0 0 1 4.2 0v2.6M11.7 11.1V8.5a2.1 2.1 0 0 1 4.2 0"/></svg>',
    "medium": _S + '<circle cx="7" cy="12" r="5"/><ellipse cx="16" cy="12" rx="2.5" ry="5"/><path d="M21 7.5v9"/></svg>',
    "dev": _S + '<rect x="2.5" y="5" width="19" height="14" rx="4"/><path d="M6.5 9v6h1a2 2 0 0 0 2-2v-2a2 2 0 0 0-2-2ZM14 9h-2v6h2M12 12h1.5M16 9l1 6 1-6"/></svg>',
    "telegram": _S + '<path d="M21 4 2.8 11.2c-.8.3-.8 1.4 0 1.7L7 14.4l2 6c.2.6 1 .8 1.4.3l2.6-2.9 4.4 3.3c.6.5 1.5.1 1.6-.6L21.9 5c.2-.7-.4-1.3-1-1Z"/><path d="m7 14.4 10-7.4-7.2 8.4"/></svg>',
    "rss": _S + '<path d="M5 11a8 8 0 0 1 8 8M5 5a14 14 0 0 1 14 14"/><circle cx="6" cy="18" r="1.2"/></svg>',
}
ICON_NAMES = sorted(ICONS)


def sub(s: str, pattern: str, repl: str, what: str, flags=re.S) -> str:
    out, n = re.subn(pattern, lambda m: repl, s, count=1, flags=flags)
    if not n:
        raise SystemExit(f"site.py: couldn't find {what}")
    return out


def social_ok(x: dict) -> dict:
    icon = x.get("icon", "website")
    if icon not in ICONS:
        raise SystemExit(f"site.py: social {x.get('name')!r} has icon {icon!r}; one of: {', '.join(ICON_NAMES)}")
    if not re.match(r"^(https://|mailto:)", x.get("url", "")):
        raise SystemExit(f"site.py: social {x.get('name')!r} needs an https:// or mailto: link")
    return x


def reach() -> str:
    email = SITE["identity"]["email"]
    rows = [f'  <a href="{A(x["url"])}" target="_blank" rel="noopener" aria-label="{A(x.get("label") or x["name"])}" data-tip="{A(x["name"])}">{ICONS[x["icon"]]}</a>'
            for x in map(social_ok, SITE["socials"]) if x.get("reach")]
    rows.append(f'  <a href="mailto:{A(email)}" aria-label="Email {A(email)}" data-tip="Email" data-email aria-haspopup="menu" aria-expanded="false">{ICONS["email"]}</a>')
    return '<aside class="reach glass" aria-label="Reach me">\n' + "\n".join(rows) + "\n</aside>"


def profiles() -> str:
    rows = [f'      <li><a href="{A(x["url"])}" target="_blank" rel="noopener" aria-label="{A(x["name"])}" data-tip="{A(x["name"])}"><i aria-hidden="true">{ICONS[x["icon"]]}</i></a></li>'
            for x in map(social_ok, SITE["socials"]) if x.get("contact")]
    return '<ul class="profiles">\n' + "\n".join(rows) + "\n    </ul>"


def head_meta(s: str, page: dict) -> str:
    s = sub(s, r"<title>.*?</title>", f"<title>{T(page['title'])}</title>", "the title")
    for attr, key in (('name="description"', "description"), ('property="og:title"', "title"), ('property="og:description"', "description")):
        s = re.sub(rf'(<meta {attr} content=")[^"]*', lambda m: m.group(1) + A(page[key]), s, count=1)
    return s


def page_head(s: str, page: dict) -> str:
    if "heading" in page:
        s = sub(s, r'<h1 class="big">.*?</h1>', f'<h1 class="big">{T(page["heading"])} <em>{T(page["em"])}</em></h1>', "the heading")
    if page.get("lede") is not None:
        s = re.sub(r'(<h1 class="big">.*?</h1>\s*)<p class="lede">.*?</p>', lambda m: m.group(1) + f'<p class="lede">{T(page["lede"])}</p>', s, count=1, flags=re.S)
    return s


def home(s: str) -> str:
    me, h = SITE["identity"], SITE["home"]
    s = sub(s, r'<p class="eyebrow">.*?</p>', f'<p class="eyebrow">{T(me["role"])}</p>', "the role")
    s = sub(s, r'<h1 class="name" id="name"[^>]*>.*?</h1>',
            f'<h1 class="name" id="name" aria-label="{A(me["first"] + " " + me["last"])}"><span class="w">{T(me["first"])}</span> <span class="w"><em>{T(me["last"])}</em></span></h1>', "the name")
    s = re.sub(r'(<ul class="skills-line" aria-label="Skills">\n    ).*?(\n  </ul>)', lambda m: m.group(1) + "".join(f"<li>{T(x)}</li>" for x in h["skills"]) + m.group(2), s, count=1, flags=re.S)
    sh = h["shloka"]
    # the verses take turns (src/app.js: a slow drift every `stay` seconds); without the script only the first shows.
    # A single {"sanskrit", "meaning", "source"} (the old form) is one verse.
    verses = [v for v in (sh.get("verses") or [sh]) if v.get("sanskrit", "").strip()]
    def verse(v, first):
        lines = "<br>".join(T(l) for l in v["sanskrit"].strip().splitlines())
        return (f'  <div class="verse{" on" if first else ""}"{"" if first else " aria-hidden=\"true\""}>\n'
                f'    <blockquote lang="sa">{lines}</blockquote>\n'
                f'    <figcaption>{T(v["meaning"])}<cite>{T(v["source"])}</cite></figcaption>\n  </div>\n')
    turns = f' data-swap="{A(str(sh.get("swap", 2.5)))}" data-stay="{A(str(sh.get("stay", 35)))}"' if len(verses) > 1 else ""
    fig = (f'<figure class="shloka"{turns}>\n' + "".join(verse(v, i == 0) for i, v in enumerate(verses)) + '</figure>\n'
           ) if sh.get("show", True) and verses else ""
    s = re.sub(r'<figure class="shloka"[^>]*>.*?</figure>\n|(?=<div class="horizon")', lambda m: fig, s, count=1, flags=re.S)
    return s


def contact(s: str) -> str:
    email = SITE["identity"]["email"]
    s = sub(s, r'<ul class="profiles">.*?</ul>', profiles(), "the profiles")
    s = re.sub(r'(<a class="go lg em" id="em" href="mailto:)[^"]*(" [^>]*>)[^<]*( <i>)', lambda m: m.group(1) + A(email) + m.group(2) + T(email) + m.group(3), s, count=1)
    s = re.sub(r'(aria-label="Email )[^"]*(" hidden>)', lambda m: m.group(1) + A(email) + m.group(2), s, count=1)
    s = re.sub(r'(view=cm&amp;fs=1&amp;to=)[^"]*', lambda m: m.group(1) + A(email), s, count=1)
    s = re.sub(r'(<a data-act="app" href="mailto:)[^"]*', lambda m: m.group(1) + A(email), s, count=1)
    return s


def projects(s: str) -> str:
    f = PROJ["featured"]
    if not f.get("show", True):
        return re.sub(r'\n  <a class="featured .*?\n  </a>\n', "\n", s, count=1, flags=re.S)
    s = re.sub(r'(<a class="featured [^"]*" href=")[^"]*', lambda m: m.group(1) + A(f["url"]), s, count=1)
    for cls, key in (("tooltag", "tag"), ("cat", "category"), ("meta", "meta")):
        s = re.sub(rf'(<a class="featured .*?<span class="{cls}">)[^<]*', lambda m: m.group(1) + T(f[key]), s, count=1, flags=re.S)
    s = re.sub(r'(<a class="featured .*?<h2>)[^<]*( <span class="deva">)[^<]*', lambda m: m.group(1) + T(f["title"]) + m.group(2) + T(f["sanskrit"]), s, count=1, flags=re.S)
    s = re.sub(r'(<a class="featured .*?<div class="body">.*?<p>)[^<]*', lambda m: m.group(1) + T(f["text"]), s, count=1, flags=re.S)
    pillars = "\n".join(f'        <li><b>{T(p["title"])}</b><span>{T(p["text"])}</span></li>' for p in f["pillars"])
    s = re.sub(r'(<ul class="pillars">\n).*?(\n      </ul>)', lambda m: m.group(1) + pillars + m.group(2), s, count=1, flags=re.S)
    s = re.sub(r'(<a class="featured .*?<span class="go">)[^<]*( <i>)', lambda m: m.group(1) + T(f["cta"]) + m.group(2), s, count=1, flags=re.S)
    return s


def tools_js() -> str:
    return ("// Generated by scripts/site.py from content/projects.json (edited in the admin). Don't edit by hand.\n"
            "export const TOOLS = " + json.dumps(PROJ["tools"], ensure_ascii=False, indent=1) + ";\n"
            "export const PICKS = " + json.dumps(PROJ["picks"], ensure_ascii=False) + ";\n")


def main():
    names = {t["name"] for t in PROJ["tools"]}
    missing = [p for p in PROJ["picks"] if p not in names]
    if missing:
        raise SystemExit(f"site.py: picks not in the tool list: {', '.join(missing)}")
    block = reach()
    for f in sorted(ROOT.glob("**/index.html")):
        rel = f.relative_to(ROOT).as_posix()
        if rel.startswith(("node_modules/", "blog-demo/", "resume/")):
            continue
        s = orig = f.read_text()
        s = re.sub(r'<aside class="reach glass" aria-label="Reach me">.*?</aside>', lambda m: block, s, count=1, flags=re.S)
        key = next((k for k, v in PAGES.items() if v == rel), None)
        if key:
            page = SITE["pages"][key]
            s = head_meta(s, page)
            if key != "home":
                s = page_head(s, page)
        if key == "home":
            s = home(s)
        elif key == "contact":
            s = contact(s)
        elif key == "projects":
            s = projects(s)
        if s != orig:
            f.write_text(s)
    (ROOT / "src/tools.js").write_text(tools_js())


if __name__ == "__main__":
    main()
