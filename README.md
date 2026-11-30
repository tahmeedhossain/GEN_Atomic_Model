# The atomic model as a growing graph

A historical note on the model of the atom, from Boyle's law (1662) to the quantum mechanics of an electron with spin (1927), paired with a graph that grows while you read it. The graph has three columns:

- **Observables**: measured regularities (Boyle's law, the Balmer formula, the anomalous Zeeman patterns).
- **Models**: dated sets of assumptions (Dalton's atoms, Bohr's stationary states, Pauli's exclusion principle).
- **State spaces**: the set of states each model allows (positions and velocities of particles, the orbits (n, k, m), state vectors with a spin factor).

There are four kinds of edge, and each has exactly one end in the model column. An observable **motivates** a model. A model **accounts for** an observable: in full, in part, or not at all. A model **defines** a state space, by a named operation. A later model **builds on** an earlier state space. A node appears at the paragraph that first mentions it, and an edge at the paragraph that states it, so the graph at any point of the reading is exactly what the text has introduced so far.

**Live site:** https://tahmeedhossain.github.io/GEN_Atomic_Model/

## The rule the graph tests

> A state space does not change because of an observation. It changes when a model changes.

Written as a graph, the statement can be checked: no edge joins an observable and a state space, and every state space has exactly one incoming edge, from the model that defines it. Each page recomputes the checks when it loads. For v2.0:

| Check | Result |
|---|---|
| Every edge has exactly one end in the model column | 148 of 148 |
| Every state space has one incoming edge, and it is a defining edge from a model | 21 of 21 |
| Edges that join an observable and a state space | 0 |
| Every model is motivated by at least one observable | 21 of 21 |

The checks hold partly by convention: an account is drawn from the model that gives it, and a state space from the model that defines it. What the history adds is that the convention never had to be broken, and that where it offers a direct test, the observation did not fix the state space:

1. Boyle's law was reproduced by two models with different state spaces, Newton's particles at rest and Bernoulli's particles in motion.
2. Planck had the correct radiation formula in October 1900 and discrete energies only in December, with the derivation.
3. The two beams of Gerlach and Stern were read in 1922 as two orbital orientations and from 1927 as two spin states.
4. Landé's formula for the anomalous Zeeman effect, accurate to about one per cent, was evaluated between 1923 and 1926 on four state spaces in turn (v2.0).
5. The hydrogen doublet of 0.365 cm⁻¹ has two full accounts, of 1916 and of 1926, on state spaces with different labels (v2.0).

An observation can remove a state space, by refuting the model that defines it. In this history it never supplied one.

## Why this exists

Science starts from observations, and observations are made of observables. They hint at the state of the system, which may be a point, a vector, a distribution or something else, without fixing what kind of thing a state is. Hypotheses that survive the loop of observing, proposing and testing against new observations become models: a model says what the states are, what each state implies for the observables, and how states change in time.

A concept graph writes a field in these three layers and gives every edge one stated relation between two nodes. A long history of modelling then becomes a list of small claims that can each be checked on its own: here against the source cited for it and, for eight numerical statements of v2.0, by arithmetic that the page repeats when it loads. This repository applies the method to one theory as it changes with new discoveries.

It is part of the Great Epistemic Network project, which has three aims:

1. **Generate research ideas automatically.** Once a field is written as a concept graph, its gaps can be listed by a program: observables with no full account, accounts marked partial or failed, state spaces that no later model builds on. For the settled physics of this release that list checks the note rather than setting an agenda; the same method is applied to open questions in the releases on [quantum foundations](https://tahmeedhossain.github.io/GEN_GPT_Level/) and [quantum resource theories](https://tahmeedhossain.github.io/GEN_QRT_Level/).
2. **Make reviewing a field easy.** Every node and edge has a stable identifier, a date, a written description and the paragraph that introduces it, so a reviewer can point to the exact claim they question. Versions are kept, so every change can be traced.
3. **See a field through its review.** The graph is the review: reading the history and watching the graph grow are one activity, as in the companion releases on [electromagnetism](https://tahmeedhossain.github.io/GEN_epistemic_evolution/) and [particle physics](https://tahmeedhossain.github.io/GEN_HEP/).

## Versions

| Version | Address | What it is |
|---|---|---|
| **v2.0** (latest) | [`v2.0/`](https://tahmeedhossain.github.io/GEN_Atomic_Model/v2.0/) | 1662 to 1927. Adds four sections that follow the anomalous Zeeman patterns to their full account: Landé's formula and the magnetic core, Pauli's fourth quantum number and the exclusion principle, spin, and quantum mechanics with a spin factor. One observable is left open (helium). |
| v1.0 | [`v1.0/`](https://tahmeedhossain.github.io/GEN_Atomic_Model/v1.0/) | 1662 to 1925. From Boyle's law to the Bohr–Sommerfeld atom in external fields. Ends with four observables open. |

[`latest/`](https://tahmeedhossain.github.io/GEN_Atomic_Model/latest/) always opens the newest version. See [CHANGELOG.md](CHANGELOG.md) for what changed and why.

**Switching versions.** Every page has a *Version* button in its header that lists the versions with a one-line summary. The earlier version shows a notice with a link to the newest one. [Compare versions](https://tahmeedhossain.github.io/GEN_Atomic_Model/compare.html?a=v1.0&b=v2.0) shows the two side by side.

## Numbers

| | v1.0 | v2.0 |
|---|---|---|
| Sections, paragraphs | 12, 54 | 16, 78 |
| Nodes (observables, models, state spaces) | 59 (29, 15, 15) | 77 (35, 21, 21) |
| Edges (motivates, accounts for, defines, builds on) | 102 (27, 46, 15, 14) | 148 (39, 67, 21, 21) |
| Accounts: full, partial, failed | 30, 6, 10 | 43, 10, 14 |
| State spaces: discrete, continuous | 10, 5 | 14, 7 |
| Observables open at the end | 4 | 1 |
| References (checked against a source) | 86 (31) | 128 (72) |

v2.0 adds 18 nodes and 46 edges to v1.0 and removes or rewires none. Every number here is computed by the scripts below and stored in [`data/statistics.json`](data/statistics.json), together with the years from each observation to its first full account and the differences between the versions.

## Repository layout

```
index.html            landing page: the rule, versions and what changed, what is checked, files
compare.html          the two versions side by side
latest/               redirect to the newest version
v1.0/ v2.0/           the versions, each a single self-contained page
assets/versions.js    the version switcher and the notice on the earlier version
versions.json         machine-readable list of versions, addresses and data files
data/                 each version's graph, text and references as JSON, plus statistics.json (see data/README.md)
src/v1.0/ src/v2.0/   sources of the pages: data.js, engine.js, style.css, template.html
scripts/              page build, structural checks, data export, arithmetic checks, landing-page build
```

## Reproduce

Python 3 and Node.js are enough; no packages are needed.

```bash
python3 scripts/build_pages.py     # v1.0/index.html and v2.0/index.html from src/
node scripts/check_graph.js v1.0   # structural checks and statistics of one version
node scripts/check_graph.js v2.0
node scripts/export_data.js        # data/*.json, including statistics.json
node scripts/physics_checks.js     # the arithmetic of sections 13 to 16 of v2.0
python3 scripts/build_site.py      # index.html, versions.json and latest/ from the statistics
```

To change the graph or the text, edit `src/<version>/data.js` and run the commands above. `check_graph.js` stops if an edge has no end in the model column, if a state space does not have exactly one defining edge, if an edge is stated before both of its ends have been introduced, or if a node is never mentioned in the text. It warns if a reference is never cited.

## What is checked and what is not

- **Structure.** Recomputed by each page on load and by `scripts/check_graph.js`.
- **Arithmetic.** v2.0 recomputes eight statements with exact fractions on load and compares them with its text: Landé's factors for the sodium terms (2, 2/3, 4/3), the four and six Zeeman components of the D lines, the strong-field triplet, the values the unaltered vector model gives (1.875, 0.875, 1.344), the shell sizes 2n², Pauli's relativistic factor at Z = 80 (0.812) and the hydrogen doublet (0.365 cm⁻¹).
- **References.** v2.0 lists 128 references. 72 were checked against the source or a catalogue record while the note was prepared and carry a filled dot on the page. 56 are standard citations given from memory and carry an open dot. They should be checked before the note is cited.
- **Encoding choices.** An account mark records the status at the time, with later revisions noted in its description. Landé's formula is entered as an observable because it was obtained from the spectra. The symmetry language, the letters l, s and j and the notation for the quantum state spaces are modern. These and other choices are listed in the last section of each page.
- **Not covered.** Helium is left open: its account needs a state space for two electrons with exchange symmetry. The graph stops before Dirac's equation. Evidence for molecules after 1860, such as Brownian motion, is left out.

## Licence, citation and authorship

Released under the MIT licence; see [LICENSE](LICENSE). To cite, use [CITATION.cff](CITATION.cff).

Author: Tahmeed Hossain, Department of Theoretical Physics, University of Dhaka. The note, the graph and the site were generated with an AI system (Claude, Anthropic) at the author's direction and have not been peer reviewed; the author is responsible for the content. Corrections and additions are welcome as issues or pull requests.
