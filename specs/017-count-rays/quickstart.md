# Quickstart: Countable Rays

Run in `tools/gauntlet`.

```sh
pnpm test
pnpm build
pnpm gate
pnpm preview
```

## Scenarios

| Scenario | Command | Expected |
|---|---|---|
| Ray count alone | `node src/main.ts generate --level 2 --seed 1 --layer "progression(across=1,down=1)/matrix@count:rays"` | rays from the center, one more per field, 4 options |
| Ray rotation | `node src/main.ts generate --level 2 --seed 1 --layer "progression(across=1,down=1)/matrix@rayStart"` | same number of rays everywhere, rotating |
| Beside another layer | the first command at `--level 5` | rays in one region, legible |
| Too small | three layers with a ray pin | rejected, names the pin |

Then check by eye on the preview page that the rays of every field and option can be counted (spec SC-002).

See [contracts/commands.md](contracts/commands.md) and [data-model.md](data-model.md).
