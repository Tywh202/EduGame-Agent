/* Coordinates are percentages of each original painted keyframe. The wing triangles
   register the outer claw, inner membrane and wrist. Chest axes follow the sternum. */
const throne = {
  crown: [34,-2,16,17], horn: [52,-2,15,18],
  left: [[3,96],[40,57],[26,14]], right: [[97,96],[60,57],[74,14]],
  leftOutline:'M 0 94 L 1 54 8 33 24 10 32 10 34 33 42 42 40 57 31 62 21 74 13 82 4 99 Z',
  rightOutline:'M 100 94 L 99 54 92 33 76 10 68 10 66 33 58 42 60 57 69 62 79 74 87 82 96 99 Z',
  chest: [[50,38],[7,0],[0,41]],
};
const rig = {
  boss: throne, torso: throne, 'wing-left': throne, 'wing-right': throne,
  coil: {crown:[27,10,22,19],horn:[52,10,18,19],
    left:[[7,90],[39,61],[42,2]], right:[[92,91],[62,61],[56,2]],
    leftOutline:'M -3 98 L -3 -3 44 -3 45 0 33 25 40 59 30 63 21 76 13 77 11 92 Z',
    rightOutline:'M 103 98 L 103 -3 56 -3 55 0 67 25 60 59 70 63 79 76 87 77 89 92 Z',
    chest:[[50,44],[8,0],[0,42]]},
  bank: {crown:[22,19,15,17],horn:[38,20,13,15],
    left:[[9,51],[33,46],[10,17]], right:[[97,40],[50,49],[92,2]],
    leftOutline:'M -3 10 L 13 8 24 15 33 42 32 53 -3 58 Z',
    rightOutline:'M 49 46 L 51 26 51 16 58 0 70 -4 104 -4 104 55 84 58 59 56 Z',
    chest:[[41,42],[5,-3],[13,18]]},
  strike: {crown:[29,2,23,21],horn:[58,2,20,20],
    left:[[10,44],[36,42],[6,1]], right:[[98,35],[73,42],[93,1]],
    leftOutline:'M -3 -3 L 24 -3 26 21 36 40 29 42 5 48 0 44 Z',
    rightOutline:'M 103 -3 L 81 -3 78 22 71 39 76 43 97 43 100 37 Z',
    chest:[[48,47],[9,-2],[-1,24]]},
  land: {crown:[0,6,20,22],horn:[21,6,15,16],
    rightOutline:'M 34 -3 L 103 -3 103 79 94 70 86 57 83 56 81 66 79 62 69 52 65 49 59 51 57 45 53 42 48 36 43 25 Z',
    right:[[99,76],[55,49],[40,6]], chest:[[32,37],[7,-1],[9,29]]},
};

// Body landmarks are the centre of the cheek, leading shoulder, far shoulder and
// forepaw in each painted pose. Each wound stays attached through the dive.
const landmarks = {
  boss:[[49.6,28],[35,55],[64,56],[30,84]],
  coil:[[49.5,37],[36.5,57],[62.5,59],[32,84]],
  bank:[[34.8,42.5],[46.5,51],[37.5,48],[45,66]],
  strike:[[56,35],[34,51],[76,49],[23,65]],
  land:[[13.4,42],[39.5,50],[24,57],[40,81]],
};
landmarks.torso=landmarks.boss;

