"use strict";
const GROUPS = [
  {id:"tailoring",sample:"pinstripe-suit",name:"Suits & blazers",photo:"category-tailoring",alt:"An espresso pinstripe suit with a sculpted lapel",description:"Sharp jackets, softly structured separates and complete suits."},
  {id:"shirts",sample:"silk-blouse",name:"Shirts & blouses",photo:"category-shirts",alt:"An ivory silk blouse in soft window light",description:"Fluid silk, crisp poplin and the ease of an open collar."},
  {id:"dresses",sample:"drape-dress",name:"Dresses",photo:"category-dresses",alt:"A sculpted burgundy dress with an asymmetric neckline",description:"Fluid lines for a quiet afternoon or an evening out."},
  {id:"outerwear",sample:"camel-coat",name:"Outerwear",photo:"category-outerwear",alt:"A camel wrap coat with a self-tie belt",description:"The final layer, from a generous wrap coat to a belted trench."},
  {id:"bottoms",name:"Trousers & skirts",photo:"wide-trouser",alt:"Navy pleated wide-leg trousers",description:"Soft pleats and generous lengths, cut to move."}
];
const PRODUCTS = [
  {id:"ivory-blazer",name:"The Forma Blazer",dept:"women",category:"tailoring",kind:"Blazer",colour:"Chalk",tone:"#d8c9b5",price:245,fabric:"Wool gabardine",body:"A softly sculpted shoulder and a low double-breasted front give this ivory blazer its shape. Wear it with tonal trousers or an open-collar shirt.",details:["Double-breasted fastening","Notched lapels","Full-length sleeve"],featured:true,season:true},
  {id:"pinstripe-suit",name:"The Linea Suit",dept:"women",category:"tailoring",kind:"Suit",colour:"Espresso pinstripe",tone:"#645248",price:365,fabric:"Pinstripe wool blend",body:"A fine pinstripe traces the length of a single-breasted jacket and a matching trouser. The long, clean line feels equally at home with a white shirt or fine knit.",details:["Two-piece set","Single-breasted jacket","Straight tailored trouser"],season:true},
  {id:"drape-dress",name:"The Alba Dress",dept:"women",category:"dresses",kind:"Dress",colour:"Oxblood",tone:"#64333b",price:185,fabric:"Fluid crêpe",body:"An asymmetric neckline gathers into a fluid, ankle-skimming silhouette. The deep wine shade brings quiet presence to an evening wardrobe.",details:["Asymmetric neckline","Sleeveless bodice","Long fluid skirt"],featured:true,season:true},
  {id:"silk-blouse",name:"The Elin Blouse",dept:"women",category:"shirts",kind:"Shirt",colour:"Ecru",tone:"#e5daca",price:145,fabric:"Silk crêpe",body:"A generous collar and fluid sleeves soften the line of a button-through shirt. Tuck the curved hem into a tailored waistband or leave it loose.",details:["Point collar","Button-through front","Buttoned cuffs"],featured:true},
  {id:"camel-coat",name:"The Marais Coat",dept:"women",category:"outerwear",kind:"Coat",colour:"Camel",tone:"#ac835b",price:310,fabric:"Brushed wool blend",body:"A long wrap coat with broad lapels and a matching belt. The brushed surface catches the light along the fold of the collar.",details:["Wrap front","Detachable self belt","Longline silhouette"],season:true},
  {id:"wide-trouser",name:"The Arco Trouser",dept:"women",category:"bottoms",kind:"Trousers",colour:"Ink navy",tone:"#293340",price:135,fabric:"Wool twill",body:"A pleated front opens into a generous wide leg. The high waistband creates a clean line under shirting and cropped jackets.",details:["Wide leg","Front pleats","High waist"],season:true},
  {id:"shirt-dress",name:"The Sera Shirt Dress",dept:"women",category:"dresses",kind:"Dress",colour:"Midnight",tone:"#242c3d",price:175,fabric:"Cotton twill",body:"The familiar shape of a shirt, lengthened into a dress. A narrow self belt lets you define the waist or wear the silhouette straight.",details:["Shirt collar","Long sleeves","Self-tie belt"]},
  {id:"pleated-skirt",name:"The Plissé Skirt",dept:"women",category:"bottoms",kind:"Skirt",colour:"Charcoal",tone:"#525051",price:125,fabric:"Pleated crêpe",body:"Fine pleats give a straight midi skirt room to move. Pair its charcoal tone with a close-fitting knit or an oversized shirt.",details:["Midi length","Fine vertical pleats","Clean waistband"]},
  {id:"graphite-suit",name:"The Luca Suit",dept:"men",category:"tailoring",kind:"Suit",colour:"Graphite",tone:"#565554",price:375,fabric:"Textured wool blend",body:"A considered two-piece in textured charcoal. An open neckline and an easy shoulder keep the tailoring relaxed.",details:["Two-piece set","Notched lapels","Straight-leg trousers"],season:true,featured:true},
  {id:"oxford-shirt",name:"The August Shirt",dept:"men",category:"shirts",kind:"Shirt",colour:"Sky",tone:"#9eb4c7",price:95,fabric:"Oxford cotton",body:"A crisp everyday Oxford with a soft collar and a gently curved hem. Pale blue gives structure a lighter touch.",details:["Point collar","Buttoned cuff","Curved hem"]},
  {id:"trench-coat",name:"The Cours Trench",dept:"men",category:"outerwear",kind:"Coat",colour:"Sand",tone:"#b7a084",price:280,fabric:"Cotton gabardine",body:"A double-breasted trench with generous length and a belted waist. The sand tone layers easily over tailoring or denim.",details:["Double-breasted front","Matching waist belt","Long sleeves"],season:true},
  {id:"olive-jacket",name:"The Orlo Jacket",dept:"men",category:"tailoring",kind:"Blazer",colour:"Moss",tone:"#696b50",price:235,fabric:"Soft wool blend",body:"A softly structured jacket in muted olive. Worn open, its natural shoulder and subtle texture make it an easy outer layer.",details:["Notched lapels","Single-breasted front","Natural shoulder"]}
];
const EU_SIZES={women:[32,34,36,38,40,42,44,46,48,50],men:[44,46,48,50,52,54,56,58,60,62]};
const CAMPAIGNS = [
  {photo:"campaign-trio",mobile:"campaign-trio",alt:"The Purvai collection on a limestone rooftop",label:"THE NEW COLLECTION",title:"Style. Confidence.",italic:"You.",description:"European silhouettes, shaped by Indian craftsmanship.",cta:"Shop womenswear",link:"#/shop?dept=women",second:"Open the lookbook",next:"#/lookbook"},
  {photo:"campaign-woman",alt:"A woman wearing an ivory double-breasted suit in a sunlit European studio",label:"AUTUMN / WINTER 2026",title:"The Tailoring",italic:"Edit.",description:"Where Indian heritage meets modern European style.",cta:"Shop the collection",link:"#/shop?edit=autumn",second:"Discover custom fit",next:"#/atelier"},
  {photo:"campaign-man",alt:"A charcoal tailored suit worn with an open white shirt in the city",label:"THE MENSWEAR EDIT",title:"An easier",italic:"silhouette.",description:"Soft shoulders and relaxed lines give everyday tailoring room to move.",cta:"Explore menswear",link:"#/shop?dept=men",second:"View all pieces",next:"#/shop"},
  {photo:"campaign-hand",alt:"A tailor hand-stitching the lapel of a dark wool blazer",label:"INSIDE THE ATELIER",title:"In the",italic:"making.",description:"Choose a cloth, refine the details and shape a piece around your measurements.",cta:"Enter The Atelier",link:"#/atelier",second:"Read our story",next:"#/story"}
];
const ICON_PATHS={
  weave:'<path d="m3 12 9-9 9 9-9 9zM6 9l9 9M9 6l9 9M6 15l9-9M9 18l9-9"/>',east:'<path d="M3 12h17m-6-6 6 6-6 6"/>',
  search:'<circle cx="10.5" cy="10.5" r="6.8"/><path d="m16 16 5 5"/>',
  heart:'<path d="M20.2 5.6a5.2 5.2 0 0 0-7.4 0l-.8.9-.8-.9a5.2 5.2 0 0 0-7.4 7.3L12 21l8.2-8.1a5.2 5.2 0 0 0 0-7.3Z"/>',
  bag:'<path d="M5 7.8h14l1.1 13H3.9l1.1-13Z"/><path d="M8.6 9.1V6a3.4 3.4 0 0 1 6.8 0v3.1"/>',
  menu:'<path d="M3 7h18M3 12h15M3 17h18"/>',
  close:'<path d="m5 5 14 14m0-14L5 19"/>',
  left:'<path d="m14.5 5.5-6.5 6.5 6.5 6.5"/>',right:'<path d="m9.5 5.5 6.5 6.5-6.5 6.5"/>',down:'<path d="m6 9 6 6 6-6"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',minus:'<path d="M5 12h14"/>',check:'<path d="m4.5 12.5 5 5 10-11"/>',
  adjust:'<path d="M3 7h8m4 0h6M3 17h3m4 0h11"/><circle cx="13" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
  ruler:'<path d="m3 16 13-13 5 5L8 21zM13.5 5.5l2 2m-5 1 2 2m-5 1 2 2"/>',
  play:'<path d="m8 5 10 7-10 7z"/>',pause:'<path d="M8 5v14M16 5v14"/>',
  zoom:'<circle cx="10" cy="10" r="6.5"/><path d="m15 15 5 5M7 10h6m-3-3v6"/>'
};
function icon(key){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(ICON_PATHS[key]||"")+'</svg>';}
function money(value){return new Intl.NumberFormat("en-IE",{style:"currency",currency:"EUR",maximumFractionDigits:0}).format(value);}
function esc(value){return String(value??"").replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));}
function getProduct(id){return PRODUCTS.find(p=>p.id===id);}
function titleCase(value){return value?value[0].toUpperCase()+value.slice(1):"";}
function imageTag(photo,description,extra=""){return '<img src="assets/'+photo+'.webp" alt="'+esc(description)+'" loading="lazy" decoding="async" '+extra+'>';}
