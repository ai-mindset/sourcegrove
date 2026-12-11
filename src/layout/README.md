# Deterministic graph layout

An allocation-free Odin package for bounded two-dimensional force settling.
Stable page order gives deterministic positions; geometry supports navigation,
not factual similarity. State holds positions, edges, ticks and activity. Callers
check the booleans returned by reset, add_edge and move; stop stepping when settled.

Bounds: 1000 nodes, 8000 physical springs and 1200 settling ticks. Self-links do not
add a spring, and parallel relationships share the physical edge. Typed and directed
relationship evidence remains separate. Selection and viewport belong to the browser.
These are layout-kernel bounds; the library snapshot boundary remains 500 pages
and 4000 semantic edges. Larger browser graphs and their performance are unqualified.

Run `odin run build.odin -file -- test` from the repository root. Tests cover
repeatability, topology, stability, pinning, coincident nodes, invalid input,
capacity and empty graphs. They do not qualify rendered clarity or performance.
