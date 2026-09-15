// Barrel masks and trunnions measured on the existing painted vehicle atlas.
// Chassis and tracks stay in place while the actual barrel art aims and recoils.
const RIGS={
 2:{size:[283,200],pivot:[157,46],ports:[[274,36]],axis:-.085,polygon:[[144,28],[179,28],[278,30],[280,42],[181,59],[146,60]]},
 3:{size:[305,193],pivot:[172,60],ports:[[302,59]],axis:0,polygon:[[157,46],[205,45],[305,48],[305,66],[204,68],[158,76]]},
 4:{size:[301,183],pivot:[159,56],ports:[[297,27]],axis:-.207,polygon:[[147,36],[190,29],[289,15],[301,20],[301,35],[190,60],[154,69]]},
 5:{size:[308,200],pivot:[164,55],ports:[[298,18]],axis:-.27,polygon:[[151,33],[195,24],[285,0],[308,2],[308,35],[193,65],[156,70]]},
 10:{size:[330,209],pivot:[178,54],ports:[[295,18],[317,54]],axis:-.18,polygon:[[151,25],[183,16],[286,0],[305,5],[310,26],[205,46],[306,34],[326,41],[330,60],[207,82],[159,82]]},
};
export function vehiclePose(e,angle=e.aim,port=e.gunPort||0){
 const rig=RIGS[e.sprite];if(!rig)return null;
 const sx=e.w/rig.size[0],sy=e.h/rig.size[1],face=e.facing||e.team||1;
 const pivot={x:e.x+face*(rig.pivot[0]*sx-e.w/2),y:e.y-e.h+rig.pivot[1]*sy};
 const rest=Math.atan2(Math.sin(rig.axis)*sy,Math.cos(rig.axis)*sx);
 angle??=Math.atan2(Math.sin(rest),Math.cos(rest)*face);
 const rotation=Math.atan2(Math.sin(angle),Math.cos(angle)*face)-rest;
 const recoil=(e.recoil||0)*Math.min(9,e.w*.045),origin={x:pivot.x-Math.cos(angle)*recoil,y:pivot.y-Math.sin(angle)*recoil};
 const transform=([px,py])=>{const x=(px-rig.pivot[0])*sx,y=(py-rig.pivot[1])*sy;return {x:origin.x+face*(x*Math.cos(rotation)-y*Math.sin(rotation)),y:origin.y+x*Math.sin(rotation)+y*Math.cos(rotation)};};
 return {rig,sx,sy,face,pivot,origin,angle,rotation,muzzle:transform(rig.ports[port%rig.ports.length])};
}
const pieces=new Map();
export function vehiclePieces(index,cropSprite){
 if(pieces.has(index))return pieces.get(index);
 const rig=RIGS[index],image=cropSprite('vehicles',index);
 const make=()=>{const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;return canvas;};
 const path=c=>{c.beginPath();rig.polygon.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();};
 const base=make(),bc=base.getContext('2d');bc.drawImage(image,0,0);bc.globalCompositeOperation='destination-out';path(bc);bc.fill();
 const gun=make(),gc=gun.getContext('2d');path(gc);gc.clip();gc.drawImage(image,0,0);
 const result={base,gun};pieces.set(index,result);return result;
}
