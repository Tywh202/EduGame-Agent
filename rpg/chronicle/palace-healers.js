// Manuscript cues in the last palace scene. Derive the tableau from the current
// page so that a reload or a skipped passage resolves to the same place in it.
export function careBeat(line) {
  if(line>=1817)return 'dressed';
  if(line>=1815)return 'splint';
  if(line>=1813)return 'return';
  if(line>=1802)return 'pressure';
  if(line>=1800)return 'fetch';
  return 'summon';
}
export function kingIsDressed(chapter,scene,line) {
  return chapter===8 && ((scene==='救治' && careBeat(line)==='dressed') ||
    ['清算','双结局分支','带妹妹回家','允许妹妹留下'].includes(scene));
}

// The general leaves through the east gallery while the prince stays by
// the dais. The lead physician works on the chest and two assistants brace the wing.
export function palaceHealers({actors,hero,state,add,snap,approach,reduced}) {
  const king=actors.find(a=>a.name==='灰冠'),sister=actors.find(a=>a.name==='赤翎');
  const prince=actors.find(a=>a.name==='墨麟');
  const door=[87,69],gallery=[105,57],healers=[],stations=[[55.4,61.7],[66.9,59.6],[76.3,62.2]];
  let beat=null;
  const passage=new Map();
  function place(actor,at,instant,speed) {
    if(!actor)return;
    if(passage.delete(actor))snap(actor,door);
    actor.knelt=false;
    if(instant||reduced())snap(actor,at);
    else approach(actor,...at,speed);
  }
  function comeInside(actor,at,instant,speed,delay=0){
    if(instant||reduced()){place(actor,at,true);return;}
    snap(actor,[gallery[0]+delay,gallery[1]]);actor.offstage=false;
    passage.set(actor,{to:door,speed,arrive(){place(actor,at,false,speed);if(actor===hero)state.heroOnCue=true;}});
  }
  function crew(instant) {
    if(healers.length)return;
    for(let i=0;i<stations.length;i++){
      const a=add('龙族医官',door[0]-(2-i)*1.7,door[1]+i*.8,i>0);
      if(!a)continue;
      healers.push(a);a.look=[...a.look];
      a.look[0]=['physician','physician-linen','physician-splint'][i];
      a.look[2]+=[0,-5,3][i];a.kneelAtStation=true;
      comeInside(a,stations[i],instant,142-i*5,1.8+i*3);
    }
  }
  function cue(line,first) {
    if(!king||!Number.isInteger(line))return;
    const next=careBeat(line);
    if(beat===next)return;
    const restored=first&&next!=='summon';
    beat=next;
    state.careBeat=beat;
    if(prince){
      // The prince tucks his wings in and waits at his father's forepaw.
      state.princeDragon=true;state.wings=0;state.openWings=false;
      if(next==='summon'||restored)place(prince,[51.4,58.5],true);
      prince.knelt=false;prince.face=1;
    }
    if(next==='summon'){
      snap(hero,[40.5,68]);hero.face=-1;
      if(sister)snap(sister,[47,62]);
      return;
    }
    if(next==='fetch'||next==='pressure'){
      if(next==='fetch'||restored){
        place(hero,door,restored,179);hero.hideAtDoor=true;hero.offstage=restored||reduced();state.heroOnCue=true;
      }
      if(next==='pressure'){
        place(sister,[60,58.9],restored,109);
        if(sister)sister.kneelAtStation=true;
      }
      return;
    }
    if(next==='return'||restored||!healers.length) {
      hero.hideAtDoor=false;hero.offstage=false;snap(hero,door);
      comeInside(hero,[60,61.3],restored,169);state.heroOnCue=true;hero.kneelAtStation=true;
      place(sister,[46,64.5],restored,94);
      if(sister)sister.kneelAtStation=false;
      crew(restored);
    }
    if(next==='splint'||(restored&&next==='dressed')){
      place(hero,[49,69],restored,86);hero.kneelAtStation=true;state.heroOnCue=true;
    }
  }
  function pose(dt){
    if(hero.hideAtDoor&&!hero.route.length&&!hero.offstage&&!passage.has(hero)){
      passage.set(hero,{to:gallery,speed:179,arrive(){hero.offstage=true;}});
    }
    for(const [a,leg] of passage){
      const dx=leg.to[0]-a.x,dy=leg.to[1]-a.y,dist=Math.hypot(dx*7.2,dy*4.8),step=leg.speed*dt;
      if(dist<=step){snap(a,leg.to);passage.delete(a);leg.arrive();continue;}
      a.x+=dx*step/dist;a.y+=dy*step/dist;a.walking=true;
      a.stride+=dt*18;a.face=dx<0?1:-1;
    }
    for(const a of [hero,sister,...healers]){
      if(!a||!a.kneelAtStation||a.route.length||passage.has(a))continue;
      a.knelt=true;a.face=a.x<king.x?-1:1;
    }
  }
  return {cue,pose,focus:()=>hero.offstage?king:hero};
}

