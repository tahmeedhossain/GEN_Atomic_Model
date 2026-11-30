/* Structural checks on one version of the atomic-model graph.
   Run from the repository root:  node scripts/check_graph.js v2.0          (prints statistics and warnings)
                                  node scripts/check_graph.js v2.0 --json   (statistics and waiting times as JSON)
   Exits with code 1 if any check fails. The same rules are recomputed by the page itself when it loads. */
const VERSION = process.argv.slice(2).find(a => /^v\d/.test(a)) || "v2.0";
const DATA = require("../src/" + VERSION + "/data.js");
const errs = [], warn = [];
const byId = {};
DATA.nodes.forEach(n => { if (byId[n.id]) errs.push("duplicate node " + n.id); byId[n.id] = n; });

const KIND = {OM:"motivate", MO:"account", MS:"define", SM:"build"};
const edges = DATA.edges.map(e => ({...e, id: e.a + ">" + e.b}));
const eById = {};
edges.forEach(e => {
  if (eById[e.id]) errs.push("duplicate edge " + e.id);
  eById[e.id] = e;
  if (!byId[e.a] || !byId[e.b]) { errs.push("edge with unknown end " + e.id); return; }
  e.kind = KIND[byId[e.a].L + byId[e.b].L];
  if (!e.kind) errs.push("edge joins layers " + byId[e.a].L + ">" + byId[e.b].L + ": " + e.id);
  if (e.kind === "account") {
    if (!["ok","partial","fail"].includes(e.st)) errs.push("account edge without status " + e.id);
    if (!e.y) errs.push("account edge without year " + e.id);
    (e.on || []).forEach(s => { if (!byId[s] || byId[s].L !== "S") errs.push("bad 'on' state in " + e.id); });
    if (!e.on || !e.on.length) errs.push("account edge without states " + e.id);
  } else if (e.st) errs.push("status on a non-account edge " + e.id);
  if (e.kind === "define" && !e.op) errs.push("define edge without operation " + e.id);
  if (e.kind !== "define" && e.op) errs.push("operation on a non-define edge " + e.id);
  if (!e.d) errs.push("edge without description " + e.id);
});

/* text */
const paras = [];
const cited = new Set();
DATA.sections.forEach((s, si) => s.paras.forEach(p => {
  const k = paras.length;
  const nodes = [];
  let m; const re = /\[\[(\w+)\|([^\]]+)\]\]/g;
  while ((m = re.exec(p.t))) { if (!byId[m[1]]) errs.push("mention of unknown node " + m[1]); nodes.push(m[1]); }
  const rc = /\{(\w+)\}/g;
  while ((m = rc.exec(p.t))) { if (!DATA.refs[m[1]]) errs.push("unknown citation " + m[1]); cited.add(m[1]); }
  const es = (p.e || "").split(/\s+/).filter(Boolean);
  es.forEach(id => { if (!eById[id]) errs.push("paragraph lists unknown edge " + id); });
  paras.push({k, sec: si, nodes, edges: es});
}));
DATA.nodes.forEach(n => {
  const p = paras.find(p => p.nodes.includes(n.id));
  if (!p) errs.push("node never mentioned " + n.id); else { n.step = p.k; n.sec = p.sec; }
  (n.refs || []).forEach(r => { if (!DATA.refs[r]) errs.push("unknown ref " + r + " on " + n.id); cited.add(r); });
  const lim = {O:28, M:25, S:24}[n.L];
  if (n.label.length > lim) errs.push(`label too long (${n.label.length} > ${lim}): ${n.id} "${n.label}"`);
  if (n.sub && n.sub.length > 30) errs.push("sub-label too long: " + n.id);
  if (n.L !== "O" && !n.sub) errs.push("missing sub-label " + n.id);
  if (n.L === "S" && !["continuous","discrete"].includes(n.ty)) errs.push("state without type " + n.id);
  if (!n.d) errs.push("node without description " + n.id);
});
edges.forEach(e => {
  const ps = paras.filter(p => p.edges.includes(e.id));
  if (ps.length !== 1) errs.push(`edge listed in ${ps.length} paragraphs: ${e.id}`);
  else {
    e.step = ps[0].k;
    if (byId[e.a].step > e.step || byId[e.b].step > e.step) errs.push("edge stated before its ends are introduced: " + e.id);
  }
  (e.refs || []).forEach(r => { if (!DATA.refs[r]) errs.push("unknown ref on edge " + e.id); cited.add(r); });
});
Object.keys(DATA.refs).forEach(k => { if (!cited.has(k)) warn.push("reference never cited: " + k); });

