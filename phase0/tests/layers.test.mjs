import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolveLayers, expectedFiles } from '../engine/layers.mjs';

const manifest = JSON.parse(readFileSync(new URL('../manifest.json', import.meta.url)));
const paths = config => resolveLayers(manifest, config).map(layer => layer.path);

test('default look resolves every layer, bottom to top', () => {
  assert.deepEqual(paths({}), [
    'common/front__model__hair-bun',
    'common/front__shirt',
    'crepe-champagne/front__trousers__cut-straight',
    'crepe-champagne/front__jacket__closure-single__lapel-notch',
    'common/front__buttons__closure-single__buttons-horn'
  ]);
});

test('jacket and trousers take their fabric independently', () => {
  const result = paths({ fabrics: { jacket: 'crepe-merlot', trousers: 'crepe-ink' } });
  assert.ok(result.includes('crepe-ink/front__trousers__cut-straight'));
  assert.ok(result.includes('crepe-merlot/front__jacket__closure-single__lapel-notch'));
});

test('order follows z even when the manifest lists layers out of order', () => {
  const shuffled = { ...manifest, layers: [...manifest.layers].reverse() };
  assert.deepEqual(resolveLayers(shuffled, {}).map(l => l.id), ['model', 'shirt', 'trousers', 'jacket', 'buttons']);
});

test('hiding the jacket also hides its buttons', () => {
  assert.deepEqual(resolveLayers(manifest, { hide: ['jacket'] }).map(l => l.id), ['model', 'shirt', 'trousers']);
});

for (const [label, config, pattern] of [
  ['view', { view: 'back' }, /Unknown view "back"/],
  ['fabric', { fabrics: { jacket: 'denim' } }, /Unknown fabric "denim"/],
  ['fabric slot', { fabrics: { skirt: 'crepe-ink' } }, /Unknown fabric slot "skirt"/],
  ['option', { options: { collar: 'band' } }, /Unknown option "collar"/],
  ['option value', { options: { lapel: 'shawl' } }, /Unknown value "shawl" for option "lapel"/]
]) {
  test(`rejects an unknown ${label} instead of guessing a file`, () => {
    assert.throws(() => resolveLayers(manifest, config), pattern);
  });
}

test('expected files multiply fabric layers only by fabric', () => {
  const files = expectedFiles(manifest);
  assert.equal(files.length, 3 + 3 * 2); // model, shirt, buttons + 3 fabrics x (jacket, trousers)
  assert.equal(new Set(files).size, files.length);
});

test('adding a lapel adds one jacket file per fabric and nothing else', () => {
  const bigger = { ...manifest, options: { ...manifest.options, lapel: ['notch', 'peak'] } };
  const added = expectedFiles(bigger).filter(f => !expectedFiles(manifest).includes(f));
  assert.deepEqual(added.sort(), ['crepe-champagne', 'crepe-ink', 'crepe-merlot']
    .map(f => `${f}/front__jacket__closure-single__lapel-peak`));
});
