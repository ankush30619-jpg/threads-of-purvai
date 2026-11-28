// Registered photographs are decoded on demand so the studio can also run offline.
const W = 448;
const H = 960;
const AXES = {front:207, 'three-quarter':580, side:947, back:1330};
const OFFSETS = { 'peak-flap':110, 'shawl-patch':110, 'double-breasted':115, turnup:719, 'short-hem':701 };
const DEFAULT_CLOTH = { color:'#c9b18e', pattern:'plain' };
const WHITE_SHIRT = { color:'#f5f2ee', pattern:'plain' };
export const MODEL_OPTIONS = Object.freeze({
  view:Object.keys(AXES), hair:['bun','bob','loose'], closure:['single','double'], buttonCount:[1,2,3],
  buttonMaterial:['horn','corozo','metal','shell','covered'], lapel:['notch','peak','shawl'], pockets:['flap','welt','patch'],
  fit:['tailored','slim','relaxed'], jacketLength:['regular','cropped','long'], trouserCut:['straight','tapered','wide'], hem:['plain','turnup','cropped'],
  pattern:['plain','twill','pinstripe','check','herringbone'], framing:['full','jacket','trousers','buttons','lapel','pockets','lining']
});
const pending = new WeakMap();
const plateCache = new Map();
function surface(width=W,height=H) { const s=document.createElement('canvas'); s.width=width;s.height=height;return s; }
function rgb(hex, fallback='#c9b18e') {
  const str = String(hex||fallback).trim();
  if (/^#[\da-f]{3}$/i.test(str)) return str.slice(1).split('').map(c=>parseInt(c+c,16));
  if (/^#[\da-f]{6}$/i.test(str)) return [1,3,5].map(i=>parseInt(str.slice(i,i+2),16));
  return rgb(fallback);
}
function fabric(f,defaults=DEFAULT_CLOTH) {return typeof f==='string'?{...defaults,color:f}:{...defaults,...(f||{})};}
function settings(s) {
  let view = AXES[s.view] ? s.view : 'front';
  if (s.framing==='buttons'||s.framing==='lapel'||s.framing==='pockets') view='front';
  return {...s,view,hair:MODEL_OPTIONS.hair.includes(s.hair)?s.hair:'bun',showJacket:s.showJacket!==false,
    closure:s.closure||'single', buttonCount:Math.max(1,Math.min(3,(s.closure==='double'&&Number(s.buttonCount)>3)?Math.ceil(s.buttonCount/2):Number(s.buttonCount)||2)),
    buttonMaterial:s.buttonMaterial||'horn', lapel:s.lapel||'notch', pockets:s.pockets||'flap', fit:s.fit||'tailored',
    jacketLength:s.jacketLength||'regular', trouserCut:s.trouserCut||'straight', hem:s.hem||'plain', framing:s.framing||'full',
    jacket:fabric(s.jacket), trousers:fabric(s.trousers), shirt:fabric(s.shirt,WHITE_SHIRT)};
}
function asset(relative) {return new URL('./frames/'+relative,import.meta.url).href;}
function readImage(url) { return new Promise((resolve,reject)=>{ const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(new Error('Unable to load model photograph '+url));img.src=url; }); }
function pixels(image) {const c=surface(image.naturalWidth,image.naturalHeight);const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(image,0,0);return ctx.getImageData(0,0,c.width,c.height);}
function plate(name, view) {
  const key=name+'/'+view;
  if(plateCache.has(key)) {const task=plateCache.get(key);plateCache.delete(key);plateCache.set(key,task);return task;}
  const head=name==='loose'||name==='bob';
  const task=Promise.all([readImage(asset(`${key}.webp`)),head?null:readImage(asset(`${key}-mask.png`))]).then(([photo,mask])=>{
    const color=pixels(photo);return {color:color.data, mask:mask?pixels(mask).data:null,top:OFFSETS[name]||0,height:color.height};
  }).catch(error=>{plateCache.delete(key);throw error;});
  plateCache.set(key,task);
  if(plateCache.size>19)plateCache.delete(plateCache.keys().next().value);
  return task;
}
function photoX(view,raw) {return W/2+(raw-AXES[view])*.925;}
function photoY(raw) {return raw*.925+6;}
function clamp(x,low=0,high=1) {return Math.max(low,Math.min(x,high));}
function ramp(x,a,b) {const t=clamp((x-a)/(b-a));return t*t*(3-2*t);}
function rawRect(view,x1,y1,x2,y2) {return [photoX(view,x1),photoY(y1),photoX(view,x2),photoY(y2)];}
const pocketBoxes={front:[[121,349,180,468],[246,349,302,468]],'three-quarter':[[487,348,510,456],[552,346,644,468]],side:[[876,349,940,462]],back:[]};
const lapelBoxes={front:[138,132,284,336],'three-quarter':[498,131,638,341],side:[860,135,980,342],back:[1250,128,1400,182]};
const closureBoxes={front:[141,135,292,487],'three-quarter':[485,137,643,487],side:[850,146,946,487],back:null};
function applyRegion(target, src, box, {feather=4,clipJacket=false,offsetY=0}={}) {
  const [lx,ty,rx,by]=box;const left=Math.max(0,Math.floor(lx)),right=Math.min(W,Math.ceil(rx));
  const top=Math.max(src.top+offsetY,0,Math.floor(ty)),bottom=Math.min(src.top+src.height+offsetY,H,Math.ceil(by));
  for(let y=top;y<bottom;y++){
    const sy=Math.round(y-src.top-offsetY); if(sy<0||sy>=src.height)continue;
    const fy=feather?Math.min(1,(y-ty+1)/feather,(by-y)/feather):1;
    for(let x=left;x<right;x++){
      const i=(y*W+x)*4,j=(sy*W+x)*4;
      let opacity=fy*(feather?Math.min(1,(x-lx+1)/feather,(rx-x)/feather):1);
      if(clipJacket)opacity*=Math.min(target.mask[i],src.mask[j])/255;
      if(opacity<=0)continue;
      for(let k=0;k<4;k++){target.color[i+k]+=(src.color[j+k]-target.color[i+k])*opacity;target.mask[i+k]+=(src.mask[j+k]-target.mask[i+k])*opacity;}
    }
  }
}
function applyHead(target,head) {
  for(let y=0;y<head.height;y++)for(let x=0;x<W;x++){
    const i=4*(y*W+x);const a=head.color[i+3]/255;
    if(y<135){ for(let c=0;c<4;c++)target.color[i+c]=head.color[i+c];target.mask.fill(0,i,i+4); }
    else if(a>0){for(let c=0;c<3;c++){target.color[i+c]+=(head.color[i+c]-target.color[i+c])*a;target.mask[i+c]*=1-a;}target.color[i+3]=255*a+target.color[i+3]*(1-a);}
  }
}
function namesFor(s){
  const names=new Set([s.showJacket?'suit':'blouse']);
  if(s.showJacket){if(s.jacketLength==='cropped')names.add('cropped-wide');if(s.jacketLength==='long')names.add('long-tapered');if(s.closure==='double')names.add('double-breasted');if(s.lapel==='peak'||s.pockets==='flap')names.add('peak-flap');if(s.lapel==='shawl'||s.pockets==='patch')names.add('shawl-patch');}
  if(s.trouserCut==='wide')names.add('cropped-wide');if(s.trouserCut==='tapered')names.add('long-tapered');
  if(s.hem==='turnup')names.add('turnup');if(s.hem==='cropped')names.add('short-hem');if(s.hair!=='bun')names.add(s.hair);
  return [...names];
}
async function assemble(s){
  const names=namesFor(s);const values=await Promise.all(names.map(n=>plate(n,s.view)));const layers=Object.fromEntries(names.map((n,i)=>[n,values[i]]));
  const base=values[0], target={color:new Uint8ClampedArray(base.color),mask:new Uint8ClampedArray(base.mask)};
  const len=s.jacketLength==='cropped'?'cropped-wide':s.jacketLength==='long'?'long-tapered':null;
  if(s.showJacket && len) applyRegion(target,layers[len],[-8,110,W+8,601],{feather:8});
  if(s.showJacket && s.closure==='double' && closureBoxes[s.view]) applyRegion(target,layers['double-breasted'],rawRect(s.view,...closureBoxes[s.view]),{feather:6,clipJacket:!!len});
  if(s.showJacket && s.lapel!=='notch') applyRegion(target,layers[s.lapel==='peak'?'peak-flap':'shawl-patch'],rawRect(s.view,...lapelBoxes[s.view]),{feather:6});
  if(s.showJacket && s.pockets!=='welt'){
    const shift=s.jacketLength==='cropped'?-25:0;
    for(const edges of pocketBoxes[s.view]){
      const box=rawRect(s.view,...edges);box[1]+=shift;box[3]+=shift;
      applyRegion(target,layers[s.pockets==='patch'?'shawl-patch':'peak-flap'],box,{feather:5,clipJacket:true,offsetY:shift});
    }
  }
  const cut=s.trouserCut==='wide'?'cropped-wide':s.trouserCut==='tapered'?'long-tapered':null;
  if(cut)applyRegion(target,layers[cut],[-8,604,W+8,H+12],{feather:10});
  if(s.hem!=='plain')applyHem(target,layers[s.hem==='turnup'?'turnup':'short-hem'],s);
  if(s.hair!=='bun')applyHead(target,layers[s.hair]);
  return target;
}
function clothSignal(name,x,y,shade){
  const warp=(shade-1)*16;
  switch(name){
    case 'pinstripe': case 'stripe': return ((x+warp+Math.sin(y/59)*1.2)%10+10)%10<1.1?1.18:0.987;
    case 'check': case 'plaid':{const a=((x+warp)%19+19)%19,b=((y+warp*.4)%23+23)%23;return a<1.1||b<1.2?.80:a<2.4||b<2.2?1.10:1.012;}
    case 'herringbone':{const twist=Math.floor((x+warp)/8)%2?1:-1;return Math.cos((y*1.65+x*twist)*1.9)>.4?1.052:.975;}
    case 'twill':return ((x+y*1.36)%4.1)<1?1.042:.986;
    default:return 1;
  }
}
const weaveCache = new Map();
async function loadWeave(url) {
  if (!url) return null;
  if (weaveCache.has(url)) return weaveCache.get(url);
  const task = readImage(url).then(image => {
    const tile = surface(48,48), ctx = tile.getContext('2d');
    ctx.drawImage(image,0,0,48,48);
    const {data} = ctx.getImageData(0,0,48,48);
    const light = Float32Array.from({length:48*48},(_,p) =>
      .22*data[p*4]+.69*data[p*4+1]+.09*data[p*4+2]);
    const mean = light.reduce((a,b)=>a+b,0)/light.length || 1;
    return light.map(value=>clamp(value/mean,.65,1.35));
  }).catch(()=>null);
  if (weaveCache.size >= 32) weaveCache.delete(weaveCache.keys().next().value);
  weaveCache.set(url,task);
  return task;
}
function tint(target,s,piece,weaves){
  const out=surface();const ctx=out.getContext('2d');const img=new ImageData(target.color,W,H);const a=img.data,m=target.mask;const garments=[s.jacket,s.trousers,s.shirt];const colors=garments.map(g=>rgb(g.color));
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const i=4*(y*W+x); if(!a[i+3])continue;
    if(piece){const cov=piece==='jacket'?m[i]:piece==='trousers'?m[i+1]:Math.min(255,m[i]+m[i+1]);a[i+3]*=cov/255;if(!a[i+3])continue;}
    const shade=(a[i]*.22+a[i+1]*.69+a[i+2]*.09)/128;
    for(let k=0;k<3;k++){
      const strength=m[i+k]/255;if(!strength)continue;
      const tile=weaves[k];
      const column=((x+Math.round((shade-1)*14))%48+48)%48;
      const texture=tile ? tile[(y%48)*48+column] : 1;
      const value=shade*texture*clothSignal(garments[k].pattern,x,y,shade);
      for(let c=0;c<3;c++){
        // Soft specular component keeps the weave and seams visible even in charcoal cloth.
        const col=colors[k][c];const result=Math.min(255,col*value+Math.max(0,value-1)*(255-col)*.12);
        a[i+c]+=(result-a[i+c])*strength;
      }
    }
  }
  ctx.putImageData(img,0,0);return out;
}
function applyHem(target,hem,s){
  if(s.trouserCut==='straight'){applyRegion(target,hem,[-8,hem.top+2,W+8,H+12],{feather:6});return;}
  // Fit the photographed turn-up / exposed ankles to the selected trouser leg widths.
  const line=794;const intervals=(mask,top)=>{
    const runs=[];let start=-1;
    for(let x=0;x<=W;x++){const inside=x<W&&mask[((line-top)*W+x)*4+1]>110;if(inside&&start<0)start=x;if(!inside&&start>=0){if(x-start>4)runs.push([start,x-1]);start=-1;}}
    return runs;
  };
  const from=intervals(hem.mask,hem.top),to=intervals(target.mask,0);
  if(!from.length||!to.length||from.length!==to.length){applyRegion(target,hem,[-8,hem.top+2,W+8,H+12],{feather:8});return;}
  const start=hem.top+16;
  for(let y=start;y<H;y++){
    const mix=ramp(y,start,start+31), taper=1-ramp(y,850,914);
    for(let x=0;x<W;x++){
      let leg=0,best=Infinity;
      for(let n=0;n<to.length;n++){const d=Math.abs(x-(to[n][0]+to[n][1])*.5);if(d<best){leg=n;best=d;}}
      const src=from[leg],dst=to[leg],sc=(src[0]+src[1])/2,dc=(dst[0]+dst[1])/2;
      const mapped=sc+(x-dc)*(src[1]-src[0])/Math.max(1,dst[1]-dst[0]);const sx=Math.round(clamp(x+(mapped-x)*taper,0,W-1));
      const i=(y*W+x)*4,j=((y-hem.top)*W+sx)*4;
      for(let c=0;c<4;c++){target.color[i+c]+=(hem.color[j+c]-target.color[i+c])*mix;target.mask[i+c]+=(hem.mask[j+c]-target.mask[i+c])*mix;}
    }
  }
}
function paintButton(ctx,x,y,r,mat,shirtShade,thread,foreshortening=1){
  const palettes={horn:['#897459','#4b3828','#241c17'],corozo:['#b49a75','#7b5837','#493523'],metal:['#fff0bc','#ba9854','#625245'],shell:['#faf4ec','#c5b9ad','#86766a'],covered:[shirtShade,shirtShade,'#635548']};
  const [light,mid,dark]=palettes[mat]||palettes.horn;
  ctx.save();ctx.translate(x,y);ctx.scale(foreshortening,1);
  ctx.beginPath();ctx.ellipse(.55,r*.15,r*1.09,r*1.04,0,0,Math.PI*2);ctx.fillStyle='rgba(24,16,8,.30)';ctx.fill();
  let g=ctx.createRadialGradient(-r*.45,-r*.5,r*.08,0,0,r);g.addColorStop(0,light);g.addColorStop(.65,mid);g.addColorStop(1,dark);
  ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill();ctx.strokeStyle='rgba(255,248,225,.55)';ctx.lineWidth=r*.10;ctx.beginPath();ctx.arc(-.1,-.06,r*.79,3.2,5.8);ctx.stroke();
  if(mat==='covered'){ctx.strokeStyle='rgba(40,32,23,.32)';ctx.lineWidth=r*.09;for(let n=-2;n<=1;n++){ctx.beginPath();ctx.moveTo(-r*.48,r*n*.19);ctx.lineTo(r*.44,r*(n*.19+.22));ctx.stroke();}ctx.restore();return;}
  for(const xx of [-1,1])for(const yy of [-1,1]){ctx.fillStyle=dark;ctx.beginPath();ctx.ellipse(r*.24*xx,r*.24*yy,r*.13,r*.15,0,0,2*Math.PI);ctx.fill();}
  ctx.strokeStyle=thread||mid;ctx.lineWidth=Math.max(.5,r*.14);ctx.lineCap='round';ctx.beginPath();ctx.moveTo(-r*.23,-r*.24);ctx.lineTo(r*.23,r*.24);ctx.moveTo(r*.23,-r*.24);ctx.lineTo(-r*.23,r*.24);ctx.stroke();ctx.restore();
}
function buttons(frame,s){
  if(!s.showJacket||s.view==='back'||s.view==='side')return;
  const ctx=frame.getContext('2d');const three=s.view==='three-quarter';const center=three?535:215;const rows=s.buttonCount;
  const last=s.jacketLength==='cropped'?381:408;
  const first=rows===1?(s.jacketLength==='cropped'?345:353):s.jacketLength==='cropped'?323:343;
  for(let i=0;i<rows;i++){
    const y=rows===1?first:first+(last-first)*i/(rows-1);
    const xs=s.closure==='double'?(three?[center+1,center+39]:[center-20,center+28]):[center];
    for(const x of xs)paintButton(ctx,photoX(s.view,x),photoY(y),4.8,s.buttonMaterial,s.jacket.color,s.threadColor,three?.8:1);
  }
}
function fitted(frame,s){
  if(!s.showJacket||s.fit==='tailored')return frame;
  const dst=surface(),ctx=dst.getContext('2d');const amount=s.fit==='slim'?-.096:.12;
  for(let y=0;y<H;y++){const waist=ramp(y,141,295)*(1-ramp(y,385,525));const scale=1+amount*waist;const w=W*scale;ctx.drawImage(frame,0,y,W,1,(W-w)/2,y,w,1);}
  return dst;
}
const crops={full:[0,0,W,H],jacket:[67,114,323,397],trousers:[74,348,300,585], buttons:[158,278,146,183],lapel:[119,123,216,205],pockets:[101,271,249,204]};
let liningTask;
async function liningFrame(s){
  if(!liningTask)liningTask=Promise.all([readImage(asset('lining/inside.webp')),readImage(asset('lining/outside.png'))]).then(a=>a.map(pixels)).catch(err=>{liningTask=null;throw err;});
  const [photo,mask]=await liningTask;const {width:w,height:h}=photo;const c=surface(w,h),ctx=c.getContext('2d');const d=new ImageData(new Uint8ClampedArray(photo.data),w,h);const outside=rgb(s.jacket.color);const inside=rgb(s.liningColor,'#b3a086');
  for(let i=0;i<d.data.length;i+=4){const ink=mask.data[i]/255,shade=photo.data[i]/128;for(let ch=0;ch<3;ch++)d.data[i+ch]=(inside[ch]+(outside[ch]-inside[ch])*ink)*shade;}
  ctx.putImageData(d,0,0);const initials=String(s.monogram||'').trim().slice(0,12);
  if(initials){ctx.save();ctx.translate(w*.64,h*.62);ctx.rotate(-.019);ctx.textAlign='center';ctx.font=`italic ${Math.round(w*.056)}px Georgia, serif`;ctx.fillStyle=s.monogramColor||s.threadColor||'#f2e7cf';ctx.shadowColor='rgba(25,13,4,.5)';ctx.shadowBlur=.8;ctx.shadowOffsetY=1;ctx.fillText(initials,0,0,w*.47);ctx.restore();}
  return c;
}
async function render(canvas,input,piece){
  const request={};pending.set(canvas,request);const s=settings(input||{});
  if(piece){s.framing='full';s.view='front';s.showJacket=piece!=='trousers';}
  let photo,box;
  if(s.framing==='lining'&&!piece){photo=await liningFrame(s);box=[0,0,photo.width,photo.height];}
  else {const [source,...weaves]=await Promise.all([assemble(s),loadWeave(s.jacket.swatch),loadWeave(s.trousers.swatch)]);if(pending.get(canvas)!==request)return false;
    photo=tint(source,s,piece,weaves); if(piece!=='trousers')buttons(photo,s);photo=fitted(photo,s);box=crops[s.framing]||crops.full;
  }
  if(pending.get(canvas)!==request)return false;
  let [x,y,w,h]=box;
  const scale=s.framing==='buttons'||s.framing==='lapel'||s.framing==='pockets'?2:1;
  canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);const ctx=canvas.getContext('2d');ctx.clearRect(0,0,canvas.width,canvas.height);ctx.imageSmoothingQuality='high';ctx.drawImage(photo,x,y,w,h,0,0,canvas.width,canvas.height);
  return true;
}
/** Draw an angle, a garment detail or the open lining on an HTML canvas. */
export function renderModel(canvas,config={}){return render(canvas,config,null);}
/** Transparent cutout, same fixed body coordinates across configurations. */
export function renderModelGarment(canvas,config={},piece='suit'){return render(canvas,config,['suit','jacket','trousers'].includes(piece)?piece:'suit');}
