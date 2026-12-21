# Contract: Explanation File

Written by `maintain schedule`, filled in by the skill's agent and the maintainer, read by `maintain explanations`.
Private: it holds solutions. It lives in `daily/` on the hosting and on the maintainer's machine, never in the
repository (FR-012).

```jsonc
{
  "sets": [
    {
      "day": "2026-12-28",
      "puzzles": [
        {
          "position": 1,                 // 1–4
          "puzzleId": 812,
          "level": 1,
          "matrixSvg": "<svg …>",        // for the reviewer
          "optionSvgs": [ { "letter": "A", "svg": "<svg …>" } ],
          "solutionLetter": "C",
          "solution": { /* SolutionBlock */ },
          "explanation": ""              // filled in: plain text, paragraphs and "- " lines
        }
      ]
    }
  ]
}
```

Rules for the explanation text (research 8):

- One "- " line per entry of `solution.layers`: what the rule does and the values of the line with the "?".
- A line for `solution.noise` and one for `solution.hidden`, when set.
- Last line: `Difficulty N` from `solution.difficulty.total`.
- Nothing about a chosen option and no "One life lost." line: the text is the same for every player.
- Terms of the glossary in `CLAUDE.md`, American English.

`maintain explanations` reads only `day`, `position`, `puzzleId` and `explanation`; the other fields are for the
reviewer.
