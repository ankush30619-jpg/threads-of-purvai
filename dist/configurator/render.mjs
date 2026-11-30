// Suit preview from approved photographs. Each look is one picture plus a mask;
// only the masked garment pixels are recoloured, so every fabric keeps the same
// outline, folds and shadows. Assets: phase0/tools/build_suit.py.
//
// Mask channels: R jacket, G trousers, B the garment's grey shade where R or G
// is set; where both are zero, B marks buttons.

const LAPELS = ['notch', 'peak', 'shawl'];
const CUTS = ['straight', 'wide', 'tapered'];
const lower = value => String(value || '').toLowerCase();
const clamp = (x, low, high) => x < low ? low : x > high ? high : x;

export function lookKey({ view, showJacket = true, lapel, closure, cut } = {}) {
  const leg = CUTS.includes(lower(cut)) ? lower(cut) : 'straight';
  if (view === 'back') return `back-${showJacket ? 'jacket' : 'none'}-${leg}`;
  if (!showJacket) return `none-${leg}`;
  if (lower(closure) === 'double') return `double-${leg}`;
  return `${LAPELS.includes(lower(lapel)) ? lower(lapel) : 'notch'}-${leg}`;
}

/** Split a swatch photograph into one colour and a fine weave texture without its broad lighting. */
export function prepareCloth(data, width, height, pattern) {
  const count = width * height;
  const light = new Float32Array(count);
  const color = [0, 0, 0];
  for (let p = 0; p < count; p++) {
    const i = p * 4;
    light[p] = .22 * data[i] + .69 * data[i + 1] + .09 * data[i + 2];
    for (let c = 0; c < 3; c++) color[c] += data[i + c] / count;
  }
  const radius = 6, stride = width + 1;
  const sums = new Float64Array(stride * (height + 1));
  for (let y = 0; y < height; y++) {
    let row = 0;
    for (let x = 0; x < width; x++) {
      row += light[y * width + x];
      sums[(y + 1) * stride + x + 1] = sums[y * stride + x + 1] + row;
    }
  }
  const mean = light.reduce((a, b) => a + b, 0) / count || 1;
  const texture = new Float32Array(count);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const x0 = Math.max(0, x - radius), x1 = Math.min(width, x + radius + 1);
    const y0 = Math.max(0, y - radius), y1 = Math.min(height, y + radius + 1);
    const local = (sums[y1 * stride + x1] - sums[y0 * stride + x1] - sums[y1 * stride + x0] + sums[y0 * stride + x0])
      / ((x1 - x0) * (y1 - y0));
    texture[y * width + x] = clamp((light[y * width + x] - local) / mean, -.35, .35);
  }
  return { color, texture, textureSize: [width, height], pattern };
}

const wrap = (value, period) => ((value % period) + period) % period;
const mirror = (value, size) => { const v = wrap(value, size * 2); return v < size ? v : size * 2 - 1 - v; };

// Woven patterns are drawn upright at garment scale; `unit` is about 1 cm on the model.
const PATTERNS = {
  pinstripe: (x, y, unit) => wrap(x, unit * 1.7) < unit * .16 ? 1.34 : 1,
  stripe: (x, y, unit) => wrap(x, unit * 1.1) < unit * .5 ? 1.08 : .95,
  seersucker: (x, y, unit) => 1 + .09 * Math.sin(x / unit * 5.2),
  check: (x, y, unit) => {
    const a = wrap(x, unit * 4), b = wrap(y, unit * 4.6);
    return a < unit * .18 || b < unit * .18 ? 1.28 : a < unit * 1.2 !== b < unit * 1.2 ? 1.07 : .97;
  },
  houndstooth: (x, y, unit) => {
    const a = wrap(Math.floor((x + wrap(y, unit * .6)) / (unit * .3)), 2), b = wrap(Math.floor(y / (unit * .3)), 2);
    return a === b ? 1.2 : .86;
  },
  herringbone: (x, y, unit) => {
    const direction = wrap(Math.floor(x / (unit * .8)), 2) ? 1 : -1;
    return Math.sin((y + x * direction) / unit * 9) > 0 ? 1.09 : .93;
  },
  birdseye: (x, y, unit) => Math.sin(x / unit * 9) * Math.sin(y / unit * 9) > .45 ? 1.22 : .98
};
export function patternName(...words) {
  const text = words.join(' ').toLowerCase();
  if (/glen|check|plaid|windowpane|tartan/.test(text)) return 'check';
  return Object.keys(PATTERNS).find(name => text.includes(name)) || 'plain';
}

