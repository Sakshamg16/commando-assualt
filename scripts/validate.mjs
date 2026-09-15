import fs from 'node:fs/promises';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
const root=path.resolve('dist');
const html=await fs.readFile(path.join(root,'index.html'),'utf8');
for(const m of html.matchAll(/(?:src|href)="([^"#]+)"/g)){if(/^(https?:|data:)/.test(m[1]))continue;await fs.access(path.join(root,m[1]));}
const modules=(await fs.readdir(root)).filter(name=>name.endsWith('.js'));
for(const name of modules){
 execFileSync(process.execPath,['--check',path.join(root,name)]);
 const source=await fs.readFile(path.join(root,name),'utf8');
 for(const match of source.matchAll(/from\s+['"](\.\/[^'"]+)['"]/g))await fs.access(path.resolve(root,match[1]));
}
const images=['infantry','vehicles','structures','weapons','terrain','enemies','infantry-rig','fortifications','loot','infantry-deaths','enemy-reinforcements','siege-effects','mission1','mission2','mission3','mission4','mission5'];
for(const name of images){const f=await fs.readFile(path.join(root,'assets',name+'.png'));assert.equal(f.subarray(1,4).toString(),'PNG');assert.ok(f.length>10000);}
for(const [name,count]of [['infantry',32],['vehicles',16],['structures',8],['weapons',24],['terrain',4],['enemies',24],['infantry-rig',48],['fortifications',8],['loot',8],['infantry-deaths',35],['enemy-reinforcements',24],['siege-effects',16]]){const meta=JSON.parse(await fs.readFile(path.join(root,'assets',name+'.bounds.json')));const frames=meta.frames.flat();assert.equal(frames.length,count);for(const f of frames){const [x,y,r,b]=f.bounds;assert.ok(x>=0&&y>=0&&r<=meta.width&&b<=meta.height&&r>x&&b>y,`${name} bounds`);}}
const manifest=JSON.parse(await fs.readFile('.openai/hosting.json'));assert.equal(manifest.static.directory,'dist');assert.ok(manifest.project_id);
console.log(`Static entrypoint, ${modules.length} JavaScript modules, 17 images, 247 atlas cells and hosting manifest validated.`);
