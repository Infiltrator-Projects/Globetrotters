# Globetrotters

Digital recreation of the 1984 Irwin Toy travel board game. The repository is the canonical development location.

## Current priority: original board routes

The previous downloadable 0.3.0 browser playtest uses reconstructed geography and card effects. It must not be represented as a faithful original. The existing playtest source archive has not yet been imported here.

Recover the Irwin board as a graph of individual playable spaces, preserving original labels, location types, overland connections, and cruise islands. Do not infer an original edge from geography or airline tickets. A dice roll is a bound on the number of overland edges, not an exact movement requirement. Water routes are separate, two-turn journeys.

`research/original-routes.json` records source-backed edges and movement constraints independently of the synthetic playtest graph. Unknowns must remain unknown until authenticated; incomplete data is not a playable original map. Alternative printings are comparison evidence until their topology is verified.

Primary sources: [demonstration booklet](https://www.houseofgames.ca/Rules/Globetrotters_(1)_Rules.html), [official rules](https://www.houseofgames.ca/Rules/Globetrotters_(2)_Rules.html), [component inventory](https://magisterrex.wordpress.com/2011/06/22/whats-in-that-game-box-globetrotters-irwin-toy-1984/).
