# Research: Post-Processing and Offset Draws, Erasure Rename

## 1. Where the two chances act

**Decision**: in the last step of `drawLayer` (`src/generator/blueprint.ts`). After family and carrier, a new function in `src/generator/variants.ts` splits the fitting variants into the two kinds and draws the kind, then the variant. A chance is drawn only when both kinds fit.

**Rationale**: family and carrier keep their shares, so only what the spec asks changes. Drawing no chance when there is one kind leaves the random stream of all other draws as it is. A pure function with a `Random` argument can be tested with a fixed source.

**Alternatives**: weights per variant with `pickWeighted` (the chance would depend on the number of variants); a coin before the group (would change how often each novelty comes up, against FR-005).

A rule has a post-processing step or an offset, never both, so the two splits do not interact. Spiral ends draw progressions only and are not affected.

## 2. Which arithmetic rules are candidates

**Decision**: `candidatesAt` (`src/generator/candidates.ts`) keeps a `linear` rule only with coefficients (1, 1), (1, −1) or (−1, 1); `absoluteDifference` and `constantSum` stay.

**Rationale**: the filter sits where the generator already narrows the catalogue. The catalogue keeps all forms, so the verifier still finds them as counter-rules (FR-014), and `--layer` still pins them, as it resolves rules from the catalogue.

**Alternatives**: `toolkit: false` on those rules (would also stop the `shortcut` check from using them); removing them from the catalogue (weakens the verifier).

## 3. Names

**Decision**: `firstMinusSecond` → `firstErasedBySecond`, `secondMinusFirst` → `secondErasedByFirst`, group `xorDifference` → `xorErasure`. Only for `setOperation`.

**Rationale**: the `order` parameter of `symbolDifference` and `sideDifference` uses the same two words and means real subtraction, so the rename goes by hand, not by blanket replace.

## 4. Stored names

**Decision**: no aliases, no migration; format numbers stay 1.

**Rationale**: the user truncates the website's database and regenerates every puzzle. A skill state file from before may hold an old name; it is only compared as text, so the worst case is that one "avoid after a wrong answer" does not apply. To verify in the implementation: reading such a state does not fail.

## 5. Goldens and fixtures

**Decision**: edit the rule names in the golden puzzles and fixtures by hand, rename the two `difference-*.json` fixtures, and rewrite `test/golden/ruleSets.json` with `scripts/writeGolden.ts` (its hashes include rule names).

**Rationale**: golden puzzle definitions are stored, not redrawn, so their pictures must not change; an unchanged SVG shows the rename was pure.

## 6. Measuring the shares

**Decision**: a one-off script in the scratch folder over 20,000 blueprints per level, as used for the spec's numbers; no test.

**Rationale**: the constitution rules out distribution tests.
