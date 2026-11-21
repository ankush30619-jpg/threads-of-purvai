"use strict";

const MATERIAL_STUDIES = [
  {piece: "graphite-suit", note: "Light catches the pale threads running through this charcoal wool. The fine mélange gives the Luca jacket depth."},
  {piece: "ivory-blazer", note: "Fine diagonal ribs cross this chalk-coloured gabardine. Its firm weave holds the clean line of the Forma lapel."},
  {piece: "drape-dress", note: "A lightly pebbled surface softens the light. Cut into the Alba dress, the oxblood crêpe falls in long, fluid folds."},
  {piece: "oxford-shirt", note: "A pale warp crosses a deeper blue weft. The little squares of this Oxford weave give the August shirt its crisp handle."}
];

const LOOKS = [
  {id: "city", title: "City layers", photo: "look-city", alt: "An ivory double-breasted blazer, ecru blouse and sweeping navy trousers worn together in the city.", pieces: ["ivory-blazer", "silk-blouse", "wide-trouser"]},
  {id: "evening", title: "After hours", photo: "look-evening", alt: "An open camel coat draped over the oxblood Alba dress in a stone passage.", pieces: ["camel-coat", "drape-dress"]},
  {id: "weekend", title: "Off duty", photo: "look-weekend", alt: "A moss wool blazer layered over a sky-blue Oxford shirt at a pavement café.", pieces: ["olive-jacket", "oxford-shirt"]}
];

function fabricAlt(piece) {
  return `${piece.colour} ${piece.fabric.toLowerCase()} in close-up under silver-toned light`;
}


function fabricLayers(piece, photo, alt) {
  const cardImage = (name, description, layer, hidden = "") => imageTag(name, description,
    `class="${layer}" ${hidden} srcset="assets/${name}-card.webp 360w, assets/${name}.webp ${name.startsWith("fabric-") ? 553 : 557}w" sizes="(max-width:760px) 46vw, 23vw"`);
  return cardImage(photo, alt, "outfit-layer") +
    cardImage("fabric-" + piece.id, "", "fabric-layer", 'aria-hidden="true"');
}

function fabricToggle(piece) {
  return `<button type="button" class="fabric-toggle" data-fabric-toggle
    aria-label="Fabric preview for ${esc(piece.name)}, ${esc(piece.fabric)}" aria-pressed="false">
    <span class="fabric-toggle-pill">${icon("weave")}<span data-fabric-label>Fabric</span></span>
  </button>`;
}

function toggleCardFabric(button) {
  const card = button.closest(".fabric-card");
  const show = card.classList.toggle("show-fabric");
  button.setAttribute("aria-pressed", String(show));
  button.querySelector("[data-fabric-label]").textContent = show ? "Outfit" : "Fabric";
}

function categoryCard(group) {
  const piece = getProduct(group.sample);
  return `<article class="category-tile fabric-card">
    <a href="#/shop?category=${group.id}" class="category-link" aria-label="Shop ${esc(group.name)}">
      <div class="category-image">${fabricLayers(piece, group.photo, group.alt)}</div>
      <div class="category-caption">
        <h3>${esc(group.name)}</h3>
        <div class="category-material"><small>${esc(piece.fabric)}</small></div>
      </div>
    </a>
    ${fabricToggle(piece)}
  </article>`;
}

function libraryCopy(study) {
  const piece = getProduct(study.piece);
  return `<div class="study-title"><h3>${esc(piece.fabric)}</h3><span>${esc(piece.colour)}</span></div>
    <p>${esc(study.note)}</p>
    <a class="line-link study-shop" href="#/product/${piece.id}">Shop ${esc(piece.name.replace(/^The /, "the "))} ${icon("east")}</a>`;
}

function materialLibrary() {
  const first = MATERIAL_STUDIES[0];
  return `<section class="section material-section reveal" id="fabric-library" aria-labelledby="material-heading">
    <div class="material-layout">
      <div class="material-plate">
        ${MATERIAL_STUDIES.map(({piece}, i) => `<img src="assets/fabric-${piece}.webp" loading="lazy" decoding="async"
          data-study-image="${piece}" class="study-image${i === 0 ? " selected" : ""}"
          aria-hidden="${i !== 0}" alt="${esc(fabricAlt(getProduct(piece)))}">`).join("")}
      </div>
      <div class="material-editorial">
        ${eyebrow("MATERIAL STUDIES")}
        <h2 id="material-heading" tabindex="-1">The fabric <em>library.</em></h2>
        <p class="study-intro">Choose a swatch to explore the weave.</p>
        <div class="study-swatches" role="group" aria-label="Choose a fabric">
          ${MATERIAL_STUDIES.map(({piece}, i) => {
            const p = getProduct(piece);
            return `<button type="button" class="study-swatch" data-study="${p.id}" aria-pressed="${i === 0}" aria-controls="study-detail"
              aria-label="${esc(p.colour)}, ${esc(p.fabric)}" title="${esc(p.colour)} · ${esc(p.fabric)}">${imageTag("fabric-" + p.id, "")}</button>`;
          }).join("")}
        </div>
        <div id="study-detail" class="study-detail" aria-live="polite" aria-atomic="true">${libraryCopy(first)}</div>
      </div>
    </div>
  </section>`;
}