function cut(c, outline, edge, width, color) {
  c.save();c.lineJoin='round';c.lineCap='round';
  c.globalCompositeOperation='source-atop';
  const rim=new Path2D(edge);
  c.strokeStyle='#211923';c.lineWidth=width*2.9;c.stroke(rim);
  c.strokeStyle=color;c.lineWidth=width;c.stroke(rim);
  c.globalCompositeOperation='destination-out';c.fill(new Path2D(outline));
  c.restore();
}
function brokenHorn(c, box, opposite) {
  c.save();c.translate(box[0],box[1]);c.scale(box[2],box[3]);
  if(opposite){c.translate(1,0);c.scale(-1,1);}
  const outer='M .253 .44 L .325 .40 .352 .432 .412 .369 .465 .402';
  const inner='M .427 .548 L .498 .52 .523 .55 .602 .46 .667 .477';
  cut(c,outer+' L .59 -.10 .371 -.10 .275 .15 .243 .27 Z',outer,.045,'#bdada7');
  cut(c,inner+' L .974 .025 .972 -.1 .711 -.1 .526 .164 .455 .31 Z',inner,.04,'#b5a29d');
  c.restore();
}
function decal(c,sheet,cell,x,y,w,h,angle=0,opacity=1) {
  if(!sheet)return;
  const size=sheet.width/2,sh=sheet.height/2;
  c.save();c.globalCompositeOperation='source-atop';c.globalAlpha=opacity;
  c.translate(x,y);c.rotate(angle);
  c.drawImage(sheet,(cell%2)*size,Math.floor(cell/2)*sh,size,sh,-w/2,-h/2,w,h);
  c.restore();
}
// Narrow wet highlights and gravity-directed runs sit on top of the dark stain.
// The heavier lobe hangs over the edge of the lower scale, then tapers to a bead.
function bleeding(c,x,y,w,h,lean=0) {
  c.save();c.globalCompositeOperation='source-atop';
  c.translate(x,y);c.rotate(lean);c.scale(w,h);
  const stain=new Path2D('M -.43 -.05 Q -.28 -.1 -.16 -.025 L .03 .035 .44 -.13 Q .49 -.03 .30 .055 L .15 .115 Q .08 .30 .11 .44 L .055 .64 Q .065 .72 .085 .83 Q .10 .91 .061 .936 Q .002 .93 .021 .84 L .005 .66 -.036 .60 -.061 .29 Q -.086 .19 -.19 .17 L -.195 .49 Q -.175 .59 -.205 .64 Q -.237 .63 -.226 .53 L -.253 .19 Q -.32 .12 -.42 .10 Z');
  c.fillStyle='#341124';c.fill(stain);
  c.translate(.011,-.011);c.scale(.92,.95);c.fillStyle='#862538';c.fill(stain);
  c.beginPath();c.moveTo(-.36,.027);c.quadraticCurveTo(-.20,.005,-.10,.08);
  c.moveTo(.255,.019);c.quadraticCurveTo(.11,.065,.09,.18);
  c.strokeStyle='#c87072';c.lineWidth=.022;c.lineCap='round';c.stroke();
  c.fillStyle='#a95260';c.beginPath();c.ellipse(.057,.87,.012,.025,0,0,Math.PI*2);c.fill();c.restore();
}
function bodyWounds(c,sheet,key,n) {
  const shape=rig[key], [face,near,far,paw]=landmarks[key];
  const [o,x,y]=shape.chest;
  const at=(u,v)=>[o[0]+x[0]*u+y[0]*v,o[1]+x[1]*u+y[1]*v];
  const collar=at(-.52,.13),chest=at(-.08,.44),base=at(.22,.69);
  const facing=key==='land'||key==='bank'?-1:1;
  // The same injury accumulates over the whole fight; a new tier adds to the old mark.
  bleeding(c,collar[0],collar[1],7.9,11,.1*facing);
  decal(c,sheet,0,...collar,17,23,-.30*facing);
  decal(c,sheet,3,collar[0]+.2,collar[1]+4.5,9.8,17,-.64*facing,.95);
  bleeding(c,near[0],near[1],6.9,8.7,-.08*facing);
  bleeding(c,face[0],face[1],2.3,4.6,.15*facing);
  if(n<2)return;
  decal(c,sheet,3,near[0]+.2,near[1]+7,9,21,-.52,.92);
  bleeding(c,paw[0]+2,paw[1]-3.8,6.5,6.9,.16);
  if(n<3)return;
  bleeding(c,base[0],base[1],11,n===4?23:17,-.15*facing);
  decal(c,sheet,1,...chest,23,29,-.11*facing);
  decal(c,sheet,3,base[0],base[1]+4,12.5,21,-.38,.87);
  decal(c,sheet,0,...far,15,19,.45*facing);
  if(n===4){
    bleeding(c,far[0]+.7,far[1]+2.5,7,15,-.22);
    decal(c,sheet,0,paw[0],paw[1]-2,16,12,.54);
    decal(c,sheet,3,paw[0]+2,paw[1]+2,10,10,-.5,.88);
    bleeding(c,face[0]+2.4,face[1]-1,3.2,5.5,-.12);
  }
}
function injuredWing(c,sheet,shape,right,n) {
  const axes=right?shape.right:shape.left;if(!axes)return;
  const [tip,root,wrist]=axes;
  const clip=new Path2D(right?shape.rightOutline:shape.leftOutline);
  c.save();c.clip(clip);
  c.save();c.transform(root[0]-tip[0],root[1]-tip[1],wrist[0]-tip[0],wrist[1]-tip[1],...tip);
  if(!right || n>=3){
    // Long scalloped tears follow tension in the membrane, leaving finger spars behind.
    const rip='M .04 -.08 Q .13 .08 .15 .16 L .195 .19 Q .222 .25 .18 .30 Q .245 .295 .245 .39 L .273 .43 Q .298 .52 .285 .57 Q .356 .535 .32 .38 L .368 .40 Q .351 .29 .406 .28 Q .39 .21 .443 .19 L .434 .125 Q .49 .10 .51 -.08';
    cut(c,rip+' Z',rip,.018,'#773345');
    const hole='M .385 .37 C .415 .41 .417 .50 .429 .54 Q .49 .49 .481 .425 Q .467 .39 .50 .355 Q .437 .384 .402 .31 Z';
    cut(c,hole,hole,.015,'#8d4554');
  }
  if(right&&n===4){
    const stump='M .48 -.35 Q .49 .035 .44 .085 L .40 .16 .37 .145 Q .37 .19 .385 .225 Q .30 .207 .29 .29 L .27 .33 .241 .28 Q .227 .322 .244 .378 L .188 .358 Q .16 .42 .176 .49 L .125 .455 .117 .53 .09 .505 Q .074 .575 .095 .63 L .046 .595 Q .055 .67 -.025 .70 L -.4 .85';
    cut(c,stump+' L -.9 -.65 Z',stump,.025,'#663747');
  }
  c.restore();
  // Decals run across the spar and its membrane, before both deform together.
  const mix=(u,v)=>[tip[0]+(root[0]-tip[0])*u+(wrist[0]-tip[0])*v,tip[1]+(root[1]-tip[1])*u+(wrist[1]-tip[1])*v];
  const slash=mix(.4,.43),joint=mix(.26,.53);
  if(!right || n>=3)decal(c,sheet,3,...slash,9,20,right?.75:-.3,.90);
  if(right&&n>=3){
    decal(c,sheet,2,...joint,n===4?13:9,n===4?22:15,-.32);
    bleeding(c,joint[0]+1,joint[1]+2,4.8,10,-.17);
  }
  c.restore();
}
// Bend only the injured wing about its shoulder. The wrist yields first, then the
// distal spar hinges downward. The torso, feet and the other wing stay registered.
function foldWing(sprite,c,shape,right,n,wingOnly) {
  const axes=right?shape.right:shape.left;if(!axes)return;
  const [tip,root]=axes,sw=sprite.width,sh=sprite.height;
  const outline=new Path2D(right?shape.rightOutline:shape.leftOutline);
  const layer=document.createElement('canvas');layer.width=sw;layer.height=sh;
  const brush=layer.getContext('2d');
  if(!wingOnly){brush.scale(sw/100,sh/100);brush.clip(outline);brush.setTransform(1,0,0,1,0,0);}
  brush.drawImage(sprite,0,0);
  c.save();c.setTransform(1,0,0,1,0,0);
  if(wingOnly)c.clearRect(0,0,sw,sh);
  else {c.save();c.scale(sw/100,sh/100);c.globalCompositeOperation='destination-out';c.fill(outline);c.restore();}
  c.globalCompositeOperation='destination-over';
  const start=root[0]*sw/100,span=(tip[0]-root[0])*sw/100;
  const load=right?[0,0,.24,.60,1][n]:[0,0,.14,.25,.37][n];
  const displacement=x=>{
    const distance=Math.max(0,Math.min(1.12,(x-start)/span));
    const bend=distance*.16+Math.max(0,distance-.24)*.89;
    return [x-span*load*(distance*.14+bend*.21),sh*load*bend*.25];
  };
  const step=Math.max(2,Math.round(sw/150));
  for(let left=0;left<sw;left+=step){
    const width=Math.min(step,sw-left),[dx,dy]=displacement(left),[end]=displacement(left+width);
    if(end<=dx)continue;
    c.drawImage(layer,left,0,width,sh,dx,dy,end-dx+.45,sh-dy*.83);
  }
  c.restore();
}
export function kingSprites(art) {
  let current='',pigment=null;
  const cache=new Map();
  const sheet=new Image();
  sheet.onload=()=>{
    // Keep the surrounding scales in their original local colour. The detached
    // bone cell keeps its pale edge while the cut cells transfer mainly pigments.
    const layer=document.createElement('canvas');layer.width=sheet.width;layer.height=sheet.height;
    const brush=layer.getContext('2d');brush.drawImage(sheet,0,0);
    const frame=brush.getImageData(0,0,layer.width,layer.height),data=frame.data;
    for(let y=0;y<layer.height;y++)for(let x=0;x<layer.width;x++){
      if(y>=layer.height/2 && x<layer.width/2)continue;
      const i=(y*layer.width+x)*4;if(!data[i+3])continue;
      const r=data[i],g=data[i+1],b=data[i+2];
      const red=Math.max(0,Math.min(1,((r-g)*.78+(r-b)*.33-3)/(10+g*.32)));
      data[i+3]*=.25+.75*red;
    }
    brush.putImageData(frame,0,0);pigment=layer;
  };
  sheet.decoding='async';sheet.src=new URL('./dragon-art/battle-wounds.webp',import.meta.url);
  return (key,severity)=>{
    const source=art[key];
    if(!severity||!source?.complete||!source.naturalWidth)return source;
    const version=severity+'/'+(pigment?'paint':'base');
    if(version!==current){cache.clear();current=version;}
    if(cache.has(key))return cache.get(key);
    const sprite=document.createElement('canvas');sprite.width=source.naturalWidth;sprite.height=source.naturalHeight;
    const c=sprite.getContext('2d');if(!c)return source;
    c.drawImage(source,0,0);c.scale(sprite.width/100,sprite.height/100);
    const shape=rig[key],wingOnly=key.startsWith('wing-');
    if(!wingOnly){
      brokenHorn(c,shape.crown,false);
      if(severity===4)brokenHorn(c,shape.horn,true);
      bodyWounds(c,pigment,key,severity);
    }
    if(severity>=2&&key!=='torso'){
      for(const right of [false,true]){
        if(wingOnly&&(key==='wing-right')!==right)continue;
        injuredWing(c,pigment,shape,right,severity);
        foldWing(sprite,c,shape,right,severity,wingOnly);
      }
    }
    cache.set(key,sprite);return sprite;
  };
}
