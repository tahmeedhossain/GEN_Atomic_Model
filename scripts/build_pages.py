#!/usr/bin/env python3
"""Assemble each version page from its sources.

    src/<version>/{template.html, style.css, data.js, engine.js}  ->  <version>/index.html

Usage (from the repository root):
    python3 scripts/build_pages.py          all versions
    python3 scripts/build_pages.py v2.0     one version

Each page is a single self-contained file. It loads d3 from cdnjs, three font families from
Google Fonts, and ../assets/versions.js for the version switcher.
"""
import pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
wanted = [a for a in sys.argv[1:] if a.startswith("v")]
versions = wanted or sorted(p.name for p in (ROOT / "src").iterdir() if p.is_dir())
for v in versions:
    src = ROOT / "src" / v
    t = (src / "template.html").read_text(encoding="utf-8")
    parts = {"CSS": (src / "style.css").read_text(encoding="utf-8"),
             "DATA": (src / "data.js").read_text(encoding="utf-8"),
             "ENGINE": (src / "engine.js").read_text(encoding="utf-8")}
    for name in ("DATA", "ENGINE"):
        if "</script" in parts[name].lower():
            sys.exit(f"{v}: {name.lower()} contains a closing script tag")
    html = t
    for name, body in parts.items():
        mark = "/*__%s__*/" % name
        if html.count(mark) != 1:
            sys.exit(f"{v}: template must contain {mark} exactly once")
        html = html.replace(mark, body)
    out = ROOT / v
    out.mkdir(exist_ok=True)
    (out / "index.html").write_text(html, encoding="utf-8")
    print("wrote", f"{v}/index.html", len(html.encode("utf-8")), "bytes")