function selectStudy(button) {
  if (button.getAttribute("aria-pressed") === "true") return;
  const study = MATERIAL_STUDIES.find(({piece}) => piece === button.dataset.study);
  if (!study) return;
  const section = button.closest(".material-section");
  section.querySelectorAll("[data-study]").forEach(option => {
    option.setAttribute("aria-pressed", String(option === button));
  });
  section.querySelectorAll("[data-study-image]").forEach(photo => {
    const selected = photo.dataset.studyImage === study.piece;
    photo.classList.toggle("selected", selected);
    photo.setAttribute("aria-hidden", String(!selected));
  });
  section.querySelector(".study-detail").innerHTML = libraryCopy(study);
}

function shopTheLook() {
  return `<section class="section look-section reveal" id="shop-the-look" aria-labelledby="looks-heading">
    <div class="section-heading"><div>${eyebrow("THE STYLING EDIT")}<h2 id="looks-heading" tabindex="-1">Shop the <em>look.</em></h2></div></div>
    <div class="look-grid">
      ${LOOKS.map(look => `<article class="look-card">
        <button type="button" class="look-action" data-look="${look.id}" aria-label="Shop look, ${esc(look.title)}"
          aria-haspopup="dialog" aria-controls="panel">
          <span class="look-frame">${imageTag(look.photo, look.alt)}</span>
          <span class="look-bottom"><span class="look-name">${look.title}</span><span class="look-cta">Shop look ${icon("east")}</span></span>
        </button>
      </article>`).join("")}
    </div>
  </section>`;
}

function lookContents(look) {
  return `<div class="look-drawer-photo">${imageTag(look.photo, look.alt)}</div>
    <p class="look-drawer-intro">Choose a piece to see its fabric, fit and sizes.</p>
    <div class="look-list">${look.pieces.map(id => {
      const p = getProduct(id);
      return `<a class="look-item" href="#/product/${p.id}">
        ${imageTag(p.id, "")}<span class="look-item-info"><strong>${esc(p.name)}</strong><small>${esc(p.colour)} · ${esc(p.fabric)}</small></span>
        <span class="look-item-price">${money(p.price)} ${icon("east")}</span>
      </a>`;
    }).join("")}</div>`;
}

function productGallery(piece) {
  return `<div class="product-gallery">
    <div class="pdp-photo">
      ${imageTag(piece.id, piece.name + " in " + piece.colour, 'class="main-product-image"')}
      ${imageTag("fabric-" + piece.id, fabricAlt(piece), 'class="pdp-fabric" aria-hidden="true"')}
      <button class="zoom" data-act="zoom" aria-label="Enlarge product photograph">${icon("zoom")}</button>
    </div>
    <div class="gallery-tabs" role="group" aria-label="Photograph view">
      <button data-view="full" aria-pressed="true" class="active">Full look</button>
      <button data-view="detail" aria-pressed="false">Detail</button>
      <button data-view="fabric" aria-pressed="false">Fabric</button>
    </div>
  </div>`;
}

function selectGalleryView(button) {
  const gallery = button.closest(".product-gallery");
  const plate = gallery.querySelector(".pdp-photo");
  const fabric = button.dataset.view === "fabric";
  plate.classList.toggle("fabric-view", fabric);
  plate.classList.toggle("detail-view", button.dataset.view === "detail");
  plate.querySelector(".main-product-image").setAttribute("aria-hidden", String(fabric));
  plate.querySelector(".pdp-fabric").setAttribute("aria-hidden", String(!fabric));
  plate.querySelector(".zoom").setAttribute("aria-label", fabric ? "Enlarge fabric photograph" : "Enlarge product photograph");
  gallery.querySelectorAll("[data-view]").forEach(option => {
    option.classList.toggle("active", option === button);
    option.setAttribute("aria-pressed", String(option === button));
  });
}

function scrollHomeSection(id) {
  if (!["fabric-library", "shop-the-look"].includes(id)) return false;
  const section = document.getElementById(id);
  if (!section) return false;
  section.scrollIntoView({block: "start", behavior: "instant"});
  section.querySelector("h2")?.focus({preventScroll: true});
  return true;
}
