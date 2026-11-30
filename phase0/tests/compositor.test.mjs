import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createCompositor, MissingLayersError } from '../engine/compositor.mjs';

const manifest = JSON.parse(readFileSync(new URL('../manifest.json', import.meta.url)));

// A canvas that records what was painted; the browser canvas cannot run in Node.
function fakeCanvas() {
  const canvas = { width: 0, height: 0, drawn: [] };
  canvas.getContext = () => ({
    clearRect: () => { canvas.drawn.length = 0; },
    drawImage: image => canvas.drawn.push(image.url)
  });
  return canvas;
}
function fakeLoader({ fail = () => false, gate = () => null } = {}) {
  const calls = [];
  const load = async url => {
    calls.push(url);
    await gate(url);
    if (fail(url)) throw new Error('404');
    return { url };
  };
  return { load, calls };
}
const make = (loader, extra = {}) => createCompositor({ manifest, baseUrl: '/web', loadImage: loader.load, ...extra });

test('paints every layer bottom to top at the standard size', async () => {
  const loader = fakeLoader(), canvas = fakeCanvas();
  assert.equal(await make(loader).render(canvas), true);
  assert.deepEqual([canvas.width, canvas.height], [1080, 1920]);
  assert.equal(canvas.drawn[0], '/web/std/common/front__model__hair-bun.webp');
  assert.equal(canvas.drawn.at(-1), '/web/std/common/front__buttons__closure-single__buttons-horn.webp');
  assert.equal(canvas.drawn.length, 5);
});

test('zoom uses the larger files and canvas', async () => {
  const loader = fakeLoader(), canvas = fakeCanvas();
  await make(loader).render(canvas, {}, { size: 'zoom' });
  assert.deepEqual([canvas.width, canvas.height], [1620, 2880]);
  assert.ok(canvas.drawn.every(url => url.startsWith('/web/zoom/')));
});

test('a missing layer names the file and keeps the previous picture', async () => {
  const loader = fakeLoader({ fail: url => url.includes('crepe-ink') }), canvas = fakeCanvas();
  const compositor = make(loader);
  await compositor.render(canvas);
  const before = [...canvas.drawn];
  await assert.rejects(
    compositor.render(canvas, { fabrics: { jacket: 'crepe-ink', trousers: 'crepe-ink' } }),
    error => error instanceof MissingLayersError && error.missing.length === 2 && error.missing[0].includes('crepe-ink')
  );
  assert.deepEqual(canvas.drawn, before);
});

test('an older, slower choice never overwrites a newer one', async () => {
  let release;
  const slow = new Promise(resolve => { release = resolve; });
  const loader = fakeLoader({ gate: url => url.includes('crepe-merlot') ? slow : null }), canvas = fakeCanvas();
  const compositor = make(loader);
  const older = compositor.render(canvas, { fabrics: { jacket: 'crepe-merlot' } });
  const newer = compositor.render(canvas, { fabrics: { jacket: 'crepe-ink' } });
  assert.equal(await newer, true);
  release();
  assert.equal(await older, false);
  assert.ok(canvas.drawn.some(url => url.includes('crepe-ink')));
  assert.ok(!canvas.drawn.some(url => url.includes('crepe-merlot')));
});

test('a superseded render that fails stays silent', async () => {
  const loader = fakeLoader({ fail: url => url.includes('crepe-merlot') }), canvas = fakeCanvas();
  const compositor = make(loader);
  const older = compositor.render(canvas, { fabrics: { jacket: 'crepe-merlot' } });
  const newer = compositor.render(canvas);
  assert.deepEqual(await Promise.all([older, newer]), [false, true]);
});

test('changing one fabric downloads only the new layer', async () => {
  const loader = fakeLoader(), compositor = make(loader), canvas = fakeCanvas();
  await compositor.render(canvas);
  loader.calls.length = 0;
  await compositor.render(canvas, { fabrics: { jacket: 'crepe-ink' } });
  assert.deepEqual(loader.calls, ['/web/std/crepe-ink/front__jacket__closure-single__lapel-notch.webp']);
});

test('a failed download is tried again next time', async () => {
  let broken = true;
  const loader = fakeLoader({ fail: () => broken }), compositor = make(loader), canvas = fakeCanvas();
  await assert.rejects(compositor.render(canvas), MissingLayersError);
  broken = false;
  assert.equal(await compositor.render(canvas), true);
});

test('preload fetches ahead so the next render needs no download', async () => {
  const loader = fakeLoader(), compositor = make(loader), canvas = fakeCanvas();
  await compositor.preload({ fabrics: { jacket: 'crepe-merlot' } });
  loader.calls.length = 0;
  await compositor.render(canvas, { fabrics: { jacket: 'crepe-merlot' } });
  assert.deepEqual(loader.calls, []);
});

test('the cache drops the least recently used image beyond its limit', async () => {
  const loader = fakeLoader(), compositor = make(loader, { cacheLimit: 5 }), canvas = fakeCanvas();
  await compositor.render(canvas);
  await compositor.render(canvas, { fabrics: { jacket: 'crepe-ink' } });
  loader.calls.length = 0;
  await compositor.render(canvas);
  assert.deepEqual(loader.calls, ['/web/std/crepe-champagne/front__jacket__closure-single__lapel-notch.webp']);
});
