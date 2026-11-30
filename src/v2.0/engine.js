(function(){
"use strict";
const D = DATA, NODES = D.nodes, REFS = D.refs, SECS = D.sections;
const byId = {}; NODES.forEach(n => { byId[n.id] = n; n.year = n.y; });   /* n.x, n.y are reused for layout below */
const LAYER = {
  O:{name:"Observable", plural:"Observables", v:"--obs"},
  M:{name:"Model", plural:"Models", v:"--model"},
  S:{name:"State space", plural:"State spaces", v:"--state"}
};
const KIND = {OM:"motivate", MO:"account", MS:"define", SM:"build"};
const EDGES = D.edges.map(e => Object.assign({}, e, {id:e.a + ">" + e.b, kind:KIND[byId[e.a].L + byId[e.b].L]}));
const eById = {}; EDGES.forEach(e => eById[e.id] = e);
const ST_TEXT = {ok:"accounts for", partial:"accounts in part for", fail:"fails for"};
const ST_WORD = {ok:"full account", partial:"partial or qualified account", fail:"failure"};

const $ = (s, r) => (r || document).querySelector(s);
const esc = s => String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
/* x_y subscript (one character), x^2 or 10^−10 superscript */
const MK = /(\^(?:[−+]?\d+|[+−])|_\S)/;
const mk = s => esc(s).replace(/\^([−+]?\d+|[+−])/g, "<sup>$1</sup>").replace(/_(\S)/g, "<sub>$1</sub>");
const plain = s => String(s).replace(/\^([−+]?\d+|[+−])/g, "$1").replace(/_(\S)/g, "$1");

/* ===================== small drawing helpers (no library needed) ===================== */
function roundRect(x, y, w, h, r){
  r = Math.min(r, h / 2, w / 2);
  return `M${x + r},${y} h${w - 2*r} a${r},${r} 0 0 1 ${r},${r} v${h - 2*r} a${r},${r} 0 0 1 ${-r},${r} h${-(w - 2*r)} a${r},${r} 0 0 1 ${-r},${-r} v${-(h - 2*r)} a${r},${r} 0 0 1 ${r},${-r} Z`;
}
const GLYPH = {
  ok:"M-3.2,0.3 L-1,2.6 L3.3,-2.4",
  partial:"M-3.4,-1.3 q1.7,-1.9 3.4,0 t3.4,0 M-3.4,1.9 q1.7,-1.9 3.4,0 t3.4,0",
  fail:"M-2.6,-2.6 L2.6,2.6 M2.6,-2.6 L-2.6,2.6"
};
function stIcon(st, pred, size){
  const s = size || 18, col = st === "fail" ? "--fail" : "--model";
  return `<svg class="ic" width="${s}" height="${s}" viewBox="-9.5 -9.5 19 19" aria-hidden="true">${pred ? `<circle r="8.7" fill="none" stroke="var(${col})" stroke-width="1"/>` : ""}<circle r="6.6" fill="var(--panel)" stroke="var(${col})" stroke-width="1.3"/><path d="${GLYPH[st]}" fill="none" stroke="var(--ink)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
const okMark = `<svg class="mark" viewBox="-9.5 -9.5 19 19" aria-hidden="true"><circle r="8" fill="var(--ink)"/><path d="M-3.6,0.3 L-1.1,2.9 L3.8,-2.7" fill="none" stroke="var(--paper)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const noMark = `<svg class="mark" viewBox="-9.5 -9.5 19 19" aria-hidden="true"><circle r="8" fill="none" stroke="var(--ink)" stroke-width="1.6"/><path d="${GLYPH.fail}" fill="none" stroke="var(--ink)" stroke-width="1.8" stroke-linecap="round"/></svg>`;
function lgNode(L, open, q, w, hh){
  w = w || 34; hh = hh || 18;
  const body = (x, y, ww, h2) => L === "O" ? roundRect(x, y, ww, h2, h2 / 2) : L === "M" ? roundRect(x, y, ww, h2, 3.5) : `M${x},${y + h2/2} L${x + 6},${y} L${x + ww - 6},${y} L${x + ww},${y + h2/2} L${x + ww - 6},${y + h2} L${x + 6},${y + h2} Z`;
  const c = LAYER[L].v, in1 = q ? 4 : 1.5;
  return `<svg class="ic" width="${w}" height="${hh}" aria-hidden="true">${q ? `<rect x="0.8" y="0.8" width="${w - 1.6}" height="${hh - 1.6}" rx="6" fill="none" stroke="var(--qnode)" stroke-width="1.4"/>` : ""}<path d="${body(in1, in1, w - 2*in1, hh - 2*in1)}" style="fill:color-mix(in srgb,var(${c}) 13%,var(--panel));stroke:var(${c})" stroke-width="1.6" ${open ? 'stroke-dasharray="4 2.6"' : ""}/></svg>`;
}
const lgLine = (v, dash, wd) => `<svg class="ic" width="34" height="14" aria-hidden="true"><path d="M2,7 H26" style="stroke:var(${v})" stroke-width="${wd || 1.8}" ${dash ? `stroke-dasharray="${dash}"` : ""} fill="none"/><path d="M25,3.4 L32,7 L25,10.6 z" style="fill:var(${v})"/></svg>`;
const KEY_HTML = `
 <div class="lgsec">Nodes</div>
 ${lgNode("O")}<span>Observable: a measured regularity</span>
 ${lgNode("O", true)}<span>Observable with no full account yet</span>
 ${lgNode("M")}<span>Model: a set of assumptions</span>
 ${lgNode("S")}<span>State space. Three dots: discrete. A bar: continuous</span>
 ${lgNode("M", false, true)}<span>Outer ring: contains Planck's constant h</span>
 <div class="lgsec">Edges</div>
 ${lgLine("--obs", "4 3")}<span>Observable motivates model</span>
 ${lgLine("--model")}<span>Model accounts for observable: ${stIcon("ok",0,14)} fully, ${stIcon("partial",0,14)} in part, ${stIcon("fail",0,14)} fails. ${stIcon("ok",1,16)} stated before it was observed</span>
 ${lgLine("--model", "", 2.8)}<span>Model defines state space, with the operation named</span>
 ${lgLine("--state", "4 3")}<span>Model builds on an earlier state space</span>
 <div class="rule">No edge joins an observable and a state space.</div>`;

/* ===================== references: numbered in order of first citation ===================== */
const refNo = {}; let nref = 0;
const noteRef = k => { if (REFS[k] && !refNo[k]) refNo[k] = ++nref; };
SECS.forEach(s => s.paras.forEach(p => { let m; const re = /\{(\w+)\}/g; while ((m = re.exec(p.t))) noteRef(m[1]); }));
NODES.forEach(n => (n.refs || []).forEach(noteRef));
Object.keys(REFS).forEach(noteRef);
const refKeys = Object.keys(refNo).sort((a,b) => refNo[a] - refNo[b]);

/* ===================== text ===================== */
function fmt(raw, onNode){
  let html = "", last = 0, m;
  const re = /\[\[(\w+)\|([^\]]+)\]\]|\{(\w+)\}|\*([^*]+)\*/g;
  while ((m = re.exec(raw))){
    let seg = raw.slice(last, m.index);
    if (m[3] && / $/.test(seg)) seg = seg.slice(0, -1) + "\u00A0";
    html += mk(seg);
    if (m[1]){ const n = byId[m[1]]; if (onNode) onNode(n.id); html += `<span class="term t${n.L}" role="button" tabindex="0" data-node="${n.id}">${mk(m[2])}</span>`; }
    else if (m[3]){
      const b = `<button class="cite" data-ref="${m[3]}" aria-label="Reference ${refNo[m[3]]}">[${refNo[m[3]]}]</button>`;
      const nx = raw[re.lastIndex];
      if (nx && ".,;:".indexOf(nx) >= 0){ html += `<span class="nb">${b}${nx}</span>`; re.lastIndex += 1; }
      else html += b;
    }
    else html += `<i>${mk(m[4])}</i>`;
    last = re.lastIndex;
  }
  return html + mk(raw.slice(last));
}
const PARAS = [];
SECS.forEach((s, si) => {
  s.first = PARAS.length;
  s.paras.forEach(p => {
    const nodes = [];
    const html = fmt(p.t, id => { if (!nodes.includes(id)) nodes.push(id); });
    PARAS.push({k:PARAS.length, sec:si, html, nodes, edges:(p.e || "").split(/\s+/).filter(Boolean)});
  });
});
NODES.forEach(n => { const p = PARAS.find(p => p.nodes.includes(n.id)); n.step = p.k; n.sec = p.sec; });
EDGES.forEach(e => { const p = PARAS.find(p => p.edges.includes(e.id)); e.step = p.k; e.sec = p.sec; });
const LAST = PARAS.length - 1;
const NSEC = SECS.length;

/* ===================== statistics ===================== */
function statsAt(L){
  const vn = NODES.filter(n => n.step <= L), ve = EDGES.filter(e => e.step <= L);
  const acc = ve.filter(e => e.kind === "account"), c = k => ve.filter(e => e.kind === k).length;
  return {
    O:vn.filter(n => n.L === "O").length, M:vn.filter(n => n.L === "M").length, S:vn.filter(n => n.L === "S").length,
    motivate:c("motivate"), account:acc.length, define:c("define"), build:c("build"),
    ok:acc.filter(e => e.st === "ok").length, partial:acc.filter(e => e.st === "partial").length, fail:acc.filter(e => e.st === "fail").length,
    os:ve.filter(e => byId[e.a].L !== "M" && byId[e.b].L !== "M").length,
    open:vn.filter(n => n.L === "O" && !acc.some(e => e.b === n.id && e.st === "ok"))
  };
}
const TOTAL = statsAt(Infinity);

/* ===================== arithmetic that the page recomputes on load ===================== */
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b){ const t = a % b; a = b; b = t; } return a || 1; };
function Q(n, d){ d = d || 1; if (d < 0){ n = -n; d = -d; } const g = gcd(n, d); return {n:n / g, d:d / g}; }
const qadd = (a, b) => Q(a.n * b.d + b.n * a.d, a.d * b.d), qsub = (a, b) => Q(a.n * b.d - b.n * a.d, a.d * b.d);
const qmul = (a, b) => Q(a.n * b.n, a.d * b.d), qdiv = (a, b) => Q(a.n * b.d, a.d * b.n), qval = a => a.n / a.d;
const qstr = a => (a.n < 0 ? "−" : "") + (a.d === 1 ? Math.abs(a.n) : Math.abs(a.n) + "/" + a.d);
const ONE = Q(1), TWO = Q(2), HALF = Q(1, 2);
/* Landé's formula in modern letters */
function lande(l, s, j){
  const jj = qmul(j, qadd(j, ONE)), ss = qmul(s, qadd(s, ONE)), ll = qmul(l, qadd(l, ONE));
  return qadd(ONE, qdiv(qsub(qadd(jj, ss), ll), qmul(TWO, jj)));
}
const mvals = j => { const out = []; for (let m = j; qval(m) >= -qval(j) - 1e-9; m = qsub(m, ONE)) out.push(m); return out; };
/* shifts of the components of a line, in units of the normal splitting: g' m' − g m with Δm = 0 (parallel) or ±1 (perpendicular) */
function zeemanPattern(up, lo){
  const gu = lande(up.l, up.s, up.j), gl = lande(lo.l, lo.s, lo.j), par = [], perp = [];
  mvals(up.j).forEach(mu => mvals(lo.j).forEach(ml => {
    const dm = qval(qsub(mu, ml)); if (Math.abs(dm) > 1 + 1e-9) return;
    (Math.abs(dm) < 1e-9 ? par : perp).push(qsub(qmul(gu, mu), qmul(gl, ml)));
  }));
  const pos = a => a.filter(x => x.n > 0).sort((x, y) => qval(x) - qval(y)).map(x => "±" + qstr(x)).join(", ");
  return {n:par.length + perp.length, par:pos(par), perp:pos(perp)};
}
const T_S = {l:Q(0), s:HALF, j:HALF}, T_P1 = {l:ONE, s:HALF, j:HALF}, T_P3 = {l:ONE, s:HALF, j:Q(3, 2)};
const ARITH = (function(){
  const g = [T_S, T_P1, T_P3].map(t => qstr(lande(t.l, t.s, t.j)));
  const d1 = zeemanPattern(T_P1, T_S), d2 = zeemanPattern(T_P3, T_S);
  /* core model: cosine law with a core of double magnetism, Landé's numbers R, K, J = s + ½, l + ½, j + ½ */
  const cos = [T_S, T_P1, T_P3].map(t => { const R = qval(t.s) + .5, K = qval(t.l) + .5, J = qval(t.j) + .5; return (1 + (J*J + R*R - K*K) / (2*J*J)).toFixed(3); });
  const alt = [T_S, T_P1, T_P3].map(t => { const R = qval(t.s) + .5, K = qval(t.l) + .5, J = qval(t.j) + .5; return (1 + (J*J - .25 + R*R - K*K) / (2*(J*J - .25))).toFixed(3); });
  /* strong field: (m_l + 2 m_s), m_s unchanged, m_l changes by 0 or ±1, for a P to S line */
  const strong = new Set(); [-1, 0, 1].forEach(ml => [-.5, .5].forEach(ms => strong.add((ml + 2*ms) - (0 + 2*ms))));
  const shells = [1, 2, 3, 4].map(n => { let t = 0; for (let k = 1; k <= n; k++) t += 2 * (2*k - 1); return t; });
  const alpha = 1 / 137.035999, Ry = 109677.58;
  return {g, d1, d2, cos, alt, strong:Array.from(strong).sort((a, b) => a - b), shells,
    gamma80:Math.sqrt(1 - Math.pow(alpha * 80, 2)).toFixed(3), fine:(Ry * alpha * alpha / 16).toFixed(3)};
})();

