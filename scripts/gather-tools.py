#!/usr/bin/env python3
"""Collect every Vayu tool's name, meaning, tagline and logo from ~/personal into content/projects.json
(the tool list the admin edits; scripts/site.py writes src/tools.js from it). A tool already in the list keeps
what was edited there; new tools are added."""
import json, shutil, subprocess, tomllib
from pathlib import Path

HOME = Path.home()
SRC = HOME / "personal"
OUT = Path(__file__).resolve().parent.parent
SKIP = {"vaikhari"}  # retired 2026-11-23
EXTRA = {
    "ekatva": dict(sanskrit="एकत्व", meaning="oneness", kind="phone & laptop",
                   tagline="Your phone and your laptop as one device: pair by QR, control each other near or far, end-to-end encrypted.",
                   lang="TypeScript"),
    "sarathi": dict(kind="life system"),
    "kirti": dict(kind="posts & network"),
}

def first_commit(repo: Path) -> str:
    r = subprocess.run(["git", "-C", str(repo), "log", "--reverse", "--format=%cs"], capture_output=True, text=True)
    return (r.stdout.split() or [""])[0]

def lang(repo: Path) -> str:
    if (repo / "go.mod").exists(): return "Go"
    if (repo / "package.json").exists() or (repo / "pnpm-workspace.yaml").exists(): return "TypeScript"
    if (repo / "Cargo.toml").exists(): return "Rust"
    if list(repo.glob("*.py")) or (repo / "pyproject.toml").exists() or list(repo.glob("*/*.py")): return "Python"
    return "Shell"

tools = []
for d in sorted(SRC.iterdir()):
    if d.name in SKIP or not (d / "assets/logo.svg").exists():
        continue
    meta = {}
    if (d / "site.toml").exists():
        meta = tomllib.loads((d / "site.toml").read_text())
    meta = {**meta, **EXTRA.get(d.name, {})}
    if "tagline" not in meta:
        continue
    shutil.copy(d / "assets/logo.svg", OUT / "assets/logos" / f"{d.name}.svg")
    tools.append(dict(
        name=d.name, sanskrit=meta.get("sanskrit", ""), meaning=meta.get("meaning", ""),
        kind=meta.get("kind", ""), tagline=meta["tagline"], lang=meta.get("lang") or lang(d),
        since=first_commit(d), url=f"https://{d.name}.theyashsawarkar.dev/",
        repo=f"https://github.com/Theyashsawarkar/{d.name}",
    ))

proj_path = OUT / "content/projects.json"
proj = json.loads(proj_path.read_text())
have = {t["name"]: t for t in proj["tools"]}
proj["tools"] = [{**t, **have.get(t["name"], {})} for t in tools] + [t for n, t in have.items() if n not in {x["name"] for x in tools}]
proj_path.write_text(json.dumps(proj, ensure_ascii=False, indent=2) + "\n")
print(len(proj["tools"]), "tools; run scripts/site.py to write src/tools.js")
