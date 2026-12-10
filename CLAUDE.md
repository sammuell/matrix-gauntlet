# Matrix Gauntlet

## Glossary

The skill and the tools were translated from German. Use these English terms consistently in the skill, code, comments and tests.

**Spelling.** Use American English everywhere: color, center, gray, recognize, neighboring, parentheses.

**Game**

| German | English | Meaning |
|---|---|---|
| Rätsel | puzzle | one matrix with its options |
| Lauf | run | one pass through levels I–X |
| Stufe | level | the difficulty I–X of a puzzle |
| Leben | life | 3 per run, shown as ♥ and ♡ |
| Einleitung | introduction | number, level and lives before the graphic |
| Auflösung | explanation | feedback and logic after an answer |

**Matrix and fields**

| German | English | Meaning |
|---|---|---|
| Matrix | matrix | the 3×3 arrangement of fields that makes up a puzzle |
| Feld | field | one of the 9 positions in the matrix, and the square drawn there; field 1–3 along a row or column |
| Feldklasse | field class | A (easiest) to E (hardest), by where the "?" sits |
| Lösungszeile | solution row | the row or column with the "?" |
| verdeckte Felder | hidden fields | hatched fields whose content isn't shown |
| Schraffur | hatching | how hidden fields are drawn |
| Anker | anchor | the unchanging element in every field |
| Platz | place | a fixed position inside a field, relative to the anchor |
| Raster | grid | a 2×2 or 3×3 arrangement of places inside one field, never the matrix |
| Reihe (von Plätzen) | across / band | places inside a field are counted "across" ("places across"); dot rows are "bands of dots"; "row" is only for the matrix |
| Anordnung | layout | the set of places a layer uses: `corners4`, `edges4`, `grid2x2`, `grid3x3`, `ring8`, `halves6` |
| Verschachtelung | nesting | a large outer shape with a small shape inside |

**Layers and features**

| German | English | Meaning |
|---|---|---|
| Ebene | layer | an independent part of a field with exactly one rule |
| getrennt / überlagert | separate / overlaid | layers in different regions / on the same places |
| Deckung | coincidence | equal elements of overlaid layers landing on the same place and looking like one |
| Überlappung | overlap | shapes lying partly on top of each other |
| Merkmal | feature | a property such as type, size, fill or line style |
| Merkmals-Bündel | feature bundle | one layer carrying several features, each with its own rule |
| geordnete Skala | ordered scale | a feature whose values have an order, e.g. size, count |
| Stufe (einer Skala) | grade | one value of an ordered scale, e.g. "size has 6 grades"; never called a level |
| Umlauf | wrap-around | positions that continue from the last place to the first |
| Umlauf (als Ganzes) | cycle | one full pass around the places of a wrap-around, e.g. "half a cycle"; never "lap" or "turn" |
| Windung | turn | one winding of a spiral |
| Tropfen | teardrop | the closed shape with one tip, 1 on the corner scale; never "drop" |
| Rauschen | noise | random features that carry no rule |
| versteckte Merkmale | hidden features | counted, not drawn: intersections, total corners, enclosed areas, free line ends |

**Rules**

| German | English | Meaning |
|---|---|---|
| Regelbaukasten | rule toolkit | the set of allowed rules |
| Regelstufe | rule level | the first level on which a layer's rule appears |
| zeilenweise / spaltenweise | by row / by column | the direction of a layer's rule |
| Schritt(weite) | step | the change per field in a progression |
| Mengenoperation | set operation | XOR, AND, OR, NOR, XNOR, difference on places |
| Nachbearbeitung | post-processing | a step applied after an operation, e.g. mirroring |
| Umkehr | inversion | NOT: color inversion or place complement |
| Umkehraufgabe | inverse problem | the "?" on field 1 or 2 of an invertible operation |
| verpackte Regeln | disguised rules | the harder, combined rules of higher levels |
| Rechnen mit Symbolwerten | arithmetic with symbol values | per place, empty counts 0 and the two symbols 1 and 2, modulo 3; never "computing with symbol values" |
| Seite als Vorzeichen | side as sign | the two sides of a line count as plus and minus |
| Bestandsliste | inventory | every row, column and position holds the same symbols |
| Verdecken | occlusion | an element disappears when it lands on another one |
| Kopplung | coupling | one feature determines another |
| Auf- und Abbau | build-up and break-down | a figure grows or shrinks stroke by stroke |

**Options and verification**

| German | English | Meaning |
|---|---|---|
| Antwortoptionen | options | the choices A, B, … shown below the matrix |
| Lösung | solution | the correct content of the "?" field, and the option that shows it |
| richtig / falsch | correct / wrong | whether an answer, option or value fits the rules; never "right", which also names a side |
| Distraktor | distractor | a wrong option showing a typical reasoning error |
| Antwort | answer | what the user picks; in the verifier JSON, the index of the correct option |
| Optionen-Matrix | option combinations | the 2×4 or 2×2×2 combination of correct and wrong values across the options; not called a matrix |
| Denkfehler | reasoning error | the mistake a distractor represents |
| Prüfer | verifier | `verify.mjs`, built from `tools/verifier` |
| Gegenregel | counter-rule | an alternative rule the verifier found that leads to another option |
| Abkürzung | shortcut | a lower-level rule that alone leads to the solution |

**Easily confused**
- *matrix* (the whole puzzle, 3×3 fields) vs. *grid* (2×2 or 3×3 places inside one field).
- *field* (a position in the matrix) vs. *place* (a position inside a field).
- *hidden fields* (covered fields) vs. *hidden features* (counted properties).
- *inversion* (NOT on colors or places) vs. *inverse problem* (solving for field 1 or 2).
- *solution* (the correct option) vs. *answer* (the user's pick) vs. *explanation* (what follows the answer).
- *correct* (the solution, a value that fits the rule) vs. *right* (only the side, as in "right-hand field").
- *level* (the puzzle level I–X) vs. *grade* (a value of an ordered scale) vs. *step* (the change per field in a progression).
- *cycle* (one full pass around the places of a wrap-around) vs. *turn* (one winding of a spiral).
- *coincidence* (equal elements of overlaid layers on the same place) vs. *overlap* (shapes lying on top of each other) vs. *occlusion* (the level IX rule: an element disappears under another).
- *row* and *column* (only of the matrix) vs. *places across* and *bands of dots* (inside a field).