/* ===================== reader ===================== */
const reader = $("#reader");
const nodeLink = id => `<button class="lnk" data-sel="${id}">${mk(byId[id].label)}</button>`;

function resultHTML(){
  const T = TOTAL;
  const oneEnd = EDGES.filter(e => (byId[e.a].L === "M") !== (byId[e.b].L === "M")).length;
  const S = NODES.filter(n => n.L === "S"), M = NODES.filter(n => n.L === "M");
  const sOne = S.filter(s => EDGES.filter(e => e.b === s.id).length === 1 && EDGES.filter(e => e.b === s.id && e.kind === "define").length === 1).length;
  const mMot = M.filter(m => EDGES.some(e => e.kind === "motivate" && e.b === m.id)).length;
  const check = (ok, txt) => `<li>${ok ? okMark : noMark}<span>${txt}</span></li>`;
  const defs = EDGES.filter(e => e.kind === "define").sort((a,b) => byId[a.a].year - byId[b.a].year);
  const ledger = defs.map(e => `<tr><td class="num">${byId[e.a].year}</td><td>${nodeLink(e.a)}</td><td><span class="op">${e.op}</span></td><td>${nodeLink(e.b)}</td><td>${byId[e.b].ty}</td></tr>`).join("");
  const opCount = {}; defs.forEach(e => { opCount[e.op] = (opCount[e.op] || 0) + 1; });
  const opList = Object.keys(opCount).sort((a, b) => opCount[b] - opCount[a] || a.localeCompare(b)).map(o => `<span class="op">${o}</span> ${opCount[o]}`).join(", ");
  const acc = EDGES.filter(e => e.kind === "account");
  const O = NODES.filter(n => n.L === "O").slice().sort((a,b) => a.year - b.year);
  const lat = O.map(o => {
    const oks = acc.filter(e => e.b === o.id && e.st === "ok").sort((a,b) => a.y - b.y), f = oks[0];
    let third, fourth;
    if (!f){ third = "none in this note"; fourth = "open"; }
    else { third = `${f.y}, ${nodeLink(f.a)}`; fourth = f.y < o.year ? "before" : String(f.y - o.year); }
    return `<tr><td>${nodeLink(o.id)}</td><td class="num">${o.year}</td><td>${third}</td><td class="num">${fourth}</td></tr>`;
  }).join("");
  const nDisc = S.filter(s => s.ty === "discrete").length;
  const openNow = T.open.map(n => nodeLink(n.id)).join(", ");
  const A = ARITH;
  /* nodes that the text adds between Landé's formula and the hydrogen beam */
  const WORD = ["no","one","two","three","four","five","six","seven","eight","nine","ten","eleven","twelve"];
  const mid = (byId.o_g && byId.o_pt) ? NODES.filter(n => n.step > byId.o_g.step && n.step < byId.o_pt.step) : [];
  const midN = L => mid.filter(n => n.L === L).length;
  const quiet = mid.length && midN("O") === 0 ? ` Between Landé's formula and the hydrogen beam of Phipps and Taylor the text adds ${WORD[midN("M")] || midN("M")} models and ${WORD[midN("S")] || midN("S")} state spaces and no observable. Each of those models was compared with observations that were already in the graph.` : "";
  let k = LAST + 1;
  const P = html => `<p class="para" data-k="${k++}">${html}</p>`;
  const html = `<section id="sec${NSEC + 1}" class="result">
<div class="secthead"><div class="yrs">Result</div><h2><span class="num">${NSEC + 1}.</span>What the graph shows</h2></div>
${P("Count the edges by the layers they join.")}
<div class="tblwrap"><table class="tbl">
<thead><tr><th>From</th><th>To</th><th>Edge</th><th class="num">Count</th></tr></thead>
<tbody>
<tr><td>Observable</td><td>Model</td><td>motivates</td><td class="num">${T.motivate}</td></tr>
<tr><td>Model</td><td>Observable</td><td>accounts for (${stIcon("ok",0,15)} ${T.ok}, ${stIcon("partial",0,15)} ${T.partial}, ${stIcon("fail",0,15)} ${T.fail})</td><td class="num">${T.account}</td></tr>
<tr><td>Model</td><td>State space</td><td>defines</td><td class="num">${T.define}</td></tr>
<tr><td>State space</td><td>Model</td><td>is built on by</td><td class="num">${T.build}</td></tr>
<tr class="zero"><td>Observable</td><td>State space</td><td>none</td><td class="num">${T.os}</td></tr>
<tr class="zero"><td>State space</td><td>Observable</td><td>none</td><td class="num">0</td></tr>
</tbody></table></div>
<ul class="checks" aria-label="Checks computed from the data when this page loaded">
${check(oneEnd === EDGES.length, `Every edge has exactly one end in the model column: ${oneEnd} of ${EDGES.length}.`)}
${check(sOne === S.length, `Every state space has one incoming edge, and it is a defining edge from a model: ${sOne} of ${S.length}.`)}
${check(T.os === 0, `Edges that join an observable and a state space: ${T.os}.`)}
${check(mMot === M.length, `Every model is motivated by at least one observable: ${mMot} of ${M.length}.`)}
</ul>
${P("These statements are computed from the data each time the page loads. Together they say that the model column separates the other two. If the model nodes are removed, no edge is left, and every path from an observable to a state space passes through a model and ends with a defining edge.")}
${P(`The result is partly a convention and partly a finding. The convention is that an account is drawn from the model that gives it, and a state space from the model that defines it. The finding is that the convention never had to be broken. For each of the ${S.length} state spaces there is a dated assumption that produces it, listed in the table below. Where the history offers a direct test, the observation did not fix the state space. Boyle's law was reproduced by two models with different state spaces. Planck had the correct radiation formula in October 1900 and discrete energies only in December, with the derivation. The two beams of Gerlach and Stern were read in 1922 as two orbital orientations and from 1927 as two spin states, and the photographic plate did not change. Landé's formula, accurate to about one per cent, was evaluated between 1923 and 1926 on four state spaces in turn: core and electron, four numbers for each electron, orbit and spin, and state vectors with a spin factor. The hydrogen doublet of 0.365 cm<sup>−1</sup> has two full accounts, of 1916 and of 1926, on state spaces with different labels.`)}
${P(`An observation can remove a state space, by refuting the model that defines it. Preston's rule removed the magnetic core in this way. In this history an observation never supplied a state space.${quiet} An observation therefore acts on a state space only through a cycle of four steps. A model, evaluated on its state space, gives a value. The value is compared with the observation. A mismatch, or a regularity with no account, motivates a new model. The new model defines a new state space, usually by an operation on an earlier one. The operations that occur in this history are these.`)}
<div class="tblwrap"><table class="tbl">
<thead><tr><th class="num">Year</th><th>Model</th><th>Operation</th><th>State space</th><th>Type</th></tr></thead>
<tbody>${ledger}</tbody></table></div>
<p class="hint" style="max-width:64ch;margin:-8px 0 16px">Counted by kind: ${opList}. COMPOSE joins a second sector to a state space; its last use, in 1926, is a tensor product.</p>
${P(`${nDisc} of the ${S.length} state spaces are discrete. Discreteness enters three times, each time through a model: whole numbers of atoms in 1808, whole numbers of electrons in 1897, and whole multiples of h in 1900 and 1913. It leaves the state space in 1925–26. The last two state spaces are linear spaces, and the whole numbers and the half-integers are among the values that the quantities defined on them can take. The same data give the time each regularity waited for a full account. The last column is the number of years between the observation and the first full account in this note. The word “before” means that the model made the statement before the observation.`)}
<div class="tblwrap"><table class="tbl">
<thead><tr><th>Observable</th><th class="num">Observed</th><th>First full account</th><th class="num">Years</th></tr></thead>
<tbody>${lat}</tbody></table></div>
${P("Several statements of sections 13 to 16 are arithmetic. The page recomputes them with exact fractions when it loads, from the formulas given in the text, and compares them with the numbers that the text states.")}
<ul class="checks" aria-label="Arithmetic recomputed when this page loaded">
${check(A.g.join(" ") === "2 2/3 4/3", `Landé's formula for the sodium terms S, P with j = ½ and P with j = 3/2 gives g = ${A.g.join(", ")}.`)}
${check(A.d1.n === 4 && A.d1.par === "±2/3" && A.d1.perp === "±4/3", `D<sub>1</sub> with changes of m by 0 or ±1: ${A.d1.n} components, at ${A.d1.par} (polarised along the field) and ${A.d1.perp} of ν<sub>L</sub>.`)}
${check(A.d2.n === 6 && A.d2.par === "±1/3" && A.d2.perp === "±1, ±5/3", `D<sub>2</sub>: ${A.d2.n} components, at ${A.d2.par} (polarised along the field) and ${A.d2.perp} of ν<sub>L</sub>.`)}
${check(A.strong.join(" ") === "-1 0 1", `Strong field, energy (m<sub>l</sub> + 2m<sub>s</sub>) μ<sub>B</sub>B with m<sub>s</sub> unchanged: ${A.strong.length} components, at ${A.strong.map(v => v < 0 ? "−" + (-v) : String(v)).join(", ")} of ν<sub>L</sub>.`)}
${check(A.cos.join(" ") === "1.875 0.875 1.344" && A.alt.join(" ") === "2.000 0.667 1.333", `Vector model with a core of double magnetism, before Landé's replacement: g = ${A.cos.join(", ")}. With J<sup>2</sup> replaced by J<sup>2</sup> − ¼: ${A.alt.join(", ")}.`)}
${check(A.shells.join(" ") === "2 8 18 32", `Sum of 2(2k − 1) over k = 1, …, n for n = 1, 2, 3, 4: ${A.shells.join(", ")}, equal to 2n<sup>2</sup>.`)}
${check(A.gamma80 === "0.812", `Pauli's factor √(1 − α<sup>2</sup>Z<sup>2</sup>) for the innermost electrons at Z = 80: ${A.gamma80}.`)}
${check(A.fine === "0.365", `Rα<sup>2</sup>/16 with R = 109 677.58 cm<sup>−1</sup> and 1/α = 137.036: ${A.fine} cm<sup>−1</sup>.`)}
</ul>
${P(`Limits of this encoding. A date is the year of first publication or announcement. An account is drawn once for each model that the text discusses, and its mark records the status at the time, with later revisions noted in its description. Rutherford's paper of 1911 leaves the motion of the electrons unspecified. The Kepler state space is what the nuclear model implies under ordinary mechanics, and it is the one Bohr started from. The symmetry language of sections 11 and 16 is modern. So are the letters l, s and j and the notation L<sup>2</sup>(R<sup>3</sup>) ⊗ C<sup>2</sup> in sections 13 to 16; the papers of 1921 to 1926 use other symbols. Landé's formula is entered as an observable because it was obtained from the spectra, although the terms it refers to are themselves read from the lines through the combination principle. Evidence for molecules after 1860, such as Brownian motion, is left out. At the end ${T.open.length === 1 ? "one observable is" : T.open.length + " observables are"} open: ${openNow}. Its account needs a state space for several electrons with exchange symmetry. The graph stops before that step and before Dirac's equation.`)}
<p><button class="btn" id="copyData">Copy the graph data as JSON</button> <span class="hint" id="copyMsg" role="status"></span></p>
</section>`;
  N_RES = k - (LAST + 1);
  return html;
}
let N_RES = 0;
function refsHTML(){
  const nv = refKeys.filter(k => REFS[k].v).length;
  return `<section id="refs"><div class="h3">References</div>
<p class="hint" style="max-width:64ch">A filled dot marks an entry whose bibliographic data were checked against the source or a catalogue record while this page was prepared (${nv} of ${refKeys.length}). The others are standard citations given from memory. Check them before reuse.</p>
<ol class="refs">${refKeys.map(k => `<li id="ref-${k}"><span class="rn">${refNo[k]}.</span><span class="rv${REFS[k].v ? " v" : ""}" title="${REFS[k].v ? "checked" : "from memory"}"></span><span>${esc(REFS[k].c)}${REFS[k].n ? `<span class="note">${esc(REFS[k].n)}</span>` : ""}</span></li>`).join("")}</ol></section>
<p class="endnote">Part of the Great Epistemic Network project. Prepared with AI assistance (Claude, Anthropic). Read the historical statements against the sources listed above.</p>`;
}
let rh = `<div class="intro">
<div class="eyebrow">A growing graph · 1662 to 1927 · version 2.0</div>
<h2>From Boyle's gas to the electron with spin</h2>
<p>This note follows the model of the atom from the gas laws to the quantum mechanics of an electron with spin. The graph beside the text has three columns. <b>Observables</b> are measured regularities. <b>Models</b> are sets of assumptions. A <b>state space</b> is the set of states that a model allows the system to be in. A node appears at the paragraph that introduces it, and an edge at the paragraph that states it.</p>
<p>There are four kinds of edge, and each has one end in the model column. An observable <b>motivates</b> a model. A model <b>accounts for</b> an observable, fully, in part, or not at all. A model <b>defines</b> a state space. A later model <b>builds on</b> an earlier state space. No edge joins an observable to a state space. The last section counts how the history fits that rule.</p>
<div class="keybox" aria-label="Key to the graph">${KEY_HTML}</div>
<p>Coloured words in the text are nodes. Select a node, an edge or a mark in the graph to read what it stands for.</p>
<p class="vnote">Version 2.0 carries the graph from 1923 to 1927, to the point where the anomalous Zeeman patterns have a full account. Sections 13 to 16 are new, sections 4, 5, 11 and 12 are revised, and six observables, six models and six state spaces are added. <a href="../v1.0/">Version 1.0</a>, which ends in 1925 with four observables open, is kept unchanged.</p>
</div>`;
SECS.forEach((s, i) => {
  rh += `<section id="sec${i + 1}"><div class="secthead"><div class="yrs">${esc(s.years)}</div><h2><span class="num">${i + 1}.</span>${esc(s.title)}</h2></div>`;
  for (let k = s.first; k < s.first + s.paras.length; k++) rh += `<p class="para" data-k="${k}">${PARAS[k].html}</p>`;
  if (s.eqs && s.eqs.length) rh += `<div class="eqs">${s.eqs.map(e => `<div>${mk(e)}</div>`).join("")}</div>`;
  rh += `</section>`;
});
rh += resultHTML() + refsHTML();
reader.innerHTML = rh;
const paraEls = Array.prototype.slice.call(reader.querySelectorAll("p.para"));
const NK = LAST + 1 + N_RES;

/* ===================== state ===================== */
let step = -1, whole = false, selected = null, selEdge = null, hover = null;
const desktop = () => window.matchMedia("(min-width: 901px)").matches;
const reduce = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const showAll = () => whole || step < 0 || step > LAST;
const lim = () => showAll() ? Infinity : step;

function readingLine(){
  if (desktop()){ const r = reader.getBoundingClientRect(); return r.top + r.height * 0.36; }
  const c = $(".canvas").getBoundingClientRect();
  return c.bottom + (window.innerHeight - c.bottom) * 0.3;
}
function scrollByDelta(delta){
  const smooth = reduce() ? "auto" : "smooth";
  if (desktop()) reader.scrollBy({top:delta, behavior:smooth}); else window.scrollBy({top:delta, behavior:smooth});
}
function scrollToPara(k){
  if (k < 0){ const smooth = reduce() ? "auto" : "smooth"; if (desktop()) reader.scrollTo({top:0, behavior:smooth}); else window.scrollTo({top:0, behavior:smooth}); return; }
  const el = paraEls[Math.min(k, paraEls.length - 1)]; if (!el) return;
  scrollByDelta(el.getBoundingClientRect().top - (readingLine() - 14));
}
function scrollToEl(el){ if (el) scrollByDelta(el.getBoundingClientRect().top - (readingLine() - 40)); }
function showRef(key){
  const li = document.getElementById("ref-" + key); if (!li) return;
  scrollToEl(li); li.classList.add("flash"); setTimeout(() => li.classList.remove("flash"), 2200);
}

/* ===================== rail ===================== */
const rail = $("#rail");
function renderRail(){
  const cur = step < 0 ? -1 : step > LAST ? NSEC : PARAS[step].sec;
  let h = "";
  SECS.forEach((s, i) => { h += `<button class="tick${i < cur ? " done" : ""}${i === cur ? " cur" : ""}" data-sec="${i + 1}" title="${esc(s.years + " · " + s.title)}"><span class="bar"></span>${esc(s.short)}</button>`; });
  h += `<button class="tick${cur === NSEC ? " cur" : ""}" data-sec="${NSEC + 1}" title="What the graph shows"><span class="bar"></span>Result</button>`;
  rail.innerHTML = h;
  const c = rail.querySelector(".cur"); if (c && rail.scrollWidth > rail.clientWidth) rail.scrollLeft = c.offsetLeft - rail.clientWidth / 2 + c.offsetWidth / 2;
}
rail.addEventListener("click", e => { const b = e.target.closest(".tick"); if (b) scrollToEl(document.getElementById("sec" + b.dataset.sec)); });

const stage = $("#stage");
if (!window.d3){
  stage.insertAdjacentHTML("beforeend", `<div class="nolib">The graph needs the d3 library, which did not load. The text and the references are complete without it.</div>`);
  renderRail();
  reader.addEventListener("click", e => { const c = e.target.closest(".cite"); if (c) showRef(c.dataset.ref); });
  return;
}

/* ===================== layout ===================== */
const G = {mL:18, wO:232, gOM:118, wM:190, gMS:102, wS:210, mR:18};
const X = {Ol:G.mL}; X.O = X.Ol + G.wO / 2; X.Or = X.Ol + G.wO;
X.Ml = X.Or + G.gOM; X.M = X.Ml + G.wM / 2; X.Mr = X.Ml + G.wM;
X.Sl = X.Mr + G.gMS; X.S = X.Sl + G.wS / 2; X.Sr = X.Sl + G.wS;
const W = X.Sr + G.mR;
const NW = {O:G.wO, M:G.wM, S:G.wS}, NH = {O:24, M:40, S:44}, PITCH = {O:30, M:54, S:60}, TIP = 12;
const HEAD_H = 42, BAND_HEAD = 22, BAND_GAP = 6, KMAX = 1.22, CARD_W = 362;
const bands = SECS.map((s, i) => ({i, s, O:[], M:[], S:[]}));
NODES.forEach(n => bands[n.sec][n.L].push(n));
let yy = 6;
bands.forEach(b => {
  ["O","M","S"].forEach(L => b[L].sort((p, q) => p.year - q.year || p.step - q.step));
  const content = Math.max(32, b.O.length * PITCH.O, b.M.length * PITCH.M, b.S.length * PITCH.S);
  b.y0 = yy; b.h = BAND_HEAD + content;
  ["O","M","S"].forEach(L => {
    const start = b.y0 + BAND_HEAD + (content - b[L].length * PITCH[L]) / 2 + PITCH[L] / 2;
    b[L].forEach((nd, j) => { nd.x = X[L]; nd.y = start + j * PITCH[L]; });
  });
  yy += b.h + BAND_GAP;
});
const H = yy + 6;

function anchor(n, side, dy){
  const w = NW[n.L], h = NH[n.L];
  let x = n.x + (side === "R" ? w / 2 : -w / 2);
  if (n.L === "S") x += (side === "L" ? 1 : -1) * TIP * Math.abs(dy) / (h / 2);
  return [x, n.y + dy];
}
const bez = (P, t) => { const u = 1 - t; return [u*u*u*P[0][0] + 3*u*u*t*P[1][0] + 3*u*t*t*P[2][0] + t*t*t*P[3][0], u*u*u*P[0][1] + 3*u*u*t*P[1][1] + 3*u*t*t*P[2][1] + t*t*t*P[3][1]]; };
function fromEnd(P, dist){
  let prev = P[3], acc = 0;
  for (let i = 1; i <= 120; i++){ const q = bez(P, 1 - i / 120); acc += Math.hypot(q[0] - prev[0], q[1] - prev[1]); if (acc >= dist) return q; prev = q; }
  return prev;
}
const r1 = v => Math.round(v * 10) / 10;
EDGES.forEach(e => {
  const a = byId[e.a], b = byId[e.b]; let p0, p3;
  if (e.kind === "motivate"){ p0 = anchor(a, "R", -4.5); p3 = anchor(b, "L", -8); }
  else if (e.kind === "account"){ p0 = anchor(a, "L", 8); p3 = anchor(b, "R", 4.5); }
  else if (e.kind === "define"){ p0 = anchor(a, "R", 0); p3 = anchor(b, "L", 0); }
  else { p0 = anchor(a, "L", 11); p3 = anchor(b, "R", -11); }
  const dx = p3[0] - p0[0], s = dx < 0 ? -1 : 1, c = Math.max(34, Math.abs(dx) * 0.5);
  e.pts = [p0, [p0[0] + s * c, p0[1]], [p3[0] - s * c, p3[1]], p3];
  e.path = `M${r1(p0[0])},${r1(p0[1])} C${r1(e.pts[1][0])},${r1(e.pts[1][1])} ${r1(e.pts[2][0])},${r1(e.pts[2][1])} ${r1(p3[0])},${r1(p3[1])}`;
  e.solid = e.kind === "define" || (e.kind === "account" && e.st === "ok");
});
/* account marks sit in a row beside the observable, in the order the text states them */
NODES.filter(n => n.L === "O").forEach(o => {
  EDGES.filter(e => e.kind === "account" && e.b === o.id).sort((p, q) => p.step - q.step || p.y - q.y)
    .forEach((e, i) => { e.slot = i; e.bp = fromEnd(e.pts, 19 + 17 * i); });
});

/* ===================== svg ===================== */
const svg = d3.select("#graph");
const defs = svg.append("defs");
[["obs","--obs"],["model","--model"],["state","--state"],["fail","--fail"]].forEach(([n, v]) => {
  defs.append("marker").attr("id", "ar-" + n).attr("viewBox", "0 0 10 10").attr("refX", 9.2).attr("refY", 5)
    .attr("markerWidth", 8).attr("markerHeight", 8).attr("markerUnits", "userSpaceOnUse").attr("orient", "auto")
    .append("path").attr("d", "M0,1.2 L10,5 L0,8.8 z").style("fill", `var(${v})`);
});
const root = svg.append("g");
const bgG = root.append("g"), bandG = root.append("g"), edgeG = root.append("g"), opG = root.append("g"), badgeG = root.append("g"), nodeG = root.append("g");
const headG = svg.append("g");
const zoom = d3.zoom().scaleExtent([0.2, 3.2]).on("zoom", ev => {
  root.attr("transform", ev.transform);
  headG.attr("transform", `translate(${ev.transform.x},0) scale(${ev.transform.k})`);
});
svg.call(zoom).on("dblclick.zoom", null);
svg.on("click", ev => { if (!ev.target.closest(".node,.edge,.badgeg")) closeCard(); });

[["O", X.Ol, G.wO], ["M", X.Ml, G.wM], ["S", X.Sl, G.wS]].forEach(([L, x, w]) => {
  bgG.append("rect").attr("class", "colband").attr("x", x - 8).attr("y", -40).attr("width", w + 16).attr("height", H + 80).attr("rx", 14);
});
/* fixed column header: follows horizontal pan and zoom, stays at the top */
headG.append("rect").attr("class", "headbg").attr("x", -4000).attr("y", -10).attr("width", 9000).attr("height", HEAD_H + 10);
headG.append("line").attr("class", "headline").attr("x1", -4000).attr("x2", 5000).attr("y1", HEAD_H).attr("y2", HEAD_H);
[["O", X.O, X.Ol, G.wO], ["M", X.M, X.Ml, G.wM], ["S", X.S, X.Sl, G.wS]].forEach(([L, cx, x, w]) => {
  headG.append("text").attr("class", "colhead").attr("x", cx).attr("y", 21).attr("text-anchor", "middle").text(LAYER[L].plural);
  headG.append("rect").attr("class", "colbar").attr("x", x).attr("y", 30).attr("width", w).attr("height", 3).attr("rx", 1.5).style("fill", `var(${LAYER[L].v})`);
});
const flow = (x, y, txt, v) => headG.append("text").attr("class", "flowlbl").attr("x", x).attr("y", y).attr("text-anchor", "middle").style("fill", `var(${v})`).text(txt);
flow((X.Or + X.Ml) / 2, 15, "motivates →", "--obs");
flow((X.Or + X.Ml) / 2, 30, "← accounts for", "--model");
flow((X.Mr + X.Sl) / 2, 15, "defines →", "--model");
flow((X.Mr + X.Sl) / 2, 30, "← builds on", "--state");

const bandSel = bandG.selectAll("g.band").data(bands).join("g").attr("class", "band");
bandSel.append("line").attr("class", "rule").attr("x1", X.Ol).attr("x2", X.Sr).attr("y1", d => d.y0 + 17).attr("y2", d => d.y0 + 17);
bandSel.append("text").attr("class", "bl").attr("x", X.Ol).attr("y", d => d.y0 + 12).text(d => `${d.s.years}  ·  ${d.s.title}`);

function shapePath(L, pad){
  const a = NW[L] / 2 + pad, b = NH[L] / 2 + pad;
  if (L === "O") return roundRect(-a, -b, 2*a, 2*b, b);
  if (L === "M") return roundRect(-a, -b, 2*a, 2*b, 7 + pad);
  const t = TIP + pad * 0.55;
  return `M${-a},0 L${-a + t},${-b} L${a - t},${-b} L${a},0 L${a - t},${b} L${-a + t},${b} Z`;
}
/* svg text with x_y subscripts and x^2 superscripts */
function svgText(g, str, x, y, cls, max){
  const t = g.append("text").attr("class", cls).attr("x", x).attr("y", y).attr("data-max", max);
  let off = 0;
  str.split(MK).forEach((p, i) => {
    if (!p) return;
    let want = 0, txt = p, small = false;
    if (i % 2){ small = true; txt = p.slice(1); want = p[0] === "^" ? -4.2 : 2.6; }
    const ts = t.append("tspan").text(txt);
    if (small) ts.attr("font-size", "76%");
    if (want !== off) ts.attr("dy", r1(want - off));
    off = want;
  });
  return t;
}

const edgeSel = edgeG.selectAll("g.edge").data(EDGES).join("g");
edgeSel.append("path").attr("class", "vis").attr("d", d => d.path)
  .attr("pathLength", d => d.solid ? 1 : null)
  .attr("marker-end", d => `url(#ar-${d.kind === "motivate" ? "obs" : d.kind === "build" ? "state" : d.st === "fail" ? "fail" : "model"})`);
edgeSel.append("path").attr("class", "hit").attr("d", d => d.path);
edgeSel.on("click", (ev, d) => { ev.stopPropagation(); selectEdge(d.id); })
  .on("mouseenter", (ev, d) => setHover("e:" + d.id)).on("mouseleave", () => setHover(null));

const DEFINES = EDGES.filter(e => e.kind === "define");
const opSel = opG.selectAll("text").data(DEFINES).join("text").attr("text-anchor", "middle")
  .attr("x", d => (d.pts[0][0] + d.pts[3][0]) / 2).attr("y", d => (d.pts[0][1] + d.pts[3][1]) / 2 - 5).text(d => d.op);

const ACCOUNTS = EDGES.filter(e => e.kind === "account");
const badgeSel = badgeG.selectAll("g").data(ACCOUNTS).join("g").attr("transform", d => `translate(${r1(d.bp[0])},${r1(d.bp[1])})`);
badgeSel.filter(d => d.pred).append("circle").attr("class", "ring").attr("r", 9);
badgeSel.append("circle").attr("class", "bg").attr("r", 6.8);
badgeSel.append("path").attr("d", d => GLYPH[d.st]);
badgeSel.append("title").text(d => `${plain(byId[d.a].label)} ${ST_TEXT[d.st]} “${plain(byId[d.b].label)}”${d.pred ? " (stated before it was observed)" : ""}`);
badgeSel.on("click", (ev, d) => { ev.stopPropagation(); selectEdge(d.id); })
  .on("mouseenter", (ev, d) => setHover("e:" + d.id)).on("mouseleave", () => setHover(null));

const nodeSel = nodeG.selectAll("g.node").data(NODES).join("g")
  .attr("transform", d => `translate(${d.x},${d.y})`).attr("role", "button")
  .attr("aria-label", d => `${LAYER[d.L].name}: ${plain(d.label)}, ${d.year}`);
nodeSel.each(function(d){
  const g = d3.select(this), w = NW[d.L];
  g.append("path").attr("class", "halo").attr("d", shapePath(d.L, 4.5));
  if (d.q) g.append("path").attr("class", "qring").attr("d", shapePath(d.L, 3.4));
  g.append("path").attr("class", "shape").attr("d", shapePath(d.L, 0));
  if (d.L === "O"){
    g.append("text").attr("class", "yr").attr("x", -w / 2 + 11).attr("y", 3.8).text(d.year);
    svgText(g, d.label, -w / 2 + 44, 4, "lbl", w - 44 - 11);
  } else if (d.L === "M"){
    svgText(g, d.label, -w / 2 + 12, -3, "lbl", w - 24);
    svgText(g, d.sub, -w / 2 + 12, 11.5, "sublbl", w - 24);
  } else {
    svgText(g, d.label, -w / 2 + 19, -4, "lbl", w - 19 - 36);
    svgText(g, d.sub, -w / 2 + 19, 11.5, "sublbl", w - 19 - 36);
    const tx = w / 2 - 25;
    if (d.ty === "discrete") [-5.5, 0, 5.5].forEach(o => g.append("circle").attr("class", "ty").attr("cx", tx + o).attr("cy", 0).attr("r", 1.7).style("stroke", "none"));
    else g.append("path").attr("class", "ty").attr("d", `M${tx - 7.5},0 H${tx + 7.5}`).style("fill", "none").attr("stroke-width", 2.4).attr("stroke-linecap", "round");
  }
  g.append("title").text(`${LAYER[d.L].name}: ${plain(d.label)}`);
});
nodeSel.on("click", (ev, d) => { ev.stopPropagation(); select(d.id); })
  .on("keydown", (ev, d) => { if (ev.key === "Enter" || ev.key === " "){ ev.preventDefault(); select(d.id); } })
  .on("mouseenter", (ev, d) => setHover(d.id)).on("mouseleave", () => setHover(null));

function fitLabels(){
  nodeG.selectAll("text.lbl, text.sublbl").each(function(){
    const max = +this.getAttribute("data-max");
    this.removeAttribute("textLength"); this.removeAttribute("lengthAdjust");
    let len = 0; try { len = this.getComputedTextLength(); } catch (e) {}
    if (len > max){ this.setAttribute("textLength", max); this.setAttribute("lengthAdjust", "spacingAndGlyphs"); }
  });
}
fitLabels();
if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitLabels);

/* ===================== highlight sets ===================== */
const visE = e => e.step <= lim();
function related(id){
  const ns = new Set([id]), es = new Set();
  EDGES.forEach(e => { if (visE(e) && (e.a === id || e.b === id)){ es.add(e.id); ns.add(e.a); ns.add(e.b); } });
  return {ns, es};
}
function relatedEdge(eid){
  const e = eById[eid], ns = new Set([e.a, e.b]), es = new Set([eid]);
  (e.on || []).forEach(s => {
    const link = EDGES.find(x => visE(x) && ((x.a === e.a && x.b === s) || (x.a === s && x.b === e.a)));
    if (link){ es.add(link.id); ns.add(s); }
  });
  return {ns, es};
}

/* ===================== update ===================== */
const cap1 = $("#cap1"), cap2 = $("#cap2"), sbar = $("#sbar"), legend = $("#legend"), keyBtn = $("#keyBtn");
const card = $("#card"), cardBody = $("#cardBody");
legend.innerHTML = KEY_HTML;
let legendPinned = null;   /* null: automatic, shown with the whole graph on wide screens */
const legendShown = () => legendPinned != null ? legendPinned : (desktop() && showAll() && step >= 0);
function update(){
  const L = lim(), all = showAll();
  const para = step >= 0 && step <= LAST ? PARAS[step] : null;
  const curSec = para ? para.sec : -1;
  const st = statsAt(L), open = new Set(st.open.map(n => n.id));
  const focus = new Set(para ? para.nodes : []);
  let rel = null, pivot = null;
  if (hover){ if (hover.slice(0, 2) === "e:") rel = relatedEdge(hover.slice(2)); else { rel = related(hover); pivot = hover; } }
  else if (selEdge) rel = relatedEdge(selEdge);
  else if (selected){ rel = related(selected); pivot = selected; }
  const hotE = hover && hover.slice(0, 2) === "e:" ? hover.slice(2) : selEdge;

  nodeSel.attr("tabindex", d => d.step > L ? -1 : 0);
  nodeSel.attr("class", d => {
    let c = "node n" + d.L;
    if (d.step > L) return c + " off";
    if (!all && para && d.step === step) c += " fresh";
    if (focus.has(d.id)) c += " focus";
    if (open.has(d.id)) c += " open";
    if (selected === d.id) c += " sel";
    if (rel) c += rel.ns.has(d.id) ? (d.id !== pivot ? " hl" : "") : " dim";
    return c;
  });
  const eclass = d => {
    let c = `k-${d.kind}` + (d.st ? " st-" + d.st : "") + (d.solid ? " solid" : "");
    if (d.step > L) return c + " off";
    if (!all && para && d.step === step) c += " fresh";
    else if (!all && d.sec === curSec) c += " cur";
    if (rel) c += rel.es.has(d.id) ? " hl" : " dim";
    if (hotE === d.id) c += " sel";
    return c;
  };
  edgeSel.attr("class", d => "edge " + eclass(d));
  badgeSel.attr("class", d => "badgeg " + eclass(d));
  opSel.attr("class", d => "oplabel" + (d.step > L ? " off" : "") + (rel && !rel.es.has(d.id) ? " dim" : ""));
  bandSel.attr("class", d => "band" + (!all && d.i > curSec ? " off" : "") + (d.i === curSec ? " cur" : ""));

  if (step < 0){ cap1.textContent = "The complete graph"; cap2.textContent = "Scroll the text and the graph is rebuilt from the first measurement."; }
  else if (step > LAST){ cap1.textContent = `${NSEC + 1}. What the graph shows`; cap2.textContent = "The complete graph, 1662 to 1927"; }
  else { cap1.textContent = `${para.sec + 1}. ${SECS[para.sec].title}`; cap2.textContent = SECS[para.sec].years + (whole ? " · whole graph shown" : ""); }
  const lg = legendShown();
  legend.classList.toggle("hide", !lg); legend.classList.toggle("show", lg);
  keyBtn.setAttribute("aria-pressed", lg);

  sbar.innerHTML = `<span title="${st.O} observables">${lgNode("O", 0, 0, 20, 11)} <b>${st.O}</b></span><span title="${st.M} models">${lgNode("M", 0, 0, 20, 11)} <b>${st.M}</b></span><span title="${st.S} state spaces">${lgNode("S", 0, 0, 20, 11)} <b>${st.S}</b></span>`
    + `<span class="opt">motivates <b>${st.motivate}</b></span>`
    + `<span class="opt">accounts ${stIcon("ok",0,14)} <b>${st.ok}</b> ${stIcon("partial",0,14)} <b>${st.partial}</b> ${stIcon("fail",0,14)} <b>${st.fail}</b></span>`
    + `<span class="opt">defines <b>${st.define}</b></span><span class="opt">builds on <b>${st.build}</b></span>`
    + `<span class="zero" title="Edges that join an observable and a state space"><span class="long">observable to state space</span><span class="short">O to S edges</span> <b>${st.os}</b></span>`
    + `<span title="Observables with no full account at this point">open <b>${st.open.length}</b></span>`;
}

/* ===================== camera ===================== */
function applyView(k, tx, ty, dur){
  const tr = d3.zoomIdentity.translate(tx, ty).scale(k);
  if (reduce() || !dur) svg.call(zoom.transform, tr); else svg.transition().duration(dur).call(zoom.transform, tr);
}
function size(){ const el = svg.node(); return [el.clientWidth, el.clientHeight]; }
function fitWhole(dur){
  const [w, h] = size(); if (!w || !h) return;
  const k = Math.min(w / W, (h - 12) / (H + HEAD_H), KMAX);
  applyView(k, (w - k * W) / 2, HEAD_H * k + 4, dur);
}
function fitTop(dur){   /* full width, top of the graph: the first frame */
  const [w, h] = size(); if (!w || !h) return;
  const k = Math.max(Math.min(w / W, KMAX), w < 700 ? 0.62 : 0);
  applyView(k, Math.max(0, (w - k * W) / 2), HEAD_H * k + 4, dur);
}
function fitEnd(dur){
  const [w, h] = size(); if (!w || !h) return;
  const k = Math.min(w / W, KMAX), winH = (h - HEAD_H * k - 12) / k;
  applyView(k, (w - k * W) / 2, HEAD_H * k + 4 - Math.max(0, H - winH) * k, dur);
}
function activeBox(){
  const para = PARAS[step], b = bands[para.sec];
  const ids = new Set(para.nodes);
  para.edges.forEach(id => { ids.add(eById[id].a); ids.add(eById[id].b); });
  let x0 = Infinity, x1 = -Infinity, y0 = b.y0, y1 = b.y0 + BAND_HEAD + 30;
  /* the frontier: the part of the current band that the text has reached */
  NODES.forEach(n => { if (n.sec === para.sec && n.step <= step) y1 = Math.max(y1, n.y + NH[n.L] / 2 + 16); });
  ids.forEach(id => {
    const n = byId[id];
    x0 = Math.min(x0, n.x - NW[n.L] / 2); x1 = Math.max(x1, n.x + NW[n.L] / 2);
    y0 = Math.min(y0, n.y - NH[n.L] / 2 - 26); y1 = Math.max(y1, n.y + NH[n.L] / 2 + 16);
  });
  if (!ids.size){ x0 = 0; x1 = W; }
  return {x0, x1, y0, y1};
}
function follow(dur){
  const [w, h] = size(); if (!w || !h) return;
  if (step < 0) return fitTop(dur);
  /* on a narrow screen the whole graph is too small to read: after the last section show its end at full width */
  if (showAll()) return (w < 700 && !whole && step > LAST) ? fitEnd(dur) : fitWhole(dur);
  const a = activeBox();
  const kWhole = Math.min(w / W, (h - 12) / (H + HEAD_H));
  let k = Math.min(w / W, KMAX);
  if (w < 700) k = Math.max(k, 0.62);
  let winH = (h - HEAD_H * k - 12) / k, y0;
  const ah = a.y1 - a.y0;
  if (ah > winH){
    /* a paragraph may reach observables far up the page: do not shrink below a readable scale, keep the frontier in view */
    const floor = w < 700 ? 0.62 : 0.8;
    k = Math.max(kWhole, Math.min(k, floor), Math.min(k, (h - 12) / (ah + HEAD_H)));
    winH = (h - HEAD_H * k - 12) / k;
  }
  /* show from the earliest node the paragraph touches, without losing the frontier;
     with height to spare, keep the frontier low and show the history above it */
  y0 = a.y0;
  if (a.y1 - y0 > 0.92 * winH) y0 = a.y1 - 0.92 * winH;
  else if (a.y1 - y0 < 0.86 * winH) y0 = a.y1 - 0.86 * winH;
  y0 = Math.min(y0, H - winH); if (y0 < 0) y0 = 0;
  const winW = w / k;
  const x0 = winW >= W ? -(winW - W) / 2 : Math.max(0, Math.min((a.x0 + a.x1) / 2 - winW / 2, W - winW));
  applyView(k, -x0 * k, HEAD_H * k + 4 - y0 * k, dur);
}
/* bring a node into the part of the stage that the detail card leaves free */
function ensureVisible(id){
  const n = byId[id], [w, h] = size(), t = d3.zoomTransform(svg.node());
  const wide = desktop() && w > 760, isOpen = card.classList.contains("open"), cardLeft = card.classList.contains("left");
  const inL = wide && isOpen && cardLeft ? CARD_W : 0, inR = wide && isOpen && !cardLeft ? CARD_W : 0;
  let k = t.k, tx = t.x, ty = t.y, move = false;
  if (k < 0.6){ k = Math.min(w / W, 1); ty = (HEAD_H * k + h) / 2 - k * n.y; tx = (w - k * W) / 2; move = true; }
  const top = HEAD_H * k + 24, sy = k * n.y + ty;
  if (sy < top || sy > h - 24){ ty = (top + h) / 2 - k * n.y; move = true; }
  /* keep in view the two columns that the card does not cover, the model column first */
  if (inR){ const m = w - inR - 8 - k * X.Mr; if (tx > m){ tx = m; move = true; } }
  if (inL){ const m = inL + 8 - k * X.Ml; if (tx < m){ tx = m; move = true; } }
  if (!inL && !inR){ const sx = k * n.x + tx; if (sx < 30 || sx > w - 30){ tx = w / 2 - k * n.x; move = true; } }
  if (move) applyView(k, tx, ty, 450);
}
let fitTimer = null;
function scheduleFollow(){
  if (!$("#autofit").checked && !showAll()) return;
  clearTimeout(fitTimer); fitTimer = setTimeout(() => follow(650), 120);
}

/* ===================== step ===================== */
function setStep(k){
  if (k === step) return;
  const wasAll = showAll(), wasPre = step < 0;
  step = k;
  paraEls.forEach(p => p.classList.toggle("active", +p.dataset.k === k));
  if (selected && byId[selected].step > lim()) closeCard(true);
  if (selEdge && eById[selEdge].step > lim()) closeCard(true);
  update(); renderRail();
  if (selected || selEdge) renderCard();
  if (showAll()){ if (!wasAll || k < 0 || wasPre){ clearTimeout(fitTimer); fitTimer = setTimeout(() => follow(650), 120); } }
  else scheduleFollow();
}
function computeStep(){
  const line = readingLine();
  let k = -1;
  for (let i = 0; i < paraEls.length; i++){ if (paraEls[i].getBoundingClientRect().top <= line) k = +paraEls[i].dataset.k; else break; }
  const atEnd = desktop() ? reader.scrollTop + reader.clientHeight >= reader.scrollHeight - 4
                          : window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4;
  if (atEnd) k = NK - 1;
  setStep(k);
}
let raf = null;
const onScroll = () => { if (raf) return; raf = requestAnimationFrame(() => { raf = null; computeStep(); }); };
reader.addEventListener("scroll", onScroll, {passive:true});
window.addEventListener("scroll", onScroll, {passive:true});

/* ===================== selection and card ===================== */
function setHover(h){ if (hover === h) return; hover = h; update(); }
function select(id){
  selected = id; selEdge = null; renderCard(); update();
  if (byId[id].step <= lim()) ensureVisible(id);
}
function selectEdge(id){
  selEdge = id; selected = null; renderCard(); update();
  const e = eById[id]; ensureVisible(e.kind === "account" || e.kind === "motivate" ? (byId[e.a].L === "O" ? e.a : e.b) : (byId[e.a].L === "S" ? e.a : e.b));
}
function closeCard(quiet){
  const was = card.classList.contains("open");
  selected = null; selEdge = null; card.classList.remove("open");
  if (!quiet){ update(); if (was) scheduleFollow(); }
}
const chip = id => { const n = byId[id]; return `<button class="chip" data-sel="${id}"><span class="sw" style="background:var(${LAYER[n.L].v})"></span>${mk(n.label)}</button>`; };
const where = k => `section ${PARAS[k].sec + 1}`;
function srcList(keys){
  if (!keys || !keys.length) return "";
  return `<h3>Sources</h3><ul class="srcs">${keys.map(k => `<li><button class="lnk" data-ref="${k}">[${refNo[k]}]</button> ${esc(REFS[k].c.length > 96 ? REFS[k].c.slice(0, 96).replace(/\s\S*$/, "") + " …" : REFS[k].c)}</li>`).join("")}</ul>`;
}
function edgeRow(e, other){
  let head;
  if (e.kind === "account") head = `${stIcon(e.st, e.pred)}<span>${mk(byId[other].label)}</span><span class="hint">${e.y}</span>`;
  else if (e.kind === "define") head = `<span class="op">${e.op}</span><span>${mk(byId[other].label)}</span>`;
  else head = `<span>${mk(byId[other].label)}</span>`;
  return `<button class="erow" data-edge="${e.id}"><span class="eh">${head}</span><span class="ed">${mk(e.d)}</span></button>`;
}
function renderCard(){
  const L = lim(); let h = "";
  if (selected){
    const n = byId[selected], ly = LAYER[n.L];
    const vis = EDGES.filter(e => e.step <= L), later = EDGES.filter(e => e.step > L && (e.a === n.id || e.b === n.id)).length;
    const inn = k => vis.filter(e => e.kind === k && e.b === n.id), out = k => vis.filter(e => e.kind === k && e.a === n.id);
    h += `<span class="badge" style="background:var(${ly.v})">${ly.name}</span>`;
    if (n.q) h += `<span class="badge q">contains h</span>`;
    if (n.L === "S") h += `<span class="badge line">${n.ty}</span>`;
    if (n.L === "O") h += `<span class="badge line">${inn("account").some(e => e.st === "ok") ? "has a full account" : "open: no full account yet"}</span>`;
    h += `<h2>${mk(n.label)}</h2>`;
    h += `<div class="kv">${esc(n.yl || "state space defined in " + n.year)}</div>`;
    if (n.L === "S" && n.sub) h += `<div class="mstruct"><div>${mk(n.sub)}</div></div>`;
    if (n.f) h += `<div class="mstruct">${n.f.map(f => `<div>${mk(f)}</div>`).join("")}</div>`;
    h += `<p class="desc">${mk(n.d)}</p>`;
    if (n.L === "O"){
      const acc = inn("account"), mot = out("motivate");
      h += `<h3>Accounts so far</h3>` + (acc.length ? acc.map(e => edgeRow(e, e.a)).join("") : `<p class="hint">No model in the graph gives this yet.</p>`);
      if (mot.length) h += `<h3>Motivated</h3><div class="chips">${mot.map(e => chip(e.b)).join("")}</div>`;
    } else if (n.L === "M"){
      const mot = inn("motivate"), bld = inn("build"), def = out("define"), acc = out("account");
      if (mot.length) h += `<h3>Motivated by</h3><div class="chips">${mot.map(e => chip(e.a)).join("")}</div>`;
      if (bld.length) h += `<h3>Builds on</h3>` + bld.map(e => edgeRow(e, e.a)).join("");
      if (def.length) h += `<h3>Defines</h3>` + def.map(e => edgeRow(e, e.b)).join("");
      if (acc.length) h += `<h3>Compared with observation</h3>` + acc.map(e => edgeRow(e, e.b)).join("");
    } else {
      const def = inn("define"), bld = out("build"), used = vis.filter(e => e.kind === "account" && (e.on || []).includes(n.id));
      if (def.length) h += `<h3>Defined by</h3>` + def.map(e => edgeRow(e, e.a)).join("");
      if (bld.length) h += `<h3>Taken over by</h3>` + bld.map(e => edgeRow(e, e.b)).join("");
      if (used.length) h += `<h3>Accounts evaluated on these states</h3><div class="chips">${used.map(e => `<button class="chip" data-edge="${e.id}">${stIcon(e.st, e.pred, 15)}${mk(byId[e.b].label)}</button>`).join("")}</div>`;
      h += `<p class="hint" style="margin-top:10px">No observable is connected to this node. It is reached only through a model.</p>`;
    }
    if (later) h += `<p class="hint">${later} more connection${later > 1 ? "s" : ""} appear${later > 1 ? "" : "s"} later in the note.</p>`;
    h += srcList(n.refs);
    h += `<p style="margin:12px 0 0"><button class="lnk" data-goto="${n.step}">Show where the text introduces it (${where(n.step)})</button></p>`;
  } else if (selEdge){
    const e = eById[selEdge], a = byId[e.a], b = byId[e.b];
    h += `<span class="badge line">Edge</span>`;
    if (e.kind === "account"){
      h += `<h2 style="display:flex;gap:8px;align-items:flex-start">${stIcon(e.st, e.pred, 22)}<span>${mk(a.label)} ${ST_TEXT[e.st]} “${mk(b.label)}”</span></h2>`;
      h += `<div class="kv">${e.y} · ${ST_WORD[e.st]}${e.pred ? " · stated before it was observed" : ""}</div>`;
    } else if (e.kind === "define"){
      h += `<h2>${mk(a.label)} defines “${mk(b.label)}”</h2><div class="kv">${a.year} · operation on the state space: <span class="oplbl">${e.op}</span></div>`;
    } else if (e.kind === "motivate"){
      h += `<h2>“${mk(a.label)}” motivates ${mk(b.label)}</h2><div class="kv">observed ${a.year} · model ${b.year}</div>`;
    } else {
      h += `<h2>${mk(b.label)} builds on “${mk(a.label)}”</h2><div class="kv">state space of ${a.year} · model of ${b.year}</div>`;
    }
    h += `<p class="desc">${mk(e.d)}</p>`;
    h += `<h3>Ends</h3><div class="chips">${chip(e.a)}${chip(e.b)}</div>`;
    if (e.on && e.on.length) h += `<h3>Evaluated on</h3><div class="chips">${e.on.map(chip).join("")}</div><p class="hint" style="margin-top:6px">The state space enters through the model. No edge joins it to the observable.</p>`;
    h += `<p style="margin:12px 0 0"><button class="lnk" data-goto="${e.step}">Show where the text states it (${where(e.step)})</button></p>`;
  } else { card.classList.remove("open"); return; }
  cardBody.innerHTML = h; cardBody.scrollTop = 0;
  const leftSide = selected ? byId[selected].L === "S" : (eById[selEdge].kind === "define" || eById[selEdge].kind === "build");
  card.classList.toggle("left", !!leftSide);
  card.classList.add("open");
}
function delegated(e){
  const t = e.target.closest("[data-sel],[data-edge],[data-goto],[data-ref],[data-node]");
  if (!t) return false;
  if (t.dataset.node) select(t.dataset.node);
  else if (t.dataset.sel) select(t.dataset.sel);
  else if (t.dataset.edge) selectEdge(t.dataset.edge);
  else if (t.dataset.goto != null && t.dataset.goto !== "") scrollToPara(+t.dataset.goto);
  else if (t.dataset.ref) showRef(t.dataset.ref);
  return true;
}
cardBody.addEventListener("click", delegated);
reader.addEventListener("click", delegated);
reader.addEventListener("keydown", e => { if ((e.key === "Enter" || e.key === " ") && e.target.classList && e.target.classList.contains("term")){ e.preventDefault(); select(e.target.dataset.node); } });
$("#cardX").onclick = () => closeCard();
document.addEventListener("keydown", e => { if (e.key === "Escape") closeCard(); });

/* ===================== controls ===================== */
$("#prev").onclick = () => scrollToPara(Math.max(-1, Math.min(step, NK - 1) - 1));
$("#next").onclick = () => scrollToPara(Math.min(NK - 1, step + 1));
$("#wholeBtn").onclick = function(){
  whole = !whole; this.setAttribute("aria-pressed", whole);
  update(); if (selected || selEdge) renderCard();
  if (whole) fitWhole(650); else follow(650);
};
$("#autofit").onchange = function(){ if (this.checked) follow(500); };
keyBtn.onclick = () => { legendPinned = !legendShown(); update(); };

const copyBtn = document.getElementById("copyData");
if (copyBtn) copyBtn.onclick = () => {
  const out = {schema:"gen-epistemic-network/atomic-2", version:"2.0", previous:"https://tahmeedhossain.github.io/GEN_Atomic_Model/v1.0/",
    nodes:NODES.map(n => ({id:n.id, layer:n.L, label:n.label, sub:n.sub, year:n.year, when:n.yl, type:n.ty, quantum:!!n.q, description:n.d, formulas:n.f, refs:n.refs, paragraph:n.step, section:n.sec + 1})),
    edges:EDGES.map(e => ({id:e.id, from:e.a, to:e.b, kind:e.kind, status:e.st, operation:e.op, predicted:!!e.pred, year:e.y, on:e.on, description:e.d, paragraph:e.step, section:e.sec + 1})),
    sections:SECS.map(s => ({years:s.years, title:s.title, paragraphs:s.paras.map(p => p.t), equations:s.eqs})), references:REFS};
  const msg = document.getElementById("copyMsg"), txt = JSON.stringify(out, null, 1);
  const done = ok => { msg.textContent = ok ? "Copied." : "Copying is not available in this view."; };
  try { navigator.clipboard.writeText(txt).then(() => done(true), () => done(false)); } catch (err) { done(false); }
};

window.addEventListener("resize", () => { computeStep(); follow(0); });
renderRail();
update();
fitTop(0);
computeStep();
window.__gen = {step:() => step, stats:() => statsAt(lim()), view:() => { const t = d3.zoomTransform(svg.node()); return {k:t.k, x:t.x, y:t.y}; }};
})();