/* the structural rules */
const S = DATA.nodes.filter(n => n.L === "S"), M = DATA.nodes.filter(n => n.L === "M"), O = DATA.nodes.filter(n => n.L === "O");
const count = k => edges.filter(e => e.kind === k).length;
S.forEach(s => {
  const defs = edges.filter(e => e.kind === "define" && e.b === s.id);
  if (defs.length !== 1) errs.push(`state ${s.id} has ${defs.length} defining edges`);
  const into = edges.filter(e => e.b === s.id && byId[e.a].L !== "M");
  if (into.length) errs.push("state with an incoming edge that is not from a model: " + s.id);
});
const os = edges.filter(e => (byId[e.a].L === "O" && byId[e.b].L === "S") || (byId[e.a].L === "S" && byId[e.b].L === "O"));
if (os.length) errs.push("observable–state edges present: " + os.map(e => e.id).join(", "));
const noM = edges.filter(e => byId[e.a].L !== "M" && byId[e.b].L !== "M");
if (noM.length) errs.push("edges with no end in the model layer: " + noM.length);
DATA.nodes.forEach(n => { if (!edges.some(e => e.a === n.id || e.b === n.id)) errs.push("isolated node " + n.id); });
M.forEach(m => { if (!edges.some(e => e.kind === "motivate" && e.b === m.id)) warn.push("model with no motivating observable: " + m.id); });
edges.filter(e => e.kind === "account").forEach(e => {
  const ok = e.on.every(s => edges.some(x => (x.kind === "define" && x.a === e.a && x.b === s) || (x.kind === "build" && x.a === s && x.b === e.a)
    || (x.kind === "define" && x.b === s && edges.some(y => y.kind === "build" && y.a === s))));
  if (!ok) warn.push("account uses a state its model neither defines nor builds on: " + e.id);
});

/* statistics */
const acc = edges.filter(e => e.kind === "account");
const st = s => acc.filter(e => e.st === s).length;
const open = O.filter(o => !acc.some(e => e.b === o.id && e.st === "ok")).map(o => o.id);
const ops = {};
edges.filter(e => e.kind === "define").forEach(e => ops[e.op] = (ops[e.op] || 0) + 1);
const lat = O.map(o => {
  const oks = acc.filter(e => e.b === o.id && e.st === "ok").sort((x, y) => x.y - y.y);
  return {id: o.id, obs: o.y, first: oks[0] ? oks[0].y : null, by: oks[0] ? oks[0].a : null, pred: oks[0] ? !!oks[0].pred : false,
          wait: oks[0] ? oks[0].y - o.y : null};
});
const words = DATA.sections.reduce((a, s) => a + s.paras.reduce((b, p) => b + p.t.replace(/\[\[\w+\|/g, "").replace(/\{\w+\}/g, "").split(/\s+/).length, 0), 0);
const stats = {
  sections: DATA.sections.length, paragraphs: paras.length, words,
  nodes: DATA.nodes.length, O: O.length, M: M.length, S: S.length,
  edges: edges.length, motivate: count("motivate"), account: count("account"), define: count("define"), build: count("build"),
  ok: st("ok"), partial: st("partial"), fail: st("fail"), predicted: acc.filter(e => e.pred).length,
  observableState: os.length, open, operations: ops,
  discreteStates: S.filter(s => s.ty === "discrete").length, quantumNodes: DATA.nodes.filter(n => n.q).length,
  refs: Object.keys(DATA.refs).length, refsChecked: Object.values(DATA.refs).filter(r => r.v).length
};
if (process.argv.includes("--json")) { console.log(JSON.stringify({stats, latency: lat}, null, 1)); }
else {
  console.log(stats);
  console.log("longest waits:", lat.filter(l => l.wait !== null).sort((a, b) => b.wait - a.wait).slice(0, 8).map(l => `${l.id} ${l.obs}→${l.first} (${l.wait}) by ${l.by}`));
  warn.forEach(w => console.log("WARN", w));
}
if (errs.length) { errs.forEach(e => console.error("ERROR", e)); process.exit(1); }
else if (!process.argv.includes("--json")) console.log("all structural checks pass");
