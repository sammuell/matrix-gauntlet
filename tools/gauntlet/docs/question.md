# Position of the question mark

Where the "?" may sit, and why. The generator draws the position (`src/generator/constraints.ts`, weights in `src/generator/levels.ts`); the `questionPosition` check holds every puzzle to the operation rule below.

- **Allowed fields:** a field is allowed if it is admissible for every layer:
  - Rules without an operation (constant, Latin, Distribute Three, progression, rotation, mirroring, inversion, constant sum, rules over the whole matrix, build-up and break-down, spiral, movement, foreground and background, coupling, hidden features): any field.
  - Rules that compute field 3 from fields 1 and 2 (set operations, arithmetic, arithmetic with symbol values, side as sign): field 3 of a row or column of the layer, in any of the three. Field 1 or 2 (inverse problem) only for invertible operations: XOR, XNOR, A + B = C, arithmetic with symbol values, side as sign; operation + post-processing only if both parts are invertible. Never for OR, AND, NOR, difference or |A − B| = C, because field 1 or 2 does not follow uniquely there. Inverse problems come later in a run than forward ones.
- **Field classes:** a "?" at the end of a row or column is computed forward (easy), one in the middle by interpolating or undoing the operation, one at the start backward (hard). This gives five classes from A (easiest) to E (hardest):

  |  | left | middle | right |
  |---|---|---|---|
  | **top** | E | D | C |
  | **middle** | D | C | B |
  | **bottom** | C | B | A |

- **Weights per field:** each field class has a weight that changes over a run; harder classes get more weight as the run goes on, and the last level uses only D and E. The table is `FIELD_WEIGHTS` in `src/generator/levels.ts`; `gauntlet.mjs level N` prints the classes in use.
- **Procedure:** 1. Choose the rules of the layers. 2. Determine the allowed fields. 3. Drop fields with weight 0. 4. Drop the field of the previous puzzle, unless no field is left. 5. Draw among the remaining fields by weight.
- **Hard field classes and operations:** where only D and E are used, every operation layer has to be an inverse problem with an invertible operation, so the rules are chosen to allow it.
