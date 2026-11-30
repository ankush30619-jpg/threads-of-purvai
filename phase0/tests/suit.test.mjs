import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { lookKey, recolor, prepareCloth, satinFinish, isolate } from '../../dist/configurator/render.mjs';

const assets = new URL('../../dist/configurator/assets/', import.meta.url);
const looks = JSON.parse(readFileSync(new URL('looks.json', assets))).looks;

test('front looks follow lapel, closure and trouser cut', () => {
  assert.equal(lookKey({}), 'notch-straight');
  assert.equal(lookKey({ lapel: 'Peak', cut: 'Wide' }), 'peak-wide');
  assert.equal(lookKey({ closure: 'Double', lapel: 'Shawl' }), 'double-straight');
  assert.equal(lookKey({ showJacket: false, lapel: 'Peak', cut: 'Tapered' }), 'none-tapered');
});

test('the back view only depends on jacket on or off and trouser cut', () => {
  assert.equal(lookKey({ view: 'back', lapel: 'Shawl', closure: 'Double', cut: 'Wide' }), 'back-jacket-wide');
  assert.equal(lookKey({ view: 'back', showJacket: false }), 'back-none-straight');
});

test('unknown or legacy choices fall back to a look that exists', () => {
  assert.equal(lookKey({ view: 'three-quarter', lapel: 'Odd', cut: undefined, closure: '' }), 'notch-straight');
});

test('every reachable choice has a photograph and mask in both sizes', () => {
  for (const view of ['front', 'back']) for (const showJacket of [true, false])
    for (const lapel of ['notch', 'peak', 'shawl']) for (const closure of ['single', 'double'])
      for (const cut of ['straight', 'wide', 'tapered']) {
        const key = lookKey({ view, showJacket, lapel, closure, cut });
        assert.ok(looks[key], `no entry for ${key}`);
        for (const size of ['std', 'zoom']) for (const file of [`${key}.webp`, `${key}-mask.webp`])
          assert.ok(existsSync(new URL(`${size}/${file}`, assets)), `${size}/${file} missing`);
      }
});

// Four pixels in a row: background, solid jacket, half-covered trouser edge, button.
const photo = () => new Uint8ClampedArray([240, 236, 231, 255, 115, 115, 115, 255, 168, 166, 163, 255, 40, 30, 25, 255]);
const mask = new Uint8ClampedArray([0, 0, 0, 255, 255, 0, 115, 255, 0, 128, 95, 255, 0, 0, 255, 255]);
const flat = color => ({ color, texture: null, textureSize: 0, pattern: 'plain' });
const paint = extra => {
  const pixels = photo();
  recolor(pixels, mask, { width: 4, jacketShade: 115, trouserShade: 95, ...extra });
  return i => [...pixels.slice(i * 4, i * 4 + 3)];
};

test('pixels outside the garments are never touched', () => {
  const at = paint({ jacket: flat([100, 30, 40]), trousers: flat([20, 30, 60]), button: [200, 160, 90] });
  assert.deepEqual(at(0), [240, 236, 231]);
});

test('a solid pixel at the average shade takes exactly the cloth colour', () => {
  assert.deepEqual(paint({ jacket: flat([100, 30, 40]) })(1), [100, 30, 40]);
});

test('without a fabric the photograph stays as it is', () => {
  const at = paint({});
  assert.deepEqual([at(1), at(2), at(3)], [[115, 115, 115], [168, 166, 163], [40, 30, 25]]);
});

test('a soft edge keeps the background share and swaps only the cloth share', () => {
  const [r] = paint({ trousers: flat([195, 95, 95]) })(2);
  assert.ok(Math.abs(r - (168 + (128 / 255) * (195 - 95))) <= 1, String(r));
});

test('button finish recolours buttons only', () => {
  const at = paint({ button: [200, 160, 90] });
  assert.notDeepEqual(at(3), [40, 30, 25]);
  assert.deepEqual(at(1), [115, 115, 115]);
});

test('cloth takes its colour from the swatch and flattens its lighting', () => {
  const size = 40, data = new Uint8ClampedArray(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const light = x < size / 2 ? 80 : 120; // uneven lighting across the swatch
    data.set([light, light, light, 255], (y * size + x) * 4);
  }
  const cloth = prepareCloth(data, size, size, 'plain');
  assert.deepEqual(cloth.color.map(Math.round), [100, 100, 100]);
  const centre = cloth.texture[10 * size + 8];
  assert.ok(Math.abs(centre) < .08, `broad lighting should be removed, got ${centre}`);
});

test('satin changes only the lapel pixels', () => {
  const pixels = new Uint8ClampedArray([100, 100, 100, 255, 100, 100, 100, 255]);
  satinFinish(pixels, new Uint8ClampedArray([115, 115]), new Uint8ClampedArray([0, 255]), [20, 20, 30], 115);
  assert.deepEqual([...pixels.slice(0, 3)], [100, 100, 100]);
  assert.ok(pixels[4] < 60 && pixels[6] > pixels[4], [...pixels.slice(4, 7)].join());
});

test('a single-garment view keeps that garment and its buttons on the page colour', () => {
  const pixels = new Uint8ClampedArray([10, 10, 10, 255, 10, 10, 10, 255, 10, 10, 10, 255, 10, 10, 10, 255]);
  const mask = new Uint8ClampedArray([255, 0, 90, 255, 0, 255, 90, 255, 0, 0, 255, 255, 0, 0, 0, 255]);
  const box = isolate(pixels, mask, 4, 'jacket');
  const at = i => [...pixels.slice(i * 4, i * 4 + 3)];
  assert.deepEqual([at(0), at(1), at(2), at(3)], [[10, 10, 10], [240, 236, 231], [10, 10, 10], [240, 236, 231]]);
  assert.deepEqual(box, [0, 0, 2, 0]);
});

test('every hairstyle and lapel finish has its picture', () => {
  for (const size of ['std', 'zoom']) {
    for (const style of ['loose', 'bob']) for (const view of ['front', 'back'])
      assert.ok(existsSync(new URL(`${size}/hair-${style}-${view}.webp`, assets)), `hair ${style} ${view} ${size}`);
    for (const key of Object.keys(looks).filter(k => /^(notch|peak|shawl|double)-/.test(k)))
      assert.ok(existsSync(new URL(`${size}/lapel-${key.split('-')[0]}.webp`, assets)), `lapel ${key} ${size}`);
  }
});

test('a single-garment view has no pale ring where a button meets the cloth', () => {
  const pixels = new Uint8ClampedArray([20, 20, 20, 255, 20, 20, 20, 255, 20, 20, 20, 255]);
  const mask = new Uint8ClampedArray([255, 0, 90, 255, 110, 0, 90, 255, 0, 0, 255, 255]);
  isolate(pixels, mask, 3, 'jacket');
  assert.deepEqual([...pixels.slice(4, 7)], [20, 20, 20]);
});
