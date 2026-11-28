import { palette, families, priority } from './swatch-data.mjs';

// These are virtual cloth references and indicative supplements for the design studio.
const directory = new URL('./assets/', import.meta.url);
const byId = new Map();
const byRound = [];
const sharedNames = {
  Wool: 'lana laine woollen suiting', Linen: 'lino flax lin', Cotton: 'cotone coton',
  Viscose: 'viscosa rayon', Grey: 'gray grigio', Blue: 'blu azzurro', Green: 'verde',
  Beige: 'beige tan neutral', White: 'bianco ivory', Red: 'rosso wine', Black: 'nero black',
  Brown: 'marrone', Pink: 'rosa rose', Purple: 'viola', Yellow: 'giallo'
};
const simplify = value => String(value).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

for (const [key, family, short, material, pattern, design, season, finish, surcharge, tones] of families) {
  tones.forEach((tone, i) => {
    const [colorName, color, colorGroup] = palette[tone];
    const id = `${key}-${tone}`;
    const name = `${colorName} ${short}`;
    const fiberNames = Object.keys(sharedNames).filter(term => material.includes(term)).map(term => sharedNames[term]);
    const search = simplify([name, family, material, finish, season, colorGroup, design, pattern, ...fiberNames, sharedNames[colorGroup]].join(' '));
    const sample = Object.freeze({id, name, label:name, family, familyId:key, color, hex:color,
      colorName, colorGroup, material, pattern, design, weave:short, season, finish, surcharge, delta:surcharge, search});
    byId.set(id, sample);
    (byRound[i] ||= []).push(sample);
  });
}
const frontOfBook = new Set(priority);
export const fabrics = Object.freeze([...priority.map(id => byId.get(id)), ...byRound.flat().filter(f => !frontOfBook.has(f.id))]);
export const defaultFabric = byId.get('crepe-champagne');
export function getFabric(fabricOrId) {
  return byId.get(typeof fabricOrId === 'string' ? fabricOrId : fabricOrId?.id) || defaultFabric;
}
export function swatchURL(fabricOrId) {
  return new URL(`${getFabric(fabricOrId).id}.webp`, directory).href;
}
export const buttonMaterials = Object.freeze([
  {value:'horn',label:'Tortoiseshell horn',color:'#745339'},
  {value:'corozo',label:'Dark corozo',color:'#594335'},
  {value:'metal',label:'Brushed brass',color:'#af925c'},
  {value:'shell',label:'Mother-of-pearl',color:'#d8c8b6'},
  {value:'covered',label:'Fabric covered',color:'#c7ac85'}
]);
export const liningColours = Object.freeze([
  {value:'#d8c6aa',label:'Champagne',color:'#d8c6aa'}, {value:'#8d7365',label:'Truffle',color:'#8d7365'},
  {value:'#475164',label:'Midnight blue',color:'#475164'}, {value:'#77525b',label:'Mulberry',color:'#77525b'},
  {value:'#82998d',label:'Sage silk tone',color:'#82998d'}, {value:'#9f96af',label:'Wisteria',color:'#9f96af'},
  {value:'#494746',label:'Soft black',color:'#494746'}, {value:'#d9cfd0',label:'Peony pearl',color:'#d9cfd0'}
]);
export const threadColours = Object.freeze([
  {value:'match',label:'Match the fabric',color:'#c2ab8a'}, {value:'#e6d9c4',label:'Ivory',color:'#e6d9c4'},
  {value:'#5c4636',label:'Espresso',color:'#5c4636'}, {value:'#282b36',label:'Midnight',color:'#282b36'},
  {value:'#80424b',label:'Burgundy',color:'#80424b'}, {value:'#b08c53',label:'Old gold',color:'#b08c53'},
  {value:'#8a9e8c',label:'Willow',color:'#8a9e8c'}
]);

