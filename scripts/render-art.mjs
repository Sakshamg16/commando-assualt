import fs from 'node:fs/promises';
import {createRequire} from 'node:module';
import {art,drawMenu} from '../dist/assets.js';
import {Renderer} from '../dist/render.js';
import {Game} from '../dist/simulation.js';
const require=createRequire(import.meta.url);const {createCanvas,loadImage}=require(process.argv[2]||'@napi-rs/canvas');
globalThis.document={createElement:()=>createCanvas(1,1)};
await fs.mkdir('artifacts',{recursive:true});
for(const name of ['infantry','vehicles','structures','weapons','mission1','mission2','mission3','mission4','mission5','terrain','enemies']){art[name]=await loadImage(`dist/assets/${name}.png`);if(['infantry','vehicles','structures','weapons','terrain','enemies'].includes(name))art[name+'Bounds']=JSON.parse(await fs.readFile(`dist/assets/${name}.bounds.json`));}
const canvas=createCanvas(1024,768),ctx=canvas.getContext('2d');drawMenu(ctx,0);await fs.writeFile('artifacts/menu-art.png',canvas.toBuffer('image/png'));
for(let i=0;i<5;i++){const g=new Game().start(i);g.banner=null;g.player.x=1350;g.player.y=g.ground(1350);g.camera={x:920,y:g.player.y-450};g.time=12;g.spawnUnit(7,1,0,1270);g.spawnUnit(0,1,0,1180);g.spawnUnit(2,1,0,1450);g.spawnUnit(4,-1,0,1710);g.spawnUnit(6,-1,0,1910);if(i>=2)g.spawnBoss(i===4?6:i===3?4:3,Math.min(1,g.mission.lanes-1));g.banner=null;const r=new Renderer(ctx);r.pointer={x:800,y:430};r.render(g);await fs.writeFile(`artifacts/mission-${i+1}.png`,canvas.toBuffer('image/png'));}
console.log('Rendered menu artwork and five battlefields using the game renderer.');
const gallery=new Game().start(2);gallery.banner=null;gallery.camera={x:650,y:260};gallery.time=4;
gallery.entities=[];gallery.player.x=740;gallery.player.y=800;
for(let i=0;i<8;i++){const e=gallery.spawnEnemyVariant(i,0,860+i*98);e.vx=-60;e.frame=i;}
const gr=new Renderer(ctx);gr.render(gallery);await fs.writeFile('artifacts/enemy-formation.png',canvas.toBuffer('image/png'));
for(const i of [4,6]){const g=new Game().start(i===4?3:4);g.banner=null;g.camera={x:2176,y:310};g.player.x=2390;g.player.y=g.ground(g.player.x);g.player.invulnerable=0;const b=g.spawnBoss(i);b.x=2880;b.y=g.ground(b.x)-105;g.banner=null;g.collectWeapon('dragon');g.player.aim=-.1;g.firePlayer();for(let j=0;j<30;j++)g.updateBullets(1/60);new Renderer(ctx).render(g);await fs.writeFile(`artifacts/boss-${i}.png`,canvas.toBuffer('image/png'));}
for(const mission of [0,2]){
 const g=new Game().start(mission);g.player.x=1300;g.player.y=g.ground(1300);g.camera={x:900,y:g.player.y-450};g.banner=null;g.player.invulnerable=0;
 for(let frame=0;frame<(mission===0?24:30);frame++){g.updatePlayer(1/60,{jump:frame===0});g.updateCamera(1/60);}
 new Renderer(ctx).render(g);await fs.writeFile(`artifacts/jump-${mission+1}.png`,canvas.toBuffer('image/png'));
}
ctx.fillStyle='#15221c';ctx.fillRect(0,0,1024,768);const effects=new Renderer(ctx);
effects.text('PROJECTILE EFFECTS — ACTUAL GAME RENDERER',40,48,26,'#efdda6');
const kinds=['pistol','rifle','shotgun','heavy-bullet','rocket','grenade','electric','shell','cannon','plasma','orb','flame'];
for(let i=0;i<kinds.length;i++){
 const x=60+(i%3)*325,y=145+Math.floor(i/3)*160;effects.text(kinds[i].toUpperCase(),x,y-35,17,'#bed0b0');
 for(const [team,dy]of [[1,0],[-1,47]]){effects.bullet({x:x+215,y:y+dy,vx:600,vy:0,age:.18,team,kind:kinds[i],trail:Array.from({length:9},(_,j)=>({x:x+135+j*10,y:y+dy}))});}
}
await fs.writeFile('artifacts/projectile-effects.png',canvas.toBuffer('image/png'));
