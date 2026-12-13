// Rewrites test/golden/ruleSets.json from the current rule sets. Run only when a rule set is meant to change.
import { writeFileSync } from 'node:fs';
import { RULE_SET_CASES, ruleSetFingerprint } from '../test/ruleSets.cases.ts';

const golden = Object.fromEntries(RULE_SET_CASES.map((entry) => [entry.name, ruleSetFingerprint(entry)]));
writeFileSync(new URL('../test/golden/ruleSets.json', import.meta.url), `${JSON.stringify(golden, null, 2)}\n`);
