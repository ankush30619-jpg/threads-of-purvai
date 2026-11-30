// Markup for the photographic suit designer. studio-v2.mjs keeps the state and
// handles the events; the data-* attributes here are the ones it listens for.

import { suggestSize } from './features.mjs';

export const LAYERED = ['suit', 'blazer', 'trousers'];
export const VISUAL_KEYS = {
  suit: ['lapel', 'closure', 'trouserCut', 'buttonMaterial'],
  blazer: ['lapel', 'closure', 'buttonMaterial'],
  trousers: ['trouserCut']
};
const TITLES = { suit: 'Tailor-made suit', blazer: 'Tailor-made blazer', trousers: 'Tailor-made trousers' };
const STEPS = [
  ['fabric', 'Fabric', '<path d="M4 6h16v12H4zM4 10h16M4 14h16M9 6v12M15 6v12"/>'],
  ['style', 'Style', '<circle cx="6" cy="7" r="2.6"/><circle cx="6" cy="17" r="2.6"/><path d="M8.2 8.6 20 17M8.2 15.4 20 7"/>'],
  ['finishing', 'Details', '<circle cx="12" cy="12" r="8"/><path d="M9.5 9.5h.01M14.5 9.5h.01M9.5 14.5h.01M14.5 14.5h.01"/>'],
  ['fit', 'Fit', '<path d="M3 15 15 3l6 6L9 21zM13 5l2 2M10 8l2 2M7 11l2 2"/>']
];

