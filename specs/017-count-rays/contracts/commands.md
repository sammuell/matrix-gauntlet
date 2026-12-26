# Contract: Commands

Only `gauntlet.mjs generate` pins change; `verify` and `render` take the same puzzle definition as before.

| Pin | Meaning |
|---|---|
| `--layer "<rule>@count:rays"` | a count layer on rays |
| `--layer "<rule>@rayStart"` | a ray rotation |
| `--fill-order rays<0–7><Clockwise\|Counterclockwise>` | start ray and direction, e.g. `rays2Counterclockwise` |

Rejected with a message naming the pin:

- rays beside a feature of a shape on the same figure;
- rays in an arrangement that leaves them below `MIN_RAY_LENGTH`;
- a ray fill order without a ray layer, or a grid fill order on one.

In the puzzle definition a ray count is an ordinal layer from 0 to 8, a ray rotation a cyclic layer of size 8 with attribute `rayStart`. `placement` of a ray layer is its ray fill order.
