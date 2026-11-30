// Small rules of the designer that need no page: size suggestion, share links, add-on prices.

// Same figures as the site's women's size guide: EU 32 upwards, 4 cm per size.
const CHART = { bust: 76, waist: 60, hip: 84 };
const NAMES = { bust: 'bust', waist: 'waist', hip: 'hips' };

/** The smallest chart size that covers every measurement given. A guide, not a fit promise. */
export function suggestSize(measurements = {}) {
  let step = -1, decidedBy = null;
  for (const [key, base] of Object.entries(CHART)) {
    const value = Number(measurements[key]);
    if (!(value > 0)) continue;
    const needed = Math.max(0, Math.ceil((value - base) / 4));
    if (needed > step) { step = needed; decidedBy = NAMES[key]; }
  }
  if (step < 0) return null;
  return { size: step > 9 ? null : 32 + step * 2, decidedBy };
}

const ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const CHOICE = /^[A-Za-z0-9][A-Za-z0-9 -]{0,20}$/;
const FIELDS = {
  kind: value => ['suit', 'blazer', 'trousers'].includes(value),
  fabric: value => ID.test(value),
  bottomFabric: value => ID.test(value),
  hair: value => ['bun', 'bob', 'loose'].includes(value),
  buttonMaterial: value => ['horn', 'corozo', 'metal', 'shell', 'covered'].includes(value),
  lapelFinish: value => ['cloth', 'tonal', 'black'].includes(value),
  showJacket: value => typeof value === 'boolean'
};
const STYLE_KEYS = ['lapel', 'closure', 'trouserCut', 'pockets', 'buttonCount', 'fit', 'jacketLength', 'hem'];

function clean(source) {
  const result = { style: {} };
  for (const [key, valid] of Object.entries(FIELDS)) {
    if (source[key] !== undefined && valid(source[key])) result[key] = source[key];
  }
  for (const key of STYLE_KEYS) {
    const value = source.style?.[key];
    if (typeof value === 'string' && CHOICE.test(value)) result.style[key] = value;
  }
  return result;
}

/** The look only: never size, measurements or initials. */
export function encodeDesign(design) {
  return btoa(JSON.stringify(clean(design))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function decodeDesign(text) {
  try {
    const source = JSON.parse(atob(String(text || '').replace(/-/g, '+').replace(/_/g, '/')));
    return source && typeof source === 'object' ? clean(source) : null;
  } catch { return null; }
}

export function extrasPrice(design) {
  let total = 0;
  const jacket = ['suit', 'blazer'].includes(design.kind);
  if (jacket && ['tonal', 'black'].includes(design.lapelFinish)) total += 10;
  if (jacket && String(design.initials || '').trim()) total += 8;
  return total;
}
