import { it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const ICO_SIZE = 32;
const TOUCH_ICON_SIZE = 180;
const PNG_SIGNATURE = '89504e470d0a1a0a';
/** PNG color type 2 is RGB without alpha; iOS fills transparent parts with black. */
const PNG_COLOR_TYPE_RGB = 2;

const appHtml = readFileSync(new URL('../src/app.html', import.meta.url), 'utf8');
const asset = (name: string) => readFileSync(new URL(`../static/${name}`, import.meta.url));

it('every page links the SVG favicon and its two fallbacks', () => {
  assert.match(appHtml, /<link rel="icon" href="%sveltekit\.assets%\/favicon\.ico" sizes="32x32" \/>/);
  assert.match(appHtml, /<link rel="icon" href="%sveltekit\.assets%\/favicon\.svg" type="image\/svg\+xml" \/>/);
  assert.match(appHtml, /<link rel="apple-touch-icon" href="%sveltekit\.assets%\/apple-touch-icon\.png" \/>/);
});

it('favicon.svg is an SVG with a viewBox', () => {
  assert.match(asset('favicon.svg').toString('utf8'), /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 32 32">/);
});

it('favicon.ico holds one icon in the linked size', () => {
  const ico = asset('favicon.ico');
  assert.deepEqual([ico.readUInt16LE(0), ico.readUInt16LE(2), ico.readUInt16LE(4)], [0, 1, 1]);
  assert.deepEqual([ico.readUInt8(6), ico.readUInt8(7)], [ICO_SIZE, ICO_SIZE]);
});

it('apple-touch-icon.png is an opaque square', () => {
  const png = asset('apple-touch-icon.png');
  assert.equal(png.subarray(0, 8).toString('hex'), PNG_SIGNATURE);
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [TOUCH_ICON_SIZE, TOUCH_ICON_SIZE]);
  assert.equal(png.readUInt8(25), PNG_COLOR_TYPE_RGB);
});
