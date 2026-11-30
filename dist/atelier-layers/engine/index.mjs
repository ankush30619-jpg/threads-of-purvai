import {resolveLayers} from './layers.mjs';
import {composeLayers, preloadLayers} from './compositor.mjs';

let manifestTask;

function getManifest() {
  if (!manifestTask) {
    manifestTask = fetch(new URL('../manifest.json', import.meta.url))
      .then(response => {
        if (!response.ok) throw new Error(`Unable to load layered preview manifest (${response.status})`);
        return response.json();
      });
  }
  return manifestTask;
}

export async function renderLayeredSuit(canvas, choice, sizeName = 'std') {
  const manifest = await getManifest();
  const layers = resolveLayers(manifest, choice, sizeName);
  const size = manifest.webSizes[sizeName];
  return composeLayers(canvas, layers, size);
}

export async function preloadLayeredSuit(choice, sizeName = 'std') {
  const manifest = await getManifest();
  return preloadLayers(resolveLayers(manifest, choice, sizeName));
}