const images = new Map();
const paintedRevision = new WeakMap();
const tintCache = new Map();
const W = 960, H = 650;
const newCanvas = (width, height) => {
  const c = document.createElement('canvas');
  c.width = width; c.height = height;
  return c;
};
function loadImage(url) {
  if (!images.has(url)) {
    const pending = new Promise((resolve, reject) => {
      const im = new Image();
      im.onload = () => resolve(im);
      im.onerror = () => reject(new Error('Could not load studio detail image'));
      im.src = url;
    });
    images.set(url, pending);
    pending.catch(() => images.delete(url));
  }
  return images.get(url);
}
function safeColour(input, fallback) {
  if (/^#[0-9a-f]{6}$/i.test(input)) return input;
  if (/^#[0-9a-f]{3}$/i.test(input)) return '#' + input.slice(1).split('').map(k => k + k).join('');
  return fallback;
}
function rgb(colour) {return [1,3,5].map(i => parseInt(colour.slice(i,i+2),16));}
function colourTone(source, strength) {
  return '#' + rgb(source).map(c => Math.round(strength>0 ? c+(255-c)*strength : c*(1+strength)).toString(16).padStart(2,'0')).join('');
}
function textile(ctx, im, rotate=0, zoom=1, dx=0, dy=0) {
  ctx.save();
  ctx.translate(W/2+dx,H/2+dy); ctx.rotate(rotate);
  const scale=Math.max(W/im.width,H/im.height)*zoom*(1+Math.abs(rotate)*.96);
  const w=im.width*scale,h=im.height*scale;
  ctx.drawImage(im,-w/2,-h/2,w,h);ctx.restore();
}
function wash(ctx, stops, x0,y0,x1,y1) {
  const g=ctx.createLinearGradient(x0,y0,x1,y1);
  stops.forEach(([offset,color])=>g.addColorStop(offset,color));
  ctx.fillStyle=g;ctx.fillRect(-5,-5,W+10,H+10);
}
function makePath(draw) { const p=new Path2D();draw(p);return p; }
function seam(ctx, draw, color, width=1.6) {
  const p=makePath(draw);
  ctx.save();ctx.lineCap='round';ctx.lineJoin='round';ctx.setLineDash([5.6,3.8]);
  ctx.lineWidth=width+1.5;ctx.strokeStyle='rgba(34,28,22,.24)';ctx.shadowBlur=.9;ctx.stroke(p);
  ctx.translate(-.45,-.65);ctx.shadowBlur=0;ctx.lineWidth=width*.80;ctx.strokeStyle=colourTone(color,.17);ctx.stroke(p);ctx.restore();
}
function fabricPanel(ctx, path, im, angle, shadow=12) {
  ctx.save();ctx.shadowColor='rgba(39,30,24,.35)';ctx.shadowBlur=shadow;ctx.shadowOffsetX=3;ctx.shadowOffsetY=3;
  ctx.fillStyle='#66584a';ctx.fill(path);ctx.restore();
  ctx.save();ctx.clip(path);textile(ctx,im,angle,1.13,-14,5);
  wash(ctx,[[0,'rgba(255,255,255,.07)'],[.45,'transparent'],[.8,'rgba(46,34,19,.035)'],[1,'rgba(46,34,19,.10)']],20,0,830,390);
  ctx.restore();
}
function buttonhole(ctx, x,y, length, angle, tone) {
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);
  const half=length/2;
  ctx.lineCap='round';ctx.lineWidth=7.5;ctx.strokeStyle='rgba(41,31,23,.50)';
  ctx.beginPath();ctx.moveTo(-half,0);ctx.lineTo(half,0);ctx.stroke();
  ctx.lineWidth=3;ctx.strokeStyle='rgba(28,24,22,.67)';ctx.stroke();
  const steps=Math.ceil(length/3.0);
  for(let i=0;i<=steps;i++) {
    const xx=-half+i*length/steps;
    const wiggle=.45*Math.sin(i*2.73);const end=Math.min(1,Math.min(i,steps-i)/3+.20);
    ctx.lineWidth=2.45;ctx.strokeStyle=colourTone(tone,-.18);ctx.beginPath();
    ctx.moveTo(xx+.60,3.4*end);ctx.lineTo(xx-1.05,7.2*end+wiggle);ctx.moveTo(xx+.25,-3*end);ctx.lineTo(xx+1.15,-7.2*end+wiggle);ctx.stroke();
    ctx.lineWidth=1.05;ctx.strokeStyle=colourTone(tone,.13);ctx.beginPath();
    ctx.moveTo(xx+.25,3.0*end);ctx.lineTo(xx-1.28,6.6*end+wiggle);ctx.moveTo(xx-.2,-3.1*end);ctx.lineTo(xx+.9,-7.0*end+wiggle);ctx.stroke();
  }
  ctx.restore();
}
function topThreads(ctx, radius, tone) {
  // Four sewn holes and two fine strands in each bridge.
  const d=.19*.926*radius;
  ctx.lineCap='round';
  for(const a of [-1,1]) {
    for(const shift of [-.018,.017]) {
      const off=shift*radius;
      ctx.lineWidth=radius*.039;ctx.strokeStyle=colourTone(tone,-.65);
      ctx.beginPath();ctx.moveTo(-d+off,a*d+.01*radius);ctx.quadraticCurveTo(0,a*d+.025*radius,d+off,a*d+.007*radius);ctx.stroke();
      ctx.lineWidth=radius*.027;ctx.strokeStyle=colourTone(tone,-.09);
      ctx.beginPath();ctx.moveTo(-d+off,a*d);ctx.quadraticCurveTo(0,a*d+.011*radius,d+off,a*d-.009*radius);ctx.stroke();
      ctx.lineWidth=Math.max(.5,radius*.008);ctx.strokeStyle=colourTone(tone,.36);ctx.stroke();
    }
  }
}
function button(ctx,x,y,diameter,material,im,cloth,tone,rotation) {
  const r=diameter/2;
  ctx.save();ctx.translate(x,y);ctx.rotate(rotation);ctx.scale(1,.94);
  ctx.save();ctx.shadowOffsetX=r*.035;ctx.shadowOffsetY=r*.06;ctx.shadowBlur=r*.09;ctx.shadowColor='rgba(30,22,17,.6)';
  ctx.fillStyle='rgba(41,30,23,.70)';ctx.beginPath();ctx.arc(0,0,.91*r,0,2*Math.PI);ctx.fill();ctx.restore();
  if(material==='covered') {
    ctx.save();ctx.beginPath();ctx.arc(0,0,r*.92,0,Math.PI*2);ctx.clip();
    const crop=Math.min(cloth.width,cloth.height)*.45;
    ctx.drawImage(cloth,cloth.width*.26,cloth.height*.23,crop,crop,-r,-r,2*r,2*r);
    const g=ctx.createRadialGradient(-r*.28,-r*.34,r*.11,0,0,r);
    g.addColorStop(0,'rgba(255,253,239,.21)');g.addColorStop(.68,'rgba(63,43,25,.02)');g.addColorStop(.89,'rgba(47,35,26,.20)');g.addColorStop(.97,'rgba(30,22,18,.56)');
    ctx.fillStyle=g;ctx.fillRect(-r,-r,diameter,diameter);ctx.restore();
  } else {
    ctx.drawImage(im,-r,-r,diameter,diameter);topThreads(ctx,r,tone);
  }
  ctx.restore();
}
function buttonStudy(ctx, cloth, fastener, material, thread, exterior) {
  textile(ctx,cloth,.06,1.06);wash(ctx,[[0,'rgba(24,19,16,.13)'],[.59,'transparent'],[1,'rgba(255,255,255,.05)']],0,0,W,H);
  const front=makePath(p=>{p.moveTo(-40,-40);p.lineTo(610,-40);p.bezierCurveTo(595,145,547,378,515,690);p.lineTo(-40,690);p.closePath();});
  fabricPanel(ctx,front,cloth,-.077,15);
  seam(ctx,p=>{p.moveTo(598,-30);p.bezierCurveTo(583,149,536,381,504,688);},exterior,1.6);
  buttonhole(ctx,491,329,178,-.038,thread);
  button(ctx,519,326,216,material,fastener,cloth,thread,-.16);
}
function cuffStudy(ctx, cloth, fastener, material, thread, exterior, count) {
  textile(ctx,cloth,.19,1.08);
  wash(ctx,[[0,'rgba(25,19,16,.22)'],[.80,'rgba(50,35,20,.045)'],[1,'transparent']],0,H*.9,W,0);
  const cuff=makePath(p=>{p.moveTo(-100,-80);p.lineTo(1030,-80);p.lineTo(1030,365);p.bezierCurveTo(851,399,464,498,-88,613);p.closePath();});
  fabricPanel(ctx,cuff,cloth,-.15,18);
  seam(ctx,p=>{p.moveTo(-68,598);p.bezierCurveTo(366,506,785,406,1020,359);},exterior,1.8);
  ctx.save();ctx.translate(485,341);ctx.rotate(-.23);
  const diameter=count>=5?80:100, space=diameter*1.03;
  for(let i=0;i<count;i++) {
    const cx=(i-(count-1)/2)*space,cy=3*Math.sin(i*1.44);
    buttonhole(ctx,cx+1,cy+30,diameter*.89,Math.PI/2,thread);
    button(ctx,cx,cy,diameter,material,fastener,cloth,thread,-.1+i*.13);
  }
  ctx.restore();
}
function getSilkTone(im, color) {
  if(tintCache.has(color)) return tintCache.get(color);
  const c=newCanvas(im.width,im.height),ctx=c.getContext('2d',{willReadFrequently:true});
  ctx.drawImage(im,0,0);const pixels=ctx.getImageData(0,0,c.width,c.height), v=pixels.data;
  const base=rgb(color);
  for(let i=0; i<v.length; i+=4) {
    const shade=(v[i]-142)/115;
    for(let k=0;k<3;k++) v[i+k]=Math.max(0,Math.min(255,base[k]*(1+shade*.68)+(255-base[k])*Math.max(0,shade)*.61));
  }
  ctx.putImageData(pixels,0,0);
  if(tintCache.size>=18) tintCache.delete(tintCache.keys().next().value);
  tintCache.set(color,c);return c;
}
function embroidery(ctx, initials, x,y, tone, size) {
  if(!initials) return;
  const lettering=newCanvas(505,154),pen=lettering.getContext('2d');
  pen.font=`italic ${size}px Georgia, 'Times New Roman', serif`;pen.textBaseline='middle';pen.textAlign='center';
  pen.fillStyle=colourTone(tone,-.13);pen.fillText(initials,252,78,485);
  pen.globalCompositeOperation='source-atop';
  for(let i=-100;i<650;i+=3.15) {
    pen.beginPath();pen.moveTo(i,0);pen.lineTo(i-93,154);pen.strokeStyle=i%6<3?colourTone(tone,.27):colourTone(tone,.06);pen.lineWidth=1.4;pen.stroke();
  }
  ctx.save();ctx.translate(x,y);ctx.rotate(-.055);
  ctx.shadowColor='rgba(34,23,24,.39)';ctx.shadowBlur=1.8;ctx.shadowOffsetY=1.9;ctx.drawImage(lettering,-252,-77);ctx.restore();
}
function liningStudy(ctx,cloth,silk,state,exterior,thread,lining,zoom) {
  const toned=getSilkTone(silk,lining);
  ctx.drawImage(toned,0,0,W,H);
  const inner=makePath(p=>{p.moveTo(-60,-55);p.lineTo(zoom?357:500,-55);p.bezierCurveTo(zoom?274:429,85,zoom?211:343,246,zoom?111:213,420);p.quadraticCurveTo(62,569,-84,735);p.closePath();});
  fabricPanel(ctx,inner,cloth,-.18,13);
  const edge=makePath(p=>{p.moveTo(zoom?352:495,-47);p.bezierCurveTo(zoom?270:426,88,zoom?210:340,248,zoom?109:211,422);p.quadraticCurveTo(58,573,-85,735);});
  ctx.save();ctx.strokeStyle=colourTone(lining,-.15);ctx.lineWidth=5.5;ctx.stroke(edge);ctx.translate(-2.7,-.1);ctx.lineWidth=2.1;ctx.strokeStyle=colourTone(lining,.29);ctx.stroke(edge);ctx.restore();
  ctx.save();ctx.translate(zoom?585:623,zoom?425:420);ctx.rotate(-.065);
  const pocketWidth=zoom?410:335;
  ctx.shadowColor='rgba(36,22,19,.35)';ctx.shadowOffsetY=4;ctx.shadowBlur=4;
  ctx.fillStyle=colourTone(lining,-.25);ctx.fillRect(-pocketWidth/2,-3,pocketWidth,16);ctx.shadowBlur=0;ctx.shadowOffsetY=0;
  const rim=ctx.createLinearGradient(0,0,0,15);rim.addColorStop(0,colourTone(lining,.03));rim.addColorStop(.3,colourTone(lining,.22));rim.addColorStop(1,colourTone(lining,-.12));
  ctx.fillStyle=rim;ctx.fillRect(-pocketWidth/2,2,pocketWidth,12);
  seam(ctx,p=>{p.moveTo(-pocketWidth/2,14);p.lineTo(pocketWidth/2,14);},lining,1.2);ctx.restore();
  const value=String(state.initials??'').trim().slice(0,8);
  const yarn=state.threadColor && state.threadColor!=='match' ? thread : colourTone(lining,-.48);
  if(value) embroidery(ctx,value,zoom?576:630,zoom?307:325,yarn,zoom?84:60);
  wash(ctx,[[0,'rgba(255,248,228,.07)'],[.5,'transparent'],[1,'rgba(39,24,20,.06)']],W,0,0,H);
}
/** Paint a stitching/lining detail with the active design state. The most recent draw wins. */
export async function renderDetail(canvas, state={}) {
  if(!canvas?.getContext) return false;
  const revision=(paintedRevision.get(canvas)||0)+1;paintedRevision.set(canvas,revision);
  const fabric=getFabric(state.fabric), kind=state.kind||'button';
  const material=buttonMaterials.some(m=>m.value===state.buttonMaterial) ? state.buttonMaterial : 'horn';
  const thread=safeColour(state.threadColor,fabric.color), lining=safeColour(state.liningColor,liningColours[0].color);
  const isLining=kind==='lining'||kind==='monogram';
  const needsButton=!isLining&&material!=='covered';
  const [cloth,secondary]=await Promise.all([loadImage(swatchURL(fabric)),isLining?loadImage(new URL('silk-relief.webp',directory).href):needsButton?loadImage(new URL(`button-${material}.webp`,directory).href):Promise.resolve(null)]);
  if(paintedRevision.get(canvas)!==revision) return false;
  const frame=newCanvas(W,H),ctx=frame.getContext('2d');ctx.imageSmoothingQuality='high';
  if(isLining) liningStudy(ctx,cloth,secondary,state,fabric.color,thread,lining,kind==='monogram');
  else if(kind==='cuff') cuffStudy(ctx,cloth,secondary,material,thread,fabric.color,Math.max(1,Math.min(5,Math.round(Number(state.buttonholes)||3))));
  else buttonStudy(ctx,cloth,secondary,material,thread,fabric.color);
  canvas.width=W;canvas.height=H;canvas.getContext('2d').drawImage(frame,0,0);
  return true;
}
