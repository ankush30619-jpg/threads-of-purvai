// Stacks the resolved layers onto one canvas. Nothing is painted until every
// layer has arrived, and only the latest choice may paint.
import { resolveLayers } from './layers.mjs';

export class MissingLayersError extends Error {
  constructor(missing) {
    super(`Missing layer images: ${missing.join(', ')}`);
    this.name = 'MissingLayersError';
    this.missing = missing;
  }
}

function readImage(url) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Unable to load ${url}`));
    image.src = url;
  });
}

export function createCompositor({ manifest, baseUrl, loadImage = readImage, cacheLimit = 40 }) {
  const cache = new Map();   // url -> promise, oldest first
  const latest = new WeakMap(); // canvas -> newest request

  function load(url) {
    let task = cache.get(url);
    cache.delete(url);
    if (!task) task = loadImage(url).catch(error => { cache.delete(url); throw error; });
    cache.set(url, task);
    while (cache.size > cacheLimit) cache.delete(cache.keys().next().value);
    return task;
  }

  const urls = (config, size) => resolveLayers(manifest, config).map(layer => `${baseUrl}/${size}/${layer.path}.webp`);

  async function fetchAll(list) {
    const results = await Promise.allSettled(list.map(load));
    const missing = list.filter((_, i) => results[i].status === 'rejected');
    if (missing.length) throw new MissingLayersError(missing);
    return results.map(result => result.value);
  }

  return {
    /** Resolves true when painted, false when a newer choice replaced this one. */
    async render(canvas, config = {}, { size = 'std' } = {}) {
      const request = {};
      latest.set(canvas, request);
      let images;
      try {
        images = await fetchAll(urls(config, size));
      } catch (error) {
        if (latest.get(canvas) !== request) return false;
        throw error;
      }
      if (latest.get(canvas) !== request) return false;
      const [width, height] = manifest.webSizes[size];
      if (canvas.width !== width) canvas.width = width;
      if (canvas.height !== height) canvas.height = height;
      const context = canvas.getContext('2d');
      context.clearRect(0, 0, width, height);
      for (const image of images) context.drawImage(image, 0, 0, width, height);
      return true;
    },
    async preload(config = {}, { size = 'std' } = {}) {
      await fetchAll(urls(config, size));
    }
  };
}