// The gallery passes behind the existing column on the east edge of the
// palace painting. Redraw only that column over the entering or leaving party.
export function drawEastPillar(c,palace){
  if(!palace.complete||!palace.naturalWidth)return;
  c.save();c.beginPath();c.moveTo(699,0);c.lineTo(720,0);c.lineTo(720,312);
  c.lineTo(690,302);c.lineTo(677,290);c.lineTo(677,279);c.lineTo(684,274);
  c.lineTo(684,233);c.lineTo(694,225);c.closePath();c.clip();
  c.drawImage(palace,palace.naturalWidth*675/720,0,palace.naturalWidth*45/720,palace.naturalHeight*315/480,675,0,45,315);
  c.restore();
}

// The red strip comes from Chiling's sleeve. Show the folded hem and the
// darkening centre over the chest wound until the physician takes it away.
export function pressureCloth(c,width,height){
  c.save();c.translate(-width/2,-height);c.scale(width/860,height/460);
  c.beginPath();c.moveTo(268,275);c.quadraticCurveTo(300,265,321,279);
  c.lineTo(334,295);c.lineTo(319,317);c.lineTo(287,314);c.lineTo(265,330);
  c.lineTo(266,316);c.lineTo(253,322);c.lineTo(263,301);c.closePath();
  const cloth=c.createLinearGradient(258,278,321,313);
  cloth.addColorStop(0,'#e1a087');cloth.addColorStop(.28,'#a34e42');cloth.addColorStop(.7,'#592d34');cloth.addColorStop(1,'#87544c');
  c.fillStyle=cloth;c.fill();c.strokeStyle='#4f3333';c.lineWidth=2;c.stroke();
  c.beginPath();c.moveTo(269,282);c.quadraticCurveTo(293,273,314,285);
  c.moveTo(264,303);c.quadraticCurveTo(281,298,291,293);c.strokeStyle='#d19171';c.lineWidth=2.6;c.stroke();c.restore();
}

// Local sprite coordinates are measured on the fallen king's 860x460
// illustration. Lay the splint along the visible leading bone before the
// completed, fully dressed illustration replaces this treatment tableau.
export function bindWing(c,width,height) {
  c.save();c.translate(-width/2,-height);c.scale(width/860,height/460);
  c.lineCap='round';
  for(const [dy,colour,weight] of [[3,'#271b1d',10],[0,'#775032',7],[-2,'#b18957',2],[11,'#43302b',6],[10,'#9a7449',2]]){
    c.beginPath();c.moveTo(394,123+dy);c.quadraticCurveTo(519,136+dy,667,163+dy);
    c.lineWidth=weight;c.strokeStyle=colour;c.stroke();
  }
  for(const [x,y] of [[428,130],[538,147],[630,163]]){
    c.save();c.translate(x,y);c.rotate(.18);
    c.fillStyle='#604837';c.fillRect(-7,-10,14,26);
    for(let i=0;i<3;i++){c.fillStyle=i===1?'#ead4a8':'#cdb384';c.fillRect(-7+i*4,-12+i,4.5,25);}
    c.restore();
  }
  c.restore();
}
