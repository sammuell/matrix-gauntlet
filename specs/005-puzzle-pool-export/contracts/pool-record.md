# Contract: Pool Record

One JSON object per line of the export file. Field order as listed; all fields required.

```jsonc
{
  "level": 5,                          // 1–10
  "seed": 1042,                        // non-negative integer
  "generatorVersion": "9f2c…",         // 64 hex digits, SHA-256 of gauntlet.mjs
  "format": 1,                         // DEFINITION_FORMAT of that generator
  "scene": { /* Scene, as generate prints it */ },
  "question": { "row": 1, "column": 2 },   // 0–2 each, where the "?" sits
  "novelty": { "kind": "rule", "name": "…" },   // kind: "rule" | "structure"
  "difficulty": 14.5,                  // solution.difficulty.total
  "fieldClass": "C",                   // A–E
  "hasHiddenField": false,
  "hasNoise": true,
  "matrixSvg": "<svg …>…</svg>",
  "optionSvgs": [ { "letter": "A", "svg": "<svg …>…</svg>" } /* … */ ],
  "answer": 2,                         // index into optionSvgs: private
  "blueprint": { /* Blueprint: private */ },
  "solution": { /* SolutionBlock: private */ },
  "solvedMatrixSvg": "<svg …>…</svg>"   // solved matrix (slice 2): private
}
```

Guarantees:

- `matrixSvg` and every `optionSvgs[i].svg` are exactly what `renderPuzzle({ scene, question })` returns.
- Nothing outside `answer`, `blueprint`, `solution` and `solvedMatrixSvg` depends on which option is correct.
- `solvedMatrixSvg` is what `renderSolvedMatrix({ scene, question }, solvedFields)` returns: every field drawn, the
  "?" field framed in the solution color, the hidden field hatched only along its frame. It is served only after
  the answer.
- Lines are written in level order, then seed order.

Consumers: the import script of slice 2. It must refuse records whose `format` it does not know.
