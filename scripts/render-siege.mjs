import fs from 'node:fs/promises';
import {createRequire} from 'node:module';
import {art} from '../dist/assets.js';
import {Renderer} from '../dist/render.js';
import {Game} from '../dist/simulation.js';
import {drawProjectile} from '../dist/weapon-effects.js';
const require=createRequire(import.meta.url),{createCanvas,loadImage}=require(process.argv[2]||'@napi-rs/canvas');
globalThis.document={createElement:()=>createCanvas(1,1)};
for(const name of ['infantry','vehicles','structures','weapons','terrain','enemies','infantry-rig','fortifications','loot','infantry-deaths','enemy-reinforcements','siege-effects','mission3']){art[name]=await loadImage(`dist/assets/${name}.png`);try{art[name+'Bounds']=JSON.parse(await fs.readFile(`dist/assets/${name}.bounds.json`));}catch{}}
await fs.mkdir('artifacts',{recursive:true});
const sheet=createCanvas(1440,1000),c=sheet.getContext('2d'),r=new Renderer(c);r.shake=false;c.fillStyle='#314338';c.fillRect(0,0,1440,1000);
for(let row=0;row<2;row++)for(let col=0;col<4;col++){
 const g=new Game().start(2),e=g.entities.find(e=>e.team<0&&e.type==='turret'&&e.tier===(row?3:0));
 e.x=160+col*360;e.y=245+row*260;e.hp=e.maxHp*[1,.76,.43,.15][col];e.aim=Math.PI+.1;r.entity(g,e);
 r.text(`${row?'SIEGE':'CANNON'} · ${Math.round(e.hp/e.maxHp*100)}%`,e.x,e.y+27,19,'#ecdbad','center');
}
for(let row=0;row<2;row++)for(let col=0;col<4;col++){
 const g=new Game().start(2),e=g.spawnUnit(5+col,row?-1:1);e.x=160+col*360;e.y=755+row*200;e.aim=row?Math.PI+.25:-.25;e.recoil=.7;e.flash=.075;e.lastShotKind='rocket';e.shotAge=.06;r.entity(g,e);
 const m=g.muzzle(e);drawProjectile(c,{x:m.x+Math.cos(e.aim)*65,y:m.y+Math.sin(e.aim)*65,vx:Math.cos(e.aim)*440,vy:Math.sin(e.aim)*440,kind:'rocket',projectileSprite:col,team:e.team,age:.16});
}
await fs.writeFile('artifacts/siege-art-review.png',sheet.toBuffer('image/png'));
const canvas=createCanvas(1024,768),ctx=canvas.getContext('2d'),renderer=new Renderer(ctx),g=new Game().start(2);renderer.shake=false;
g.player.x=3070;g.player.y=g.ground(3070);g.player.invulnerable=0;g.camera={x:2670,y:350};g.time=20;g.banner=null;
g.entities=g.entities.filter(e=>e.type==='base'||e.type==='turret'&&(e.team>0||e.tier===3));
const tower=g.entities.find(e=>e.type==='turret'&&e.team<0&&e.tier===3);tower.x=3480;tower.y=g.ground(3480);tower.hp*=.33;
for(let i=0;i<3;i++)g.spawnUnit(i===0?6:0,1,0,3160+i*45);
const target=g.entities.find(e=>e.type==='unit'&&e.team>0);for(let shot=0;shot<4;shot++){g.fireEntity(tower,target,g.stationaryAim(tower,target,shot),shot);const b=g.bullets.at(-1);b.x+=b.vx*(.08+shot*.15);b.y+=b.vy*(.08+shot*.15);b.age=.08+shot*.15;}
const boss=g.spawnBoss(2,1);boss.x=3530;boss.y=g.ground(boss.x,1);g.banner=null;
renderer.render(g);await fs.writeFile('artifacts/siege-battle.png',canvas.toBuffer('image/png'));
console.log('Rendered tower damage stages, animated barrels and missile effects, plus the occupied-front battle and boss map marker.');
