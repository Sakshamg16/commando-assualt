// Art-space joints measured on fortifications.png. Only the gun assembly rotates;
// concrete, sandbags, roofs and antennae remain attached to the building.
const RIGS=[
 {size:[411,430],pivot:[169,80],axis:-.14,ports:[[397,50]],polygon:[[92,34],[159,24],[206,39],[398,28],[410,42],[410,66],[227,105],[90,117]]},
 {clearTop:175,size:[379,414],pivot:[151,91],axis:-.12,ports:[[362,29],[363,105]],polygon:[[72,16],[158,9],[179,21],[366,7],[378,34],[205,67],[178,88],[369,79],[378,109],[210,142],[176,163],[49,145],[47,74]]},
 {clearTop:125,size:[419,396],pivot:[176,142],axis:-1.02,ports:[[187,16],[249,34],[299,59],[335,94]],polygons:[[[112,107],[127,63],[168,0],[204,7],[216,29],[167,115],[150,124]],[[177,110],[196,60],[230,18],[265,27],[278,49],[237,121],[213,135]],[[237,124],[260,75],[282,41],[315,49],[329,71],[297,140],[277,147]],[[304,148],[315,113],[322,82],[345,84],[358,102],[341,154],[327,163]]]},
 {size:[418,432],pivot:[178,116],axis:-.09,ports:[[399,30],[402,84],[405,141]],polygon:[[147,50],[239,39],[295,18],[375,10],[411,23],[402,49],[338,64],[268,76],[391,65],[416,78],[407,99],[333,121],[282,133],[395,124],[416,136],[410,155],[321,176],[172,190],[147,158]]},
 // Allied HQ keeps its radar and uses the existing cannon head on its parapet.
 {source:0,external:true,size:[434,392],mount:[302,168],gunScale:.58},
 {size:[526,345],pivot:[291,57],axis:-.26,ports:[[395,21],[442,40]],polygon:[[190,42],[244,22],[286,17],[309,25],[383,0],[409,8],[396,30],[434,19],[452,33],[443,49],[337,87],[276,88],[204,75]]},
 {size:[553,377],pivot:[318,85],axis:-.28,ports:[[459,36],[476,58]],polygon:[[263,75],[299,62],[319,68],[451,24],[474,30],[464,48],[480,45],[493,59],[480,76],[347,126],[307,112],[267,101]]},
];
export function fortificationIndex(e){return e.type==='turret'?(e.tier||0):(e.fortSprite??(e.team>0?4:5));}
export function fortificationWidth(e){const body=RIGS[fortificationIndex(e)];return e.type==='turret'?Math.max(e.w,e.h*body.size[0]/body.size[1]):e.w;}
export function towerPose(e,angle=e.aim,port=e.gunPort||0){
 const index=fortificationIndex(e),body=RIGS[index],rig=body.external?RIGS[body.source]:body;
 const h=e.h,w=fortificationWidth(e),face=e.team||1;
 const sx=body.external?w/body.size[0]*body.gunScale:w/body.size[0],sy=body.external?sx:h/body.size[1];
 const mount=body.mount||rig.pivot;
 const pivot={x:e.x+face*(mount[0]/body.size[0]-.5)*w,y:e.y-h+mount[1]/body.size[1]*h};
 const rest=Math.atan2(Math.sin(rig.axis)*sy,Math.cos(rig.axis)*sx);
 angle??=Math.atan2(Math.sin(rest),Math.cos(rest)*face);
 const localAngle=Math.atan2(Math.sin(angle),Math.cos(angle)*face),rotation=localAngle-rest;
 const recoil=(e.recoil||0)*5,origin={x:pivot.x-Math.cos(angle)*recoil,y:pivot.y-Math.sin(angle)*recoil};
 const transform=point=>{const x=(point[0]-rig.pivot[0])*sx,y=(point[1]-rig.pivot[1])*sy;return {x:origin.x+face*(x*Math.cos(rotation)-y*Math.sin(rotation)),y:origin.y+x*Math.sin(rotation)+y*Math.cos(rotation)};};
 return {index,source:body.source??index,body,rig,w,h,sx,sy,face,pivot,origin,angle,rotation,muzzle:transform(rig.ports[port%rig.ports.length]),transform};
}

const pieces=new Map();
export function fortificationPieces(index,cropSprite){
 if(pieces.has(index))return pieces.get(index);
 const body=RIGS[index],rig=body.external?RIGS[body.source]:body;
 const image=cropSprite('fortifications',index),gunSource=cropSprite('fortifications',body.source??index);
 const make=(im)=>{const canvas=document.createElement('canvas');canvas.width=im.width;canvas.height=im.height;return canvas;};
 const path=c=>{c.beginPath();for(const polygon of rig.polygons||[rig.polygon]){polygon.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();}};
 const gun=make(gunSource),gc=gun.getContext('2d');path(gc);gc.clip();gc.drawImage(gunSource,0,0);
 const base=make(image),bc=base.getContext('2d');bc.drawImage(image,0,0);
 if(!body.external){bc.globalCompositeOperation='destination-out';path(bc);bc.fill();if(body.clearTop)bc.fillRect(0,0,base.width,body.clearTop);}
 if(index===1){
  // Reuse the painted bearing housing to bridge the exposed rotary-gun joint.
  bc.globalCompositeOperation='source-over';bc.drawImage(image,102,129,70,39,111,126,60,58);
 }
 const result={base,gun};pieces.set(index,result);return result;
}

// The service cap opens at the forward edge of the middle launch tube.
// Its lip projects past the fort collider so aimed rounds can reach it.
export function launcherOpen(e){
 return e.hp>0 && e.team<0 && e.type==='turret' && e.pattern==='siege' &&
  !e.guardedVolley && e.attack?.shot===0 && e.attack.timer<=.85;
}
export function launcherPort(e){
 const pose=towerPose(e,e.aim,1), side=Math.cos(pose.angle)<0?-1:1;
 return {x:e.x+side*Math.max(pose.w*.46+4,Math.abs(pose.muzzle.x-e.x)),y:pose.muzzle.y,radius:11};
}
