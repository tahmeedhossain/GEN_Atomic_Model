# Data

Each file is written by `scripts/export_data.js` from `src/<version>/data.js`, the same source that the page of that version is built from, so it holds exactly what readers see. The fields are those of the "Copy the graph data as JSON" button on each page, plus the list of paragraphs and the statistics.

| File | Version | Contents |
|---|---|---|
| `v1.0_atomic_model_graph.json` | v1.0 | 12 sections, 54 paragraphs, 59 nodes, 102 edges, 86 references. Schema `gen-epistemic-network/atomic-1` |
| `v2.0_atomic_model_graph.json` | v2.0 | 16 sections, 78 paragraphs, 77 nodes, 148 edges, 128 references. Schema `gen-epistemic-network/atomic-2` |
| `statistics.json` | both | counts, structural checks, years from each observation to its first full account, and the differences between the versions |

## Fields of a graph file

- `nodes[]`: `id`; `layer` (`O` observable, `M` model, `S` state space); `label`; `sub` (second line of a model or state space); `year`; `when` (date and people, as text); `type` (state spaces only: `discrete` or `continuous`); `quantum` (true if the node contains Planck's constant); `description`; `formulas`; `refs` (keys into `references`); `paragraph` (index of the paragraph that introduces the node); `section`.
- `edges[]`: `id` (`from>to`); `from`; `to`; `kind` (`motivate`: observable to model; `account`: model to observable; `define`: model to state space; `build`: state space to model); `description`; `paragraph` (index of the paragraph that states the edge); `section`. Account edges also have `status` (`ok` full, `partial`, `fail`), `year`, `on` (the state spaces the account is evaluated on) and `predicted` (true if the model made the statement before the observation). Define edges have `operation` (`NEW`, `EXTEND`, `RESTRICT`, `MERGE`, `REPLACE`, `REFINE`, `SPLIT`, `RELABEL`, `COMPOSE`).
- `sections[]`: `index` (from 1); `years`; `short`; `title`; `first_paragraph`; `paragraphs` (the text with its markup); `equations`.
- `paragraphs[]`: `index` (from 0, as on the page); `section`; `text` (plain); `nodes_mentioned`; `edges_stated`; `references`.
- `references`: by key, `c` (the citation), `v` (1 if checked against the source or a catalogue record, 0 if cited from memory) and `n` (a note, where only part of the entry was checked).
- `statistics`: the entry of this version in `statistics.json`.

Markup in the section text: `[[id|words]]` marks the words that stand for node `id`; `{key}` is a citation; `*words*` is italic; `x^2` is a superscript and `x_y` a subscript of one character.

A node appears at its first mention. An edge appears at the paragraph that states it, which is never earlier than the first mention of either of its ends.

## Fields of `statistics.json`

- `versions.<id>`: `sections`, `paragraphs`, `words`; `nodes` and `edges` by kind; `accounts` by status; `operations` (how often each operation defines a state space); `state_spaces` (discrete, continuous); `open_at_end` (observables with no full account); `references` (total, checked, from memory); `checks` (the four structural checks, each with `holds`, `count` and, where it applies, `of`); `years_to_first_full_account` (for every observable: the year observed, the year and model of its first full account, and the years between).
- `diff_v1.0_to_v2.0`: nodes and edges added, removed and changed; sections added and removed by title; paragraphs unchanged, changed and new; observables closed and still open; references added and newly checked.
