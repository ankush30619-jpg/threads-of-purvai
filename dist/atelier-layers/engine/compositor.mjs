const cache = new Map();
const pending = new WeakMap();

function loadImage(url) {
  if (!cache.has(url)) {
    const task = new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error(`Missing layer: ${url}`));
      image.src = url;
    }).catch(error => {
      cache.delete(url);
      throw error;
    });
    cache.set(url, task);
  }
  return cache.get(url);
}

export function preloadLayers(layers) {
  return Promise.allSettled(layers.map(layer => loadImage(layer.url)));
}

export async function composeLayers(canvas, layers, size) {
  const request = {};
  pending.set(canvas, request);
  const images = await Promise.all(layers.map(layer => loadImage(layer.url)));
  if (pending.get(canvas) !== request) return false;

  const frame = document.createElement('canvas');
  frame.width = size.width;
  frame.height = size.height;
  const context = frame.getContext('2d');
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = 'high';
  images.forEach(image => context.drawImage(image, 0, 0, size.width, size.height));

  if (pending.get(canvas) !== request) return false;
  canvas.width = size.width;
  canvas.height = size.height;
  canvas.getContext('2d').drawImage(frame, 0, 0);
  return true;
}

export function clearLayerCache() {
  cache.clear();
}
