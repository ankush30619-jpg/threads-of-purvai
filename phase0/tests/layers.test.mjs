import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {resolveLayers} from '../engine/layers.mjs';

const manifest = JSON.parse(await readFile(new URL('../manifest.json', import.meta.url)));

test('jacket-on stack follows the manifest', () => {
  const layers = resolveLayers(manifest, {
    view: 'front', jacketFabric: 'crepe-merlot', trouserFabric: 'crepe-ink', showJacket: true
  });
  assert.deepEqual(layers.map(item => item.layer), ['model', 'shirt', 'trousers', 'jacket', 'buttons']);
  assert.match(layers[2].url, /crepe-ink\/front__trousers/);
  assert.match(layers[3].url, /crepe-merlot\/front__jacket/);
});

test('jacket hide removes jacket and buttons', () => {
  const layers = resolveLayers(manifest, {
    view: 'front', jacketFabric: 'crepe-champagne', trouserFabric: 'crepe-champagne', showJacket: false
  });
  assert.deepEqual(layers.map(item => item.layer), ['model', 'shirt', 'trousers']);
});

test('unknown choices are rejected', () => {
  assert.throws(() => resolveLayers(manifest, {
    view: 'back', jacketFabric: 'crepe-champagne', trouserFabric: 'crepe-champagne', showJacket: true
  }), /Unknown view/);
  assert.throws(() => resolveLayers(manifest, {
    view: 'front', jacketFabric: 'not-real', trouserFabric: 'crepe-champagne', showJacket: true
  }), /Unknown jacket fabric/);
});
