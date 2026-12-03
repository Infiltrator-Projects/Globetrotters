# Board artwork — visual quality requirements

The owner rejected the poor visual quality of the placeholder and v0.3.1 vector redraw. The requirement is professional, attractive, polished board-game artwork, not a crude map or a dashboard. Use high-quality raster artwork for the visible board rather than the rejected vector appearance. Modern geographic artwork is permitted; the choice of geographic source and internal rendering techniques must serve visual quality and accurate gameplay, not impose an unnecessary artistic restriction.

Classic Edition must faithfully reproduce the original physical 1984 Irwin board's appearance. Adventure Edition may use a more colourful modern visual treatment. Both must preserve the original board's gameplay and routes. Keep interactive hit areas and game state separate from artwork and register them against verified board coordinates. Do not claim authentic reproduction until the original sources and alignment have been checked. The v0.3.1 redraw is rejected, not a completed visual milestone. Preserve historical commits and releases.

Visual acceptance requires inspecting the actual rendered board at normal playing size, not just passing browser startup or counting rendered shapes.

## Historical record of the rejected experiment

# Board artwork

The 1984 Irwin reference shows individually coloured countries, a blue ocean, region-specific Adventure card spaces, a green Jackpot circle, and travel-agent space. The 94 × 56 cm board dimensions are documented at https://magisterrex.wordpress.com/2011/06/22/whats-in-that-game-box-globetrotters-irwin-toy-1984/ . The visual reference is https://www.etsy.com/listing/1890811710/english-1984-globetrotters-board-game-of .

This revision is an original vector redraw inspired by that reference, not a scan or authenticated facsimile. Natural Earth 1:110m Admin-0 Countries v5.1.2 (public domain), https://github.com/nvkelso/natural-earth-vector/blob/v5.1.2/geojson/ne_110m_admin_0_countries.geojson , supplies simplified modern boundary geometry. The historical political boundaries, exact board projection, printed artwork and coordinates still require transcription. Existing provisional gameplay routes are not presented as authenticated. The existing HTML engine and rules are unchanged.
