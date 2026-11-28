/* Original four-angle atelier photographs, garment masks and fittings. */
const asset = name => new URL('assets/' + name, import.meta.url).href;
const angles = ['front', 'three-quarter', 'side', 'back'];
const clothing = ['jeans', 'waistcoat', 'trench'];
const shoes = ['oxfords', 'loafers', 'boots', 'monk-straps'];
export const extraKinds = Object.freeze([...clothing, ...shoes]);
export const extraPhotos = Object.freeze(Object.fromEntries(
  [...extraKinds, 'belts','scarves','bags','jewellery','pocket-squares'].map(kind => [kind,asset(kind+'-catalog.webp')])
));
const group=(key,label,pairs)=>({key,label,options:pairs.map(([value,name])=>({value,label:name}))});
const buttons=group('buttonMaterial','Button finish',[['tonal','Tonal'],['horn','Dark horn'],['metal','Brushed brass'],['pearl','Mother of pearl']]);
const finish=group('finish','Leather finish',[['natural','Natural grain'],['polished','Polished'],['suede','Brushed suede']]);
export const extraOptions = Object.freeze({
  jeans:[group('leg','Leg cut',[['straight','Straight'],['wide','Wide leg'],['tapered','Tapered']]),group('wash','Denim wash',[['classic','Classic'],['rinsed','Dark rinse'],['worn','Stonewash']]),group('hem','Hem finish',[['plain','Clean hem'],['turnup','Turn-up']])],
  waistcoat:[group('buttonCount','Front fastening',[['5','Five buttons'],['4','Four buttons'],['3','Three buttons']]),buttons],
  trench:[buttons,group('buckle','Belt buckle',[['bronze','Antique bronze'],['silver','Brushed silver'],['tortoise','Tortoiseshell']])],
  ...Object.fromEntries(shoes.map(x=>[x,[finish]]))
});
const aliases={waistcoats:'waistcoat',vest:'waistcoat',vests:'waistcoat',gilet:'waistcoat',denim:'jeans','trench-coat':'trench','trench-coats':'trench','chelsea-boots':'boots','dress-boots':'boots',oxford:'oxfords',loafer:'loafers','monk-shoes':'monk-straps',monks:'monk-straps'};
function canonical(kind) {return aliases[kind]||kind;}
const allFrames={"jeans-front":{"width":384,"height":1024,"median":82.3,"bounds":[110,366,297,905]},"jeans-three-quarter":{"width":384,"height":1024,"median":78.3,"bounds":[100,367,274,905]},"jeans-side":{"width":384,"height":1024,"median":82.9,"bounds":[122,368,252,912]},"jeans-back":{"width":384,"height":1024,"median":80.0,"bounds":[90,367,279,911]},"waistcoat-front":{"width":384,"height":1024,"median":63.0,"bounds":[117,171,286,450]},"waistcoat-three-quarter":{"width":384,"height":1024,"median":67.0,"bounds":[114,167,268,451]},"waistcoat-side":{"width":384,"height":1024,"median":56.4,"bounds":[114,165,251,453]},"waistcoat-back":{"width":384,"height":1024,"median":64.2,"bounds":[107,163,277,428]},"trench-front":{"width":384,"height":1024,"median":133.7,"bounds":[68,155,338,812]},"trench-three-quarter":{"width":384,"height":1024,"median":136.6,"bounds":[77,144,322,812]},"trench-side":{"width":384,"height":1024,"median":137.1,"bounds":[86,136,291,815]},"trench-back":{"width":384,"height":1024,"median":136.9,"bounds":[45,145,323,815]},"oxfords-front":{"width":314,"height":314,"median":94.8,"bounds":[95,38,216,300]},"oxfords-three-quarter":{"width":313,"height":314,"median":85.7,"bounds":[28,64,265,289]},"oxfords-side":{"width":313,"height":314,"median":78.6,"bounds":[12,119,297,243]},"oxfords-back":{"width":314,"height":314,"median":80.1,"bounds":[85,65,228,267]},"loafers-front":{"width":314,"height":313,"median":99.9,"bounds":[92,30,222,300]},"loafers-three-quarter":{"width":313,"height":313,"median":93.0,"bounds":[21,60,272,284]},"loafers-side":{"width":313,"height":313,"median":81.2,"bounds":[11,118,301,236]},"loafers-back":{"width":314,"height":313,"median":77.5,"bounds":[84,68,230,264]},"boots-front":{"width":314,"height":313,"median":90.1,"bounds":[96,13,213,305]},"boots-three-quarter":{"width":313,"height":313,"median":78.4,"bounds":[27,27,266,297]},"boots-side":{"width":313,"height":313,"median":69.4,"bounds":[12,47,294,261]},"boots-back":{"width":314,"height":313,"median":72.4,"bounds":[97,26,227,285]},"monk-straps-front":{"width":314,"height":314,"median":101.2,"bounds":[88,25,218,293]},"monk-straps-three-quarter":{"width":313,"height":314,"median":89.1,"bounds":[14,57,266,280]},"monk-straps-side":{"width":313,"height":314,"median":80.9,"bounds":[12,102,301,236]},"monk-straps-back":{"width":314,"height":314,"median":77.2,"bounds":[87,67,230,269]}};
const frameCache=new Map(), revisions=new WeakMap();
function canvasOf(width,height){const cv=document.createElement('canvas');cv.width=width;cv.height=height;return cv;}
function loadImage(url){return new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(new Error('Studio image could not load.'));img.src=url;});}
function readPixels(image){const cv=canvasOf(image.naturalWidth,image.naturalHeight);const ctx=cv.getContext('2d',{willReadFrequently:true});ctx.drawImage(image,0,0);return ctx.getImageData(0,0,cv.width,cv.height).data;}
function legLines(alpha,w,h){
  const rows=[];
  for(let y=575;y<h;y++){
    const groups=[];let start=-1,last=-1;
    for(let x=0;x<w;x++) {
      if(alpha[y*w+x]>50){if(start<0)start=x;last=x;}
      if(start>=0&&(x-last>4||x===w-1)){if(last-start>5)groups.push([start,last]);start=-1;}
    }
    if(groups.length)rows[y]=groups;
  }
  return rows;
}
async function obtain(kind,angle){
  const key=kind+'-'+angle;
  if(frameCache.has(key))return frameCache.get(key);
  const task=Promise.all([loadImage(asset(key+'.webp')),loadImage(asset(key+'-mask.png'))]).then(([photo,mask])=>{
    const rgb=readPixels(photo),m=readPixels(mask),meta=allFrames[key];
    const alpha=new Uint8Array(m.length/4), shade=new Float32Array(alpha.length);
    for(let i=0;i<alpha.length;i++){const j=i*4;alpha[i]=m[j];shade[i]=(.2126*rgb[j]+.7152*rgb[j+1]+.0722*rgb[j+2])/meta.median;}
    return {rgb,alpha,shade,...meta,rows:kind==='jeans'?legLines(alpha,meta.width,meta.height):[]};
  }).catch(error=>{frameCache.delete(key);throw error;});
  frameCache.set(key,task);
  if(frameCache.size>8)frameCache.delete(frameCache.keys().next().value);
  return task;
}
function hexColor(value){
  if(typeof value!=='string')return null;let hex=value.trim().replace(/^#/,'');if(hex.length===3)hex=[...hex].map(x=>x+x).join('');
  return /^[0-9a-f]{6}$/i.test(hex)?[0,2,4].map(i=>parseInt(hex.slice(i,i+2),16)):null;
}
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
function weave(pattern,x,y){
  if(/stripe/i.test(pattern))return x%12<1.2?16:0;
  if(/check|plaid|window/i.test(pattern))return (x%17<1||y%17<1?13:0)+(x%34<2||y%34<2?4:0);
  if(/herring/i.test(pattern))return Math.cos((y+(Math.floor(x/8)%2?x:-x))*.88)*4;
  if(/hound/i.test(pattern))return ((Math.floor(x/5)+Math.floor(y/5))%2?1:-1)*5;
  if(/twill|denim/i.test(pattern))return ((x+y)%5===0?2.5:-.4);
  if(/linen|basket|hopsack|weave|seersucker/i.test(pattern))return ((x*7+y*13)%9===0?3:-.6);
  return 0;
}
function warpJeans(image,frame,leg,garmentOnly) {
  if(!['wide','tapered'].includes(leg))return image;
  const out=new Uint8ClampedArray(image),w=frame.width;
  for(let y=575;y<frame.height;y++){
    const segments=frame.rows[y];if(!segments)continue;
    const t=clamp((y-575)/298,0,1),strength=t*t*(3-2*t),scale=1+strength*(leg==='wide'?.39:-.25);
    if(Math.abs(scale-1)<.012)continue;
    for(const [left,right] of segments){
      const middle=(left+right)/2;
      const lo=Math.max(0,Math.floor(Math.min(left,middle+(left-middle)*scale))-2);
      const hi=Math.min(w-1,Math.ceil(Math.max(right,middle+(right-middle)*scale))+2);
      for(let x=lo;x<=hi;x++){
        const pos=(y*w+x)*4,src=Math.round(middle+(x-middle)/scale),j=(y*w+src)*4;
        const a=src>=left-1&&src<=right+1?frame.alpha[y*w+src]/255:0;
        if(!a&&frame.alpha[y*w+x]<4)continue;
        if(garmentOnly){for(let c=0;c<3;c++)out[pos+c]=a?image[j+c]:0;out[pos+3]=Math.round(a*255);}
        else{
          // Clean studio floor occupies the narrow triangular strips exposed by a taper.
          const edge=(y*w+9)*4;
          for(let c=0;c<3;c++)out[pos+c]=image[j+c]*a+frame.rgb[edge+c]*(1-a);
        }
      }
    }
  }
  return out;
}
const finishes={tonal:['#394039','#72746a'],horn:['#36251e','#92714e'],metal:['#7a552f','#d9b579'],pearl:['#aaa493','#fff1d8']};
function drawButton(ctx,x,y,r,aspect,finish,thread){
  const colors=finishes[finish]||finishes.tonal;ctx.save();ctx.translate(x,y);ctx.scale(aspect,1);
  const g=ctx.createRadialGradient(-r*.33,-r*.38,.1,0,0,r);g.addColorStop(0,colors[1]);g.addColorStop(.72,colors[0]);g.addColorStop(1,'#312c26');
  ctx.shadowColor='rgba(28,22,18,.4)';ctx.shadowBlur=1.1;ctx.shadowOffsetY=.8;ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;ctx.shadowOffsetY=0;
  ctx.strokeStyle=hexColor(thread)?thread:'rgba(60,43,32,.8)';ctx.lineWidth=Math.max(.58,r*.15);ctx.beginPath();ctx.moveTo(-r*.29,-r*.17);ctx.lineTo(r*.2,r*.18);ctx.stroke();ctx.restore();
}
function fastenings(ctx,kind,angle,style){
  const view=angles.indexOf(angle);if(view===3)return;
  if(kind==='waistcoat'){
    const n=[3,4,5].includes(+style.buttonCount)?+style.buttonCount:5;
    for(let i=0;i<n;i++){const u=i/(n-1);const x=[204,224+5*u,119.5-4.3*u][view],y=[269,269,275][view]+u*[123,123,120][view];drawButton(ctx,x,y,view===2?4:4.6,view===2?.31:view===1?.82:1,style.buttonMaterial,style.threadColor);}
  }
  if(kind==='trench'){
    const coords=[[[167,269],[239,269],[175,331],[236,331],[176,413],[235,413],[176,485],[235,485]],[[212,270],[265,270],[217,332],[261,332],[223,414],[266,414],[225,486],[269,486]],[[136,271],[135,330],[126,417],[117,487]]][view];
    if(style.buttonMaterial&&style.buttonMaterial!=='tonal')for(const [x,y] of coords)drawButton(ctx,x,y,6,view===2?.4:view===1?.76:1,style.buttonMaterial,style.threadColor);
    if(style.buckle&&style.buckle!=='bronze'){
      const [x,y,w,h]=[[194,347,19,31],[235,349,15,28],[125,350,6,29]][view];ctx.save();ctx.strokeStyle=style.buckle==='silver'?'#bcb9b3':'#52372b';ctx.lineWidth=2.5;ctx.strokeRect(x,y,w,h);ctx.restore();
    }
  }
}
function renderPixels(frame,kind,config,garmentOnly){
 const {width:w,height:h,rgb,alpha,shade,bounds}=frame,style=config.style||{},fabric=config.fabric||{};
 const color=hexColor(fabric.color||fabric.hex),pattern=String(fabric.pattern||''),footwear=shoes.includes(kind);
 const out=garmentOnly?new Uint8ClampedArray(rgb.length):new Uint8ClampedArray(rgb);
 for(let y=bounds[1]-1;y<=bounds[3];y++)for(let x=bounds[0]-1;x<=bounds[2];x++){
   const i=y*w+x,j=i*4,a=alpha[i]/255;if(!a)continue;
   const s=shade[i];let factor=clamp(s,.1,2.2),detail=weave(pattern,x,y);
   if(footwear){if(style.finish==='polished'){factor=Math.pow(factor,1.3);detail+=Math.max(0,s-1)*21;}if(style.finish==='suede'){factor=.32+.65*factor;detail+=((x*53+y*17+x*y)%13-6)*.72;}}
   if(kind==='jeans'){if(style.wash==='rinsed'){factor*=.78;detail-=2;}if(style.wash==='worn'){factor=.23+.86*factor;detail+=4+(y%4===0?2:0);}
     if(style.hem==='turnup'){const row=frame.rows[y];if(row&&frame.rows[y+1]){let bottom=y;while(bottom<frame.height-1&&bottom<y+23&&alpha[(bottom+1)*w+x]>72)bottom++;if(bottom-y<21&&y>840){detail+=15+(bottom-y===19?18:0)+(bottom-y<3?-14:0);factor*=.95;}}}
   }
   for(let c=0;c<3;c++){
     const proposed=color?color[c]*factor+detail+Math.max(0,factor-1)*12:rgb[j+c]*(factor/Math.max(.10,s))+detail;
     out[j+c]=garmentOnly?proposed:rgb[j+c]*(1-a)+proposed*a;
   }if(garmentOnly)out[j+3]=alpha[i];
 }
 return kind==='jeans'?warpJeans(out,frame,style.leg||style.fit,garmentOnly):out;
}
async function paint(canvas,config={},garmentOnly=false){
 const kind=canonical(config.kind),angle=garmentOnly?'front':angles.includes(config.angle)?config.angle:'front';
 if(!extraKinds.includes(kind))throw new RangeError('Unknown atelier garment: '+String(kind));
 const request=(revisions.get(canvas)||0)+1;revisions.set(canvas,request);
 const frame=await obtain(kind,angle);if(revisions.get(canvas)!==request)return false;
 const ctx=canvas.getContext('2d');canvas.width=frame.width;canvas.height=frame.height;
 const data=ctx.createImageData(frame.width,frame.height);data.data.set(renderPixels(frame,kind,config,garmentOnly));ctx.putImageData(data,0,0);fastenings(ctx,kind,angle,config.style||{});
 return true;
}
export const renderExtra=(canvas,config)=>paint(canvas,config,false);
export const renderExtraGarment=(canvas,config)=>paint(canvas,config,true);
export function extraGarmentBounds(kind){const f=allFrames[canonical(kind)+'-front'];if(!f)return null;const [l,t,r,b]=f.bounds;return {x:l/f.width,y:t/f.height,width:(r-l)/f.width,height:(b-t)/f.height};}
