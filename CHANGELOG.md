# Changelog

## 0.1.1 — 22 December 2026

Fixed a rounding problem when the recorder exports a frame at exactly the target interval or twice that interval. Budget counts, spike markers, colours and the CLI now classify at the same precision. Added regression tests across eight FPS targets, a reproducible Luau simulation and a manual [Studio playtest](PLAYTEST.md).

## 0.1.0 — 22 December 2026

Initial preview with a Studio-only Luau recorder, offline comparison view, CSV export and Node p95 threshold checks.

Known limitation — the recorder has been simulated in Luau but still needs a real Studio playtest, including checking text selection on different operating systems.
