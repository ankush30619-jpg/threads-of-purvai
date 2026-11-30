import test from 'node:test';
import assert from 'node:assert/strict';
import { suggestSize, encodeDesign, decodeDesign, extrasPrice } from '../../dist/configurator/features.mjs';

test('the suggested size covers the largest measurement on the site size chart', () => {
  assert.equal(suggestSize({ bust: 76, waist: 60, hip: 84 }).size, 32);
  assert.equal(suggestSize({ bust: 88, waist: 72, hip: 96 }).size, 38);
  const uneven = suggestSize({ bust: 84, waist: 66, hip: 101 });
  assert.equal(uneven.size, 42);
  assert.equal(uneven.decidedBy, 'hips');
});

test('no size is suggested without a measurement or outside the chart', () => {
  assert.equal(suggestSize({}), null);
  assert.equal(suggestSize({ bust: 'abc' }), null);
  assert.equal(suggestSize({ bust: 140 }).size, null);
});

const design = {
  kind: 'suit', fabric: 'crepe-merlot', bottomFabric: 'twill-navy', hair: 'bob', buttonMaterial: 'metal',
  lapelFinish: 'black', showJacket: false, style: { lapel: 'Shawl', closure: 'Single', trouserCut: 'Wide' },
  size: '40', measurements: { bust: '96' }, initials: 'AB'
};

test('a shared link carries the look but no personal measurements', () => {
  const text = encodeDesign(design);
  assert.match(text, /^[A-Za-z0-9_-]+$/);
  const back = decodeDesign(text);
  assert.equal(back.fabric, 'crepe-merlot');
  assert.equal(back.style.trouserCut, 'Wide');
  assert.equal(back.hair, 'bob');
  assert.equal(back.showJacket, false);
  for (const key of ['size', 'measurements', 'initials']) assert.equal(back[key], undefined, key);
});

test('a damaged or hostile link is ignored', () => {
  assert.equal(decodeDesign('not-json'), null);
  assert.equal(decodeDesign(''), null);
  const odd = Buffer.from(JSON.stringify({ kind: 'suit', fabric: '<img src=x>', hair: 'purple', style: { lapel: '"onx' }, __proto__x: 1 })).toString('base64url');
  const back = decodeDesign(odd);
  assert.equal(back.fabric, undefined);
  assert.equal(back.hair, undefined);
  assert.deepEqual(back.style, {});
});

test('satin lapels and initials add to the sample estimate', () => {
  assert.equal(extrasPrice({ kind: 'suit' }), 0);
  assert.equal(extrasPrice({ kind: 'suit', lapelFinish: 'tonal' }), 10);
  assert.equal(extrasPrice({ kind: 'blazer', lapelFinish: 'black', initials: 'AB' }), 18);
  assert.equal(extrasPrice({ kind: 'trousers', lapelFinish: 'black' }), 0);
});