const jacket = lapels => `<path d="M17 5 8 9 5 42h6l2-24v30h22V18l2 24h6L40 9l-9-4-7 15z"/>${lapels}`;
const legs = d => `<path d="${d}"/>`;
const DRAWINGS = {
  'lapel|Notch': jacket('<path d="m17 5 1 9 3-1-1 3 4 4 4-4-1-3 3 1 1-9"/>'),
  'lapel|Peak': jacket('<path d="m17 5-1 8 4-3v5l4 5 4-5v-5l4 3-1-8"/>'),
  'lapel|Shawl': jacket('<path d="M17 5c-2 6 2 12 7 15 5-3 9-9 7-15"/>'),
  'closure|Single': jacket('<path d="m17 5 7 15 7-15M24 20v28"/><circle cx="24" cy="26" r="1.4"/><circle cx="24" cy="33" r="1.4"/>'),
  'closure|Double': jacket('<path d="m17 5 12 17-2 26M31 5l-4 12"/><circle cx="19" cy="25" r="1.4"/><circle cx="27" cy="25" r="1.4"/><circle cx="19" cy="32" r="1.4"/><circle cx="27" cy="32" r="1.4"/><circle cx="19" cy="39" r="1.4"/><circle cx="27" cy="39" r="1.4"/>'),
  'trouserCut|Straight': legs('M15 4h18l2 44h-8l-3-30-3 30h-8z'),
  'trouserCut|Wide': legs('M15 4h18l9 44H28l-4-30-4 30H6z'),
  'trouserCut|Tapered': legs('M15 4h18l-3 40h-5l-1-26-1 26h-5z')
};
const drawing = (path, size = 48) => `<svg viewBox="0 0 48 52" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;

function tiles(ctx, title, key, values, note = '') {
  return `<fieldset class="lc-group"><legend>${title}</legend><div class="lc-tiles">${values.map(value => {
    const on = ctx.selected.style[key] === value;
    return `<button type="button" class="lc-tile" data-choice="${key}|${value}" aria-pressed="${on}">${drawing(DRAWINGS[`${key}|${value}`])}<span>${value}</span></button>`;
  }).join('')}</div>${note ? `<p class="lc-note">${note}</p>` : ''}</fieldset>`;
}

const face = hair => `<circle cx="24" cy="21" r="9"/><path d="${hair}"/><path d="M12 48c2-9 7-12 12-12s10 3 12 12"/>`;
const HAIR = [
  ['bun', 'Low bun', face('M15 20c0-9 18-9 18 0M33 22c5 0 6 6 1 8')],
  ['loose', 'Long', face('M15 19c0-11 18-11 18 0l3 21-7-3M15 19l-3 21 7-3')],
  ['bob', 'Bob', face('M15 19c0-11 18-11 18 0l1 12h-4M15 19l-1 12h4')]
];
function hairTiles(ctx) {
  const current = ctx.selected.hair || 'bun';
  return `<fieldset class="lc-group"><legend>Model hairstyle</legend><div class="lc-tiles">${HAIR.map(([value, label, path]) =>
    `<button type="button" class="lc-tile" data-choice="hair|${value}" aria-pressed="${current === value}">${drawing(path)}<span>${label}</span></button>`).join('')}</div></fieldset>`;
}

function specOnly(ctx, groups) {
  if (!groups.length) return '';
  return `<details class="lc-more"><summary>More options (saved to your specification, not shown in the preview)</summary>${groups.map(([title, key, values]) =>
    `<fieldset class="designer-option"><legend>${ctx.esc(title)}</legend><div>${values.map(value =>
      ctx.option(`${key}|${value}`, value, ctx.selected.style[key] === value, false)).join('')}</div></fieldset>`).join('')}</details>`;
}

function stylePanel(ctx) {
  const kind = ctx.selected.kind, visual = VISUAL_KEYS[kind];
  const rest = ctx.groups.filter(([, key]) => !visual.includes(key));
  return `${kind !== 'trousers' ? tiles(ctx, 'Lapel', 'lapel', ['Notch', 'Peak', 'Shawl']) + tiles(ctx, 'Front', 'closure', ['Single', 'Double'], 'Double-breasted has six buttons and peak lapels.') : ''}
  ${kind !== 'blazer' ? tiles(ctx, 'Trousers', 'trouserCut', ['Straight', 'Wide', 'Tapered']) : ''}${hairTiles(ctx)}${specOnly(ctx, rest)}`;
}

function detailPanel(ctx) {
  const { selected, esc, option } = ctx;
  const finishes = ['horn', 'corozo', 'metal', 'shell', 'covered'];
  const finish = selected.lapelFinish || 'cloth';
  return `${selected.kind !== 'trousers' ? `<fieldset class="designer-option"><legend>Satin lapels <small>+ €10 in the sample estimate</small></legend><div>${[['cloth', 'None'], ['tonal', 'Satin, cloth colour'], ['black', 'Satin, black']].map(([value, label]) =>
    option(`lapelFinish|${value}`, label, finish === value)).join('')}</div></fieldset><fieldset class="designer-option"><legend>Button finish</legend><div>${finishes.map(value =>
    option(`buttonMaterial|${value}`, value[0].toUpperCase() + value.slice(1), selected.buttonMaterial === value)).join('')}</div></fieldset>` : ''}
  <label class="designer-input">Button thread colour <small>spec only</small><input type="color" data-colour-field="threadColor" value="${esc(selected.threadColor)}"></label>
  <label class="designer-input">Lining colour <small>spec only</small><input type="color" data-colour-field="lining" value="${esc(selected.lining)}"></label>
  <label class="designer-input">Embroidered initials <small>spec only, + €8 in the sample estimate</small><input maxlength="3" autocomplete="off" data-initials value="${esc(selected.initials)}" placeholder="Optional, up to 3 letters"></label>`;
}

function fabricPanel(ctx) {
  const target = ctx.selected.target || 'both';
  const select = (attribute, label, all, current, values) => `<select ${attribute} aria-label="${label}"><option value="">${all}</option>${values.map(value =>
    `<option ${current === value ? 'selected' : ''}>${ctx.esc(value)}</option>`).join('')}</select>`;
  const unique = key => [...new Set(ctx.fabrics.map(fabric => fabric[key]))].sort();
  const active = Object.values(ctx.filters).filter(Boolean).length - (ctx.filters.q ? 1 : 0);
  const swatches = [...new Map(ctx.fabrics.map(fabric => [fabric.group, fabric.color]))].sort();
  const chips = `<div class="lc-chips" role="group" aria-label="Filter by colour">${swatches.map(([group, color]) =>
    `<button type="button" data-chip-color="${ctx.esc(group)}" aria-pressed="${ctx.filters.color === group}" title="${ctx.esc(group)}" aria-label="${ctx.esc(group)} fabrics" style="--chip:${color}"></button>`).join('')}</div>`;
  return `${ctx.selected.kind === 'suit' ? `<div class="lc-target" role="group" aria-label="Apply fabric to">${[['both', 'Whole suit'], ['jacket', 'Jacket'], ['bottom', 'Trousers']].map(([value, label]) =>
    `<button type="button" data-choice="target|${value}" aria-pressed="${target === value}">${label}</button>`).join('')}</div>` : ''}
  <div class="lc-search"><input type="search" data-fabric-search placeholder="Search fabrics by name or property" value="${ctx.esc(ctx.filters.q)}" aria-label="Search sample fabrics">
  <details class="lc-filters"><summary>Filters${active > 0 ? ` (${active})` : ''}</summary><div>
  ${select('data-filter-color', 'Filter by colour', 'All colours', ctx.filters.color, unique('group'))}
  ${select('data-filter-season', 'Filter by season', 'Any season', ctx.filters.season, unique('season'))}
  ${select('data-filter-family', 'Filter by weave', 'All weaves', ctx.filters.family, unique('family'))}
  ${select('data-filter-material', 'Filter by material', 'All materials', ctx.filters.material, unique('material'))}
  ${select('data-filter-pattern', 'Filter by pattern', 'All patterns', ctx.filters.pattern, unique('pattern'))}
  </div></details></div>${chips}<div id="fabric-results">${fabricCards(ctx)}</div>`;
}

export function fabricCards(ctx) {
  const { selected, esc } = ctx;
  const chosen = selected.target === 'bottom' ? selected.bottomFabric : selected.fabric;
  const list = ctx.fabrics.filter(ctx.matches);
  return `<p class="lc-count" role="status">${list.length} / ${ctx.fabrics.length} sample fabrics</p><div class="lc-grid">${list.map(fabric =>
    `<div class="lc-cell"><button type="button" class="lc-card" data-fabric="${fabric.id}" aria-pressed="${chosen === fabric.id}" aria-label="Sample ${esc(`${fabric.name} ${fabric.colorName}`)}">
    <img loading="lazy" src="${fabric.swatch}" alt=""><span class="lc-card-name"><strong>${esc(fabric.colorName)}</strong><em>${ctx.money(ctx.priceWith(fabric))}</em></span>
    <small>${esc(fabric.family)} · ${esc(fabric.material)}</small></button>
    <button type="button" class="lc-info" data-fabric-info="${fabric.id}" aria-label="More about ${esc(`${fabric.name} ${fabric.colorName}`)}">i</button></div>`).join('')}</div>${list.length ? '' : '<p class="lc-note">No fabric matches. Clear a filter or the search.</p>'}`;
}

function suggestion(measurements) {
  const result = suggestSize(measurements);
  if (!result) return 'Enter bust, waist or hips to see a suggested size.';
  if (!result.size) return 'These measurements are outside the sample size chart. Choose "My measurements".';
  return `Sample chart suggests <strong>EU ${result.size}</strong> (set by your ${result.decidedBy}). <button type="button" data-use-size="${result.size}">Use EU ${result.size}</button>`;
}
export const suggestionHtml = suggestion;

function fitPanel(ctx) {
  const { selected, esc, option } = ctx;
  const values = selected.measurements || {};
  const field = (key, label, unit, min, max) => `<label class="designer-input">${label} (${unit})<input type="number" inputmode="decimal" data-measure="${key}" min="${min}" max="${max}" value="${esc(values[key] || '')}"></label>`;
  const body = `<h3>Your body profile</h3><div class="designer-measures">${field('height', 'Height', 'cm', 120, 220)}${field('weight', 'Weight', 'kg', 30, 200)}${field('age', 'Age', 'years', 16, 110)}${field('bust', 'Chest / bust', 'cm', 50, 180)}${field('waist', 'Waist', 'cm', 40, 180)}${field('hip', 'Hips', 'cm', 50, 190)}${field('inseam', 'Inseam', 'cm', 40, 120)}</div>
  <p class="lc-suggest" id="lc-suggest" role="status">${suggestion(values)}</p>`;
  return `<div class="designer-pills">${option('fitMode|size', 'EU size', selected.fitMode === 'size')}${option('fitMode|measure', 'My measurements', selected.fitMode === 'measure')}</div>
  ${selected.fitMode === 'size' ? `<label class="designer-input">EU size<select data-size><option value="">Choose size</option>${[32, 34, 36, 38, 40, 42, 44, 46, 48, 50].map(v => `<option value="${v}" ${selected.size == v ? 'selected' : ''}>EU ${v}</option>`).join('')}</select></label>` : '<p class="lc-note">Fill in height, bust, waist, hips and inseam.</p>'}
  ${body}<p class="lc-note">Measurements stay on this device. A size suggestion and a picture cannot establish garment fit. <a href="#/size-guide">Size guide</a></p>`;
}

export function layeredControls(ctx) {
  const { selected, openTab } = ctx;
  const body = openTab === 'fabric' ? fabricPanel(ctx) : openTab === 'style' ? stylePanel(ctx)
    : openTab === 'finishing' ? detailPanel(ctx) : fitPanel(ctx);
  const patterned = ctx.patterned.length ? `<p class="lc-note">${ctx.esc(ctx.patterned.join(' and '))}: stripes and checks are drawn onto the photograph as an approximation.</p>` : '';
  return `<div class="designer-controls">
  <div class="lc-panel">${ctx.garmentTools}<div class="designer-scroller">${body}</div></div>
  <div class="lc-steps" role="tablist" aria-orientation="vertical">${STEPS.map(([id, name, path]) =>
    `<button type="button" role="tab" aria-selected="${openTab === id}" data-tab="${id}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true">${path}</svg><span>${name}</span></button>`).join('')}</div>
  <div class="lc-side"><div class="lc-side-head"><h1>${TITLES[selected.kind]}</h1><div class="designer-summary"><div><strong>${ctx.money(ctx.price)}</strong></div></div></div>
  <p class="lc-cloth">${ctx.clothSummary}</p>${patterned}
  <button type="button" class="lc-next" data-next-step>${openTab === 'fit' ? 'Add design to bag' : 'Continue'}</button>
  <div class="lc-links"><button type="button" class="lc-save" data-save-config>Save design</button><button type="button" class="lc-save" data-share>Share link</button><button type="button" class="lc-save" data-save-design>Save image</button><button type="button" class="lc-save" data-fit-room>Try on me</button></div>
  <span class="save-status" role="status">${ctx.esc(ctx.savedNotice)}</span>
  <p class="lc-note">Sample fabrics and indicative EUR prices. No live purchase. Model pictures are AI-generated previews, not a fit guarantee.</p></div></div>`;
}

export function layeredGallery(ctx) {
  const { selected, view, crop } = ctx;
  const jacketOn = selected.showJacket !== false;
  const thumb = angle => `<button type="button" data-angle="${angle}" aria-pressed="${view === angle && crop === 'full'}" aria-label="${angle} view"><img src="./configurator/assets/thumb-${angle}.webp" alt=""><span>${angle === 'front' ? 'Front' : 'Back'}</span></button>`;
  const detail = (id, label) => `<button type="button" class="lc-detail" data-crop="${id}" aria-pressed="${crop === id}">${label}</button>`;
  return `<div class="designer-gallery"><div class="designer-stage${ctx.magnified ? ' magnified' : ''}"><canvas id="designer-canvas" width="864" height="1548" role="img" aria-label="${selected.kind} on a model, ${view} view"></canvas><div class="stage-loading" id="stage-loading" role="status">Preparing your design…</div></div>
  <div class="lc-views">${thumb('front')}${thumb('back')}
  ${selected.kind !== 'trousers' ? detail('solo-jacket', 'Jacket') : ''}${selected.kind !== 'blazer' ? detail('solo-trousers', 'Trousers') : ''}
  ${selected.kind !== 'trousers' ? detail('lapel', 'Lapel') + detail('buttons', 'Buttons') + detail('pockets', 'Pockets') : ''}
  <button type="button" data-preview-zoom aria-pressed="${Boolean(ctx.magnified)}">Zoom</button>
  ${selected.kind === 'suit' ? `<button type="button" data-jacket-toggle aria-pressed="${!jacketOn}">${jacketOn ? 'Hide jacket' : 'Show jacket'}</button>` : ''}</div></div>`;
}
