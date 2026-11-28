
"use strict";
const main=document.getElementById("main-content"),panel=document.getElementById("panel");
const STORAGE="purvai.v1.";
function readStore(key,fallback){try{return JSON.parse(localStorage.getItem(STORAGE+key))??fallback;}catch{return fallback;}}
function saveStore(key,value){try{localStorage.setItem(STORAGE+key,JSON.stringify(value));return true;}catch{return false;}}
let wishes=readStore("wishlist",[]),bag=readStore("bag",[]);
if(!Array.isArray(wishes))wishes=[];if(!Array.isArray(bag))bag=[];
function validLine(l){return l&&getProduct(l.id)&&typeof l.key==="string"&&Number.isInteger(l.qty)&&l.qty>0&&Number.isFinite(l.price);}
bag=bag.filter(validLine);
let currentPage="",slide=0,slideTimer=null,autoPlay=false,activePanel="",lastTrigger=null,panelBack="",toastTimer=0,routedOnce=false,revealer;
let pdSize="",pdQty=1,pdId="",guideUnit="cm",guideDept="women";
const moneyTotal=()=>bag.reduce((s,l)=>s+l.qty*l.price,0);
const numItems=()=>bag.reduce((s,l)=>s+l.qty,0);
function routeInfo(){const raw=location.hash.startsWith("#/")?location.hash.slice(1):"/";const [path,qs=""]=raw.split("?");return {path,params:new URLSearchParams(qs)};}
function notifyUser(message){const node=document.getElementById("toast");node.textContent=message;node.classList.add("shown");clearTimeout(toastTimer);toastTimer=setTimeout(()=>node.classList.remove("shown"),2600);}
function updateCounts(){const count=numItems();document.querySelector(".bag-count").textContent=count;document.querySelector(".bag-count").hidden=!count;document.querySelector(".bag-btn").setAttribute("aria-label",`Open shopping bag, ${count} ${count===1?"item":"items"}`);document.querySelector(".wish-dot").hidden=!wishes.length;}
function productCard(p){const saved=wishes.includes(p.id);return `<article class="product-card fabric-card"><div class="product-pic"><span class="sample-badge">SAMPLE</span><a href="#/product/${p.id}" aria-label="View ${esc(p.name)}">${fabricLayers(p,p.id,p.name+" in "+p.colour)}<span class="fabric-caption" aria-hidden="true">${esc(p.fabric)}</span></a>${fabricToggle(p)}<button class="save-product ${saved?"is-saved":""}" type="button" data-wish="${p.id}" aria-label="${saved?"Remove from":"Add to"} wishlist, ${esc(p.name)}" aria-pressed="${saved}">${icon("heart")}</button></div><div class="product-caption"><div><a href="#/product/${p.id}" class="product-name">${p.name}</a><p><i class="colour-dot" style="--swatch:${p.tone}"></i>${p.colour}</p><small class="indicative-label">Sample product</small></div><span>${money(p.price)}<small>indicative</small></span></div></article>`;}
function eyebrow(label){return `<div class="eyebrow"><i aria-hidden="true"></i>${label}</div>`;}
function heroPhoto(s,i,first){return `<picture><source media="(max-width:700px)" srcset="assets/${s.mobile || s.photo+"-mobile"}.webp"><img src="assets/${s.photo}.webp" alt="${esc(s.alt)}" loading="${first?"eager":"lazy"}" ${first?'fetchpriority="high"':""} decoding="async"></picture>`;}
function heroSlide(s,i){return `<div class="hero-image ${i===slide?"active":""}" data-hero-image="${i}" aria-hidden="${i!==slide}">${heroPhoto(s,i,i===0)}</div>`;}
function heroCopy(s){return `${eyebrow(s.label)}<h1>${s.title}<em>${s.italic}</em></h1><p>${s.description}</p><div class="hero-actions"><a class="btn light" href="${s.link}">${s.cta}</a><a href="${s.next}" class="hero-secondary">${s.second}</a></div>`;}
function hero(){return `<section class="hero" aria-roledescription="carousel" aria-label="Seasonal campaign"><div class="hero-images">${CAMPAIGNS.map(heroSlide).join("")}</div><div class="hero-shade"></div><div class="hero-inner"><div class="hero-copy" id="hero-copy" aria-live="off">${heroCopy(CAMPAIGNS[slide])}</div></div><div class="hero-pager" aria-label="Campaign controls"><span class="fraction"><span id="slide-number">0${slide+1}</span><i></i>0${CAMPAIGNS.length}</span><div class="hero-arrows"><button data-slide="-1" aria-label="Previous campaign">${icon("left")}</button><button data-slide="1" aria-label="Next campaign">${icon("right")}</button></div><button class="slide-play" aria-label="Play campaign slideshow" data-act="play">${icon("play")}</button></div></section>`;}
function sectionHeading(kicker,title,href,label){return `<div class="section-heading"><div>${eyebrow(kicker)}<h2>${title}</h2></div>${href?`<a class="line-link" href="${href}">${label}</a>`:""}</div>`;}
const arrivals = ["ivory-blazer","drape-dress","silk-blouse","wide-trouser","camel-coat","pinstripe-suit","shirt-dress","pleated-skirt"];
function arrivalCards(filter){
  const pieces=arrivals.map(getProduct).filter(p=>filter==="all"||p.category===filter);
  return pieces.slice(0,6).map(productCard).join("");
}
function fashionTile(photo,title,href,alt,cta="Explore"){
  return `<a class="fashion-tile" href="${href}">${imageTag(photo,alt)}<div><h3>${title}</h3><span>${cta} &nbsp; →</span></div></a>`;
}
function homePage(){
  const tabs=[["all","All pieces"],["tailoring","Tailoring"],["shirts","Shirts"],["dresses","Dresses"],["bottoms","Trousers & skirts"],["outerwear","Outerwear"]];
  return `<div class="fashion-home">${hero()}${houseEditLinks()}
  <section class="fashion-section"><h2>New arrivals</h2><div class="arrival-tabs" aria-label="Filter new arrivals">${tabs.map(([id,name])=>`<button type="button" data-arrival="${id}" aria-pressed="${id==="all"}">${name}</button>`).join("")}</div><div class="arrival-grid" id="arrival-grid">${arrivalCards("all")}</div><a class="all-arrivals" href="#/shop">View all pieces</a></section>
  ${guideBanner("/occasion-edit","Explore the occasion edit")}
  <section class="fashion-mosaic" aria-label="Collection edits">${fashionTile("edit-coat","The coat edit","#/shop?category=outerwear","A camel collar framing a woman's face")}${fashionTile("edit-dress","Everyday dresses","#/shop?category=dresses","Ivory shirt dress in a sunlit studio")}${fashionTile("edit-shirt","The shirt edit","#/shop?category=shirts","Folded ivory shirting")}${fashionTile("edit-atelier","Made to measure","#/atelier","Woman seated in white tailoring","Design your piece")}</section>
  ${cutFeature()}
  <section class="fashion-section capsule"><h2>The capsule wardrobe</h2><div>${[["silk-blouse","White shirts","shirts"],["wide-trouser","Tailored trousers","bottoms"],["ivory-blazer","Sharp jackets","tailoring"],["drape-dress","Essential dresses","dresses"]].map(([p,t,c])=>fashionTile(p,t,"#/shop?category="+c,getProduct(p).name)).join("")}</div></section>${clothRibbon()}${guideBanner("/measurement-guide","Open the measuring guide")}</div>`;
}
function footerContent(){return `<div class="footer-inner"><div class="letters"><div>${eyebrow("LETTERS FROM PURVAI")}<h2>Stay in <em>the know.</em></h2><p>Seasonal edits, new silhouettes and notes from The Atelier.</p></div><form id="newsletter-form"><label for="letter-email" class="sr">Email address for the Purvai newsletter</label><div class="subscribe-row"><input id="letter-email" required type="email" placeholder="Your email address" autocomplete="email"><button type="submit">Subscribe</button></div><div class="form-status" aria-live="polite" id="letter-status"></div></form></div><div class="footer-main"><div class="footer-lockup"><a href="#/" aria-label="Threads of Purvai home"><img src="assets/purvai-signature.png" width="664" height="334" alt="Threads of Purvai"></a><p>Indian heritage. Modern European style.</p></div><div><h3>Collections</h3><a href="#/shop?dept=women">Womenswear</a><a href="#/shop?dept=men">Menswear</a><a href="#/shop">Shop all</a><a href="#/fabric-library">Sample fabrics</a></div><div><h3>The house</h3><a href="#/lookbook">The lookbook</a><a href="#/cloth-notes">Cloth notes</a><a href="#/shop?category=tailoring">Tailoring</a><a href="#/atelier">The Atelier</a><a href="#/saved-designs">Saved designs</a><a href="#/story">Our Story</a><a href="#/wishlist">Wishlist</a><a href="#/bag">Bag</a></div><div><h3>Client care</h3><a href="#/customer-care">Customer care</a><a href="#/size-guide">Size guide</a><a href="#/how-it-works">How it works</a><a href="#/care">Garment care</a><a href="#/contact">Contact</a></div></div><div class="fineprint"><span>© 2026 Threads of Purvai</span><span>Europe <i></i> English <i></i> EUR €</span><a href="#/privacy">Privacy</a></div></div>`;}
function breadcrumbs(items){return `<div class="crumb"><a href="#/">Home</a>${items.map(([txt,href])=>`<span>/</span>${href?`<a href="${href}">${esc(txt)}</a>`:esc(txt)}`).join("")}</div>`;}
function queryURL(params,updates,base="/shop"){const n=new URLSearchParams(params);for(const [k,v] of Object.entries(updates)){if(v)n.set(k,v);else n.delete(k);}return "#"+base+(n.size?"?"+n:"");}
function allSort(list,sort){const out=[...list];if(sort==="low")out.sort((a,b)=>a.price-b.price);if(sort==="high")out.sort((a,b)=>b.price-a.price);if(sort==="name")out.sort((a,b)=>a.name.localeCompare(b.name));return out;}
function matchesSearch(p,q){const terms=q.toLocaleLowerCase().trim().split(/\s+/);const hay=[p.name,p.dept,p.dept==="women"?"womenswear women's":"menswear men's",p.kind,p.colour,p.fabric,p.category,GROUPS.find(c=>c.id===p.category)?.name].join(" ").toLocaleLowerCase();return terms.every(t=>hay.includes(t));}
function filteredProducts(params){
  const dept=params.get("dept"),category=params.get("category"),edit=params.get("edit"),q=params.get("q")||"",budget=params.get("budget");
  const list=PRODUCTS.filter(p=>(!dept||p.dept===dept)&&(!category||p.category===category)&&(!edit||p.season)&&(!budget||p.price<=Number(budget))&&(!q||matchesSearch(p,q)));
  return allSort(list,params.get("sort"));
}
function emptyState(title,copy,label,href="#/shop"){return `<div class="empty-state"><h2>${title}</h2><p>${copy}</p><a href="${href}" class="btn dark">${label}</a></div>`;}
function shopPage(params){
  const dept=params.get("dept"),cat=GROUPS.find(c=>c.id===params.get("category")),q=params.get("q"),season=params.has("edit"),budget=params.get("budget");
  const heading=q?`Results for “${esc(q)}”`:cat?cat.name:season?"The Tailoring Edit":dept==="women"?"Womenswear":dept==="men"?"Menswear":"The wardrobe";
  const description=q?"Search the collection by silhouette, colour or fabric.":cat?cat.description:season?"Sculpted jackets, fluid trousers and textured outer layers from the Autumn / Winter edit.":dept==="men"?"Softly structured suits, refined shirts and outer layers for the everyday.":dept==="women"?"Tailored silhouettes, fluid dresses and contemporary pieces for a personal wardrobe.":"Explore womenswear and menswear, from a softly structured jacket to a fluid evening dress.";
  const list=filteredProducts(params),groupOptions=GROUPS.filter(c=>PRODUCTS.some(p=>(!dept||p.dept===dept)&&p.category===c.id));
  return `<section class="inner-shell shop-page">${breadcrumbs([[heading.replace(/&[^;]+;/g,""),""]])}<div class="inner-title">${eyebrow(season?"AUTUMN / WINTER 2026":"READY TO WEAR")}<h1>${heading}<em>.</em></h1><p>${description}</p></div><div class="collection-filters"><div class="filter-chips"><a class="chip ${!cat?"chosen":""}" href="${queryURL(params,{category:""})}">All pieces</a>${groupOptions.map(g=>`<a class="chip ${cat?.id===g.id?"chosen":""}" href="${queryURL(params,{category:g.id})}">${g.name}</a>`).join("")}</div><div class="listing-tools"><div><button class="filter-btn" data-act="filter">${icon("adjust")} Filters${dept||budget?" (active)":""}</button><span class="results-count">${list.length} ${list.length===1?"piece":"pieces"}</span></div><label class="sort-label">Sort by <select id="shop-sort"><option value="">Featured</option>${[["low","Price, low to high"],["high","Price, high to low"],["name","Name, A–Z"]].map(([v,t])=>`<option value="${v}" ${params.get("sort")===v?"selected":""}>${t}</option>`).join("")}</select></label></div></div>${list.length?`<div class="product-grid">${list.map(productCard).join("")}</div>`:emptyState("No pieces found.","Try a different search or clear the current filters.","Clear filters")}</section>`;
}
function wishlistPage(){const list=wishes.map(getProduct).filter(Boolean);return `<section class="inner-shell">${breadcrumbs([["Wishlist",""]])}<div class="inner-title">${eyebrow("YOUR SELECTION")}<h1>The <em>wishlist.</em></h1><p>Pieces you have saved for another look.</p></div>${list.length?`<div class="product-grid">${list.map(productCard).join("")}</div>`:emptyState("Your wishlist is waiting.","Select the heart on any piece to keep it here.","Explore the collection")}</section>`;}
function sizeButtons(p,chosen,attribute){return `<div class="size-options">${EU_SIZES[p.dept].map(s=>`<button type="button" class="choice ${String(s)===chosen?"chosen":""}" ${attribute}="${s}" aria-pressed="${String(s)===chosen}">${s}</button>`).join("")}</div>`;}
function productPage(p){
  if(p.id!==pdId){pdId=p.id;pdSize="";pdQty=1;}
  const related=PRODUCTS.filter(x=>x.id!==p.id&&x.dept===p.dept).sort((a,b)=>(b.category===p.category)-(a.category===p.category)).slice(0,4);
  return `<section class="inner-shell product-page">${breadcrumbs([[p.dept==="women"?"Women":"Men","#/shop?dept="+p.dept],[p.name,""]])}<div class="product-layout">${productGallery(p)}<div class="product-info">${eyebrow(p.dept==="women"?"WOMENSWEAR":"MENSWEAR")}<span class="sample-inline">SAMPLE PRODUCT</span><h1>${p.name}</h1><div class="pdp-price">${money(p.price)} <small>indicative EUR price</small></div><p>${p.body}</p><div class="product-colour"><i class="colour-dot" style="--swatch:${p.tone}"></i><span>${p.colour}</span></div><div class="pdp-size-title"><strong>EU size</strong><a class="text-link" href="#/size-guide">Size guide</a></div>${sizeButtons(p,pdSize,"data-pd-size")}<p class="field-error" id="pd-error" role="status"></p><div class="buy-row"><div class="quantity"><button type="button" data-pd-qty="-1" aria-label="Decrease quantity">${icon("minus")}</button><span id="pd-qty">${pdQty}</span><button type="button" data-pd-qty="1" aria-label="Increase quantity">${icon("plus")}</button></div><button class="btn dark" data-act="add-product">Add sample to bag</button><button class="btn outline-icon ${wishes.includes(p.id)?"is-saved":""}" data-wish="${p.id}" aria-label="Save ${p.name} to wishlist" aria-pressed="${wishes.includes(p.id)}">${icon("heart")}</button></div><a class="btn outlined custom-link" href="#/atelier?piece=${p.id}">${icon("ruler")} Customise in The Atelier</a><p class="preview-note">Catalogue data and availability are samples. No live purchase is offered.</p><div class="pdp-details"><details open><summary>Fabric & details</summary><p>${p.fabric}. ${p.details.join(" · ")}.</p></details><details><summary>Care</summary><p>${careAdvice(p)}</p><a class="text-link" href="#/care">Read the care guide</a></details></div></div></div></section><section class="section related">${sectionHeading("THE WARDROBE","Related <em>pieces.</em>","",null)}<div class="product-grid">${related.map(productCard).join("")}</div></section>`;
}
function careAdvice(p){return /wool|gabardine/i.test(p.fabric)?"Air between wears, rest the shoulders on a shaped hanger and follow the sewn-in care label before cleaning.":/silk|crêpe/i.test(p.fabric)?"Protect the surface from rough jewellery and follow the care label before steaming or cleaning.":"Shape gently after cleaning, dry away from direct heat and follow the instructions on the garment label.";}
function storyPage(){return `<section class="story-page"><div class="inner-shell story-intro">${breadcrumbs([["Our Story",""]])}${eyebrow("THE HOUSE OF PURVAI")}<h1>Where Indian heritage meets<br><em>modern European style.</em></h1></div><div class="story-cover">${imageTag("campaign-hand","Hand stitching on a wool lapel in The Atelier")}</div><div class="story-text">${eyebrow("OUR STORY")}<h2>Two worlds,<br><em>one wardrobe.</em></h2><div><p>Born in India and inspired by the spirit of Europe, Threads of Purvai is a contemporary fashion label that brings together two worlds through the art of clothing.</p><p>We believe fashion is more than what you wear — it's an expression of identity, culture and individuality.</p><p>Blending the richness of Indian craftsmanship with the elegance of Western fashion, we create thoughtfully designed clothing for women and men. From beautifully tailored custom-fit outfits to effortlessly stylish ready-to-wear collections, every piece reflects our appreciation for detail, individuality and modern aesthetics.</p><p>With a special focus on contemporary womenswear, Threads of Purvai celebrates confidence, elegance and personal style.</p><p class="story-sign">Rooted in India. Inspired by Europe. Created for the World.</p><a class="line-link" href="#/shop">Explore the collection</a></div></div></section>`;}
function carePage(){return `<section class="inner-shell narrow">${breadcrumbs([["Garment care",""]])}<div class="inner-title">${eyebrow("CLIENT CARE")}<h1>Garment <em>care.</em></h1><p>Small habits help preserve the shape, handle and finish of the pieces you wear.</p></div><div class="care-list">${[["Wool & tailoring","Brush lightly with a soft clothes brush after wear. Let the garment rest on a shaped hanger. Follow the care label when professional cleaning is needed."],["Shirts & cotton","Undo buttons before cleaning, shape collars while damp, and press with the heat setting specified on the label."],["Silk & fluid fabrics","Avoid direct perfume and rough jewellery. Keep the piece out of prolonged sunlight and check the garment label before washing or steaming."],["Storing your wardrobe","Use wide hangers for structured jackets and fold heavy knits. Leave a little space between pieces before storing them for the season."]].map(([a,b])=>`<details open><summary>${a}</summary><p>${b}</p></details>`).join("")}</div></section>`;}
function contactPage(){return `<section class="inner-shell narrow">${breadcrumbs([["Contact",""]])}<div class="inner-title">${eyebrow("CLIENT CARE")}<h1>Get in <em>touch.</em></h1><p>Choose a subject and prepare a note for the atelier team.</p></div><form id="contact-form" class="fields"><label>Your name<input required name="name" autocomplete="name"></label><label>Email address<input name="email" required type="email" autocomplete="email"></label><label>Subject<select name="subject"><option>Fit & measurements</option><option>Product information</option><option>Order enquiry</option><option>Other</option></select></label><label>Your message<textarea rows="4" required name="message"></textarea></label><small class="preview-note">Storefront preview. This form prepares a message on this device.</small><button class="btn dark" type="submit">Prepare enquiry</button><p id="contact-status" aria-live="polite"></p></form></section>`;}
function privacyPage(){return `<section class="inner-shell narrow">${breadcrumbs([["Privacy",""]])}<div class="inner-title">${eyebrow("CLIENT CARE")}<h1>Your <em>privacy.</em></h1><p>This storefront is a client preview. Your bag, saved pieces, configurations and preview order summary use this browser’s local storage.</p></div><div class="care-list"><h2>Shopping details</h2><p>Custom measurements are kept only with a saved design or bag line on this device. Removing the design removes those measurements from the relevant list. Checkout contact and address fields are used only for the on-screen preview.</p><h2>Customer-photo try-on</h2><p>Your selected photo is opened with a temporary device-local browser URL and composited in your browser. It is not uploaded or stored by Threads of Purvai, and the temporary reference is released when the try-on closes. A downloaded preview is saved only when you choose Download preview.</p><h2>Manage this device</h2><p>You can remove saved items individually or clear your browser’s site data to reset this preview.</p></div></section>`;}
function customerCarePage(){return `<section class="inner-shell care-hub">${breadcrumbs([["Customer care",""]])}<div class="inner-title">${eyebrow("CLIENT CARE")}<h1>Here when you<br><em>need a hand.</em></h1><p>Guidance for fit, fabrics, garment care and this sample ordering journey.</p></div><div class="care-hub-grid">${[["Size guide","Compare standard EU body measurements.","#/size-guide"],["How it works","Follow the made-to-measure preview from cloth to bag.","#/how-it-works"],["Garment care","Keep tailoring, silk and shirting at their best.","#/care"],["Contact","Prepare an enquiry for the atelier team.","#/contact"],["Privacy","Understand device-local measurements and photo try-on.","#/privacy"]].map(([a,b,c])=>`<a href="${c}"><h2>${a}</h2><p>${b}</p><span>Explore →</span></a>`).join("")}</div></section>`;}
function sizeGuideTable(dept){const women=dept==="women",rows=EU_SIZES[dept],basis=women?[76,60,84]:[88,76,92];return `<table class="guide-table"><caption>${women?"Women’s":"Men’s"} sample body measurements in cm</caption><thead><tr><th scope="col">EU</th><th scope="col">${women?"Bust":"Chest"}</th><th scope="col">Waist</th><th scope="col">Hips</th></tr></thead><tbody>${rows.map((x,i)=>`<tr><th scope="row">${x}</th>${basis.map(b=>`<td>${b+i*4}</td>`).join("")}</tr>`).join("")}</tbody></table>`;}
function sizeGuidePage(){return `<section class="inner-shell size-page">${breadcrumbs([["Size guide",""]])}<div class="inner-title">${eyebrow("FIT & MEASUREMENTS")}<h1>Your EU <em>size guide.</em></h1><p>Sample body measurements for orientation. Personal measurements can be stored with an atelier configuration on this device.</p></div><div class="size-page-grid"><section><h2>Women</h2>${sizeGuideTable("women")}</section><section><h2>Men</h2>${sizeGuideTable("men")}</section></div><p class="preview-note">Keep the tape level and comfortably close to the body. The configurator preview cannot establish garment fit.</p><a class="btn dark" href="#/design/suit">Continue to the designer</a></section>`;}


