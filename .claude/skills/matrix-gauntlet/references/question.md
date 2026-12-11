# Position of the question mark

The position is chosen in every puzzle by the procedure below.

- **Allowed fields:** a field is allowed if it is admissible for every layer:
  - Rules without an operation (constant, Latin, Distribute Three, progression, rotation, mirroring, inversion, constant sum, inventory, rules over the whole matrix, build-up and break-down, spiral, movement, foreground and background, coupling, hidden features): any field.
  - Rules that compute field 3 from fields 1 and 2 (set operations, arithmetic, arithmetic with symbol values, side as sign): on levels IV–VI only field 3 of a row or column of the layer, in any of the three. From level VII also field 1 or 2 (inverse problem), but only for invertible operations: XOR, XNOR, A + B = C, arithmetic with symbol values, side as sign; operation + post-processing only if both parts are invertible. Never for OR, AND, NOR, difference or |A − B| = C, because field 1 or 2 does not follow uniquely there.
- **Field classes:** a "?" at the end of a row or column is computed forward (easy), one in the middle by interpolating or undoing the operation, one at the start backward (hard). This gives five classes from A (easiest) to E (hardest):

  |  | left | middle | right |
  |---|---|---|---|
  | **top** | E | D | C |
  | **middle** | D | C | B |
  | **bottom** | C | B | A |

- **Weights per field:**

  | Level | A | B (each) | C (each) | D (each) | E |
  |---|---|---|---|---|---|
  | I–III | 1 | 0 | 0 | 0 | 0 |
  | IV | 4 | 3 | 2 | 0 | 0 |
  | V | 3 | 3 | 2 | 1 | 1 |
  | VI–VII | 2 | 2 | 2 | 2 | 2 |
  | VIII–IX | 1 | 1 | 2 | 3 | 3 |
  | X | 0 | 0 | 0 | 1 | 1 |

- **Procedure:** 1. Choose the rules of the layers. 2. Determine the allowed fields. 3. Drop fields with weight 0; they are never chosen. 4. Drop the field of the previous puzzle: the "?" is never on the same field twice in a row (if no field is left afterwards, this step is skipped, e.g. on levels I–III). 5. Choose among the remaining fields by weight: list each remaining field as often as its weight and draw uniformly from that list (draw: see "Random choices" in [SKILL.md](../SKILL.md)).
- **Level X:** the rules are chosen so that a D or E field is admissible for every layer; operation layers there are therefore always inverse problems with an invertible operation.
