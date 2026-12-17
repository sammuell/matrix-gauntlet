// Rewrites the golden files: test/golden/ruleSets.json from the current rule sets, test/golden/outlines.json from
// the current outlines. Run only when a rule set or a drawing is meant to change.
import { writeFileSync } from 'node:fs';
import { RULE_SET_CASES, ruleSetFingerprint } from '../test/ruleSets.cases.ts';
import { outlineHashes } from '../test/render/shapeCases.ts';

const golden = Object.fromEntries(RULE_SET_CASES.map((entry) => [entry.name, ruleSetFingerprint(entry)]));
writeFileSync(new URL('../test/golden/ruleSets.json', import.meta.url), `${JSON.stringify(golden, null, 2)}\n`);
writeFileSync(new URL('../test/golden/outlines.json', import.meta.url), `${JSON.stringify(outlineHashes(), null, 2)}\n`);
