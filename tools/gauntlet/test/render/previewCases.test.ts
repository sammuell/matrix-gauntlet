import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { previewCaseOf } from '../../scripts/previewCases.ts';

const ARGS = ['--level', '1', '--seed', '1'];

describe('preview cases', () => {
  it('renders the generated puzzle and says what it shows', () => {
    const shown = previewCaseOf({ title: 'level 1', args: ARGS, shows: { what: 'a puzzle', holds: () => true } });
    assert.equal(shown.title, 'level 1: a puzzle');
    assert.equal(typeof shown.rendered, 'object');
  });

  it('flags a case whose seed no longer shows its change, and still draws it', () => {
    const shown = previewCaseOf({ title: 'level 1', args: ARGS, shows: { what: 'a spiral', holds: () => false } });
    assert.equal(shown.title, 'level 1: NO LONGER SHOWS a spiral');
    assert.equal(typeof shown.rendered, 'object');
  });

  it('shows why a case could not be generated', () => {
    const shown = previewCaseOf({ title: 'level 11', args: ['--level', '11'], shows: { what: 'a puzzle', holds: () => true } });
    assert.match(String(shown.rendered), /--level must be 1 to 10/);
  });
});