/** Recolour the masked pixels of `pixels` in place. */
export function recolor(pixels, mask, { width, jacket, trousers, button, jacketShade, trouserShade }) {
  const unit = width / 110;
  const parts = [[0, jacket, jacketShade], [1, trousers, trouserShade]].filter(part => part[1]);
  for (const [, cloth] of parts) {
    cloth.luma = .22 * cloth.color[0] + .69 * cloth.color[1] + .09 * cloth.color[2];
  }
  for (let i = 0, p = 0; i < pixels.length; i += 4, p++) {
    const r = mask[i], g = mask[i + 1], b = mask[i + 2];
    if (!r && !g) {
      if (!b || !button) continue;
      const light = (.22 * pixels[i] + .69 * pixels[i + 1] + .09 * pixels[i + 2]) / 45;
      for (let c = 0; c < 3; c++) pixels[i + c] += (button[c] * clamp(light, .45, 1.9) - pixels[i + c]) * (b / 255);
      continue;
    }
    const x = p % width, y = (p - x) / width;
    for (const [channel, cloth, reference] of parts) {
      const alpha = mask[i + channel] / 255;
      if (!alpha) continue;
      let shade = b / reference;
      // Pale cloth would burn out if highlights were scaled as strongly as on grey.
      if (shade > 1) shade = 1 + (shade - 1) * (1 - cloth.luma / 255 * .65);
      let factor = shade;
      if (cloth.texture) {
        const [w, h] = cloth.textureSize;
        const scale = width / 864;
        factor *= 1 + .75 * cloth.texture[mirror(Math.floor(y / scale), h) * w + mirror(Math.floor(x / scale), w)];
      }
      const draw = PATTERNS[cloth.pattern];
      // Shifting by the local shade lets stripes bend a little with the folds.
      if (draw) factor *= draw(x + (b / reference - 1) * unit * 1.4, y, unit);
      const lift = (b / reference - 1) * 16 * (1 - cloth.luma / 255);
      for (let c = 0; c < 3; c++) {
        const base = cloth.color[c];
        const target = clamp(base * factor + Math.max(0, factor - 1) * (255 - base) * .12 + lift, 0, 255);
        pixels[i + c] += (target - b) * alpha;
      }
    }
  }
}

export const BACKDROP = [240, 236, 231];

/** Glossy facing on the lapel pixels given by `area` (0-255), shaded like the photograph. */
export function satinFinish(pixels, shade, area, color, reference) {
  for (let p = 0; p < area.length; p++) {
    const alpha = area[p] / 255;
    if (!alpha) continue;
    const light = shade[p] / reference;
    const gloss = Math.max(0, light - .9) * 150 + Math.max(0, light - 1.1) * 190;
    for (let c = 0; c < 3; c++) {
      const target = clamp(color[c] * (.72 + .55 * (light - .7)) + gloss, 0, 255);
      pixels[p * 4 + c] += (target - pixels[p * 4 + c]) * alpha;
    }
  }
}

/** Keep one garment on the page colour. Returns its bounds [left, top, right, bottom]. */
export function isolate(pixels, mask, width, garment) {
  let left = width, top = Infinity, right = -1, bottom = -1;
  const count = pixels.length / 4, cover = new Uint8ClampedArray(count);
  for (let p = 0; p < count; p++) {
    const r = mask[p * 4], g = mask[p * 4 + 1], button = !r && !g ? mask[p * 4 + 2] : 0;
    cover[p] = garment === 'jacket' ? r + button : g;
  }
  // A part-covered pixel with solid cloth or button on both sides is a seam inside the garment.
  const solid = p => p >= 0 && p < count && cover[p] > 215;
  const enclosed = (p, step) => [1, 2, 3, 4].some(n => solid(p - n * step)) && [1, 2, 3, 4].some(n => solid(p + n * step));
  for (let i = 0, p = 0; i < pixels.length; i += 4, p++) {
    const seam = cover[p] > 0 && cover[p] <= 215 && (enclosed(p, 1) || enclosed(p, width));
    const alpha = seam ? 1 : cover[p] / 255;
    for (let c = 0; c < 3; c++) pixels[i + c] = BACKDROP[c] + (pixels[i + c] - BACKDROP[c]) * alpha;
    if (alpha > .5) {
      const x = p % width, y = (p - x) / width;
      if (x < left) left = x;
      if (x > right) right = x;
      if (y < top) top = y;
      if (y > bottom) bottom = y;
    }
  }
  return right < 0 ? null : [left, top, right, bottom];
}

export const BUTTONS = {
  horn: null, corozo: [128, 92, 62], metal: [190, 156, 90], shell: [222, 214, 200], covered: 'cloth'
};
const FRAMES = {
  full: [0, 0, 1, 1], jacket: [.19, .15, .62, .38], trousers: [.2, .36, .6, .6],
  lapel: [.34, .17, .32, .2], buttons: [.37, .27, .26, .17], pockets: [.29, .36, .42, .13]
};

