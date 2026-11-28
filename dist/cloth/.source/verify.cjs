const fs=require('node:fs'),path=require('node:path'),{fileURLToPath,pathToFileURL}=require('node:url');
const canvaslib=require(require.resolve('@napi-rs/canvas',{paths:[process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES]}));
const assert=require('node:assert/strict');const root=path.resolve(__dirname,'..');
global.document={createElement(){return canvaslib.createCanvas(1,1)}};global.Path2D=canvaslib.Path2D;
class LocalImage extends canvaslib.Image {
  set src(url){super.src=fs.readFileSync(fileURLToPath(url))}
  get src(){return super.src}
}
global.Image=LocalImage;
(async()=>{
 const {fabrics,defaultFabric,getFabric,swatchURL,renderDetail}=await import(pathToFileURL(path.join(root,'cloth.mjs')));
 assert.equal(fabrics.length,168);assert.equal(new Set(fabrics.map(s=>s.id)).size,168);assert.equal(new Set(fabrics.map(s=>s.familyId)).size,14);assert.equal(defaultFabric.id,'crepe-champagne');
 for(const fabric of fabrics){assert.equal(getFabric(fabric.id),fabric);assert(fs.statSync(fileURLToPath(swatchURL(fabric))).size>250);assert(fabric.name&&fabric.colorName&&fabric.search&&!Number.isNaN(fabric.surcharge))}
 const cases=[['button1',{kind:'button',buttonMaterial:'horn',fabric:defaultFabric,threadColor:'#624c40'}],['button2',{kind:'button',buttonMaterial:'metal',fabric:'flannel-charcoal',threadColor:'#e6d9c4'}],['cuff1',{kind:'cuff',buttonMaterial:'shell',fabric:'twill-midnight',threadColor:'#d4ad68',buttonholes:4}],['cuff2',{kind:'cuff',buttonMaterial:'covered',fabric:'glen-granite',threadColor:'#a54e56',buttonholes:2}],['lining1',{kind:'lining',liningColor:'#8d7365',initials:'AL',fabric:defaultFabric}],['monogram1',{kind:'monogram',initials:'M.F.',threadColor:'#d5b572',liningColor:'#475164',fabric:'flannel-charcoal'}]];
 for(const [name,state] of cases){const canvas=canvaslib.createCanvas(3,3);await renderDetail(canvas,state);assert.equal(canvas.width,960);fs.writeFileSync(path.join(__dirname,name+'.jpg'),await canvas.encode('jpeg',81))}
 const same=canvaslib.createCanvas(2,2);const a=renderDetail(same,{kind:'button',fabric:'poplin-porcelain'}),b=renderDetail(same,{kind:'button',fabric:'satin-merlot'});assert.deepEqual(await Promise.all([a,b]),[false,true]);
 console.log(JSON.stringify({samples:fabrics.length,families:new Set(fabrics.map(f=>f.family)).size,firstThree:fabrics.slice(0,3).map(f=>f.name),sizes:[...new Set(fs.readdirSync(path.join(root,'assets')).map(file=>path.extname(file)))],sixRenderCases:true,staleRenderGuard:true}));
})();
