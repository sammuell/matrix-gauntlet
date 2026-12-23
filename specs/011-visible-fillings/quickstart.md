# Quickstart: Visible Fillings

All commands run in `tools/gauntlet`.

1. `pnpm build`: type check, tests, compile and smoke run pass.
2. `pnpm gate`: every level gives a puzzle for all of its gate seeds (FR-005).
3. A one-off script over 200 seeds per level finds no figure drawn as a spiral with filled sectors or a start piece,
   and no bundle that joins `spiral` or `fill` with a carrier it must not share a figure with (SC-001).
4. `pnpm preview`: divided shapes with 2 to 8 pieces show their filled pieces up to the outline, also wavy and zigzag
   (SC-002).
5. `pnpm preview:explanations`, then open `explanations.html` at phone width: Level V, seed 1 shows 2, 0 and 1 filled
   halves in the row with the "?", and a spiral stands beside a filled figure (SC-003, FR-004).
6. Export again and load a fresh database as in `specs/010-templated-explanations/quickstart.md` (FR-006).
