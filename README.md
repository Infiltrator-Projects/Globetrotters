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

## 0.4.2 visual playtest

Open `playtest/Globetrotters.html` in a desktop browser. It is self-contained, including the owner-provided board and component photographs. Classic presentation is the default; both palettes share identical game rules. The board-photo tab is a reference viewer, not an interactive rules map. The playable map retains the provisional 0.3.0 graph, city categories and Adventure effects. The detailed 0.3.1 Natural Earth vector geography and its 177 coloured geographic shapes, coastlines, country boundaries, Adventure panels, Travel Agent and Jackpot are restored, using the same projection for all playable locations. This is modern reference geography, not verified 1984 borders. Original photographs remain available separately in the board-photo view. Both Adventure deck backs, all 70 playable airline tickets and the traveller's cheque use clean, scalable SVG artwork; both ticket endpoints are upright. The Jakarta/Kinshasa sample uses its photographed historical names and colours, while the other ticket designs use reconstructed continent colours rather than claiming exact original art. The artwork is a digital reconstruction, not a verified reproduction of every original card face. CI must validate every geographic path and all four printed panels, in addition to existing controls and gameplay. The original memory chart is recorded separately pending rules-data updates.

Build: `node playtest/build.js`. Test: `node playtest/rules_test.js`, `node playtest/test.js`, and `python playtest/browser_test.py` (Python Playwright with Chromium installed).

Verification gates: targeted rule tests, seeded AI games, all 177 geographic paths and four printed panels, every route, all 140 nodes, original photograph, digital component art, upright and unclipped text on all 70 tickets, zoom, labels and gameplay startup. Extended local browser tests cover save/load, palette switch, human work/pass and AI progression. No engine or gameplay dataset changes in this visual revision.

## 0.6.0 — digital board presentation

The 0.5.0 owner-photo-traced board, with 352 individual spaces, 351 land connections and 34 cruise stops, is now the canonical playable board. Its route dataset and rules engine are unchanged by 0.6.0. The presentation adds ten City Key tokens and six live Continent Key plaques (FREE, P1–P6, POT), visually differentiated City Key and Continental City markers, player Key trays and grouped ownership displays, animated Key pickup, money and Memory feedback, and a readable Adventure reveal. All graphical state is derived from the game engine. The original Adventure card transcription and independent verification of board routes remain outstanding. The photographed component presentation from 0.5.0 is retained; the separate vector card experiments remain in the source tree. Playtest version 0.6.0 retains compatibility with 0.5.0 saves; older route layouts are not compatible. Build using `npm run build:playtest`; test using `npm run test:game` and `node playtest/browser_test.js` (Playwright Chromium required).

## 0.7.0 — 3D tabletop

The default view is a CSS 3D tabletop with true faceted upright pawns, board thickness, raised Key tiles, lighting and shadows. Camera modes include tabletop, close angle and overhead, with rotation, zoom and focus/follow controls. The SVG surface remains interactive and the original board and 0.6.0 engine are byte-for-byte unchanged. No external runtime or network assets are required. The original photo remains a reference view. Original Adventure transcription and final route verification are outstanding. Native Godot/WebGL rendering is not claimed.

## 0.11.0 — World travel edition

Original-position raised vector decks, illustrated Adventure effect cards, interactive two-destination ticket selection, arbitrary distinct player colours saved with the game, measured collision-free city label placement, high-density SVG rendering, camera tracking and click-through event feedback. Original Adventure wording and independent board route verification remain outstanding. No changes to the route graph or rule outcomes.

## 0.12.0 — Travel Desk Edition

Direct selectable ticket halves and destination search, a tabbed travel binder for inventory, journal, Keys, rules, legend and settings, prominent player balances and Find on map controls, smooth globe-topped pawns and labelled City Key plaques. The board graph and game rules are unchanged. Local Chromium regression passed, including all 140 city labels and 10 City Key plaques without detected overlaps, direct flight, camera movement and binder tabs. All 13 rules tests and 60 simulated games passed. Some automated UI actions use DOM activation due to the software-renderer compositor. Original Adventure wording and independent route review remain outstanding.

An initial Electron desktop shell is included. With Node and npm installed, run `npm install` and `npm start` from the repository root; `npm run package:win` builds a Windows portable executable and `npm run package:linux` targets AppImage. Desktop runtime installation, compilation and testing have not been performed in the local build environment. This is a standalone application window using an embedded web renderer, not yet a native game-engine port.
