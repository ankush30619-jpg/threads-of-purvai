// Turns a customer's choices into the ordered list of image layers to stack.
// File key: {fabric|common}/{view}__{layer}[__{option}-{value}]...
// tools/renders.py builds the same keys; tests/test_renders.py keeps the two equal.

function oneOf(value, allowed, label) {
  if (!allowed.includes(value)) throw new Error(`Unknown ${label} "${value}"`);
  return value;
}

function checkNames(given, known, label) {
  for (const name of Object.keys(given)) oneOf(name, known, label);
}

function fileKey(layer, view, fabric, options) {
  const parts = [view, layer.id, ...layer.keys.map(key => `${key}-${options[key]}`)];
  return `${fabric || 'common'}/${parts.join('__')}`;
}

export function resolveLayers(manifest, { view = manifest.views[0], fabrics = {}, options = {}, hide = [] } = {}) {
  oneOf(view, manifest.views, 'view');
  const slots = manifest.layers.map(l => l.fabricSlot).filter(Boolean);
  checkNames(fabrics, slots, 'fabric slot');
  checkNames(options, Object.keys(manifest.options), 'option');
  const chosen = {};
  for (const [name, values] of Object.entries(manifest.options)) {
    const value = options[name] ?? values[0];
    if (!values.includes(value)) throw new Error(`Unknown value "${value}" for option "${name}"`);
    chosen[name] = value;
  }
  return manifest.layers
    .filter(layer => !hide.includes(layer.group))
    .sort((a, b) => a.z - b.z)
    .map(layer => {
      const fabric = layer.fabricSlot
        ? oneOf(fabrics[layer.fabricSlot] ?? manifest.fabrics[0], manifest.fabrics, 'fabric')
        : null;
      return { id: layer.id, z: layer.z, path: fileKey(layer, view, fabric, chosen) };
    });
}

/** Every file a complete delivery must contain. */
export function expectedFiles(manifest) {
  const files = [];
  for (const view of manifest.views) {
    for (const layer of manifest.layers) {
      let combos = [{}];
      for (const key of layer.keys) {
        combos = combos.flatMap(combo => manifest.options[key].map(value => ({ ...combo, [key]: value })));
      }
      for (const fabric of layer.fabricSlot ? manifest.fabrics : [null]) {
        for (const combo of combos) files.push(fileKey(layer, view, fabric, combo));
      }
    }
  }
  return files;
}
