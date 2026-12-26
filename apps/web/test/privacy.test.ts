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

  it('says that comments are stored, why and how long, and that only the player decides what they hold', () => {
    assert.match(text, /the comments you write, with their times/);
    assert.match(text, /Comments help to find unclear or faulty puzzles and to improve the site\./);
    assert.match(text, /and, for comments, to improve the site/);
    assert.match(text, /A comment holds whatever you write in it/);
    assert.doesNotMatch(text, /nothing that identifies you/);
  });

  it('names the hosting in Switzerland and the contact from the configuration', () => {
    assert.match(text, /Switzerland/);
    assert.match(text, /privacy@example\.org/);
  });
});
