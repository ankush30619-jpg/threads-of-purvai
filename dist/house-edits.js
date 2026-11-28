const houseEditions = {
  "/lookbook": {
    label: "The lookbook", title: "A wardrobe in motion.", image: "look-city",
    intro: "Three ways to wear the collection, from the first train to the last table.",
    entries: [
      ["look-city","City hours","Button the Forma over an open-neck shirt. A straight trouser lets the shoulder line lead.","Explore the Forma blazer","#/product/ivory-blazer"],
      ["look-weekend","Off the clock","Wear a crisp shirt loose over a wide trouser. Turn back the cuff to soften the proportions.","Explore the Arco trouser","#/product/wide-trouser"],
      ["look-evening","After dusk","Let a fluid dress carry the evening. Keep the outer layer open to reveal the drape.","Explore the Alba dress","#/product/drape-dress"]
    ]
  },
  "/cloth-notes": {
    label: "Cloth notes", title: "Read the cloth.", image: "campaign-hand",
    intro: "A closer look at three sample weaves and what each brings to a tailored suit.",
    entries: [
      ["../cloth/assets/twill-midnight","Worsted twill","Look for the fine diagonal rib. Midnight blue gives a two-piece suit a crisp, continuous line.","Try midnight twill","#/design/suit?cloth=twill-midnight"],
      ["../cloth/assets/linen-oat","Slub linen","Irregular yarn gives the surface its character. Oat lends a relaxed jacket a softly mottled finish.","Try oat linen","#/design/blazer?cloth=linen-oat"],
      ["../cloth/assets/pinstripe-ink","Chalk pinstripe","Fine stripes draw the eye along the leg. Try the cloth on a straight trouser to see the effect.","Try ink pinstripe","#/design/trousers?cloth=pinstripe-ink"]
    ]
  }
};
function houseEditLinks() {
  return '<section class="edition-links" aria-label="Explore the house">' + Object.entries(houseEditions).map(([path, e]) =>
    `<a href="#${path}"><img src="assets/${e.image}.webp" alt="" loading="lazy"><div><small>${e.label}</small><h2>${e.title}</h2><span>Explore the edit ↗</span></div></a>`).join("") + '</section>';
}
function houseEditPage(path) {
  const e = houseEditions[path];
  return `<article class="house-edition"><header><div><a href="#/">Home</a> / ${e.label}<h1>${e.title}</h1><p>${e.intro}</p></div><img src="assets/${e.image}.webp" alt=""></header>
    <div class="edition-stories">${e.entries.map(([img,title,copy,action,to]) =>
      `<section><a href="${to}" aria-label="${action}"><img loading="lazy" src="assets/${img}.webp" alt="${title}"></a><h2>${title}</h2><p>${copy}</p><a href="${to}">${action} →</a></section>`).join("")}</div></article>`;
}
function clothRibbon() {
  return `<section class="cloth-ribbon"><div><small>THE ATELIER</small><h2>Begin with a swatch.</h2><a href="#/fabric-library">Browse sample fabrics →</a></div><div class="ribbon-swatches">${[["crepe-champagne","Champagne crêpe"],["twill-midnight","Midnight twill"],["linen-sage","Sage linen"]].map(([id,title])=>`<a href="#/design/suit?cloth=${id}"><img src="cloth/assets/${id}.webp" loading="lazy" alt=""><span>${title}</span></a>`).join("")}</div></section>`;
}
