/* Write each version's graph as JSON, and the statistics quoted on the site.

   Run from the repository root:  node scripts/export_data.js

   data/<version>_atomic_model_graph.json   the graph, the text and the references of one version
   data/statistics.json                     counts, checks and waiting times per version; differences between versions

   The JSON has the fields of the "Copy the graph data as JSON" button on each page, plus the list of
   paragraphs with the nodes they introduce and the edges they state. */
const fs = require("fs"), path = require("path"), { execFileSync } = require("child_process");
const ROOT = path.resolve(__dirname, "..");
const SITE = "https://tahmeedhossain.github.io/GEN_Atomic_Model/";
const VERSIONS = [
  { id: "v1.0", schema: "gen-epistemic-network/atomic-1", title: "Atomic model as a growing graph, 1662 to 1925", previous: null },
  { id: "v2.0", schema: "gen-epistemic-network/atomic-2", title: "Atomic model as a growing graph, 1662 to 1927", previous: "v1.0" }
];
const KIND = { OM: "motivate", MO: "account", MS: "define", SM: "build" };
const plain = t => t.replace(/\[\[\w+\|([^\]]+)\]\]/g, "$1").replace(/\s*\{\w+\}/g, "").replace(/\*([^*]+)\*/g, "$1");

function load(v) {
  const file = path.join(ROOT, "src", v.id, "data.js");
  delete require.cache[require.resolve(file)];
  const D = require(file), byId = {};
  D.nodes.forEach(n => { byId[n.id] = n; });
  const paragraphs = [];
  D.sections.forEach((s, si) => s.paras.forEach(p => {
    const nodes = []; p.t.replace(/\[\[(\w+)\|/g, (m, id) => { if (!nodes.includes(id)) nodes.push(id); return m; });
    const refs = []; p.t.replace(/\{(\w+)\}/g, (m, k) => { if (!refs.includes(k)) refs.push(k); return m; });
    paragraphs.push({ index: paragraphs.length, section: si + 1, text: plain(p.t), nodes_mentioned: nodes,
      edges_stated: (p.e || "").split(/\s+/).filter(Boolean), references: refs });
  }));
  const firstMention = id => paragraphs.find(p => p.nodes_mentioned.includes(id));
  const nodes = D.nodes.map(n => { const p = firstMention(n.id);
    return { id: n.id, layer: n.L, label: n.label, sub: n.sub, year: n.y, when: n.yl, type: n.ty, quantum: !!n.q,
      description: n.d, formulas: n.f, refs: n.refs, paragraph: p.index, section: p.section }; });
  const edges = D.edges.map(e => { const id = e.a + ">" + e.b, p = paragraphs.find(q => q.edges_stated.includes(id));
    return { id, from: e.a, to: e.b, kind: KIND[byId[e.a].L + byId[e.b].L], status: e.st, operation: e.op, predicted: !!e.pred,
      year: e.y, on: e.on, description: e.d, paragraph: p.index, section: p.section }; });
  let first = 0;
  const sections = D.sections.map((s, i) => { const o = { index: i + 1, years: s.years, short: s.short, title: s.title,
      first_paragraph: first, paragraphs: s.paras.map(p => p.t), equations: s.eqs }; first += s.paras.length; return o; });
  const checked = JSON.parse(execFileSync("node", [path.join(__dirname, "check_graph.js"), v.id, "--json"], { encoding: "utf8" }));
  return { D, byId, nodes, edges, sections, paragraphs, stats: checked.stats, latency: checked.latency };
}

const out = {}, stat = { site: SITE, versions: {} };
VERSIONS.forEach(v => {
  const g = load(v); out[v.id] = g;
  const S = g.nodes.filter(n => n.layer === "S"), M = g.nodes.filter(n => n.layer === "M");
  const count = k => g.edges.filter(e => e.kind === k).length;
  const oneEnd = g.edges.filter(e => (g.byId[e.from].L === "M") !== (g.byId[e.to].L === "M")).length;
  const sOne = S.filter(s => g.edges.filter(e => e.to === s.id).length === 1 && g.edges.filter(e => e.to === s.id && e.kind === "define").length === 1).length;
  const mMot = M.filter(m => g.edges.some(e => e.kind === "motivate" && e.to === m.id)).length;
  const s = g.stats;
  const summary = {
    sections: s.sections, paragraphs: s.paragraphs, words: s.words,
    nodes: { total: s.nodes, observables: s.O, models: s.M, state_spaces: s.S, containing_h: s.quantumNodes },
    edges: { total: s.edges, motivates: s.motivate, accounts_for: s.account, defines: s.define, builds_on: s.build, observable_state: s.observableState },
    accounts: { full: s.ok, partial: s.partial, failed: s.fail, stated_before_observed: s.predicted },
    operations: s.operations,
    state_spaces: { discrete: s.discreteStates, continuous: s.S - s.discreteStates },
    open_at_end: s.open.map(id => ({ id, label: g.byId[id].label })),
    references: { total: s.refs, checked: s.refsChecked, from_memory: s.refs - s.refsChecked },
    checks: {
      every_edge_has_one_end_in_the_model_layer: { holds: oneEnd === g.edges.length, count: oneEnd, of: g.edges.length },
      every_state_space_has_one_incoming_edge_and_it_is_a_defining_edge: { holds: sOne === S.length, count: sOne, of: S.length },
      edges_joining_an_observable_and_a_state_space: { holds: s.observableState === 0, count: s.observableState },
      every_model_is_motivated_by_an_observable: { holds: mMot === M.length, count: mMot, of: M.length }
    },
    years_to_first_full_account: g.latency.map(l => ({ id: l.id, label: g.byId[l.id].label, observed: l.obs, first_full_account: l.first,
      by: l.by, by_label: l.by ? g.byId[l.by].label : null, years: l.wait, stated_before_observed: l.pred }))
  };
  stat.versions[v.id] = summary;
  const file = `data/${v.id}_atomic_model_graph.json`;
  const doc = { schema: v.schema, version: v.id.slice(1), title: v.title, page: SITE + v.id + "/",
    previous: v.previous ? SITE + v.previous + "/" : null,
    nodes: g.nodes, edges: g.edges, sections: g.sections, paragraphs: g.paragraphs, references: g.D.refs, statistics: summary };
  fs.writeFileSync(path.join(ROOT, file), JSON.stringify(doc, null, 1) + "\n");
  console.log("wrote", file, g.nodes.length, "nodes,", g.edges.length, "edges,", g.paragraphs.length, "paragraphs");
});

/* differences between consecutive versions */
for (let i = 1; i < VERSIONS.length; i++) {
  const a = out[VERSIONS[i - 1].id], b = out[VERSIONS[i].id];
  const aN = new Map(a.nodes.map(n => [n.id, n])), aE = new Map(a.edges.map(e => [e.id, e]));
  const bN = new Map(b.nodes.map(n => [n.id, n])), bE = new Map(b.edges.map(e => [e.id, e]));
  const same = (x, y, keys) => keys.every(k => JSON.stringify(x[k]) === JSON.stringify(y[k]));
  const nodeKeys = ["layer", "label", "sub", "year", "when", "type", "quantum", "description", "formulas", "refs"];
  const edgeKeys = ["kind", "status", "operation", "predicted", "year", "on", "description"];
  const aT = a.sections.map(s => s.paragraphs).flat(), bT = new Set(b.sections.map(s => s.paragraphs).flat());
  const aSet = new Set(aT);
  const aOpen = new Set(a.stats.open), bOpen = new Set(b.stats.open);
  const aR = a.D.refs, bR = b.D.refs;
  stat[`diff_${VERSIONS[i - 1].id}_to_${VERSIONS[i].id}`] = {
    nodes_added: b.nodes.filter(n => !aN.has(n.id)).map(n => ({ id: n.id, layer: n.layer, label: n.label, year: n.year, section: n.section })),
    nodes_removed: a.nodes.filter(n => !bN.has(n.id)).map(n => n.id),
    nodes_changed: b.nodes.filter(n => aN.has(n.id) && !same(n, aN.get(n.id), nodeKeys)).map(n => n.id),
    edges_added: b.edges.filter(e => !aE.has(e.id)).map(e => ({ id: e.id, kind: e.kind, status: e.status, operation: e.operation, section: e.section })),
    edges_removed: a.edges.filter(e => !bE.has(e.id)).map(e => e.id),
    edges_changed: b.edges.filter(e => aE.has(e.id) && !same(e, aE.get(e.id), edgeKeys)).map(e => e.id),
    sections_added: b.sections.filter(s => !a.sections.some(t => t.title === s.title)).map(s => ({ index: s.index, years: s.years, title: s.title, paragraphs: s.paragraphs.length })),
    sections_removed: a.sections.filter(s => !b.sections.some(t => t.title === s.title)).map(s => ({ index: s.index, title: s.title })),
    paragraphs_unchanged: aT.filter(t => bT.has(t)).length,
    paragraphs_of_the_earlier_version_changed_or_dropped: aT.filter(t => !bT.has(t)).length,
    paragraphs_new_or_rewritten: b.sections.map(s => s.paragraphs).flat().filter(t => !aSet.has(t)).length,
    observables_closed: [...aOpen].filter(id => !bOpen.has(id)).map(id => ({ id, label: b.byId[id].label })),
    observables_still_open: [...bOpen].map(id => ({ id, label: b.byId[id].label })),
    references_added: Object.keys(bR).filter(k => !aR[k]).length,
    references_newly_checked: Object.keys(bR).filter(k => aR[k] && !aR[k].v && bR[k].v)
  };
}
fs.writeFileSync(path.join(ROOT, "data/statistics.json"), JSON.stringify(stat, null, 1) + "\n");
console.log("wrote data/statistics.json");
