const safe = /^[a-z0-9-]+$/;

export function resolveLayers(manifest, choice, size = 'std') {
  if (!manifest.webSizes[size]) throw new Error(`Unknown preview size: ${size}`);
  if (!manifest.views.includes(choice.view)) throw new Error(`Unknown view: ${choice.view}`);

  const fabrics = new Set(manifest.fabrics.map(fabric => fabric.id));
  if (!fabrics.has(choice.jacketFabric)) throw new Error(`Unknown jacket fabric: ${choice.jacketFabric}`);
  if (!fabrics.has(choice.trouserFabric)) throw new Error(`Unknown trouser fabric: ${choice.trouserFabric}`);

  const values = {
    view: choice.view,
    jacketFabric: choice.jacketFabric,
    trouserFabric: choice.trouserFabric
  };
  if (Object.values(values).some(value => !safe.test(String(value)))) throw new Error('Unsafe layer key');

  return manifest.stack
    .filter(layer => choice.showJacket !== false || !['jacket', 'buttons'].includes(layer))
    .map(layer => {
      const relative = manifest.assets[layer].replace(/\{(\w+)\}/g, (_, key) => values[key]);
      return { layer, relative, url: `./atelier-layers/${size}/${relative}` };
    });
}
