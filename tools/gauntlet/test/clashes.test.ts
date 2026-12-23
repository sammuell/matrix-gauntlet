import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { carrierNamed, type Carrier } from '../src/generator/carriers.ts';
import { hidesFilling } from '../src/generator/clashes.ts';

const carrier = (name: string): Carrier => carrierNamed(name) ?? assert.fail(name);
const hides = (a: string, b: string): boolean => {
  const found = hidesFilling(carrier(a), carrier(b));
  assert.equal(hidesFilling(carrier(b), carrier(a)), found, `${a} and ${b} in either order`);
  return found;
};

describe('fillings that cannot show', () => {
  it('keeps every filling off a spiral, which is a line only', () => {
    for (const filling of ['fill', 'sectors', 'sectorStart']) assert.ok(hides('spiral', filling), filling);
    for (const other of ['strokeWidth', 'count', 'position']) assert.ok(!hides('spiral', other), other);
  });

  it('keeps a fill rule off a divided shape, whose pieces are drawn black on the page color', () => {
    for (const divided of ['sectors', 'sectorStart']) assert.ok(hides('fill', divided), divided);
    for (const other of ['strokeWidth', 'size']) assert.ok(!hides('fill', other), other);
  });
});
