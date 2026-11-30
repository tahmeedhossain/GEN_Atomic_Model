/* Version switcher shared by every page of the site.
   Each version page declares <html data-gen-version="vX.Y"> and contains <span id="gen-version"></span>
   where the switcher button is mounted. The site root is found from this script's own URL, so the
   switcher works on GitHub Pages, on any mirror, and when the files are served from another folder.
   An earlier version also gets a notice with a link to the newest one. Edit the list below when a
   version is added; scripts/build_site.py checks that it agrees with the statistics. */
(function () {
  "use strict";
  var VERSIONS = [
    { id: "v2.0", name: "To the electron with spin", path: "v2.0/", latest: true,
      summary: "Continues the graph from 1923 to 1927, to the point where the anomalous Zeeman patterns have a full account. Four new sections; helium is the one observable left open.",
      size: "16 sections, 77 nodes, 148 edges" },
    { id: "v1.0", name: "Boyle to Bohr and Sommerfeld", path: "v1.0/",
      summary: "First version: from Boyle's law of 1662 to the Bohr–Sommerfeld atom in external fields. Ends in 1925 with four observables open.",
      size: "12 sections, 59 nodes, 102 edges" }
  ];
  window.GEN_VERSIONS = VERSIONS;

  var script = document.currentScript || (function () { var s = document.getElementsByTagName("script"); return s[s.length - 1]; })();
  var BASE = script.src.replace(/assets\/versions\.js(\?.*)?$/, "");
  window.GEN_BASE = BASE;
  var current = document.documentElement.getAttribute("data-gen-version") || "";
  var latest = VERSIONS[0];
  var cur = null;
  for (var i = 0; i < VERSIONS.length; i++) if (VERSIONS[i].id === current) cur = VERSIONS[i];

  function store(key, val) { try { if (val === undefined) return window.sessionStorage.getItem(key); window.sessionStorage.setItem(key, val); } catch (e) { return null; } }
  function el(tag, attrs, html) { var e = document.createElement(tag); for (var k in attrs) e.setAttribute(k, attrs[k]); if (html != null) e.innerHTML = html; return e; }
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;"); }

  var css = "" +
    ".genv{position:relative;display:inline-flex;font-family:var(--sans,system-ui,sans-serif)}" +
    ".genv-btn{font:inherit;font-size:.8rem;line-height:1.2;display:inline-flex;align-items:center;gap:6px;border:1px solid var(--line,#ccc);background:var(--panel,#fff);color:var(--ink,#111);padding:5px 9px;border-radius:7px;cursor:pointer;white-space:nowrap}" +
    ".genv-btn:hover{border-color:var(--muted,#666)}" +
    ".genv-btn:focus-visible,.genv-menu a:focus-visible,.genv-bar a:focus-visible,.genv-bar button:focus-visible{outline:2px solid var(--accent,#1F6CD0);outline-offset:2px}" +
    ".genv-btn .genv-id{font-weight:600}" +
    ".genv-btn .genv-tag{font-size:.68rem;padding:1px 6px;border-radius:999px;background:color-mix(in srgb,var(--state,#0A8A7A) 16%,transparent);color:var(--ink,#111)}" +
    ".genv-btn .genv-tag.old{background:color-mix(in srgb,var(--obs,#A86C12) 18%,transparent)}" +
    ".genv-btn svg{width:10px;height:10px;transition:transform .15s}" +
    ".genv-btn[aria-expanded=true] svg{transform:rotate(180deg)}" +
    ".genv-menu{position:absolute;right:0;top:calc(100% + 6px);width:min(360px,calc(100vw - 24px));background:var(--panel,#fff);color:var(--ink,#111);border:1px solid var(--line,#ccc);border-radius:10px;box-shadow:0 10px 30px rgba(20,30,45,.16);padding:6px;z-index:1000;display:none;text-align:left}" +
    ".genv-menu.open{display:block}" +
    ".genv-menu a{display:block;text-decoration:none;color:inherit;padding:8px 10px;border-radius:7px}" +
    ".genv-menu a:hover{background:var(--bg,#f2f2f2)}" +
    ".genv-menu a.cur{background:color-mix(in srgb,var(--accent,#1F6CD0) 9%,transparent)}" +
    ".genv-menu .genv-row{display:flex;gap:8px;align-items:baseline}" +
    ".genv-menu .genv-row b{font-size:.85rem}" +
    ".genv-menu .genv-row span{font-size:.85rem}" +
    ".genv-menu .genv-row i{font-style:normal;font-size:.7rem;color:var(--muted,#666);margin-left:auto}" +
    ".genv-menu p{margin:3px 0 0;font-size:.76rem;line-height:1.35;color:var(--muted,#666)}" +
    ".genv-menu .genv-foot{display:flex;gap:4px;border-top:1px solid var(--line,#ccc);margin-top:4px;padding-top:4px}" +
    ".genv-menu .genv-foot a{font-size:.78rem;padding:6px 8px;flex:1;text-align:center}" +
    ".genv-bar{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;padding:7px 16px;font-family:var(--sans,system-ui,sans-serif);font-size:.82rem;line-height:1.35;color:var(--ink,#111);background:color-mix(in srgb,var(--obs,#A86C12) 13%,var(--panel,#fff));border-bottom:1px solid var(--line,#ccc)}" +
    ".genv-bar span{flex:1 1 280px}" +
    ".genv-bar a{color:inherit;font-weight:600}" +
    ".genv-bar button{font:inherit;border:none;background:none;color:var(--muted,#666);cursor:pointer;padding:2px 6px;border-radius:5px}" +
    ".genv-bar button:hover{background:color-mix(in srgb,var(--ink,#111) 8%,transparent)}" +
    "@media print{.genv,.genv-bar{display:none}}";
  document.head.appendChild(el("style", { "data-genv": "" }, css));

  /* Inside the side-by-side comparison the frame's own switcher and notice are hidden. */
  var embedded = /[?&]embed=1(&|$)/.test(window.location.search);
  if (embedded) { var m0 = document.getElementById("gen-version"); if (m0) m0.remove(); return; }

  /* ---------- switcher button and menu ---------- */
  var mount = document.getElementById("gen-version");
  var floating = false;
  if (!mount) {
    mount = el("div", { style: "position:fixed;right:12px;bottom:12px;z-index:1000" });
    document.body.appendChild(mount);
    floating = true;
  }
  var wrap = el("div", { "class": "genv" });
  var tag = cur ? (cur.latest ? '<span class="genv-tag">latest</span>' : '<span class="genv-tag old">earlier</span>') : "";
  var btn = el("button", { "class": "genv-btn", type: "button", "aria-haspopup": "true", "aria-expanded": "false", "aria-controls": "genv-menu",
    title: "Switch to another version of this project" },
    (cur ? 'Version <span class="genv-id">' + cur.id + "</span>" + tag : "Versions") +
    '<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M1 3l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>');
  var menu = el("div", { "class": "genv-menu", id: "genv-menu" });
  if (floating) { menu.style.top = "auto"; menu.style.bottom = "calc(100% + 6px)"; }
  function compareQuery() {
    if (!cur) return "";
    var k = VERSIONS.indexOf(cur);
    var older = VERSIONS[k + 1], newer = VERSIONS[k - 1];
    return older ? "?a=" + older.id + "&b=" + cur.id : "?a=" + cur.id + "&b=" + newer.id;
  }
  var items = VERSIONS.map(function (v) {
    var isCur = cur && v.id === cur.id;
    return '<a href="' + BASE + v.path + '"' + (isCur ? ' class="cur" aria-current="page"' : "") + ">" +
      '<div class="genv-row"><b>' + v.id + "</b><span>" + esc(v.name) + "</span><i>" + (isCur ? "viewing" : (v.latest ? "latest" : "")) + "</i></div>" +
      "<p>" + esc(v.summary) + "</p></a>";
  }).join("");
  menu.innerHTML = items +
    '<div class="genv-foot"><a href="' + BASE + 'index.html#versions">What changed</a>' +
    '<a href="' + BASE + "compare.html" + compareQuery() + '">Compare versions</a>' +
    '<a href="' + BASE + 'index.html">Project home</a></div>';
  wrap.appendChild(btn);
  wrap.appendChild(menu);
  mount.appendChild(wrap);

  function setOpen(open) {
    menu.classList.toggle("open", open);
    btn.setAttribute("aria-expanded", open ? "true" : "false");
    if (open) {
      // keep the menu inside the viewport: right-aligned by default, left-aligned when the button sits near the left edge
      menu.style.left = ""; menu.style.right = "";
      var r = menu.getBoundingClientRect();
      if (r.left < 8) { menu.style.left = "0"; menu.style.right = "auto"; r = menu.getBoundingClientRect(); }
      if (r.right > window.innerWidth - 8) { menu.style.left = "auto"; menu.style.right = "0"; }
      var a = menu.querySelector("a.cur") || menu.querySelector("a"); if (a) a.focus();
    }
  }
  btn.addEventListener("click", function (e) { e.stopPropagation(); setOpen(!menu.classList.contains("open")); });
  document.addEventListener("click", function (e) { if (!wrap.contains(e.target)) setOpen(false); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && menu.classList.contains("open")) { setOpen(false); btn.focus(); e.stopPropagation(); }
  }, true);

  /* ---------- notice on earlier versions ---------- */
  if (cur && !cur.latest && store("genv-hide-" + cur.id) !== "1") {
    var bar = el("div", { "class": "genv-bar", role: "note" },
      "<span>You are viewing <b>" + cur.id + "</b> (" + esc(cur.name) + "), an earlier version. The newest is <b>" + latest.id + "</b>, " + esc(latest.name) + ".</span>" +
      '<a href="' + BASE + latest.path + '">Open ' + latest.id + "</a>" +
      '<a href="' + BASE + 'index.html#versions">What changed</a>' +
      '<button type="button" aria-label="Hide this notice">Hide</button>');
    var host = document.querySelector(".app") || document.body;
    host.insertBefore(bar, host.firstChild);
    bar.querySelector("button").addEventListener("click", function () {
      store("genv-hide-" + cur.id, "1");
      bar.remove();
      window.dispatchEvent(new Event("resize"));
    });
    window.dispatchEvent(new Event("resize"));
  }
})();