let latestOrder=readStore("order",null);
function lineMeta(l){return l.custom?`${l.colour} · ${l.cut} · ${l.detail}${l.closure?" · "+l.closure:""} · ${l.size?"EU "+l.size:"Personal measurements"}`:`${getProduct(l.id).colour} · EU ${l.size}`;}
function lineName(l){return l.name||getProduct(l.id)?.name||"SAMPLE atelier design";}
function lineThumbnail(l,scope){
  const p=getProduct(l.id);
  if(!l.custom)return imageTag(l.id,p.name);
  if(l.preview)return `<img src="${esc(l.preview)}" alt="${esc(lineName(l))}" loading="lazy">`;
  const cloth=clothChoices(p).find(c=>c.name===l.colour)||clothChoices(p)[0];
  return `<div class="design-thumb">${garmentFlat(p,cloth,l.cut,Math.max(0,detailsFor(p).indexOf(l.detail)),l.closure||defaultClosure(p),scope+"-"+l.key)}</div>`;
}
function bagItem(l){const p=getProduct(l.id),name=lineName(l);return `<div class="bag-item"><a class="bag-thumb" aria-label="View ${esc(name)}" href="${l.custom?"#/design/"+(l.design?.kind||"suit"):"#/product/"+p.id}">${lineThumbnail(l,"bag")}</a><div class="bag-description"><a href="${l.custom?"#/design/"+(l.design?.kind||"suit"):"#/product/"+p.id}">${esc(name)}</a><small>${l.custom?"SAMPLE atelier design":"SAMPLE ready to wear"}</small><p>${esc(lineMeta(l))}</p><div class="bag-item-controls"><div class="quantity small"><button data-line-change="-1" data-key="${esc(l.key)}" aria-label="Decrease quantity of ${esc(name)}" ${l.qty<=1?"disabled":""}>${icon("minus")}</button><span>${l.qty}</span><button data-line-change="1" data-key="${esc(l.key)}" aria-label="Increase quantity of ${esc(name)}" ${l.qty>=20?"disabled":""}>${icon("plus")}</button></div><button class="text-link small-link" data-remove="${esc(l.key)}" aria-label="Remove ${esc(name)} from bag">Remove</button></div></div><span class="bag-price">${money(l.price*l.qty)}<small>indicative</small></span></div>`;}
function bagContents(){return bag.length?`<div class="bag-list">${bag.map(bagItem).join("")}</div><div class="bag-footer"><div class="total-row"><span>Subtotal</span><strong>${money(moneyTotal())}</strong></div><a class="btn dark" href="#/checkout">Continue to checkout</a><button class="text-link" data-act="close">Continue shopping</button></div>`:`<div class="drawer-empty">${icon("bag")}<h3>Your bag is empty.</h3><p>Explore the collection and choose a piece to try.</p><a href="#/shop" class="btn dark">Shop the collection</a></div>`;}
function bagPage(){return `<section class="inner-shell bag-page">${breadcrumbs([["Bag",""]])}<div class="inner-title">${eyebrow("ORDER PREVIEW")}<h1>Your <em>bag.</em></h1><p>Sample garments and indicative EUR prices. The next step is a preview only; no payment or live order is created.</p></div>${bag.length?`<div class="bag-page-layout"><div class="bag-list">${bag.map(bagItem).join("")}</div><aside class="bag-page-summary"><h2>Summary</h2><div class="total-row"><span>${numItems()} ${numItems()===1?"item":"items"}</span><strong>${money(moneyTotal())}</strong></div><a class="btn dark" href="#/checkout">Preview checkout</a><a class="text-link" href="#/shop">Continue shopping</a></aside></div>`:emptyState("Your bag is empty.","Explore sample pieces or build a personalised design.","Explore the collection")}</section>`;}
function addLine(line){
  const found=bag.find(x=>x.key===line.key);if(found){if(found.qty+line.qty>20){notifyUser("This preview allows up to 20 of each piece.");return false;}found.qty+=line.qty;}else bag.push(line);
  saveStore("bag",bag);updateCounts();openPanel("bag");return true;
}
function syncBag(){saveStore("bag",bag);updateCounts();if(activePanel==="bag")renderPanel();if(currentPage==="/checkout")refreshCheckout();if(currentPage==="/bag")main.innerHTML=bagPage();}
function searchResults(value){const q=value.trim(),found=PRODUCTS.filter(p=>!q||matchesSearch(p,q));if(!q)return `<div class="search-kicker">Explore the wardrobe</div><div class="quick-searches">${GROUPS.map(c=>`<a class="chip" href="#/shop?category=${c.id}">${c.name}</a>`).join("")}</div><div class="search-kicker">In focus</div>${searchHits(PRODUCTS.filter(p=>p.featured).slice(0,3))}`;return found.length?`<div class="search-kicker">${found.length} ${found.length===1?"piece":"pieces"} found</div>${searchHits(found.slice(0,5))}<a class="line-link result-link" href="#/shop?q=${encodeURIComponent(q)}">View all results</a>`:`<div class="search-none"><h3>No pieces found.</h3><p>Try “blazer”, “ivory” or “dress”.</p></div>`;}
function searchHits(items){return items.map(p=>`<a class="search-hit" href="#/product/${p.id}">${imageTag(p.id,p.name)}<div><strong>${p.name}</strong><small>${p.colour}</small></div><span>${money(p.price)}</span></a>`).join("");}
function sizeGuide(){
  const rows=EU_SIZES[guideDept],women=guideDept==="women",basis=women?[76,60,84]:[88,76,92],fmt=n=>guideUnit==="cm"?n:(n/2.54).toFixed(1);
  return `<p class="drawer-intro">Compare the tape measurements of your body with the sample EU guide. For a personal fit, enter your own measurements in The Atelier.</p><div class="guide-options"><div class="tabs">${["women","men"].map(d=>`<button data-guide-dept="${d}" aria-pressed="${guideDept===d}" class="${guideDept===d?"active":""}">${titleCase(d)}</button>`).join("")}</div><div class="tabs">${["cm","in"].map(u=>`<button data-guide-unit="${u}" aria-pressed="${guideUnit===u}" class="${guideUnit===u?"active":""}">${u}</button>`).join("")}</div></div><table class="guide-table"><caption class="sr">${women?"Women's":"Men's"} size guide in ${guideUnit}</caption><thead><tr><th scope="col">EU</th><th scope="col">${women?"Bust":"Chest"} (${guideUnit})</th><th scope="col">Waist (${guideUnit})</th><th scope="col">Hips (${guideUnit})</th></tr></thead><tbody>${rows.map((x,i)=>`<tr><th scope="row">${x}</th>${basis.map(b=>`<td>${fmt(b+i*4)}</td>`).join("")}</tr>`).join("")}</tbody></table><h3 class="guide-sub">Taking your measurements</h3><p class="drawer-intro">Keep the tape level and comfortably close to the body. Measure the chest and hips at their fullest point and the waist at its natural crease.</p>`;
}
function filterForm(){
  const {params}=routeInfo();
  return `<form class="fields" id="filter-form"><label>Department<select name="dept">${[["","All departments"],["women","Women"],["men","Men"]].map(([v,t])=>`<option value="${v}" ${params.get("dept")===v?"selected":""}>${t}</option>`).join("")}</select></label><label>Category<select name="category"><option value="">All categories</option>${GROUPS.map(g=>`<option value="${g.id}" ${params.get("category")===g.id?"selected":""}>${g.name}</option>`).join("")}</select></label><label>Maximum price<select name="budget">${[["","Any price"],["150","€150"],["250","€250"],["350","€350"]].map(([v,t])=>`<option value="${v}" ${params.get("budget")===v?"selected":""}>${t}</option>`).join("")}</select></label><button class="btn dark" type="submit">Show pieces</button><a class="text-link" href="#/shop">Reset filters</a></form>`;
}
function renderPanel(){
  let title="",contents="";
  if(activePanel==="bag"){title=`Shopping bag <span>(${numItems()})</span>`;contents=bagContents();}
  else if(activePanel==="search"){title="Search";contents=`<form id="search-form"><div class="search-box">${icon("search")}<input id="search-q" name="q" type="search" autocomplete="off" placeholder="Search pieces, fabrics, colours…" aria-label="Search pieces, fabrics and colours"><button type="submit">Search</button></div></form><div class="search-results" id="search-results" aria-live="polite">${searchResults("")}</div>`;}
  else if(activePanel==="menu"){title="Menu";contents=`<nav aria-label="Mobile menu" class="menu-list"><a href="#/shop?dept=women">Womenswear</a><a href="#/shop?dept=men">Menswear</a><a href="#/shop">Shop all pieces</a><a href="#/atelier">The Atelier</a><a href="#/story">Our Story</a></nav><div class="menu-support"><a href="#/wishlist">Wishlist</a><button data-act="size">Size guide</button><a href="#/contact">Contact</a></div>`;}
  else if(activePanel==="size"){title="Size guide";contents=sizeGuide();}
  else if(activePanel==="filter"){title="Refine the collection";contents=filterForm();}
  else if(activePanel==="look"){const look=LOOKS.find(item=>item.id===lastTrigger.dataset.look);title=look.title;contents=lookContents(look);}
  else if(activePanel==="zoom"){const p=getProduct(pdId),fabric=document.querySelector(".pdp-photo").classList.contains("fabric-view");title=fabric?p.fabric:p.name;contents='<div class="zoom-photo">'+imageTag(fabric?"fabric-"+p.id:p.id,fabric?fabricAlt(p):p.name)+'</div>';}
  panel.className="drawer drawer-"+activePanel;panel.innerHTML=`<div class="drawer-body"><div class="drawer-title"><h2 id="panel-title">${title}</h2><button data-act="close" class="icon-button" aria-label="Close dialog">${icon("close")}</button></div>${contents}</div>`;
}
function openPanel(type,trigger){
  if(!panel.open){lastTrigger=trigger||document.activeElement;panelBack="";}else if(activePanel==="menu"&&type==="size")panelBack="menu";
  activePanel=type;renderPanel();if(!panel.open)panel.showModal();document.body.classList.add("is-locked");panel.scrollTop=0;
  const focus=type==="search"?panel.querySelector("input"):panel.querySelector(".drawer-title button");focus?.focus({preventScroll:true});
}
function closePanel(returnFocus=true){
  if(!panel.open)return;
  panelBack="";activePanel="";panel.close();document.body.classList.remove("is-locked");if(returnFocus&&lastTrigger?.isConnected)lastTrigger.focus({preventScroll:true});lastTrigger=null;
}
function toggleWish(id,button){
  if(!getProduct(id))return;
  const saved=wishes.includes(id);wishes=saved?wishes.filter(x=>x!==id):[...wishes,id];saveStore("wishlist",wishes);updateCounts();
  if(currentPage==="/wishlist"){main.innerHTML=wishlistPage();}else document.querySelectorAll("[data-wish]").forEach(b=>{if(b.dataset.wish===id){b.classList.toggle("is-saved",!saved);b.setAttribute("aria-pressed",String(!saved));b.setAttribute("aria-label",`${saved?"Add to":"Remove from"} wishlist, ${getProduct(id).name}`);}});
  notifyUser(saved?"Piece removed from wishlist.":"Piece saved to your wishlist.");
}
function checkoutPage(){
  if(!bag.length)return `<section class="inner-shell narrow">${breadcrumbs([["Checkout",""]])}${emptyState("Your bag is empty.","Choose a piece before starting checkout.","Shop the collection")}</section>`;
  return `<section class="inner-shell checkout-page">${breadcrumbs([["Checkout",""]])}<div class="inner-title">${eyebrow("YOUR ORDER PREVIEW")}<h1><em>Checkout preview.</em></h1><p>Sample delivery details only. No payment is collected and no order is sent.</p></div><div class="checkout-layout"><form class="fields" id="checkout-form"><div class="form-head"><h2>Sample delivery details</h2><button class="text-link" type="button" data-act="sample">Use sample details</button></div><div class="form-pair"><label>First name<input autocomplete="given-name" name="first" required></label><label>Last name<input name="last" autocomplete="family-name" required></label></div><label>Email address<input type="email" name="email" autocomplete="email" required></label><label>Street address<input name="address" autocomplete="street-address" required></label><div class="form-pair"><label>City<input name="city" autocomplete="address-level2" required></label><label>Postcode<input name="postcode" autocomplete="postal-code" required></label></div><label>Country<select name="country" autocomplete="country-name" required><option value="">Select a country</option>${["Austria","Belgium","Bulgaria","Croatia","Cyprus","Czechia","Denmark","Estonia","Finland","France","Germany","Greece","Hungary","Ireland","Italy","Latvia","Lithuania","Luxembourg","Malta","Netherlands","Poland","Portugal","Romania","Slovakia","Slovenia","Spain","Sweden","Switzerland","United Kingdom"].map(c=>`<option>${c}</option>`).join("")}</select></label><button class="btn dark" type="submit">Complete preview order</button></form><aside class="order-summary"><h2>Order summary</h2>${bag.map(l=>`<div class="summary-line">${lineThumbnail(l,"summary")}<div><b>${esc(lineName(l))}</b><small>${esc(lineMeta(l))}</small><small>Quantity ${l.qty}</small></div><span>${money(l.qty*l.price)}</span></div>`).join("")}<div class="total-row"><span>Delivery in preview</span><span>${money(0)}</span></div><div class="total-row total-strong"><strong>Indicative total</strong><strong>${money(moneyTotal())}</strong></div><a class="text-link" href="#/bag">Edit bag</a></aside></div></section>`;
}
function refreshCheckout(){
  const form=document.getElementById("checkout-form");
  const draft=form?Array.from(new FormData(form).entries()):[];
  main.innerHTML=checkoutPage();
  const next=document.getElementById("checkout-form");
  if(next)for(const [key,val] of draft){if(next.elements[key])next.elements[key].value=val;}
}
function orderedPage(params){
  const r=latestOrder;if(!r||r.ref!==params.get("ref"))return `<section class="inner-shell narrow">${emptyState("Order not found.","This preview order belongs to a different browser session.","Return to the collection")}</section>`;
  return `<section class="inner-shell narrow confirmed"><div class="confirmation-check">${icon("check")}</div>${eyebrow("ORDER CONFIRMATION")}<h1>Your preview order<br><em>is complete.</em></h1><p>Your order reference is <strong>${esc(r.ref)}</strong>. This preview is saved on this device. No payment was taken.</p><div class="receipt">${r.items.map(i=>`<div><span>${esc(i.name)} × ${i.qty}</span><span>${money(i.amount)}</span></div>`).join("")}<div class="total-row"><strong>Total</strong><strong>${money(r.total)}</strong></div></div><a href="#/shop" class="btn dark">Return to the collection</a></section>`;
}
function setSlide(i,manual=true){
  if(!document.querySelector(".hero"))return;if(manual&&autoPlay)togglePlay(false);slide=(i+CAMPAIGNS.length)%CAMPAIGNS.length;
  document.querySelectorAll("[data-hero-image]").forEach((el,k)=>{el.classList.toggle("active",k===slide);el.setAttribute("aria-hidden",String(k!==slide));});
  const c=document.getElementById("hero-copy");c.innerHTML=heroCopy(CAMPAIGNS[slide]);c.classList.remove("changing");void c.offsetWidth;c.classList.add("changing");document.getElementById("slide-number").textContent="0"+(slide+1);
}
function togglePlay(enabled){autoPlay=enabled;clearInterval(slideTimer);const b=document.querySelector(".slide-play");if(b){b.setAttribute("aria-label",enabled?"Pause campaign slideshow":"Play campaign slideshow");b.innerHTML=icon(enabled?"pause":"play");}if(enabled)slideTimer=setInterval(()=>{if(!document.hidden&&!panel.open&&!document.querySelector(".hero:focus-within,.hero:hover"))setSlide(slide+1,false);},6500);}
function observeSections(){revealer?.disconnect();if(!("IntersectionObserver" in window))return;revealer=new IntersectionObserver(records=>{for(const r of records)if(r.isIntersecting){r.target.classList.add("visible");revealer.unobserve(r.target);}},{threshold:.05});document.querySelectorAll(".reveal").forEach(el=>revealer.observe(el));}
function navigate(){
  if(location.hash==="#main-content"){main.focus();return;}
  const {path,params}=routeInfo();const previous=currentPage;currentPage=path;
  if(panel.open)closePanel(false);togglePlay(false);if(path!=="/atelier")studio=null;
  let content="",name="European Tailoring & Ready-to-Wear";
  if(path==="/"){slide=0;content=homePage();}
  else if(path==="/shop"){content=shopPage(params);name="The wardrobe";}
  else if(path.startsWith("/product/")){const p=getProduct(path.split("/")[2]);if(p){content=productPage(p);name=p.name;}}
  else if(path==="/wishlist"){content=wishlistPage();name="Wishlist";}
  else if(Object.hasOwn(shoppingGuides,path)){content=shoppingGuidePage(path);name=shoppingGuides[path].name;}
  else if(path==="/atelier"||path.startsWith("/design/")||path.startsWith("/collections/")||path==="/fabric-library"||path==="/how-it-works"||path==="/saved-designs"){content=window.purvaiDesignerPage?window.purvaiDesignerPage(path,params):atelierPage(params.get("piece"));name="The Atelier";}
  else if(path==="/lookbook"||path==="/cloth-notes"){name=path==="/lookbook"?"The lookbook":"Cloth notes";content=houseEditPage(path);}
  else if(path==="/story"){content=storyPage();name="Our Story";}
  else if(path==="/care"){content=carePage();name="Garment care";}
  else if(path==="/privacy"){content=privacyPage();name="Privacy";}
  else if(path==="/contact"){content=contactPage();name="Contact";}
  else if(path==="/customer-care"){content=customerCarePage();name="Customer care";}
  else if(path==="/size-guide"){content=sizeGuidePage();name="Size guide";}
  else if(path==="/bag"){content=bagPage();name="Bag";}
  else if(path==="/checkout"){content=checkoutPage();name="Checkout";}
  else if(path==="/order"){content=orderedPage(params);name="Order confirmation";}
  if(!content){name="Page not found";content=`<section class="inner-shell narrow">${emptyState("Page not found.","The piece or page you are looking for is unavailable.","Explore the collection")}</section>`;}
  document.body.classList.toggle("campaign-home",path==="/");main.innerHTML=content;document.title=`${name} | Threads of Purvai`;
  if (path === "/") togglePlay(!matchMedia("(prefers-reduced-motion: reduce)").matches);
  document.querySelectorAll("[data-nav]").forEach(a=>{const mark=a.dataset.nav;const active=path==="/"+mark||path==="/shop"&&params.get("dept")===mark;if(active)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current");});
  updateCounts();observeSections();if(document.getElementById("purvai-designer"))window.purvaiDesignerMount?.(path,params);if(path==="/"&&scrollHomeSection(params.get("section"))){routedOnce=true;return;}if(routedOnce&&!(previous===path&&["/shop","/atelier"].includes(path))){window.scrollTo({top:0,behavior:"instant"});main.focus({preventScroll:true});}routedOnce=true;
}
function goTo(href){if(panel.open)closePanel(false);if(location.hash===href){navigate();return;}location.hash=href;}
function pickProductSize(button){pdSize=button.dataset.pdSize;document.querySelectorAll("[data-pd-size]").forEach(el=>{const active=el===button;el.classList.toggle("chosen",active);el.setAttribute("aria-pressed",String(active));});document.getElementById("pd-error").textContent="";}
function addProduct(){if(!pdSize){document.getElementById("pd-error").textContent="Choose an EU size to add this piece.";document.querySelector("[data-pd-size]")?.focus({preventScroll:true});return;}const p=getProduct(pdId);addLine({key:`${p.id}-${pdSize}`,id:p.id,size:pdSize,qty:pdQty,price:p.price});}
function handleClick(event){
  const b=event.target.closest("button,a");if(!b)return;const act=b.dataset.act;
  if(b.classList.contains("skip")){event.preventDefault();main.focus();main.scrollIntoView();return;}
  if(b.tagName==="A"&&b.getAttribute("href")?.startsWith("#/")){if(panel.open)closePanel(false);if(location.hash===b.hash){event.preventDefault();if(b.hash==="#/")window.scrollTo({top:0,behavior:"smooth"});}return;}
  if(act==="close"){if(panelBack){const back=panelBack;panelBack="";openPanel(back);}else closePanel();return;}
  if(["bag","size","menu","search","filter","zoom"].includes(act)){if(act==="size")guideDept=b.dataset.dept||"women";openPanel(act,b);return;}
  if(act==="play"){togglePlay(!autoPlay);return;}if(b.dataset.slide){setSlide(slide+Number(b.dataset.slide));return;}
  if(b.dataset.wish){toggleWish(b.dataset.wish,b);return;}
  if(b.dataset.pdSize){pickProductSize(b);return;}
  if(b.dataset.pdQty){pdQty=Math.max(1,Math.min(20,pdQty+Number(b.dataset.pdQty)));document.getElementById("pd-qty").textContent=pdQty;return;}
  if(act==="add-product"){addProduct();return;}
  if(b.dataset.view){selectGalleryView(b);return;}
  if(b.hasAttribute("data-fabric-toggle")){toggleCardFabric(b);return;}
  if(b.dataset.arrival){document.querySelectorAll("[data-arrival]").forEach(n=>n.setAttribute("aria-pressed",String(n===b)));document.getElementById("arrival-grid").innerHTML=arrivalCards(b.dataset.arrival);return;}
  if(b.dataset.study){selectStudy(b);return;}
  if(b.dataset.look){openPanel("look",b);return;}
  if(b.dataset.lineChange){const l=bag.find(x=>x.key===b.dataset.key);if(l){l.qty=Math.max(1,Math.min(20,l.qty+Number(b.dataset.lineChange)));syncBag();}return;}
  if(b.dataset.remove){bag=bag.filter(x=>x.key!==b.dataset.remove);syncBag();return;}
  if(b.dataset.guideUnit||b.dataset.guideDept){if(b.dataset.guideUnit)guideUnit=b.dataset.guideUnit;else guideDept=b.dataset.guideDept;renderPanel();panel.querySelector(`[${b.dataset.guideUnit?"data-guide-unit":"data-guide-dept"}="${b.dataset.guideUnit||b.dataset.guideDept}"]`)?.focus({preventScroll:true});return;}
  if(act==="sample"){const f=document.getElementById("checkout-form");const vals={first:"Alex",last:"Sample",email:"alex@example.com",address:"12 Sample Street",city:"Milano",postcode:"20100",country:"Italy"};for(const [k,v] of Object.entries(vals))f.elements[k].value=v;notifyUser("Sample delivery details filled in.");return;}
  if(!studio||!b.closest("#studio-layout"))return;
  let focus="";
  if(b.hasAttribute("data-cloth")){studio.cloth=Number(b.dataset.cloth);focus=`[data-cloth="${studio.cloth}"]`;}
  else if(b.dataset.cut){studio.cut=b.dataset.cut;focus=`[data-cut="${studio.cut}"]`;}
  else if(b.dataset.closure){studio.closure=b.dataset.closure;focus=`[data-closure="${studio.closure}"]`;}
  else if(b.hasAttribute("data-detail")){studio.detail=Number(b.dataset.detail);focus=`[data-detail="${studio.detail}"]`;}
  else if(b.dataset.fit){studio.fit=b.dataset.fit;focus=`[data-fit="${studio.fit}"]`;}
  else if(b.hasAttribute("data-studio-back")){studio.step--;focus=".studio-controls h2";}
  else if(b.hasAttribute("data-studio-step")){studio.step=Number(b.dataset.studioStep);focus=`[data-studio-step="${studio.step}"]`;}
  else return;updateStudio(focus);
}
function completeDesign(){
  if(studio.step<2){studio.step++;updateStudio(`[data-studio-step="${studio.step}"]`);return;}
  const p=getProduct(studio.id),c=clothChoices(p)[studio.cloth];
  const measurements=studio.fit==="measure"?Object.fromEntries(neededMeasures(p).map(k=>[k,String(Number(studio.measurements[k]))])):{};
  const size=studio.fit==="standard"?studio.size:"";
  const unique=[p.id,studio.cloth,studio.cut,studio.detail,studio.closure,studio.fit,size,...Object.values(measurements)].join("-");
  addLine({key:"design-"+unique,id:p.id,custom:true,colour:c.name,cut:studio.cut,detail:detailsFor(p)[studio.detail],closure:studio.closure,measurements,size,qty:1,price:studioPrice()});
}
function submitForm(event){
  const f=event.target;if(!["filter-form","search-form","studio-form","checkout-form","newsletter-form","contact-form"].includes(f.id))return;
  event.preventDefault();const values=new FormData(f);
  if(f.id==="search-form"){const v=String(values.get("q")||"").trim();goTo(v?"#/shop?q="+encodeURIComponent(v):"#/shop");return;}
  if(f.id==="filter-form"){goTo(queryURL(routeInfo().params,Object.fromEntries(values)));return;}
  if(f.id==="studio-form"){if(studio.step===2){if(studio.fit==="standard")studio.size=f.querySelector("#studio-size").value;else for(const k of neededMeasures(getProduct(studio.id)))studio.measurements[k]=String(values.get(k)||"");}completeDesign();return;}
  if(f.id==="newsletter-form"){const email=f.querySelector("input").value.trim().toLowerCase();const list=readStore("newsletter",[]);const emails=Array.isArray(list)?list:[];const duplicate=emails.includes(email);const saved=duplicate||saveStore("newsletter",[...emails,email]);document.getElementById("letter-status").textContent=!saved?"This browser could not save your preference.":duplicate?"Your interest is already saved on this device.":"Your newsletter interest is saved on this device for the preview.";f.reset();return;}
  if(f.id==="contact-form"){const text=`${values.get("subject")}\n\n${values.get("message")}\n\n${values.get("name")}\n${values.get("email")}`;document.getElementById("contact-status").textContent="Your enquiry is prepared below. You can select and copy it.";let draft=document.getElementById("enquiry-draft");if(!draft){draft=document.createElement("textarea");draft.id="enquiry-draft";draft.readOnly=true;draft.rows=6;draft.setAttribute("aria-label","Prepared enquiry");f.append(draft);}draft.value=text;draft.focus();draft.select();return;}
  if(f.id==="checkout-form"&&bag.length){const code="PV-"+(typeof crypto.randomUUID==="function"?crypto.randomUUID().slice(0,8):Date.now().toString(36)).toUpperCase();latestOrder={ref:code,total:moneyTotal(),items:bag.map(l=>({name:lineName(l),qty:l.qty,amount:l.qty*l.price}))};saveStore("order",latestOrder);bag=[];saveStore("bag",bag);updateCounts();goTo("#/order?ref="+code);}
}
let heroTouch = null;
document.addEventListener("touchstart", event => {
  const touch = event.touches[0];
  heroTouch = event.touches.length === 1 && event.target.closest(".hero") && !event.target.closest("button,a")
    ? {x: touch.clientX, y: touch.clientY} : null;
}, {passive:true});
document.addEventListener("touchcancel", () => { heroTouch = null; }, {passive:true});
document.addEventListener("touchend", event => {
  if (!heroTouch) return;
  const touch = event.changedTouches[0], dx = touch.clientX - heroTouch.x, dy = touch.clientY - heroTouch.y;
  heroTouch = null;
  if (Math.abs(dx) > 50 && Math.abs(dx) > 1.6 * Math.abs(dy)) setSlide(slide + (dx < 0 ? 1 : -1));
}, {passive:true});
document.addEventListener("click",handleClick);
document.addEventListener("submit",submitForm);
document.addEventListener("change",e=>{const n=e.target;if(n.id==="shop-sort"){goTo(queryURL(routeInfo().params,{sort:n.value}));}else if(n.id==="studio-garment"){goTo("#/atelier?piece="+encodeURIComponent(n.value));}else if(n.id==="studio-size"&&studio){studio.size=n.value;}});
document.addEventListener("input",e=>{const n=e.target;if(n.id==="search-q")document.getElementById("search-results").innerHTML=searchResults(n.value);if(studio&&n.closest("#studio-form")&&Object.hasOwn(MEASURES,n.name))studio.measurements[n.name]=n.value;});
panel.addEventListener("click",e=>{if(e.target!==panel)return;const r=panel.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closePanel();});
panel.addEventListener("cancel",e=>{e.preventDefault();closePanel();});
panel.addEventListener("close",()=>{if(!panel.open)document.body.classList.remove("is-locked");});
window.addEventListener("hashchange",navigate);
window.addEventListener("storage",e=>{if(e.key===STORAGE+"bag"){const list=readStore("bag",[]);if(Array.isArray(list)){bag=list.filter(validLine);updateCounts();if(activePanel==="bag")renderPanel();if(currentPage==="/checkout")refreshCheckout();}}if(e.key===STORAGE+"wishlist"){const list=readStore("wishlist",[]);if(Array.isArray(list)){wishes=list;updateCounts();if(currentPage==="/wishlist"||currentPage==="/shop"||currentPage.startsWith("/product/")||currentPage==="/")navigate();}}});
document.querySelectorAll("[data-icon]").forEach(el=>{el.innerHTML=icon(el.dataset.icon);});
document.getElementById("site-footer").innerHTML=footerContent();
window.purvaiDesignerAddLine=addLine;
window.purvaiDesignerNavigate=navigate;
navigate();

