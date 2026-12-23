import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { layerLabels } from '../../src/explanation/layerName.ts';
import { blockOf, layerFacts } from './facts.ts';

const figure = layerFacts().figure;
const fillLayer = (change = {}) => layerFacts({ carrier: 'fill', ...change });

describe('layer labels', () => {
  it('names a single layer and a bundle by the property alone', () => {
    assert.deepEqual(layerLabels(blockOf()), ['Number of elements']);
    assert.deepEqual(layerLabels(blockOf({ arrangement: 'bundle', layers: [layerFacts(), fillLayer()] })), ['Number of elements', 'Fill']);
  });

  it('names the changing end of a spiral, and its number of strokes in a block stored without it', () => {
    const spiral = (change = {}) => layerFacts({ carrier: 'spiral', ...change });
    assert.deepEqual(layerLabels(blockOf({ layers: [spiral({ end: 'inner' })] })), ['Inner end']);
    assert.deepEqual(layerLabels(blockOf({ layers: [spiral({ end: 'outer' })] })), ['Outer end']);
    assert.deepEqual(layerLabels(blockOf({ layers: [spiral()] })), ['Number of strokes']);
  });

  it('counts dots as dots', () => {
    const dots = layerFacts({ figure: { region: 'whole', shape: 'dot', size: 1, dots: true } });
    assert.deepEqual(layerLabels(blockOf({ layers: [dots] })), ['Number of dots']);
  });

  it('names separate figures by their position in the direction of the regions', () => {
    const at = (region: 'start' | 'middle' | 'end') => fillLayer({ figure: { ...figure, region } });
    const layers = [at('start'), at('middle'), at('end')];
    assert.deepEqual(layerLabels(blockOf({ arrangement: 'separate', regions: 'leftToRight', layers })), ['Left figure, fill', 'Middle figure, fill', 'Right figure, fill']);
    assert.deepEqual(layerLabels(blockOf({ arrangement: 'separate', regions: 'topToBottom', layers: [at('start'), at('end')] })), ['Top figure, fill', 'Bottom figure, fill']);
  });

  it('names the figures of a nesting outer and inner', () => {
    const layers = [fillLayer({ figure: { ...figure, region: 'outer' } }), fillLayer({ figure: { ...figure, region: 'inner' } })];
    assert.deepEqual(layerLabels(blockOf({ arrangement: 'nesting', layers })), ['Outer figure, fill', 'Inner figure, fill']);
  });

  it('names overlaid layers by their shape, and by size where the shapes agree', () => {
    const look = (shape: string, size: number | null) => layerFacts({ carrier: 'places', figure: { region: 'whole', shape, size, dots: false } });
    assert.deepEqual(layerLabels(blockOf({ arrangement: 'overlay', layers: [look('square', 2), look('circle', 2)] })), ['Squares', 'Circles']);
    assert.deepEqual(layerLabels(blockOf({ arrangement: 'overlay', layers: [look('square', 1), look('square', 4)] })), ['Tiny squares', 'Large squares']);
  });

  it('never says "places": it names the shape, else positions', () => {
    const places = (region: 'whole' | 'start' | 'outer', shape: string | null) => layerFacts({ carrier: 'places', figure: { region, shape, size: null, dots: false } });
    assert.deepEqual(layerLabels(blockOf({ layers: [places('whole', 'triangle')] })), ['Triangles']);
    assert.deepEqual(layerLabels(blockOf({ layers: [places('whole', null)] })), ['Positions']);
    assert.deepEqual(layerLabels(blockOf({ arrangement: 'separate', regions: 'topToBottom', layers: [places('start', 'circle')] })), ['Top figure, circles']);
    assert.deepEqual(layerLabels(blockOf({ arrangement: 'nesting', layers: [places('outer', null)] })), ['Outer figure, positions']);
  });

  it('falls back to the property when a rule changes the shape, and numbers what still agrees', () => {
    const changing = layerFacts({ carrier: 'size', figure: { region: 'whole', shape: null, size: null, dots: false } });
    assert.deepEqual(layerLabels(blockOf({ arrangement: 'overlay', layers: [changing] })), ['Size']);
    assert.deepEqual(layerLabels(blockOf({ arrangement: 'overlay', layers: [changing, changing] })), ['Size (layer 1)', 'Size (layer 2)']);
  });
});
