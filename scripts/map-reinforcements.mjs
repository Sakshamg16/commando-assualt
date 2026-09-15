// Preserve the generated PNG. Crop metadata accommodates the uneven atlas grid;
// the game attaches painted arms to measured shoulder sockets at runtime.
import fs from 'node:fs/promises';
const source=JSON.parse(await fs.readFile('docs/art-prompts/enemy-reinforcements-source-bounds.json'));
const shoulders=[[[136,94],[396,94],[654,93],[911,143]],[[141,346],[402,347],[662,351],[916,394]],[[140,602],[398,604],[654,607],[909,659]]];
const frames=Array.from({length:4},()=>Array(6));
for(const cell of source.components){
 const {row,column}=cell,[x,y,r,b]=cell.bounds_inclusive;
 const frame={bounds:[Math.max(0,x-2),Math.max(0,y-2),Math.min(1536,r+3),Math.min(1024,b+3)]};
 if(row<3&&column<4){const [sx,sy]=shoulders[row][column];frame.shoulder={x:sx,y:sy};}
 if(row<3&&column>=4){frame.proximal={x:column===4?.14:.08,y:.48};frame.distal={x:.94,y:column===4?.72:.5};}
 frames[row][column]=frame;
}
const rowReferenceHeight=frames.slice(0,3).map(row=>row[0].bounds[3]-row[0].bounds[1]);
await fs.writeFile('dist/assets/enemy-reinforcements.bounds.json',JSON.stringify({width:1536,height:1024,columns:6,rows:4,rowReferenceHeight,frames})+'\n');
console.log('Mapped 18 character rig parts and six combat props.');
