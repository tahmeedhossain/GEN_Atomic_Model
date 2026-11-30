#!/usr/bin/env python3
"""Build the landing page (index.html), versions.json and latest/index.html.

Usage (from the repository root, after `node scripts/export_data.js`):
    python3 scripts/build_site.py

Every number on the landing page is read from data/statistics.json and the version data files,
so the page cannot drift from the data. The script stops if a sentence of the page no longer
agrees with the data, or if assets/versions.js lists other versions than this script.
"""
import html, json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
STAT = json.loads((ROOT / "data/statistics.json").read_text(encoding="utf-8"))
REPO = "https://github.com/tahmeedhossain/GEN_Atomic_Model"
SITE = STAT["site"]

VERSIONS = [
    {"id": "v2.0", "name": "To the electron with spin", "path": "v2.0/", "latest": True, "range": "1662 to 1927",
     "data": "data/v2.0_atomic_model_graph.json", "released": "2026-11-30"},
    {"id": "v1.0", "name": "Boyle to Bohr and Sommerfeld", "path": "v1.0/", "range": "1662 to 1925",
     "data": "data/v1.0_atomic_model_graph.json", "released": "2026-11-29"},
]
LATEST = VERSIONS[0]
G = {v["id"]: json.loads((ROOT / v["data"]).read_text(encoding="utf-8")) for v in VERSIONS}
for v in VERSIONS:
    s = STAT["versions"][v["id"]]
    v.update(sections=s["sections"], paragraphs=s["paragraphs"], nodes=s["nodes"]["total"], edges=s["edges"]["total"],
             open_at_end=len(s["open_at_end"]))

# ---------------------------------------------------------------- consistency with the switcher
js = (ROOT / "assets/versions.js").read_text(encoding="utf-8")
listed = re.findall(r'\{ id: "(v[\d.]+)", name: "([^"]+)", path: "([^"]+)"', js)
if listed != [(v["id"], v["name"], v["path"]) for v in VERSIONS]:
    sys.exit("assets/versions.js and scripts/build_site.py list different versions: %r" % (listed,))
for v in VERSIONS:
    size = f'{v["sections"]} sections, {v["nodes"]} nodes, {v["edges"]} edges'
    if size not in js:
        sys.exit(f'assets/versions.js: the size line of {v["id"]} should read "{size}"')

