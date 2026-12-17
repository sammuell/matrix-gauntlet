import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { element, formatNumber, groupOf, serialize } from '../../src/render/svg.ts';

describe('svg serializer', () => {
  it('writes an element without children as self-closing', () => {
    assert.equal(serialize(element('path', { d: 'M0,0L1,1Z' })), '<path d="M0,0L1,1Z"/>');
  });

  it('writes children in order inside the parent', () => {
    const group = element('g', {}, [element('line'), element('circle')]);
    assert.equal(serialize(group), '<g><line/><circle/></g>');
  });

  it('writes attributes in alphabetical order, whatever order they were given in', () => {
    const one = element('rect', { y: 1, x: 2, fill: 'none' });
    const other = element('rect', { fill: 'none', x: 2, y: 1 });
    assert.equal(serialize(one), '<rect fill="none" x="2" y="1"/>');
    assert.equal(serialize(other), serialize(one));
  });

  it('escapes attribute values', () => {
    assert.equal(serialize(element('g', { id: `a<b>&"c'` })), '<g id="a&lt;b&gt;&amp;&quot;c\'"/>');
  });

  it('keeps string values as given, so finer dash patterns survive', () => {
    assert.equal(serialize(element('path', { 'stroke-dasharray': '0.01 4.50' })), '<path stroke-dasharray="0.01 4.50"/>');
  });
});

describe('number format', () => {
  it('rounds to 0.1 and drops a trailing .0', () => {
    assert.equal(formatNumber(12.34), '12.3');
    assert.equal(formatNumber(12.35001), '12.4');
    assert.equal(formatNumber(50), '50');
    assert.equal(formatNumber(49.96), '50');
    assert.equal(formatNumber(-3.25001), '-3.3');
  });

  it('never writes minus zero', () => {
    assert.equal(formatNumber(-0.04), '0');
    assert.equal(formatNumber(-0), '0');
  });

  it('refuses numbers that are no position', () => {
    assert.throws(() => formatNumber(Number.NaN), /NaN/);
    assert.throws(() => formatNumber(Number.POSITIVE_INFINITY), /Infinity/);
  });

  it('formats number attributes', () => {
    assert.equal(serialize(element('circle', { r: 4.56, cx: 10 })), '<circle cx="10" r="4.6"/>');
  });
});

describe('group of shared attributes', () => {
  it('moves an inherited attribute that every child has with the same value to the group', () => {
    const group = groupOf([element('path', { d: 'M0,0', fill: 'red', stroke: 'blue' }), element('path', { d: 'M1,1', fill: 'red', stroke: 'green' })]);
    assert.equal(serialize(group), '<g fill="red"><path d="M0,0" stroke="blue"/><path d="M1,1" stroke="green"/></g>');
  });

  it('keeps an attribute on the children when one of them lacks it, so nothing inherits a value it did not have', () => {
    const group = groupOf([element('path', { fill: 'red' }), element('g', {}, [element('path', { fill: 'blue' })])]);
    assert.equal(serialize(group), '<g><path fill="red"/><g><path fill="blue"/></g></g>');
  });

  it('never moves attributes that do not inherit, such as transform or d', () => {
    const group = groupOf([element('path', { d: 'M0,0', transform: 'translate(1 1)' }), element('path', { d: 'M0,0', transform: 'translate(1 1)' })]);
    assert.equal(serialize(group), '<g><path d="M0,0" transform="translate(1 1)"/><path d="M0,0" transform="translate(1 1)"/></g>');
  });
});
