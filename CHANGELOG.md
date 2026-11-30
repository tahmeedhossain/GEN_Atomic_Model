# Changelog

Both versions stay online at their own address and are not edited after release. Known issues in an earlier version are documented here instead of being fixed in place. Structural differences between the versions are computed from the data (`data/statistics.json`, key `diff_v1.0_to_v2.0`).

## v2.0: To the electron with spin (latest), 2026-11-30

Range: 1662 to 1927. 16 sections, 78 paragraphs, 77 nodes, 148 edges.

**New sections**

- 13, *A formula with half-integers* (1920–1923): Landé's g-formula, entered as an observable, and the magnetic core model of Heisenberg and Landé. The core model accounts for the formula only in part: its vector arithmetic gives g = 1.875, 0.875, 1.344 for the sodium terms where the measured values are 2, 2/3, 4/3.
- 14, *The half-unit moves to the electron* (1924–1925): Pauli's test of the core by the relativistic factor of the inner electrons, the two-valued electron with four quantum numbers, and the exclusion principle after Stoner.
- 15, *The fourth number as a spin* (1925–1926): the spinning electron of Uhlenbeck and Goudsmit, and Thomas's factor.
- 16, *State vectors and a spin factor* (1925–1927): quantum mechanics replaces orbits by state vectors; Heisenberg and Jordan, then Pauli, compose it with the spin. Landé's formula is derived, and with it the anomalous Zeeman patterns, the Paschen–Back limit and the hydrogen doublet; the two beam experiments are read as spin.

**Graph**

- 18 nodes added: 6 observables (alkali doublets, rules of the Zeeman types, Paschen–Back effect, factor 2 of magnetised iron, Landé's g-formula, hydrogen beam in two branches), 6 models (magnetic core, two-valued electron, exclusion principle, spinning electron, quantum mechanics, quantum mechanics with spin) and 6 state spaces.
- 46 edges added: 12 motivates, 21 accounts for, 6 defines, 7 builds on.
- No node or edge of v1.0 is removed or rewired. One node description is changed, that of the anomalous Zeeman patterns (see the note under v1.0).
- A ninth operation on state spaces, COMPOSE, used three times: core and electron (1923), orbit and spin (1925), and the tensor product of orbital states with a spin space (1926). The other new state spaces come from RELABEL, RESTRICT and REPLACE.
- Closed: the periodic law (1925, exclusion principle), the anomalous Zeeman patterns (1926, quantum mechanics with spin), the two beams of Stern and Gerlach (1927). Still open: helium.

**Earlier sections**

- Section 4 gains a paragraph on the paired lines of the alkalis (Rydberg 1890).
- Section 5 gains Preston's rule (1899) and Runge's rule (1907).
- Section 11 gains a paragraph on the Paschen–Back effect (1912) and on the gyromagnetic experiments (1915 to 1919); its range now starts in 1912.
- Section 12 is rewritten as the hinge to the new sections (*The open ends of 1923*, formerly *What stayed open*).
- 48 of the 54 paragraphs of v1.0 are unchanged.

**Page**

- The last section recomputes eight arithmetic statements of sections 13 to 16 with exact fractions when the page loads and compares them with the text.
- The last section also states, computed from the data, that the text adds six models and six state spaces and no observable between Landé's formula and the hydrogen beam.
- The view no longer shrinks below a readable scale on wide screens when a paragraph reaches observables far up the graph. On narrow screens the last section shows the end of the graph at full width.
- Long equation lines wrap; four section labels in the rail are shortened.

**References**

- 128 references, 72 of them checked against the source or a catalogue record. Landé 1923 and Uhlenbeck and Goudsmit 1925, cited from memory in v1.0, are now checked.

**Known limits**

- Helium stays open: its account needs a state space for two electrons with exchange symmetry.
- 56 references are cited from memory and marked with an open dot. Among the new ones these are the volume and page of Pauli 1923, of Landé 1921 Part II and of Stoner 1924; the original papers of Preston 1899 and Runge 1907; Hylleraas 1929; and von Neumann 1927. Pauli's Nobel lecture was checked only through excerpts in other sources.
- The symmetry language, the letters l, s and j and the notation L²(R³) ⊗ C² are modern; the papers of 1921 to 1926 use other symbols.

## v1.0: Boyle to Bohr and Sommerfeld, 2026-11-29

Range: 1662 to 1925. 12 sections, 54 paragraphs, 59 nodes (29 observables, 15 models, 15 state spaces), 102 edges.

- Air as a collection of particles (Newton, Bernoulli); Dalton's atoms; Avogadro's molecules; regularities without a model; Zeeman's splitting and the electron; Planck's quantum; Thomson's atom; Rutherford's nucleus; Bohr's stationary states; Sommerfeld's ellipses and the relativistic fine structure; the atom in magnetic and electric fields; what stayed open.
- Eight operations on state spaces: NEW, EXTEND, RESTRICT, MERGE, REPLACE, REFINE, SPLIT, RELABEL.
- Four observables open at the end: the periodic law, the anomalous Zeeman patterns, the Stern–Gerlach beams on their later reading, and helium.
- Two points where the note departs from the usual short account: an external field breaks the rotational symmetry explicitly, not spontaneously; and the normal Zeeman triplet was explained by Lorentz's model within days of its observation, so only the anomalous patterns were left without a model.
- 86 references, 31 of them checked.

Known issue, kept as published: the description of the node *Anomalous Zeeman patterns* says that the patterns were "explained only with electron spin in 1925". Spin was proposed in 1925; the derivation of the patterns is of 1926 (Heisenberg and Jordan). v2.0 says so.

## The pages here and the first drafts

Both versions were first written as private pages on the dates above. The pages in this repository have the same text, data and engine, with three differences: a version button in the header, which on v2.0 replaces the small version label beside the title and on v1.0 comes with the notice that a newer version exists; a page title that carries the version; and, in v2.0, a link to v1.0 and a `previous` field in the exported JSON that point to this site.