const ASSETS = new URL('./assets/', import.meta.url);
const cache = new Map();
function remember(key, create, limit = 24) {
  let task = cache.get(key);
  cache.delete(key);
  if (!task) task = create().catch(error => { cache.delete(key); throw error; });
  cache.set(key, task);
  while (cache.size > limit) cache.delete(cache.keys().next().value);
  return task;
}
function image(url) {
  return new Promise((resolve, reject) => {
    const element = new Image();
    element.onload = () => resolve(element);
    element.onerror = () => reject(new Error(`Unable to load ${url}`));
    element.src = url;
  });
}
function pixelsOf(source, width = source.naturalWidth, height = source.naturalHeight) {
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  context.drawImage(source, 0, 0, width, height);
  return context.getImageData(0, 0, width, height);
}
const manifest = () => remember('looks', async () => {
  const response = await fetch(new URL('looks.json', ASSETS));
  if (!response.ok) throw new Error('Unable to load looks.json');
  return response.json();
});
const picture = url => remember(url, async () => pixelsOf(await image(url)), 10);
const cloth = fabric => remember(`cloth:${fabric.swatch}`, async () => {
  const source = await image(new URL(fabric.swatch, new URL('../', import.meta.url)).href);
  const data = pixelsOf(source, 144, 96);
  return prepareCloth(data.data, 144, 96, patternName(fabric.family, fabric.pattern, fabric.design, fabric.id));
}, 60);

const latest = new WeakMap();

/** Paint one look. Resolves false when a newer request for this canvas replaced it. */
export async function renderSuit(canvas, config = {}) {
  const request = {};
  latest.set(canvas, request);
  const solo = ['jacket', 'trousers'].includes(config.solo) ? config.solo : null;
  const framing = !solo && FRAMES[config.framing] ? config.framing : 'full';
  const size = config.size === 'zoom' || framing !== 'full' ? 'zoom' : 'std';
  // The trousers alone come from the picture without a jacket, so the waist is complete.
  const key = lookKey(solo ? { ...config, view: 'front', showJacket: solo === 'jacket' } : config);
  const style = key.split('-')[0];
  const hair = !solo && ['loose', 'bob'].includes(config.hair) ? config.hair : null;
  const satin = config.satin && config.jacket && ['notch', 'peak', 'shawl', 'double'].includes(style);
  try {
    const [info, photo, mask, jacket, trousers, lapel, hairLayer] = await Promise.all([
      manifest(),
      picture(new URL(`${size}/${key}.webp`, ASSETS).href),
      picture(new URL(`${size}/${key}-mask.webp`, ASSETS).href),
      config.jacket ? cloth(config.jacket) : null,
      config.trousers ? cloth(config.trousers) : null,
      satin ? picture(new URL(`${size}/lapel-${style}.webp`, ASSETS).href) : null,
      hair ? remember(`hair:${size}:${hair}:${config.view}`, () => image(new URL(`${size}/hair-${hair}-${config.view === 'back' ? 'back' : 'front'}.webp`, ASSETS).href)) : null
    ]);
    if (latest.get(canvas) !== request) return false;
    const output = new ImageData(new Uint8ClampedArray(photo.data), photo.width, photo.height);
    const finish = BUTTONS[lower(config.buttonMaterial)];
    recolor(output.data, mask.data, {
      width: photo.width, jacket: jacket && { ...jacket }, trousers: trousers && { ...trousers },
      button: finish === 'cloth' ? (jacket || {}).color : finish,
      jacketShade: info.looks[key].jacketShade, trouserShade: info.looks[key].trouserShade
    });
    if (lapel) {
      const count = photo.width * photo.height, shade = new Uint8ClampedArray(count), area = new Uint8ClampedArray(count);
      for (let p = 0; p < count; p++) {
        shade[p] = mask.data[p * 4 + 2];
        area[p] = mask.data[p * 4] ? lapel.data[p * 4] : 0;
      }
      const base = (jacket || {}).color || [110, 110, 110];
      satinFinish(output.data, shade, area, config.satinColor || base.map(v => v * .82), info.looks[key].jacketShade);
    }
    const bounds = solo ? isolate(output.data, mask.data, photo.width, solo) : null;
    const full = document.createElement('canvas');
    full.width = photo.width; full.height = photo.height;
    full.getContext('2d').putImageData(output, 0, 0);
    if (hairLayer) full.getContext('2d').drawImage(hairLayer, 0, 0, photo.width, photo.height);
    const [fx, fy, fw, fh] = FRAMES[framing];
    let box = [fx * photo.width, fy * photo.height, fw * photo.width, fh * photo.height].map(Math.round);
    if (bounds) {
      const pad = Math.round(photo.width * .04);
      const x = Math.max(0, bounds[0] - pad), y = Math.max(0, bounds[1] - pad);
      box = [x, y, Math.min(photo.width, bounds[2] + pad) - x, Math.min(photo.height, bounds[3] + pad) - y];
    }
    canvas.width = box[2]; canvas.height = box[3];
    canvas.getContext('2d').drawImage(full, ...box, 0, 0, box[2], box[3]);
    return true;
  } catch (error) {
    if (latest.get(canvas) !== request) return false;
    throw error;
  }
}

/** Fetch the likely next pictures so the following click feels immediate. */
export function preloadLooks(configs, size = 'std') {
  for (const config of configs) {
    const key = lookKey(config);
    for (const name of [`${key}.webp`, `${key}-mask.webp`]) {
      picture(new URL(`${size}/${name}`, ASSETS).href).catch(() => {});
    }
  }
}
