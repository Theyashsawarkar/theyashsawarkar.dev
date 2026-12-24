"""Smooth images for the page generators: a tiny preview of the real picture (LQIP) to sit under it while it
loads, and right-sized AVIF/WebP copies of our own rasters. Made with ffmpeg; standard library otherwise.

    lqip(src)            -> "data:image/webp;base64,..." (a ~24 px wide copy of the real image), or "" without ffmpeg
    variants(path)       -> {"avif": "srcset", "webp": "srcset"} for assets/<...>.jpg|png, writing <stem>-<w>.<ext>

Previews are cached in assets/lqip.json (committed), so a build without ffmpeg (or offline) still has them and
the output never changes from one run to the next.
"""
import base64
import http.client
import json
import os
import shutil
import subprocess
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CACHE = ROOT / "assets/lqip.json"
WIDTHS = (400, 600, 900)


def _cache() -> dict[str, str]:
    try:
        return json.loads(CACHE.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}


def _read(src: str) -> bytes:
    if src.startswith(("http://", "https://")):
        req = urllib.request.Request(urllib.parse.quote(src.strip(), safe=":/?&=%#"), headers={"User-Agent": "portfolio-build"})
        with urllib.request.urlopen(req, timeout=20) as r:
            return r.read()
    return (ROOT / src.lstrip("/")).read_bytes()


def _key(src: str) -> str:
    if src.startswith(("http://", "https://")):
        return src
    p = ROOT / src.lstrip("/")
    return f"{src}@{p.stat().st_size}" if p.exists() else src


def lqip(src: str) -> str:
    """A tiny real preview of the image, as a data URI ("" when it can't be made and isn't cached)."""
    cache, key = _cache(), _key(src)
    if key in cache:
        return cache[key]
    if not shutil.which("ffmpeg"):
        return ""
    try:
        data = _read(src)
        out = subprocess.run(["ffmpeg", "-v", "error", "-i", "pipe:0", "-vf", "scale=24:-2", "-frames:v", "1",
                              "-c:v", "libwebp", "-quality", "45", "-f", "webp", "pipe:1"],
                             input=data, capture_output=True, check=True, timeout=60).stdout
    except (OSError, subprocess.SubprocessError, ValueError, http.client.HTTPException):
        return ""
    uri = "data:image/webp;base64," + base64.b64encode(out).decode()
    cache = {k: v for k, v in cache.items() if not k.startswith(src.split("@")[0] + "@")}  # drop stale versions
    cache[key] = uri
    tmp = CACHE.with_suffix(".tmp")
    tmp.write_text(json.dumps(dict(sorted(cache.items())), indent=0) + "\n", encoding="utf-8")
    os.replace(tmp, CACHE)
    return uri


def variants(path: str, widths: tuple[int, ...] = WIDTHS) -> dict[str, str]:
    """AVIF and WebP copies of one of our rasters at each width; returns srcset strings (empty if none exist)."""
    src = ROOT / path.lstrip("/")
    sets = {"avif": [], "webp": []}
    for w in widths:
        for ext, codec in (("avif", ["-c:v", "libaom-av1", "-still-picture", "1", "-crf", "30", "-cpu-used", "4"]),
                           ("webp", ["-c:v", "libwebp", "-quality", "82"])):
            out = src.with_name(f"{src.stem}-{w}.{ext}")
            if (not out.exists() or out.stat().st_mtime < src.stat().st_mtime) and shutil.which("ffmpeg"):
                subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(src), "-vf", f"scale={w}:-2", "-frames:v", "1",
                                *codec, str(out)], check=True, timeout=120)
            if out.exists():
                sets[ext].append(f"/{out.relative_to(ROOT).as_posix()} {w}w")
    return {k: ", ".join(v) for k, v in sets.items()}
