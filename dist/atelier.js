
"use strict";
const CLOTHS=[
  {name:"Chalk",colour:"#ddd3c2",material:"Wool gabardine",extra:0},
  {name:"Espresso",colour:"#675248",material:"Fine herringbone",extra:20},
  {name:"Midnight",colour:"#354051",material:"Fine twill",extra:15},
  {name:"Merlot",colour:"#75444c",material:"Soft crêpe",extra:25}
];
const DETAIL_OPTIONS={Blazer:["Notch lapel","Peak lapel","Shawl collar"],Suit:["Notch lapel","Peak lapel","Shawl collar"],Coat:["Notch lapel","Peak lapel","Shawl collar"],Shirt:["Point collar","Band collar","Spread collar"],Dress:["Asymmetric neck","Round neck","V-neck","Square neck"],Skirt:["Plain front","Single pleat","Double pleat"],Trousers:["Plain front","Single pleat","Double pleat"]};
const MEASURES={height:{label:"Height",min:110,max:230,help:"Stand upright without shoes."},bust:{label:"Chest / bust",min:50,max:200,help:"Measure around the fullest part of the chest."},waist:{label:"Waist",min:40,max:200,help:"Measure at the natural waist."},hip:{label:"Hips",min:50,max:210,help:"Measure around the fullest part of the seat."},inseam:{label:"Inside leg",min:35,max:120,help:"Measure from the top of the inner leg to the ankle."}};
let studio=null;
function detailsFor(p){return p.id==="shirt-dress"?DETAIL_OPTIONS.Shirt:DETAIL_OPTIONS[p.kind];}
function closuresFor(p){return ["Blazer","Suit","Coat"].includes(p.kind)?(p.kind==="Coat"?["Single-breasted","Double-breasted","Wrap belt"]:["Single-breasted","Double-breasted"]):[];}
function defaultClosure(p){return p.id==="camel-coat"?"Wrap belt":["ivory-blazer","trench-coat"].includes(p.id)?"Double-breasted":closuresFor(p)[0]||"";}
function newStudio(id){
  const p=getProduct(id)||PRODUCTS[0];
  return {id:p.id,step:0,cloth:0,cut:"Classic",detail:p.kind==="Skirt"?2:p.kind==="Trousers"?1:0,closure:defaultClosure(p),fit:"measure",size:"",measurements:{}};
}
function clothChoices(p){
  const base={name:p.colour,colour:p.tone,material:p.fabric,extra:0};
  const alternate=CLOTHS.filter(c=>c.name.toLowerCase()!==p.colour.toLowerCase()&&c.colour!==p.tone);
  return [base,...alternate.slice(0,3).map((c,i)=>({...c,material:["Cotton","Silk","Oxford","Fluid","Pleated"].some(m=>p.fabric.startsWith(m))?["Cotton poplin","Silk blend","Draped crêpe"][i]:c.material,extra:[15,20,25][i]}))];
}
function studioPrice(){return getProduct(studio.id).price+45+clothChoices(getProduct(studio.id))[studio.cloth].extra;}
function neededMeasures(p){return ["Trousers","Suit"].includes(p.kind)?["height","bust","waist","hip","inseam"]:p.kind==="Skirt"?["height","waist","hip"]:["height","bust","waist","hip"];}
function garmentFlat(p,fabric,cut,detail,closure=defaultClosure(p),instance="studio"){
  const tailored=["Blazer","Suit","Coat"].includes(p.kind),tops=["Shirt","Dress"].includes(p.kind);
  const ink="#3e3832",waist=cut==="Relaxed"?91:cut==="Fitted"?76:83,coat=p.kind==="Coat",hem=coat?286:236;
  const ease=cut==="Relaxed"?8:cut==="Fitted"?-5:0;
  const bottomWidth=69+ease;
  const longTail=p.kind==="Suit"?'<path d="M111 208L94 307l36 2 19-86 13 86 36-2-10-100Z"/><path class="stitch" d="m128 220-16 81m55-81 13 81"/>':"";
  let sections="";
  if(tailored){
    const lapel=detail===2?'M130 59Q102 87 120 114L151 163M170 59Q192 89 174 114L148 155':detail===1?'M130 59 112 87 94 85 123 116 153 159M170 59 190 87 206 85 176 117 150 153':'M129 59 108 89 119 93 110 99 151 159M171 59 192 89 181 93 189 99 150 152';
    const fastening=closure==="Wrap belt"?'<path d="m96 162 108-1 1 8-110 2z"/><path d="m146 167 8-5 7 6-6 2 14 28-6 3-13-29-13 24-5-3z"/>':(closure==="Double-breasted"?[136,162]:[151]).map(x=>[172,187].map(y=>`<circle cx="${x}" cy="${y}" r="2.2"/>`).join("")).join("");
    sections=longTail+`<path d="M129 58 119 65 ${88-ease} 78Q${76-ease} 83 ${69-ease} 103L${47-ease} 210l24 7 28-95Q${99-ease} 145 ${98-ease} 164L${150-bottomWidth} ${hem}q31 10 63 3l8-12 8 12q33 7 63-3L${202+ease} 164q-3-22-3-42l28 95 24-7-${22+ease}-107Q${224+ease} 85 ${212+ease} 78L181 65l-10-7-21 9Z"/>
    <path class="paper" d="m130 61 20 15 20-15-20 87Z"/><path d="${lapel}" fill="none"/>
    <path class="stitch" d="m90 84 10 35m110-35-10 35m-97 44-4 39m93-39 5 39m-94-30 23 3m52-3 22-3m-51-8-3 ${hem-172}m-94-23 18 5m164-5-18 5"/>
    <path d="m${150-waist/2} 166 25 2-1 6-25-2zm${waist-28} 2 25-3 1 6-25 3z"/>${fastening}`;
  }else if(tops){
    const dress=p.kind==="Dress",shirtDress=p.id==="shirt-dress",bottom=dress?288:238;
    const neckline=p.kind==="Shirt"||shirtDress?(detail===1?'<path d="M126 64q23 17 48 0l-1 9q-24 16-46 0z"/>':detail===2?'<path d="m125 64 25 15-29 9-7-14zm50 0-25 15 29 9 7-14z"/>':'<path d="m129 63 21 15-12 19-17-22zm42 0-21 15 12 19 17-22z"/>'):(detail===0?'<path class="paper" d="M126 64q24 38 53 16l-5-16z"/>':detail===3?'<path class="paper" d="M127 63v26h46V63z"/>':detail===2?'<path class="paper" d="m127 63 23 34 23-34z"/>':'<path class="paper" d="M127 63q23 41 46 0Z"/>');
    const side=shirtDress?`M128 64 ${94-ease} 78q-10 4-17 24L${45-ease} 206l20 8 41-88 7 40-32 121q69 15 138 0l-32-121 7-40 41 88 20-8-33-104q-7-20-17-24l-33-14q-23 9-44 0Z`:dress?`M126 65 109 72 100 112Q105 138 ${113-ease} 165L${81-ease} ${bottom}q${69+ease} 15 ${138+2*ease} 0L${187+ease} 165q4-24 14-53l-10-40-17-8q-24 11-48 1Z`:`M128 64 ${94-ease} 78q-10 4-17 24L${45-ease} 206l20 8 41-88Q${108-ease} 172 ${97-ease} 231q${53+ease} 16 ${106+2*ease} 0Q${192+ease} 175 194 126l41 88 20-8-33-104q-7-20-17-24l-33-14q-23 9-44 0Z`;
    sections=`<path d="${side}"/>${neckline}${shirtDress?'<path d="M150 83v196m-40-114h80v5h-80z" fill="none"/>':""}<path class="stitch" d="m112 160q38 8 76 0M98 ${bottom-11}q50 12 106 0"/>`+(dress?`<path class="stitch" d="m${150-waist/2} 96 18 64-11 75m75-139-18 64 11 75"/>`:'<path d="M150 80v153" fill="none"/>'+[109,131,153,175,197,219].map(y=>`<circle cx="154" cy="${y}" r="1.6"/>`).join(""));
  }else if(p.kind==="Skirt"){
    sections=`<path d="M108 68h84l9 44 ${26+ease} 161q-${79+ease} 15-${154+2*ease} 0l${27+ease}-161Z"/><path d="M108 68h84v12h-84z"/><path class="stitch" d="M97 268q50 10 106 0"/>`+(detail>0?'<path d="m139 83-16 188m18-186-5 189" fill="none"/>':'')+(detail===2?'<path d="m162 83 17 188m-20-186 6 188" fill="none"/>':'');
  }else{
    const span=cut==="Relaxed"?15:cut==="Fitted"?-6:2;
    sections=`<path d="M107 65h86l9 51 ${4+span} 164-38 2-18-137-17 137-38-2 ${4-span}-164Z"/><path d="M107 65h86v12h-86z"/><path class="stitch" d="M148 78v48q13-3 14-20m-55-22-10 25m95-25 10 25M112 274l20-142m53 142-18-142"/>`+(detail>0?'<path d="m127 80-4 42m49-42 4 42" fill="none"/>':'')+(detail===2?'<path d="m133 80-1 34m34-34 1 34" fill="none"/>':'');
  }
  return `<svg class="garment-drawing" viewBox="0 0 300 330" role="img" aria-label="${esc(fabric.name+' '+cut.toLowerCase()+' '+p.kind.toLowerCase()+' design illustration')}"><defs><pattern id="weave-${esc(instance)}" width="4" height="4" patternUnits="userSpaceOnUse"><path d="m-1 1 2-2m-1 5 4-4m-1 5 2-2" stroke="#fff" opacity=".15" stroke-width=".65"/></pattern></defs><g fill="${fabric.colour}" stroke="${ink}" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round">${sections}</g><g fill="url(#weave-${esc(instance)})" stroke="none" opacity=".52" aria-hidden="true">${sections.match(/<path d="[^"]+"/g)?.slice(0,p.kind==="Suit"?2:1).map(tag=>tag+"/>").join("")||""}</g></svg>`;
}
function studioCanvas(p){
  const fabric=clothChoices(p)[studio.cloth];
  return `<div class="design-board"><div class="design-topleft">Design drawing</div>${garmentFlat(p,fabric,studio.cut,studio.detail,studio.closure)}<div class="design-caption"><span>${esc(p.kind)} · Front view</span><span><i style="--swatch:${fabric.colour}"></i>${esc(fabric.name)}</span></div></div>`;
}
function stepNav(){return `<div class="studio-steps" aria-label="Design steps">${["Fabric","Details","Fit"].map((s,i)=>`<button type="button" data-studio-step="${i}" ${i>studio.step?"disabled":""} ${i===studio.step?'aria-current="step"':""}><span>${i+1}</span>${s}</button>`).join("")}</div>`;}
function measureFields(p){
  return `<div class="measure-grid">${neededMeasures(p).map(k=>{const m=MEASURES[k];return `<label>${m.label}<div class="unit-field"><input inputmode="decimal" type="number" name="${k}" step=".1" min="${m.min}" max="${m.max}" required value="${esc(studio.measurements[k]||"")}" aria-describedby="help-${k}"><span>cm</span></div><small id="help-${k}">${m.help}</small></label>`;}).join("")}</div>`;
}
function studioOptions(p){
  if(studio.step===0)return `<h2>Choose your cloth.</h2><p>Start with colour and texture. The drawing updates with your selection.</p><label class="control-label">Garment <select id="studio-garment">${["women","men"].map(d=>`<optgroup label="${d==="women"?"Womenswear":"Menswear"}">${PRODUCTS.filter(x=>x.dept===d).map(x=>`<option value="${x.id}" ${p.id===x.id?"selected":""}>${x.name}</option>`).join("")}</optgroup>`).join("")}</select></label><div class="option-title">Fabric & colour</div><div class="fabric-grid">${clothChoices(p).map((c,i)=>`<button type="button" class="fabric-choice ${i===studio.cloth?"chosen":""}" data-cloth="${i}" aria-pressed="${i===studio.cloth}"><span class="fabric-chip weave-${i}" style="--swatch:${c.colour}"></span><strong>${esc(c.name)}</strong><small>${esc(c.material)}</small></button>`).join("")}</div>`;
  if(studio.step===1)return `<h2>Define the details.</h2><p>Adjust the silhouette and choose the finishing detail.</p><fieldset><legend>Silhouette</legend><div class="options">${["Fitted","Classic","Relaxed"].map(c=>`<button type="button" data-cut="${c}" class="choice ${studio.cut===c?"chosen":""}" aria-pressed="${studio.cut===c}">${c}</button>`).join("")}</div></fieldset><fieldset><legend>${["Blazer","Coat","Suit"].includes(p.kind)?"Lapel":(p.kind==="Shirt"||p.id==="shirt-dress")?"Collar":p.kind==="Dress"?"Neckline":"Front finish"}</legend><div class="options">${detailsFor(p).map((d,i)=>`<button type="button" data-detail="${i}" class="choice ${studio.detail===i?"chosen":""}" aria-pressed="${studio.detail===i}">${d}</button>`).join("")}</div></fieldset>${closuresFor(p).length?`<fieldset><legend>Front fastening</legend><div class="options">${closuresFor(p).map(v=>`<button type="button" data-closure="${v}" class="choice ${studio.closure===v?"chosen":""}" aria-pressed="${studio.closure===v}">${v}</button>`).join("")}</div></fieldset>`:""}`;
  return `<h2>Find your fit.</h2><p>Use a soft tape and measure over a light layer, or select a standard EU size.</p><div class="tabs fit-tabs">${[["measure","My measurements"],["standard","EU size"]].map(([v,n])=>`<button type="button" data-fit="${v}" aria-pressed="${studio.fit===v}" class="${studio.fit===v?"active":""}">${n}</button>`).join("")}</div>${studio.fit==="standard"?`<label class="control-label">EU size<select id="studio-size" required><option value="">Select size</option>${EU_SIZES[p.dept].map(v=>`<option ${String(v)===studio.size?"selected":""}>${v}</option>`).join("")}</select></label><button class="text-link" type="button" data-act="size" data-dept="${p.dept}">View the size guide</button>`:measureFields(p)}<div class="design-review"><strong>Your design</strong><span>${esc(clothChoices(p)[studio.cloth].name)} · ${esc(studio.cut)} · ${detailsFor(p)[studio.detail]}${studio.closure?" · "+studio.closure:""}</span></div>`;
}
function atelierPage(id){
  if(!studio||studio.id!==(getProduct(id)?.id||PRODUCTS[0].id))studio=newStudio(id);
  const p=getProduct(studio.id);
  return `<section class="inner-shell studio-page"><div class="crumb"><a href="#/">Home</a><span>/</span>The Atelier</div><div class="inner-title"><div class="eyebrow"><i></i> Made to measure</div><h1>The <em>Atelier.</em></h1><p>A piece shaped by your choices, from the first swatch to the final fit.</p></div><div class="studio-layout" id="studio-layout">${studioLayout(p)}</div></section>`;
}
function studioLayout(p){return `${studioCanvas(p)}<div class="studio-controls">${stepNav()}<form id="studio-form">${studioOptions(p)}<div class="studio-total"><span>Custom price</span><strong>${money(studioPrice())}</strong></div><div class="studio-actions">${studio.step?'<button type="button" class="btn outlined" data-studio-back>Back</button>':""}<button class="btn dark" type="submit">${["Continue to details","Continue to fit","Add design to bag"][studio.step]}</button></div></form></div>`;}
function updateStudio(focusSelector){
  const layout=document.getElementById("studio-layout");
  if(!layout)return;
  layout.innerHTML=studioLayout(getProduct(studio.id));if(focusSelector)layout.querySelector(focusSelector)?.focus({preventScroll:true});
}

