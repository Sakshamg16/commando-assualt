// Weapon and reinforcement names follow the Flash release. See docs/research.md.
const weapon = (id,name,kind,damage,rate,ammo,speed,spread=0,pellets=1,extra={}) => ({id,name,kind,damage,rate,ammo,speed,spread,pellets,...extra});
export const WEAPONS = [
 weapon('knife','Combat knife','melee',90,.3,Infinity,0,0,1,{range:78}),
 weapon('barreti','Barreti','pistol',30,.25,Infinity,850),
 weapon('sg200','SG-200','rifle',20,.09,250,980,.025),
 weapon('poncho','Poncho-25','shotgun',35,.62,40,850,.24,6),
 weapon('nayberg','Nayberg NS30','rocket',195,.85,24,640,0,1,{splash:105}),
 weapon('alx','ALX-W30','electric',240,.48,50,1050,0,1,{pierce:2}),
 weapon('cult','Cult Commando','pistol',40,.17,Infinity,920,.015),
 weapon('stingfire','Stingfire 220','rifle',30,.085,280,1080,.02),
 weapon('maisto','P25-Maisto','rocket',245,.78,32,670,0,1,{splash:120}),
 weapon('defender','MC-5 Defender','pistol',51,.15,Infinity,1050),
 weapon('catcher','The Catcher','rifle',40,.075,360,1120,.02),
 weapon('pa4514','PA-4514','shotgun',49,.43,80,850,.27,6),
 weapon('moonshadow','DA Moonshadow','grenade',100,.46,60,640,.65,5,{splash:58,gravity:220}),
 weapon('dragon','Dragon Destructor','shell',780,.95,15,780,0,1,{splash:125,pierce:5}),
 weapon('desert','Desert Rat','pistol',72,.18,Infinity,1160),
 weapon('mk150','MK-150','rifle',54,.07,450,1200,.024),
 weapon('marrugo','C25 Marrugo','rocket',155,.55,60,530,.24,2,{splash:70,homing:true}),
 weapon('avenger','MCP-Avenger','rifle',54,.045,750,1250,.032),
 weapon('double','Double-barreled shotgun','shotgun',65,.54,80,910,.32,10),
 weapon('dominator','Dominator','rocket',190,.55,60,650,.28,3,{splash:80}),
 weapon('lester','Big Lester','rifle',35,.055,500,1180,.07,2),
 weapon('precision','TI Precision','rifle',78,.07,500,1380,0,1,{pierce:2}),
 weapon('driller','Metal Driller','drill',70,.08,Infinity,0,0,1,{range:120}),
 weapon('terminator','Kee-Jerk Terminator','hybrid',62,.055,750,1200,.025,2,{splash:22}),
];
const gunRanges={melee:68,drill:108,pistol:300,rifle:410,shotgun:310,rocket:545,electric:495,grenade:460,shell:590,hybrid:510};
const gunStructureDamage={melee:.05,drill:.14,pistol:.1,rifle:.12,shotgun:.1,rocket:.65,electric:.35,grenade:.5,shell:.65,hybrid:.24};
WEAPONS.forEach((w,i)=>{w.sprite=i;w.range=gunRanges[w.kind];w.structure=gunStructureDamage[w.kind];});
// Long-range fire belongs to earned specialist weapons and deployed artillery.
WEAPONS.find(w=>w.id==='precision').range=555;
WEAPONS.find(w=>w.id==='dragon').damage=510;
export const WEAPON_MAP=Object.fromEntries(WEAPONS.map(w=>[w.id,w]));
const unit=(id,name,cost,count,hp,speed,range,damage,rate,sprite,extra={})=>({id,name,cost,count,hp,speed,range,damage,rate,sprite,...extra});
export const UNITS=[
 unit('rifleman','Riflemen',1000,3,160,67,320,15,.7,-1,{weapon:'sg200',w:32,h:53}),
 unit('assault','Assault soldiers',5000,3,310,73,365,24,.24,-1,{weapon:'catcher',w:34,h:55}),
 unit('bazooka','Bazooka operators',7500,3,280,57,440,120,1.6,-1,{weapon:'nayberg',splash:65,w:34,h:55}),
 unit('cavalry','Soviet cavalry',10000,3,460,115,290,43,.45,0,{w:92,h:86}),
 unit('motorbike','Motorbike crews',15000,3,660,104,355,42,.2,1,{w:103,h:72}),
 unit('armored','Wheeled armor',20000,2,1100,69,410,115,.85,2,{splash:50,w:136,h:81}),
 unit('medium','Medium tanks',25000,2,1650,56,455,185,1.05,3,{splash:75,w:151,h:92}),
 unit('heavy','Heavy tanks',30000,2,2400,45,495,265,1.18,4,{splash:91,w:167,h:104}),
 unit('artillery','Assault guns',40000,2,2100,49,655,320,1.45,5,{splash:112,w:178,h:102}),
 unit('fighter','VTOL fighters',50000,2,1800,103,565,80,.18,6,{air:true,w:169,h:76}),
 unit('bomber','VTOL bombers',75000,2,3100,65,510,285,.8,7,{air:true,splash:120,w:198,h:93}),
];
// Reinforcements can hold a front under sustained turret fire. These values apply to both armies.
UNITS.forEach(u=>{u.hp=Math.round(u.hp*1.85);if(u.sprite>=2)u.damage=Math.round(u.damage*1.4);if(['armored','medium','heavy'].includes(u.id))u.range+=90;});
export const BOSSES=[
 {id:'helicopter',name:'Armored Helicopter',sprite:8,hp:3600,w:235,h:138,speed:34,range:600,damage:35,rate:.18,air:true},
 {id:'sling',name:'Sling Raider',sprite:9,hp:4800,w:233,h:138,speed:28,range:490,damage:90,rate:.5,splash:60},
 {id:'doom',name:'Doomtraxx',sprite:10,hp:6200,w:258,h:151,speed:21,range:630,damage:160,rate:.85,splash:85},
 {id:'robot',name:'Machinegun Robot',sprite:11,hp:5300,w:180,h:175,speed:28,range:550,damage:34,rate:.12,air:true},
 {id:'crab',name:'Crabocolypse',sprite:12,hp:7400,w:258,h:152,speed:26,range:560,damage:145,rate:.65,splash:75,air:true},
 {id:'hell',name:'Hell Bearer',sprite:13,hp:8700,w:275,h:162,speed:33,range:540,damage:46,rate:.1,air:true},
 {id:'samurai',name:'Warlord Samurai',sprite:14,hp:16000,w:239,h:221,speed:19,range:650,damage:80,rate:.42,air:true,radial:true},
];
BOSSES.forEach(b=>{b.hp=Math.round(b.hp*1.65);});
const mission=(id,name,setting,lanes,money,loadout,bosses,color,brief)=>({id,name,setting,lanes,money,loadout,bosses,color,brief});
export const MISSIONS=[
 mission(0,'Mission 1','Grassland Front',1,20000,['barreti','sg200','poncho','nayberg','alx'],[0],'#b4a163','Break through the forward barbettes. Deploy reinforcements and destroy the enemy headquarters.'),
 mission(1,'Mission 2','Frozen Front',2,30000,['cult','stingfire','poncho','maisto','alx'],[0,1,2],'#a5c3d0','Two fronts, two headquarters. Jump between the snow-covered ledges and keep both lanes defended.'),
 mission(2,'Mission 3','Military Complex',3,40000,['defender','catcher','pa4514','moonshadow','dragon'],[0,1,2,3],'#83a4a6','Fight through three floors of the military complex. Fighter aircraft and the Machinegun Robot are inbound.'),
 mission(3,'Mission 4','Volcanic Siege',3,75000,['desert','mk150','pa4514','marrugo','dragon'],[0,1,3,4,5],'#e18f57','Take all three volcanic strongholds. Heavy armor, bombers, Crabocolypse and Hell Bearer defend this front.'),
 mission(4,'Final Battle','The Last Stronghold',1,75000,['desert','avenger','double','dominator','dragon'],[2,3,6],'#c3a5c1','One final headquarters beneath the frozen volcanoes. Destroy the Warlord Samurai and finish the assault.'),
];
export const DIFFICULTY={recruit:{name:'Recruit',enemy:.72,income:1.35,damage:.7,hitGrace:.3,wave:1.2},regular:{name:'Regular',enemy:1,income:1,damage:1,hitGrace:.22,wave:1},veteran:{name:'Veteran',enemy:1.3,income:.9,damage:1.25,hitGrace:.16,wave:.84}};
export const LANE_HEIGHT=185;
export const GRAVITY=1650;
export const INVENTORY_SIZE=6; // Five firearms, plus the retained knife utility slot.
// Ordered mixed formations guarantee vehicles appear instead of relying on a low random roll.
export const ENEMY_FORMATIONS=[
 [[0,0],[4,0],[5,1],[2,0,0],[6,1],[3,3,0],[5,4],[6,2]],
 [[1,0],[4,4],[6,2],[3,1,0],[5,4],[7,2],[6,1],[7,4]],
 [[1,0],[4,2],[6,1],[5,2],[7,0],[4,6],[9,2],[8,4]],
 [[5,1],[4,2],[7,1],[6,5],[9,2],[8,4],[10,2],[7,6]],
 [[5,2],[4,6],[7,1],[9,2],[8,4],[7,6],[10,5],[8,7]],
];
export const VIEW={w:1024,h:768,top:91,bottom:648};
export const WORLD_WIDTH=3200;
export const formatMoney=n=>'$'+Math.floor(n).toLocaleString('en-US');
export const ENEMIES=[
 {name:'Traitor',enemyRow:0,hp:310,speed:88,range:345,damage:30,rate:.3,weapon:'cult',w:35,h:62},
 {name:'Officer',enemyRow:1,hp:360,speed:70,range:430,damage:39,rate:.42,weapon:'desert',w:34,h:65},
 {name:'Swordsman',enemyRow:2,hp:420,speed:113,range:63,damage:77,rate:.62,melee:true,w:40,h:66},
 {name:'Sword Master',enemyRow:2,hp:730,speed:122,range:73,damage:100,rate:.48,melee:true,w:44,h:73},
 {name:'Karato Master',enemyRow:3,hp:990,speed:119,range:65,damage:100,rate:.55,melee:true,w:47,h:81},
 {name:'Boxer',enemyRow:4,hp:710,speed:125,range:59,damage:76,rate:.37,melee:true,w:42,h:72},
 {name:'Patrolman',enemyRow:5,hp:240,speed:79,range:390,damage:25,rate:.27,weapon:'sg200',w:34,h:59},
 {name:'Rifleman',enemyRow:5,hp:195,speed:68,range:345,damage:20,rate:.4,weapon:'stingfire',w:34,h:58},
];
