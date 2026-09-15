// Extract sprite clip metadata from the unchanged generated RGB atlas. The game
// already supports maskRuns for opaque atlases; no source pixels are repainted.
import fs from 'node:fs/promises';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {createCanvas,loadImage}=require(process.argv[2]||'@napi-rs/canvas');
const source=JSON.parse(await fs.readFile('docs/art-prompts/death-atlas-source-bounds.json'));
const image=await loadImage('dist/assets/infantry-deaths.png'),canvas=createCanvas(image.width,image.height),ctx=canvas.getContext('2d');
ctx.drawImage(image,0,0);const pixels=ctx.getImageData(0,0,image.width,image.height).data;
const frames=source.frames.map(row=>row.map(bounds=>{
 const [left,top,right,bottom]=bounds,w=right-left,h=bottom-top;
 const background=new Uint8Array(w*h),queue=[];
 function neutral(i){const x=i%w,y=Math.floor(i/w),offset=((top+y)*image.width+left+x)*4;
  const r=pixels[offset],g=pixels[offset+1],b=pixels[offset+2];return Math.min(r,g,b)>155&&Math.max(r,g,b)-Math.min(r,g,b)<28;}
 // Neutral checker pixels are removable only when connected to a crop edge,
 // preserving enclosed light-colored details inside each inked silhouette.
 function seed(i){if(!background[i]&&neutral(i)){background[i]=1;queue.push(i);}}
 for(let x=0;x<w;x++){seed(x);seed((h-1)*w+x);}for(let y=0;y<h;y++){seed(y*w);seed(y*w+w-1);}
 for(let n=0;n<queue.length;n++){const i=queue[n],x=i%w,y=Math.floor(i/w);if(x)seed(i-1);if(x<w-1)seed(i+1);if(y)seed(i-w);if(y<h-1)seed(i+w);}
 const maskRuns=[];for(let y=0;y<h;y++){let x=0;while(x<w){while(x<w&&background[y*w+x])x++;const start=x;while(x<w&&!background[y*w+x])x++;if(x>start)maskRuns.push([y,start,x]);}}
 return {bounds,needsMask:true,maskRuns};
}));
await fs.writeFile('dist/assets/infantry-deaths.bounds.json',JSON.stringify({width:image.width,height:image.height,columns:5,rows:7,rowReferenceHeight:source.rowReferenceHeight,frames})+'\n');
console.log('Mapped 35 generated death poses; incompatible grenadier/medic row is unused.');
