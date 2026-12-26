import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { CASE_SECTIONS, previewCaseOf, SPIRAL_CASE_SECTION } from '../../scripts/previewCases.ts';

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

describe('preview sections', () => {
  it('name what they show, without the code of a work task in parentheses', () => {
    for (const { title } of [...CASE_SECTIONS, SPIRAL_CASE_SECTION]) assert.doesNotMatch(title, /\([A-Z]?[-\d]*\d[^)]*\)/, title);
  });
});

describe('counted rays in the preview', () => {
  it('has a section whose cases all show what they say', () => {
    const section = CASE_SECTIONS.find(({ title }) => title === 'Counted rays');
    assert.ok(section);
    for (const example of section.cases) assert.doesNotMatch(previewCaseOf(example).title, /NO LONGER/);
  });
});
