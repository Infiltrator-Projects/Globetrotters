# Globetrotters

Faithful recreation of the 1984 Irwin Toy game. This repository is the canonical development location.

**Play online:** [Globetrotters](https://infiltrator-projects.github.io/Globetrotters/) (requires the GitHub Pages deployment to be enabled). The website is automatically built and HTTP-tested on main; no local installation, browser command or archive is needed.

**Priority 1: original board, 1:1.** Preserve every printed city, unnamed location, land edge, cruise stop, category, route junction, and board position. No synthetic geography is allowed in the authentic edition. Cross-edition photographs remain comparison evidence, not automatic proof of identity.

- `playtest/Globetrotters.html`: imported playable 0.3.0 reconstruction, not authentic. Its source is split into data, engine, UI and template. Rebuild with `node playtest/build.js`.
- `godot/project.godot`: supplied native Godot 4 prototype, imported with all six original source files unchanged; not runtime-tested or an authenticated board implementation.
- `research/original-routes.json`: partial original-board evidence and movement constraints. Photo-correlated segments await second-pass independent review.
- `research/parker-board-photo-routes.json`: separately maintained Australian printing evidence.
- `src/board-validator.js`: structural evidence checks and strict authentic-release gate. `node tests/board.test.js` validates partial evidence and tests that incomplete boards cannot be released as authentic.

The available photographs are oblique, partly covered by components, or have insufficient resolution. A full flat scan or overlapping detailed photographs of all original board regions are still needed. No claim of complete route recovery or visual fidelity is made. The historical source data is separate from the playable reconstruction.

## 0.4.0 visual playtest

Open `playtest/Globetrotters.html` in a desktop browser. It is self-contained, including the owner-provided board and component photographs. Classic presentation is the default; both palettes share identical game rules. The board-photo tab is a reference viewer, not an interactive rules map. The playable map retains the provisional 0.3.0 graph, city categories and Adventure effects. Its vector coastlines and city positions are approximate traces of the original photograph. The original memory chart is recorded separately pending rules-data updates.

Build: `node playtest/build.js`. Test: `node playtest/rules_test.js`, `node playtest/test.js`, and `python playtest/browser_test.py` (Python Playwright with Chromium installed).

Verification: 13/13 targeted rule tests; 60/60 complete seeded AI games; browser checks for the original photograph, component art, all 140 nodes, zoom, labels, saving/loading, palette switch, human work/pass and AI progression. Browser checked using Chromium set_content because container policy blocks file:// navigation. No engine or gameplay dataset changes in this visual revision.