(ROOT / "versions.json").write_text(json.dumps({"latest": LATEST["id"], "site": SITE, "versions": VERSIONS}, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
(ROOT / "latest").mkdir(exist_ok=True)
(ROOT / "latest/index.html").write_text(f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Latest version: {LATEST["id"]}</title>
<meta http-equiv="refresh" content="0; url=../{LATEST["path"]}">
<link rel="canonical" href="../{LATEST["path"]}">
<script>location.replace("../{LATEST["path"]}" + location.search + location.hash);</script>
</head>
<body style="font-family:system-ui,sans-serif;padding:24px">
<p>The latest version is <a href="../{LATEST["path"]}">{LATEST["id"]}, the atomic model to the electron with spin</a>. If it does not open by itself, follow the link.</p>
</body>
</html>
""", encoding="utf-8")

# ---------------------------------------------------------------- numbers used in the text
s1, s2 = STAT["versions"]["v1.0"], STAT["versions"]["v2.0"]
D = STAT["diff_v1.0_to_v2.0"]
g2 = G["v2.0"]
node2 = {n["id"]: n for n in g2["nodes"]}
WORD = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"]
word = lambda n: WORD[n] if 0 <= n < len(WORD) else str(n)
added = {L: sum(1 for n in D["nodes_added"] if n["layer"] == L) for L in "OMS"}
new_secs = [s for s in D["sections_added"] if not any(r["index"] == s["index"] for r in D["sections_removed"])]
first_new = min(s["index"] for s in new_secs)
first_new_par = next(s["first_paragraph"] for s in g2["sections"] if s["index"] == first_new)
closed = [o["label"] for o in D["observables_closed"]]
wait = {w["id"]: w for w in s2["years_to_first_full_account"]}

# statements the text makes; stop if the data no longer support them
assert D["nodes_removed"] == [] and D["edges_removed"] == [] and D["edges_changed"] == [], "v2.0 must extend v1.0 without removing or rewiring"
assert D["nodes_changed"] == ["o_anom"], D["nodes_changed"]
assert [o["id"] for o in s2["open_at_end"]] == ["o_helium"]
assert sorted(o["id"] for o in D["observables_closed"]) == ["o_anom", "o_periodic", "o_sg"]
assert wait["o_periodic"]["first_full_account"] == 1925 and wait["o_anom"]["first_full_account"] == 1926 and wait["o_sg"]["first_full_account"] == 1927
assert wait["o_anom"]["years"] == 29 and wait["o_anom"]["observed"] == 1897
assert set(s2["operations"]) - set(s1["operations"]) == {"COMPOSE"} and len(s2["operations"]) == 9
assert all(c["holds"] for v in (s1, s2) for c in v["checks"].values())
between = [n for n in g2["nodes"] if node2["o_g"]["paragraph"] < n["paragraph"] < node2["o_pt"]["paragraph"]]
quiet = {L: sum(1 for n in between if n["layer"] == L) for L in "OMS"}
assert quiet["O"] == 0, "an observable now appears between Landé's formula and the hydrogen beam"
old_secs_changed = sorted({p["section"] for p in g2["paragraphs"] if p["section"] < first_new - 1
                           and g2["sections"][p["section"] - 1]["paragraphs"][p["index"] - g2["sections"][p["section"] - 1]["first_paragraph"]]
                           not in {t for s in G["v1.0"]["sections"] for t in s["paragraphs"]}})
assert old_secs_changed == [4, 5, 11], old_secs_changed
assert [(n["id"], n["year"]) for n in D["nodes_added"] if n["layer"] == "O" and n["section"] < first_new - 1] == \
    [("o_doublet", 1890), ("o_runge", 1899), ("o_pb", 1912), ("o_gyro", 1915)]

# ---------------------------------------------------------------- strip figure: where each node enters the text
def strip_svg(g):
    P = len(g["paragraphs"]); W, L, R, laneH, top = 1040, 122, 14, 74, 40
    lanes = [("O", "Observables", "--obs"), ("M", "Models", "--model"), ("S", "State spaces", "--state")]
    kind = {"O": "Observable", "M": "Model", "S": "State space"}
    step = (W - L - R) / P
    x = lambda p: L + (p + 0.5) * step
    sec = {s["index"]: s for s in g["sections"]}
    o = []
    xs = x(first_new_par) - step / 2
    o.append(f'<rect class="newband" x="{xs:.1f}" y="{top - 10}" width="{W - R - xs:.1f}" height="{laneH * 3 + 12}"/>')
    o.append(f'<text class="part" x="{L}" y="18">Sections 1 to {first_new - 1}: from the gas laws to the limits of the orbit model</text>')
    o.append(f'<text class="part" x="{xs + 8:.1f}" y="18">Sections {first_new} to {len(g["sections"])}: new in v2.0</text>')
    for i, (t, name, var) in enumerate(lanes):
        y0 = top + laneH * (i + 1) - 12
        o.append(f'<line class="base" x1="{L}" x2="{W - R}" y1="{y0 + 6}" y2="{y0 + 6}"/>')
        o.append(f'<text class="lane" x="0" y="{y0}" style="fill:var({var})">{name}</text>')
    axis = top + laneH * 3 + 4
    for s in g["sections"]:
        sx = x(s["first_paragraph"]) - step / 2
        ex = x(s["first_paragraph"] + len(s["paragraphs"])) - step / 2
        o.append(f'<line class="tick" x1="{sx:.1f}" x2="{sx:.1f}" y1="{axis}" y2="{axis + 7}"/>')
        o.append(f'<text class="secno" x="{(sx + ex) / 2:.1f}" y="{axis + 20}">{s["index"]}</text>')
    o.append(f'<line class="tick" x1="{W - R}" x2="{W - R}" y1="{axis}" y2="{axis + 7}"/>')
    o.append(f'<line class="cut" x1="{xs:.1f}" x2="{xs:.1f}" y1="{top - 16}" y2="{axis + 8}"/>')
    stack = {}
    for n in sorted(g["nodes"], key=lambda n: (n["paragraph"], n["year"])):
        li = "OMS".index(n["layer"]); var = lanes[li][2]
        k = stack[(n["layer"], n["paragraph"])] = stack.get((n["layer"], n["paragraph"]), 0) + 1
        cx, cy = x(n["paragraph"]), top + laneH * (li + 1) - 12 - (k - 1) * 10
        s = sec[n["section"]]
        tip = f'{n["label"]}. {kind[n["layer"]]}, {n["year"]}{", contains h" if n["quantum"] else ""}. Enters in section {s["index"]}, {s["title"]} ({s["years"]}).'
        ring = f'<circle cx="{cx:.1f}" cy="{cy}" r="5.6" fill="none" stroke="var(--qnode)" stroke-width="1.5"/>' if n["quantum"] else ""
        o.append(f'<g class="dot"><title>{html.escape(tip)}</title>{ring}<circle class="d" cx="{cx:.1f}" cy="{cy}" r="3.6" fill="var({var})"/></g>')
    return f'<svg id="strip" viewBox="0 0 {W} {axis + 30}" role="img" aria-labelledby="stripcap">' + "".join(o) + "</svg>"

# ---------------------------------------------------------------- page
facts = lambda v, s: (f'<li><b>{s["sections"]}</b> sections, <b>{s["paragraphs"]}</b> paragraphs</li>'
                      f'<li><b>{s["nodes"]["total"]}</b> nodes: {s["nodes"]["observables"]} observables, {s["nodes"]["models"]} models, {s["nodes"]["state_spaces"]} state spaces</li>'
                      f'<li><b>{s["edges"]["total"]}</b> edges</li>'
                      f'<li><b>{len(s["open_at_end"])}</b> {"observable" if len(s["open_at_end"]) == 1 else "observables"} open at the end</li>')
chk = lambda c: f'{c["count"]} of {c["of"]}' if "of" in c else str(c["count"])
c2 = s2["checks"]
T = {
    "REPO": REPO,
    "LATEST": LATEST["id"],
    "STRIP": strip_svg(g2),
    "N2": s2["nodes"]["total"], "O2": s2["nodes"]["observables"], "M2": s2["nodes"]["models"], "S2": s2["nodes"]["state_spaces"],
    "E2": s2["edges"]["total"], "SEC2": s2["sections"], "PAR2": s2["paragraphs"], "Q2": s2["nodes"]["containing_h"],
    "N1": s1["nodes"]["total"], "E1": s1["edges"]["total"], "PAR1": s1["paragraphs"],
    "FIRSTNEW": first_new,
    "QUIETM": word(quiet["M"]), "QUIETS": word(quiet["S"]),
    "FACTS2": facts("v2.0", s2), "FACTS1": facts("v1.0", s1),
    "CHK_M": chk(c2["every_edge_has_one_end_in_the_model_layer"]),
    "CHK_S": chk(c2["every_state_space_has_one_incoming_edge_and_it_is_a_defining_edge"]),
    "CHK_OS": chk(c2["edges_joining_an_observable_and_a_state_space"]),
    "CHK_MOT": chk(c2["every_model_is_motivated_by_an_observable"]),
    "ACC_OK": s2["accounts"]["full"], "ACC_PART": s2["accounts"]["partial"], "ACC_FAIL": s2["accounts"]["failed"], "ACC_PRED": s2["accounts"]["stated_before_observed"],
    "ADDN": len(D["nodes_added"]), "ADDO": word(added["O"]), "ADDM": word(added["M"]), "ADDS": word(added["S"]), "ADDE": len(D["edges_added"]),
    "NEWSECS": word(len(new_secs)), "LASTSEC": s2["sections"],
    "PAR_SAME": D["paragraphs_unchanged"], "PAR_CHANGED": word(D["paragraphs_of_the_earlier_version_changed_or_dropped"]),
    "REF2": s2["references"]["total"], "REFOK2": s2["references"]["checked"], "REFMEM2": s2["references"]["from_memory"],
    "REF1": s1["references"]["total"], "REFOK1": s1["references"]["checked"],
    "OPEN1": word(len(s1["open_at_end"])),
    "WAIT_ANOM": wait["o_anom"]["years"], "WAIT_PER": wait["o_periodic"]["years"],
    "DISC2": s2["state_spaces"]["discrete"], "CONT2": s2["state_spaces"]["continuous"],
}

PAGE = r"""<!DOCTYPE html>
<html lang="en" data-gen-version="">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>The atomic model as a growing graph, from Boyle's law to the electron with spin</title>
<meta name="description" content="A historical note on the model of the atom, 1662 to 1927, paired with a graph of observables, models and state spaces that grows as you read. Two versions, data and sources.">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,600;1,6..72,400&family=Instrument+Sans:wght@400;500;600&family=STIX+Two+Text&display=swap" rel="stylesheet">
<style>
:root{
  --bg:#ECEFF2; --panel:#FFFFFF; --ink:#1B232E; --muted:#5A6573; --line:#CBD2DA;
  --obs:#A86C12; --model:#6D45B8; --state:#0A8A7A; --fail:#8D96A3; --qnode:#E0531A; --accent:#1F6CD0;
  --serif:"Newsreader", Georgia, "Times New Roman", serif;
  --sans:"Instrument Sans", system-ui, -apple-system, "Segoe UI", sans-serif;
  --math:"STIX Two Text", "Cambria Math", "Times New Roman", serif;
  color-scheme:light;
}
@media (prefers-color-scheme: dark){
  :root:not([data-theme="light"]){
    --bg:#121A23; --panel:#1C2632; --ink:#E4E9EE; --muted:#93A0AE; --line:#2D3947;
    --obs:#CA8E36; --model:#A088E6; --state:#28B19D; --fail:#7A8594; --qnode:#FF8A5B; --accent:#5EA3F5;
    color-scheme:dark;
  }
}
:root[data-theme="dark"]{
  --bg:#121A23; --panel:#1C2632; --ink:#E4E9EE; --muted:#93A0AE; --line:#2D3947;
  --obs:#CA8E36; --model:#A088E6; --state:#28B19D; --fail:#7A8594; --qnode:#FF8A5B; --accent:#5EA3F5;
  color-scheme:dark;
}
*,*::before,*::after{box-sizing:border-box}
html{scroll-padding-top:72px}
body{margin:0; background:var(--bg); color:var(--ink); font-family:var(--serif); font-size:18px; line-height:1.62}
a{color:var(--accent); text-underline-offset:3px; text-decoration-thickness:1px}
a:hover{text-decoration-thickness:2px}
a:focus-visible, button:focus-visible{outline:2px solid var(--accent); outline-offset:2px; border-radius:3px}
.wrap{max-width:1120px; margin:0 auto; padding:0 24px}
.measure{max-width:68ch}

.top{position:sticky; top:0; z-index:20; background:color-mix(in srgb,var(--bg) 92%,transparent); backdrop-filter:blur(6px); border-bottom:1px solid var(--line)}
.top .wrap{display:flex; align-items:center; gap:10px 20px; min-height:56px; flex-wrap:wrap; padding-top:6px; padding-bottom:6px}
.mark{font-family:var(--sans); font-weight:600; font-size:.92rem; color:var(--ink); text-decoration:none; margin-right:auto; line-height:1.2}
.mark small{display:block; font-weight:400; color:var(--muted); font-size:.78rem}
.nav{display:flex; gap:4px 16px; align-items:center; flex-wrap:wrap; font-family:var(--sans); font-size:.86rem}
.nav a{color:var(--ink); text-decoration:none}
.nav a:hover{text-decoration:underline}
.theme{font-family:var(--sans); font-size:.8rem; border:1px solid var(--line); background:var(--panel); color:var(--ink); padding:5px 9px; border-radius:7px; cursor:pointer}

.hero{padding:60px 0 22px}
h1{font-weight:600; font-size:2.9rem; line-height:1.07; letter-spacing:-.012em; margin:0 0 20px; max-width:20ch; font-variation-settings:"opsz" 72; text-wrap:balance}
.lede{font-size:1.2rem; line-height:1.55; margin:0 0 26px; max-width:62ch}
.actions{display:flex; gap:12px; flex-wrap:wrap; align-items:center; font-family:var(--sans)}
.btn{display:inline-block; font-family:var(--sans); font-size:.95rem; font-weight:600; text-decoration:none; padding:10px 16px; border-radius:9px; border:1px solid var(--ink); color:var(--bg); background:var(--ink)}
.btn:hover{background:color-mix(in srgb,var(--ink) 86%,var(--accent))}
.btn.quiet{background:transparent; color:var(--ink); border-color:var(--line)}
.btn.quiet:hover{border-color:var(--ink); background:transparent}

.strip{margin:40px 0 12px}
.strip-frame{background:var(--panel); border:1px solid var(--line); border-radius:14px; padding:18px 18px 8px; overflow-x:auto}
.strip svg{display:block; width:100%; min-width:760px; height:auto}
.strip .lane{font-family:var(--sans); font-size:13px; font-weight:600}
.strip .part{font-family:var(--sans); font-size:12.5px; fill:var(--muted)}
.strip .secno{font-family:var(--sans); font-size:10.5px; fill:var(--muted); text-anchor:middle}
.strip .tick, .strip .base{stroke:var(--line)}
.strip .cut{stroke:var(--ink); stroke-width:1.4; stroke-dasharray:5 4}
.strip .newband{fill:color-mix(in srgb,var(--accent) 6%,transparent)}
.strip g.dot:hover circle.d{r:6}
.caption{font-family:var(--sans); font-size:.86rem; color:var(--muted); margin:12px 2px 0; max-width:100ch; line-height:1.5}

main section{padding:34px 0 10px}
h2{font-size:1.85rem; line-height:1.15; font-weight:600; margin:0 0 14px; letter-spacing:-.005em; text-wrap:balance}
h3{font-size:1.3rem; line-height:1.2; font-weight:600; margin:0}
h4{font-family:var(--sans); font-size:.86rem; font-weight:600; margin:14px 0 2px}
p{margin:0 0 14px}
.muted{color:var(--muted)}
code{font-family:var(--sans); font-size:.9em; background:color-mix(in srgb,var(--ink) 7%,transparent); padding:1px 5px; border-radius:5px}

.gloss{display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:18px 40px; margin-top:8px}
.gl{display:grid; grid-template-columns:50px 1fr; gap:12px; align-items:start}
.gl svg{width:50px; height:30px; margin-top:3px}
.gl b{font-family:var(--sans); font-size:.95rem; display:block; margin-bottom:2px}
.gl p{margin:0; font-size:1rem; line-height:1.5}

.rule{display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1fr); gap:10px 44px; align-items:start}
.checks{list-style:none; margin:4px 0 14px; padding:0; font-family:var(--sans); font-size:.93rem}
.checks li{display:grid; grid-template-columns:22px 1fr; gap:8px; padding:7px 0; border-top:1px solid var(--line); line-height:1.4}
.checks li:last-child{border-bottom:1px solid var(--line)}
.checks svg{width:18px; height:18px; margin-top:1px}
.checks b{font-weight:600; font-variant-numeric:tabular-nums}
.tests{margin:0 0 14px; padding-left:22px; font-size:1.02rem}
.tests li{margin:0 0 8px}

.versions{position:relative; margin-top:12px}
.ver{display:grid; grid-template-columns:96px minmax(0,1fr); gap:0 24px; position:relative; padding-bottom:30px}
.ver::before{content:""; position:absolute; left:47px; top:46px; bottom:0; width:2px; background:var(--line)}
.ver:last-child::before{display:none}
.vmark{width:96px; height:46px; display:grid; place-items:center; font-family:var(--sans); font-weight:600; font-size:1.02rem; border:2px solid var(--line); border-radius:12px; background:var(--panel); position:relative; z-index:1}
.ver.latest .vmark{border-color:var(--ink)}
.vbody{padding-top:8px; max-width:72ch}
.vhead{display:flex; flex-wrap:wrap; gap:6px 12px; align-items:baseline}
.pill{font-family:var(--sans); font-size:.74rem; font-weight:600; padding:2px 9px; border-radius:999px; background:color-mix(in srgb,var(--state) 16%,transparent)}
.facts{display:flex; flex-wrap:wrap; gap:6px 22px; margin:10px 0 4px; padding:0; list-style:none; font-family:var(--sans); font-size:.86rem; color:var(--muted)}
.facts b{color:var(--ink); font-weight:600}
.vbody p{font-size:1.02rem}
.vbody ul{margin:4px 0 12px; padding-left:20px; font-size:1.02rem}
.vbody ul li{margin:0 0 6px}
.vact{display:flex; gap:12px 18px; flex-wrap:wrap; align-items:center; font-family:var(--sans); font-size:.92rem; margin-top:6px}
.vact .btn{font-size:.88rem; padding:7px 13px}

.how{display:grid; grid-template-columns:minmax(0,1fr) 320px; gap:28px; align-items:start}
.how ul{margin:0; padding-left:20px}
.how li{margin:0 0 10px}
.mock{background:var(--panel); border:1px solid var(--line); border-radius:12px; padding:12px; font-family:var(--sans); font-size:.8rem}
.mock .mbtn{display:inline-flex; gap:6px; align-items:center; border:1px solid var(--line); border-radius:7px; padding:4px 8px}
.mock .mlist{margin-top:8px; border:1px solid var(--line); border-radius:9px; padding:4px}
.mock .mi{padding:6px 8px; border-radius:6px; display:flex; gap:8px}
.mock .mi.cur{background:color-mix(in srgb,var(--accent) 10%,transparent)}
.mock .mi b{min-width:32px}
.mock .mi span{color:var(--muted)}

.aims{display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:26px; margin-top:6px}
.aims h3{font-size:1.12rem; margin-bottom:6px}
.aims p{font-size:1rem; line-height:1.55}
.status{margin:0; padding-left:22px}
.status li{margin:0 0 10px}
.files{width:100%; border-collapse:collapse; font-family:var(--sans); font-size:.9rem; margin-top:4px}
.files td{padding:9px 10px 9px 0; border-top:1px solid var(--line); vertical-align:top}
.files td:first-child{white-space:nowrap; padding-right:22px; font-weight:600}
footer{margin-top:40px; border-top:1px solid var(--line); padding:22px 0 40px; font-family:var(--sans); font-size:.84rem; color:var(--muted)}
footer p{margin:0 0 6px}

@media (max-width: 860px){
  .top{position:static}
  html{scroll-padding-top:12px}
  body{font-size:17px}
  .hero{padding-top:38px}
  h1{font-size:2.15rem}
  .lede{font-size:1.08rem}
  .gloss, .aims, .rule{grid-template-columns:1fr}
  .how{grid-template-columns:1fr}
  .ver{grid-template-columns:64px minmax(0,1fr); gap:0 14px}
  .vmark{width:64px; height:40px; font-size:.92rem}
  .ver::before{left:31px; top:40px}
  .wrap{padding:0 16px}
  .files td:first-child{white-space:normal}
}
</style>
</head>
<body>
<header class="top">
  <div class="wrap">
    <a class="mark" href="./">Great Epistemic Network<small>The atomic model as a growing graph</small></a>
    <nav class="nav" aria-label="Site">
      <a href="latest/">Latest version</a>
      <a href="compare.html">Compare</a>
      <a href="#checks">What is checked</a>
      <a href="#files">Data</a>
      <a href="@@REPO@@">GitHub</a>
      <span id="gen-version"></span>
      <button class="theme" id="theme" type="button" aria-label="Switch between light and dark">Theme</button>
    </nav>
  </div>
</header>

<main>
  <div class="wrap">
    <section class="hero" aria-labelledby="t">
      <h1 id="t">The model of the atom as a graph that grows while you read</h1>
      <p class="lede">A historical note runs from Boyle's law of 1662 to the quantum mechanics of an electron with spin in 1927. Beside it a graph in three columns grows with the text: what was measured (observables), what was assumed (models), and the set of states that each model allows (state spaces). A node appears at the paragraph that introduces it, and an edge at the paragraph that states it.</p>
      <div class="actions">
        <a class="btn" href="latest/">Read the latest version, @@LATEST@@</a>
        <a class="btn quiet" href="#versions">See how the versions differ</a>
      </div>
    </section>

    <figure class="strip">
      <div class="strip-frame">@@STRIP@@</div>
      <figcaption class="caption" id="stripcap">Where each node enters the text of v2.0. Every dot is one of the @@N2@@ nodes, placed at the paragraph that introduces it; the rows separate observables, models and state spaces, and a ringed dot contains Planck's constant (@@Q2@@ of them). Numbers under the axis are the @@SEC2@@ sections. Right of the broken line are the sections added in v2.0: between Landé's formula and the hydrogen beam of 1927 the text adds @@QUIETM@@ models and @@QUIETS@@ state spaces and no observable. Hover over a dot for its name.</figcaption>
    </figure>

    <section aria-labelledby="h-what">
      <h2 id="h-what">What the graph contains</h2>
      <p class="measure">Three kinds of node and four kinds of edge, the same in both versions. Every edge has exactly one end in the model column.</p>
      <div class="gloss">
        <div class="gl"><svg viewBox="0 0 50 30" aria-hidden="true"><rect x="3" y="6" width="44" height="18" rx="9" fill="color-mix(in srgb,var(--obs) 16%,var(--panel))" stroke="var(--obs)" stroke-width="2"/></svg>
          <div><b>Observables</b><p>A measured regularity: Boyle's law, the Balmer formula, the two beams of Stern and Gerlach. An observable with no full account yet is drawn with a broken outline.</p></div></div>
        <div class="gl"><svg viewBox="0 0 50 30" aria-hidden="true"><path d="M4 15 H38" stroke="var(--obs)" stroke-width="2" stroke-dasharray="5 4" fill="none"/><path d="M38 10 L47 15 L38 20 Z" fill="var(--obs)"/></svg>
          <div><b>Motivates</b><p>From an observable to a model: the observation the model was proposed to answer.</p></div></div>
        <div class="gl"><svg viewBox="0 0 50 30" aria-hidden="true"><rect x="5" y="5" width="40" height="20" rx="4" fill="color-mix(in srgb,var(--model) 16%,var(--panel))" stroke="var(--model)" stroke-width="2"/></svg>
          <div><b>Models</b><p>A dated set of assumptions: Dalton's atoms with fixed weights, Bohr's stationary states, Pauli's exclusion principle.</p></div></div>
        <div class="gl"><svg viewBox="0 0 50 30" aria-hidden="true"><path d="M4 15 H26" stroke="var(--model)" stroke-width="1.6" fill="none"/><circle cx="35" cy="15" r="8" fill="var(--panel)" stroke="var(--model)" stroke-width="1.6"/><path d="M31 15 L34 18 L39.5 12" fill="none" stroke="var(--model)" stroke-width="1.8"/></svg>
          <div><b>Accounts for</b><p>From a model to an observable, with a mark: in full, in part, or failed. A double ring means the model made the statement before the observation.</p></div></div>
        <div class="gl"><svg viewBox="0 0 50 30" aria-hidden="true"><path d="M3 15 L11 5 H39 L47 15 L39 25 H11 Z" fill="color-mix(in srgb,var(--state) 16%,var(--panel))" stroke="var(--state)" stroke-width="2"/></svg>
          <div><b>State spaces</b><p>The set of states a model allows: positions and velocities of particles, the orbits (n, k, m), state vectors with a spin factor. Each is marked as discrete or continuous.</p></div></div>
        <div class="gl"><svg viewBox="0 0 50 30" aria-hidden="true"><path d="M4 15 H38" stroke="var(--model)" stroke-width="3.2" fill="none"/><path d="M37 9 L48 15 L37 21 Z" fill="var(--model)"/></svg>
          <div><b>Defines</b><p>From a model to its state space, with the operation that produces it: NEW, EXTEND, RESTRICT, MERGE, REPLACE, REFINE, SPLIT, RELABEL or COMPOSE.</p></div></div>
        <div class="gl"><svg viewBox="0 0 50 30" aria-hidden="true"><circle cx="25" cy="15" r="11.5" fill="none" stroke="var(--qnode)" stroke-width="2"/><rect x="16" y="9.5" width="18" height="11" rx="3" fill="color-mix(in srgb,var(--model) 16%,var(--panel))" stroke="var(--model)" stroke-width="1.6"/></svg>
          <div><b>Planck's constant</b><p>A vermilion outer ring marks a model or state space that contains h. @@Q2@@ nodes of v2.0 carry it, the first in 1900.</p></div></div>
        <div class="gl"><svg viewBox="0 0 50 30" aria-hidden="true"><path d="M46 15 H13" stroke="var(--state)" stroke-width="1.8" stroke-dasharray="3 3.5" fill="none"/><path d="M13 10 L4 15 L13 20 Z" fill="var(--state)"/></svg>
          <div><b>Builds on</b><p>From a state space to a later model that takes it as its starting point. The line of descent of state spaces always passes through a model.</p></div></div>
      </div>
    </section>

    <section aria-labelledby="h-rule">
      <h2 id="h-rule">The rule the graph tests</h2>
      <div class="rule">
        <div>
          <p>The graph encodes one statement about method: a state space does not change because of an observation. It changes when a model changes. An observation motivates a model or is accounted for by one, and only a model defines a state space.</p>
          <p>Written as a graph, the statement can be checked. Each page recomputes the four lines on the right when it loads; the values shown are those of v2.0, and v1.0 passes the same checks.</p>
          <p>Of the @@S2@@ state spaces of v2.0, @@DISC2@@ are discrete and @@CONT2@@ continuous. Of its accounts, @@ACC_OK@@ are full, @@ACC_PART@@ partial and @@ACC_FAIL@@ failed, and @@ACC_PRED@@ were stated before the observation.</p>
        </div>
        <ul class="checks" aria-label="Structural checks, values of v2.0">
          <li><svg viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="8" fill="var(--ink)"/><path d="M5 9.2 L8 12 L13 6.2" fill="none" stroke="var(--bg)" stroke-width="2"/></svg><span>Every edge has exactly one end in the model column: <b>@@CHK_M@@</b></span></li>
          <li><svg viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="8" fill="var(--ink)"/><path d="M5 9.2 L8 12 L13 6.2" fill="none" stroke="var(--bg)" stroke-width="2"/></svg><span>Every state space has one incoming edge, and it is a defining edge from a model: <b>@@CHK_S@@</b></span></li>
          <li><svg viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="8" fill="var(--ink)"/><path d="M5 9.2 L8 12 L13 6.2" fill="none" stroke="var(--bg)" stroke-width="2"/></svg><span>Edges that join an observable and a state space: <b>@@CHK_OS@@</b></span></li>
          <li><svg viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="8" fill="var(--ink)"/><path d="M5 9.2 L8 12 L13 6.2" fill="none" stroke="var(--bg)" stroke-width="2"/></svg><span>Every model is motivated by at least one observable: <b>@@CHK_MOT@@</b></span></li>
        </ul>
      </div>
      <p class="measure">The checks hold partly by convention: an account is drawn from the model that gives it, and a state space from the model that defines it. What the history adds is that the convention never had to be broken, and that where it offers a direct test, the observation did not fix the state space:</p>
      <ol class="tests measure">
        <li>Boyle's law was reproduced by two models with different state spaces, Newton's particles at rest and Bernoulli's particles in motion.</li>
        <li>Planck had the correct radiation formula in October 1900 and discrete energies only in December, with the derivation.</li>
        <li>The two beams of Gerlach and Stern were read in 1922 as two orbital orientations and from 1927 as two spin states.</li>
        <li>Landé's formula for the anomalous Zeeman effect, accurate to about one per cent, was evaluated between 1923 and 1926 on four state spaces in turn (v2.0).</li>
        <li>The hydrogen doublet of 0.365 cm<sup>−1</sup> has two full accounts, of 1916 and of 1926, on state spaces with different labels (v2.0).</li>
      </ol>
      <p class="measure">An observation can remove a state space, by refuting the model that defines it. In this history it never supplied one.</p>
    </section>

    <section id="versions" aria-labelledby="h-ver">
      <h2 id="h-ver">Versions and what changed</h2>
      <p class="measure">Two versions are published, newest first. Each keeps its own address and stays available, so you can open either, link to it, or set the two side by side.</p>
      <div class="versions">

        <article class="ver latest" id="v2.0">
          <div class="vmark">v2.0</div>
          <div class="vbody">
            <div class="vhead"><h3>To the electron with spin, 1662 to 1927</h3><span class="pill">latest</span></div>
            <ul class="facts">@@FACTS2@@</ul>
            <h4>What changed</h4>
            <p>Sections @@FIRSTNEW@@ to @@LASTSEC@@ are new and carry the graph from 1923 to 1927:</p>
            <ul>
              <li>Landé's g-formula, entered as an observable, and the magnetic core model built around it.</li>
              <li>Pauli's two-valued electron with four quantum numbers, and the exclusion principle.</li>
              <li>The spinning electron of Uhlenbeck and Goudsmit, with Thomas's factor.</li>
              <li>Quantum mechanics, and its composition with the spin by Heisenberg and Jordan and by Pauli.</li>
            </ul>
            <p>@@ADDN@@ nodes are added (@@ADDO@@ observables, @@ADDM@@ models, @@ADDS@@ state spaces) and @@ADDE@@ edges. No node or edge of v1.0 is removed or rewired, and one node description is updated, that of the anomalous Zeeman patterns. Section 12 is rewritten as the hinge to the new sections. Sections 4, 5 and 11 gain, at their dates, the observables that the new sections need: the paired lines of the alkalis (1890), Preston's and Runge's rules (1899 and 1907), the Paschen–Back effect (1912) and the factor 2 of magnetised iron (1915). Of the @@PAR1@@ paragraphs of v1.0, @@PAR_SAME@@ are unchanged.</p>
            <p>A ninth operation on state spaces appears, COMPOSE, which joins a second sector to a state space; its last use, in 1926, is a tensor product. Three observables that v1.0 left open are closed: the periodic law in 1925, the anomalous Zeeman patterns in 1926 and the two beams of Stern and Gerlach in 1927. The page recomputes eight arithmetic statements of the new sections when it loads, among them the four and six Zeeman components of the sodium D lines.</p>
            <h4>Why</h4>
            <p>v1.0 stopped where the orbit model stopped. The anomalous Zeeman patterns, first photographed in 1897, were the oldest observable it left open, and they have a full account @@WAIT_ANOM@@ years later. Following them there passes through four state spaces proposed for the same measurements, which makes these years the sharpest test of the rule in this history.</p>
            <h4>Known limits</h4>
            <p>Helium stays open: its account needs a state space for two electrons with exchange symmetry, which the graph does not contain. @@REFMEM2@@ of the @@REF2@@ references are cited from memory and are marked with an open dot on the page.</p>
            <div class="vact"><a class="btn" href="v2.0/">Open v2.0</a><a href="compare.html?a=v1.0&amp;b=v2.0">Compare with v1.0</a><a href="data/v2.0_atomic_model_graph.json">Data</a></div>
          </div>
        </article>

        <article class="ver" id="v1.0">
          <div class="vmark">v1.0</div>
          <div class="vbody">
            <div class="vhead"><h3>Boyle to Bohr and Sommerfeld, 1662 to 1925</h3></div>
            <ul class="facts">@@FACTS1@@</ul>
            <h4>What it is</h4>
            <p>The first version. Twelve sections: air as a collection of particles, Dalton's atoms, Avogadro's molecules, the regularities that had no model (spectral lines, the periodic law, Balmer's formula), Zeeman's splitting and the electron, Planck's quantum, Thomson's atom, Rutherford's nucleus, Bohr's stationary states, Sommerfeld's ellipses, the atom in magnetic and electric fields, and what stayed open.</p>
            <p>It ends with @@OPEN1@@ observables open: the periodic law, the anomalous Zeeman patterns, the Stern–Gerlach beams on their later reading, and helium. It also sets two points of the usual account straight: an external field breaks the rotational symmetry explicitly, not spontaneously, and Lorentz's model explained the normal Zeeman triplet within days of its observation, so only the anomalous patterns were left without a model.</p>
            <p class="muted">Kept as first published, apart from the version button in its header. @@REFOK1@@ of its @@REF1@@ references are checked.</p>
            <div class="vact"><a class="btn" href="v1.0/">Open v1.0</a><a href="data/v1.0_atomic_model_graph.json">Data</a></div>
          </div>
        </article>

      </div>
    </section>

    <section aria-labelledby="h-switch">
      <h2 id="h-switch">Switching between versions</h2>
      <div class="how">
        <ul class="measure">
          <li>Every page has a <b>Version</b> button in its header. It lists the versions with a one-line summary of each; choose one to open it.</li>
          <li>Each version keeps its own address, so a link to one version always opens that version: <code>v1.0/</code> and <code>v2.0/</code>. The address <code>latest/</code> always opens the newest.</li>
          <li>An earlier version shows a notice at the top with a link to the newest one. You can hide it for the rest of your visit.</li>
          <li><a href="compare.html">Compare versions</a> sets the two side by side. Sections 1 to 11 tell the same history in both, so differences are easy to find by section.</li>
          <li>Each version's graph is also published as data, and the differences between versions are computed from it (see <a href="#files">data and code</a>).</li>
        </ul>
        <div class="mock" aria-hidden="true">
          <span class="mbtn">Version <b>v1.0</b> earlier ▾</span>
          <div class="mlist">
            <div class="mi"><b>v2.0</b><span>To the electron with spin</span></div>
            <div class="mi cur"><b>v1.0</b><span>Boyle to Bohr and Sommerfeld</span></div>
          </div>
        </div>
      </div>
    </section>

    <section aria-labelledby="h-why">
      <h2 id="h-why">Why build this</h2>
      <p class="measure">Science starts from observations, and observations are made of observables. They hint at the state of the system, which may be a point, a vector, a distribution or something else, without fixing what kind of thing a state is. Hypotheses that survive the loop of observing, proposing and testing against new observations become models: a model says what the states are, what each state implies for the observables, and how states change in time.</p>
      <p class="measure">A concept graph writes a field in these three layers and gives every edge one stated relation between two nodes. A long history of modelling then becomes a list of small claims that can each be checked on its own: here against the source cited for it and, for eight numerical statements of v2.0, by arithmetic that the page repeats when it loads. This repository applies the method to one theory as it changes with new discoveries. It belongs to the Great Epistemic Network project, which has three aims.</p>
      <div class="aims">
        <div><h3>Generate research ideas automatically</h3><p>Once a field is written as a concept graph, its gaps can be listed by a program: observables with no full account, accounts marked partial or failed, state spaces that no later model builds on. For the settled physics of this release that list checks the note rather than setting an agenda. The same method is applied to open questions in the releases on <a href="https://tahmeedhossain.github.io/GEN_GPT_Level/">quantum foundations</a> and <a href="https://tahmeedhossain.github.io/GEN_QRT_Level/">quantum resource theories</a>.</p></div>
        <div><h3>Make reviewing a field easy</h3><p>Every node and edge has a stable identifier, a date, a written description and the paragraph that introduces it, so a reviewer can point to the exact claim they question. Versions are kept, so every change can be traced.</p></div>
        <div><h3>See a field through its review</h3><p>The graph is the review. Reading the history and watching the graph grow are one activity, as in the companion release on <a href="https://tahmeedhossain.github.io/GEN_epistemic_evolution/">electromagnetism</a> and the one on <a href="https://tahmeedhossain.github.io/GEN_HEP/">particle physics</a>.</p></div>
      </div>
    </section>

    <section id="checks" aria-labelledby="h-checks">
      <h2 id="h-checks">What is checked and what is not</h2>
      <ul class="status measure">
        <li><b>Structure.</b> The four structural checks are recomputed by each page when it loads, and by <code>scripts/check_graph.js</code>, which also verifies that every edge is stated in exactly one paragraph and not before both of its ends have been introduced.</li>
        <li><b>Arithmetic.</b> v2.0 recomputes eight statements with exact fractions when it loads and compares them with the numbers in its text: Landé's factors for the sodium terms, the components of D<sub>1</sub> and D<sub>2</sub>, the strong-field triplet, the values that the unaltered vector model gives, the shell sizes 2n<sup>2</sup>, Pauli's relativistic factor at Z = 80, and the hydrogen doublet.</li>
        <li><b>References.</b> v2.0 lists @@REF2@@ references. @@REFOK2@@ were checked against the source or a catalogue record while the note was prepared and carry a filled dot on the page. @@REFMEM2@@ are standard citations given from memory and carry an open dot. They should be checked before the note is cited.</li>
        <li><b>Encoding choices.</b> An account mark records the status at the time, with later revisions noted in its description. Landé's formula is entered as an observable because it was obtained from the spectra. The symmetry language, the letters l, s and j and the notation for the quantum state spaces are modern. These and other choices are listed in the last section of each page.</li>
        <li><b>Authorship.</b> The note, the graph and this site were generated with an AI system, Claude (Anthropic), at the author's direction, and have not been peer reviewed. The author is responsible for the content. Corrections and additions are welcome as <a href="@@REPO@@/issues">issues</a> or pull requests.</li>
      </ul>
    </section>

    <section id="files" aria-labelledby="h-files">
      <h2 id="h-files">Data and code</h2>
      <table class="files">
        <tr><td><a href="data/v2.0_atomic_model_graph.json">v2.0 graph</a></td><td>@@N2@@ nodes, @@E2@@ edges, @@SEC2@@ sections with their @@PAR2@@ paragraphs, and @@REF2@@ references, as JSON. Each node and edge carries the paragraph at which it appears.</td></tr>
        <tr><td><a href="data/v1.0_atomic_model_graph.json">v1.0 graph</a></td><td>@@N1@@ nodes, @@E1@@ edges, @@PAR1@@ paragraphs and @@REF1@@ references, in the same form.</td></tr>
        <tr><td><a href="data/statistics.json">Statistics</a></td><td>Counts, structural checks and the years from each observation to its first full account, for both versions, and the differences between them. Every number on this page is read from this file.</td></tr>
        <tr><td><a href="@@REPO@@/tree/main/src">Sources of the pages</a></td><td>For each version: <code>data.js</code> (nodes, edges, text, references), <code>engine.js</code> (reader and graph), <code>style.css</code> and <code>template.html</code>.</td></tr>
        <tr><td><a href="@@REPO@@/tree/main/scripts">Scripts</a></td><td><code>build_pages.py</code> assembles the pages, <code>check_graph.js</code> runs the structural checks, <code>export_data.js</code> writes the data files, <code>physics_checks.js</code> repeats the arithmetic, <code>build_site.py</code> writes this page.</td></tr>
        <tr><td><a href="@@REPO@@/blob/main/CHANGELOG.md">Changelog</a></td><td>What changed between the versions, and how the pages here differ from the first private drafts.</td></tr>
      </table>
    </section>
  </div>
</main>

<footer>
  <div class="wrap">
    <p>Tahmeed Hossain, Department of Theoretical Physics, University of Dhaka. Part of the Great Epistemic Network project.</p>
    <p>Generated with AI assistance (Claude, Anthropic); the author is responsible for the content. Released under the MIT licence; cite with the metadata in <a href="@@REPO@@/blob/main/CITATION.cff">CITATION.cff</a>. Source on <a href="@@REPO@@">GitHub</a>.</p>
  </div>
</footer>

<script>
document.getElementById("theme").onclick = () => {
  const r = document.documentElement;
  const dark = r.dataset.theme ? r.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
  r.dataset.theme = dark ? "light" : "dark";
};
</script>
<script src="assets/versions.js"></script>
</body>
</html>
"""
out = PAGE
for k, v in T.items():
    out = out.replace("@@%s@@" % k, str(v))
left = re.findall(r"@@\w+@@", out)
if left:
    sys.exit("unfilled placeholders: %s" % sorted(set(left)))
(ROOT / "index.html").write_text(out, encoding="utf-8")
print("wrote index.html", len(out.encode("utf-8")), "bytes; versions.json; latest/index.html")
