import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { privacyText } from '../src/lib/server/privacyText.ts';
import { SESSION_COOKIE } from '../src/lib/server/session.ts';

describe('privacy text', () => {
  const text = JSON.stringify(privacyText('privacy@example.org'));

  it('names the one cookie, its purpose and its lifetime', () => {
    assert.match(text, new RegExp(SESSION_COOKIE));
    assert.match(text, /one year/);
    assert.match(text, /no consent/i);
  });

  it('names each logged item, the purposes and the retention', () => {
    for (const item of [/days you visit/, /puzzles served/, /ratings you give, asked before you see the solution/, /explanations you open/, /runs: when they start and end and how they end/, /timeouts/]) assert.match(text, item);
    for (const purpose of [/progress/, /come back/, /how hard/]) assert.match(text, purpose);
    assert.match(text, /no fixed period/);
    assert.match(text, /IP address/);
  });

  it('says the cookie keeps the run\'s progress too', () => {
    assert.match(text, /and your run is kept/);
  });

  it('names the hosting in Switzerland and the contact from the configuration', () => {
    assert.match(text, /Switzerland/);
    assert.match(text, /privacy@example\.org/);
  });
});
