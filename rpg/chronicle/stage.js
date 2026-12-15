import {epilogueFor, insideFloor, nearestFloor, placeFor, walkRoute} from './stage-places.js';
import {canonical, character, combatantNames, drawActor, ellipse, sprite} from './stage-cast.js';
import {names as dialogueNames} from './direction.js';
import {drawStage as drawRailScene, loadVistas} from './mine-stage.js';
import {mountPalace} from './palace.js';
import {populateFair,fairActivity,fairEffects,fairCue,fairSet} from './stage-festival.js';
import {palaceRescue} from './palace-rescue.js';
import {kingIsDressed,palaceHealers,drawEastPillar} from './palace-healers.js';

const W=720,H=480,TAU=Math.PI*2;
const cache=new Map();
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const distance=(a,b)=>Math.hypot((a.x-b.x)*W/100,(a.y-b.y)*H/100);
function background(key) {
  if(!cache.has(key)){const img=new Image();img.decoding='async';img.src=new URL('./stage-art/'+key+'.webp',import.meta.url);cache.set(key,img);}
  return cache.get(key);
}
function heading(n) {return String(n??'').replace(/[【】]/g,'').trim();}
function chapterScene(setup) {
  const chapter=Number(setup.chapter)||1;
  const scene=heading(setup.scene||setup.title);
  let descriptor=placeFor(chapter,scene);
  const art=descriptor.sheltered?'shelter':(/灯谜/.test(scene)?'riddles':chapter===8 && /宫殿门前/.test(scene)?'palacegate':descriptor.name);
  return {chapter, scene,place:descriptor,art};
}
function makeActor(name,x,y,extra=false) {
  name=canonical(name);
  const look=character(name); if(!look) return null;
  sprite('actor-'+look[0]);
  return {name,look,x,y,extra,face:1,seed:name.codePointAt(0)%17,stride:0,walking:false,route:[],speed:55,fallen:false,knelt:false};
}
function velocity(actor,dx,dy,dt,speed,floor) {
  const length=Math.hypot(dx,dy);
  if(!length||!dt){actor.walking=false;return;}
  const x=dx/length*speed*dt*100/W, y=dy/length*speed*dt*100/H;
  const px=actor.x,py=actor.y;
  if(insideFloor(floor,px+x,py+y)){actor.x+=x;actor.y+=y;}
  else {
    if(insideFloor(floor,actor.x+x,actor.y)) actor.x+=x;
    if(insideFloor(floor,actor.x,actor.y+y)) actor.y+=y;
  }
  actor.walking=Math.hypot(actor.x-px,actor.y-py)>.001;
  if(actor.walking){
    actor.stride+=dt*clamp(speed*.17,8,20);
    if(Math.abs(dx)>Math.abs(dy)*.2) actor.face=dx>0?-1:1;
  }
}
function follow(actor,dt,floor) {
  if(!actor.route.length){actor.walking=false;return;}
  const [x,y]=actor.route[0],dx=(x-actor.x)*W/100,dy=(y-actor.y)*H/100;
  if(Math.hypot(dx,dy)<=Math.max(1,dt*actor.speed)) {actor.x=x;actor.y=y;actor.route.shift();actor.walking=actor.route.length>0;return;}
  velocity(actor,dx,dy,dt,actor.speed,floor);
  if(!actor.walking) actor.route=[];
}
function part(c,x,y,w,h,alpha=1) {c.globalAlpha=alpha;c.fillRect(x,y,w,h);}
function particles(c,weather,t,seed,reduced) {
  const count=reduced?9:weather==='snow'?88:weather==='rain'?66:26;
  const tm=t*.001;
  for(let i=0;i<count;i++) {
    const n=(i*131+seed*11)%109;
    let x=(i*173.2+n*4)%W,y=(i*97.7+n*3)%H;
    if(weather==='gulls') {
      if(i>4) break;
      x=(x+tm*(6+i))%W;y=H*.17+(i%3)*8+Math.sin(tm*.7+i)*2;
      c.strokeStyle='#eae5ce';c.globalAlpha=.85;c.lineWidth=1.2;c.beginPath();c.moveTo(x-4,y-1);c.lineTo(x,y+Math.sin(tm*4+i));c.lineTo(x+4,y-1);c.stroke();continue;
    }
    if(weather==='rain'||weather==='snow'||weather==='shelter'||weather==='wind') {
      const snow=weather==='snow'||weather==='shelter', light=weather==='shelter';
      x=(x+tm*(snow?15:38)+Math.sin(tm*.4+i)*6)%W;y=(y+tm*(snow?16+n*.08:weather==='rain'?100:4))%H;
      c.strokeStyle=snow?'#ebf9ff':'#bfdbed';c.globalAlpha=(light?.17:snow?.5:.23)+.13*Math.sin(i+t*.001);
      c.lineWidth=snow?1+n%3*.4:1;c.beginPath();c.moveTo(x,y);c.lineTo(x+(snow?2:5),y+(weather==='rain'?9:1));c.stroke();continue;
    }
    const hot=weather==='embers'||weather==='lanterns'||weather==='ash';
    x=(x+Math.sin(i+tm*.5)*8+tm*(hot?2:5))%W;y=(y+(hot?-1:1)*tm*(3+n*.06)+H*1000)%H;
    c.fillStyle=weather==='motes'?'#9bffec':hot?'#ffbe78':weather==='leaves'?'#f5cf8f':'#ffeab9';
    part(c,x,y,weather==='leaves'?2.7:1.5,1+(i%2),.25+.23*Math.sin(tm+i));
  }
  c.globalAlpha=1;
}
function slash(c,fx,t) {
  const elapsed=clamp((t-fx.at)/fx.duration,0,1);
  const start=fx.a,end=fx.b;
  c.save();
  const p=Math.min(1,elapsed*2.3), angle=Math.atan2(end.y-start.y,end.x-start.x);
  c.translate(start.x+(end.x-start.x)*p,start.y+(end.y-start.y)*p);c.rotate(angle);
  c.globalAlpha=Math.max(0,1-elapsed);
  if(fx.kind==='sword'){
    c.shadowBlur=14;c.shadowColor='#55eacb';c.fillStyle='#8affde';c.beginPath();c.moveTo(-62,-8);c.quadraticCurveTo(3,-23,27,-7);c.quadraticCurveTo(18,-6,4,0);c.quadraticCurveTo(-24,-7,-62,-8);c.fill();
    c.fillStyle='#fffbd3';c.beginPath();c.moveTo(-52,-10);c.quadraticCurveTo(9,-20,25,-7);c.quadraticCurveTo(5,-13,-52,-10);c.fill();
    for(let i=0;i<13;i++){const k=i*2.4;ellipse(c,Math.cos(k)*(7+i)*elapsed,Math.sin(k)*(19+i)*elapsed,1.8,1,'#ffe8a2');}
  } else if(fx.kind==='heal'){
    c.strokeStyle='#b0ffe1';c.lineWidth=1.4;c.beginPath();c.ellipse(0,0,4+elapsed*26,2+elapsed*9,0,0,TAU);c.stroke();
    for(let i=0;i<8;i++){const v=i*2.4;ellipse(c,Math.cos(v)*16,-elapsed*26+i,1.6,1.6,'#e1ffae');}
  } else {
    for(let i=0;i<12;i++){const k=i*2.4;ellipse(c,Math.cos(k)*(8+i)*elapsed,Math.sin(k)*(9+i)*elapsed,2,1.3,'#e0ad75');}
  }
  c.restore();
}
function center(actor,lift=12){return {x:actor.x*W/100,y:actor.y*H/100-lift};}

export function mountStage(host,options) {
  const canvas=document.createElement('canvas'), label=document.createElement('button');
  const container=document.createElement('div'); container.className='chronicle-stage';
  canvas.className='chronicle-stage-canvas'; canvas.setAttribute('aria-hidden','true');
  label.type='button'; label.className='chronicle-stage-interact';label.hidden=true;
  container.append(canvas,label);host.append(container);
  const c=canvas.getContext('2d',{alpha:false});
  const lifecycle=new AbortController(), keys=new Set();
  const events={signal:lifecycle.signal};
  const reduce=window.matchMedia('(prefers-reduced-motion: reduce)');
  let actors=[],hero, state,language='zh',explicitTarget='',requestedNpc=null,paused=false,visible=true,ended=false;
  let frame,prev=0,clock=0,lastActivation=-10000,touchId=null,palace=null,healers=null;
  let view={w:0,h:0,scale:1,left:0,top:0},camX=50,camY=62;
  const approach=(actor,x,y,speed=67)=>{
    if(!actor) return;
    actor.route=walkRoute(state.place.floor,[actor.x,actor.y],[x,y]);
    actor.speed=speed;
  };
  const activeNpc=()=>actors.find(a=>a.name===state.target&&!a.extra);
  function add(name,x,y,extra=false){
    const location=nearestFloor(state.place.floor,x,y);
    if(!location) return null;
    const a=makeActor(name,...location,extra);if(a) actors.push(a);return a;
  }
  function cueAction(name) {
    if(state.seen.has(name)) return false;
    state.seen.add(name);return true;
  }
  function emit(kind,a,b,duration) {
    if(a&&b) state.fx.push({kind,a:center(a,kind==='heal'?4:20),b:center(b,kind==='heal'?4:20),at:clock,duration});
  }
  function snap(actor,p){if(!actor||!p)return;actor.x=p[0];actor.y=p[1];actor.route=[];actor.walking=false;}
  function setScene(setup) {
    const incoming=chapterScene(setup);
    const same=state && incoming.chapter===state.chapter && incoming.scene===state.scene;
    language=setup.lang??language;
    explicitTarget=canonical(setup.target||'');
    const cast=(Array.isArray(setup.characters)?setup.characters:[]).map(n=>canonical(typeof n==='object'?n.name||n.zh:n)).filter(n=>character(n)&&n!=='大将军');
    if(same){
      if(actors.some(a=>a.name===explicitTarget && !a.extra && a!==hero)) state.target=explicitTarget;
      return;
    }
    if(palace){palace.destroy();palace=null;canvas.hidden=false;}
    healers=null;
    const previous=state,oldHero=hero;
    const floor=incoming.place.floor;
    const sameSite=previous && previous.chapter===incoming.chapter && previous.art===incoming.art;
    state={...incoming,target:'',speaker:'',wounded:incoming.chapter===8&&/一剑之前|墨麟|赤翎|救治|清算|终局|双结局|带妹妹回家|允许妹妹留下/.test(incoming.scene),
      princeDragon:false,wings:0,fx:[],seen:new Set(),entryTime:clock,hasLine:false};
    actors=[]; requestedNpc=null; keys.clear();
    const pos=sameSite&&oldHero ? nearestFloor(floor,oldHero.x,oldHero.y) : state.place.spawn;
    hero=add('大将军',...pos);hero.face=-1;
    let names=[...new Set([explicitTarget,...cast].filter(n=>character(n)&&n!=='大将军'))];
    if(incoming.chapter===8&&incoming.scene==='救治')names=names.filter(n=>n!=='龙族医官');
    if(!names.length) names=[...state.place.names];
    if(state.wounded && !names.includes('灰冠')) names.push('灰冠');
    if(state.place.sheltered) names=names.filter(n=>n!=='冰蝎').concat(names.includes('老猎户')?[]:['老猎户']);
    if(state.chapter===8 && /墨麟|赤翎/.test(state.scene) && !names.includes('墨麟')) names.push('墨麟');
    if(state.chapter===8 && /救治|清算/.test(state.scene)) names=[...new Set([...names,'赤翎','墨麟','灰冠'])];
    const [tx,ty]=state.place.focus;
    const offsets=[[0,0],[-11,6],[13,5],[-19,12],[19,11],[3,16]];
    names.forEach((name,i)=>{
      const [u,v]=offsets[i%offsets.length];let x=tx+u,y=ty+v;
      if(state.art==='festival'&&name==='煎饼摊矮龙'){x=19;y=70;}
      if(state.art==='dragonhall') {
        if(name==='灰冠'){x=66;y=58;}
        if(name==='墨麟'){x=55;y=65;}
        if(name==='赤翎'){x=44;y=72;}
      }
      const a=add(name,x,y);if(a) a.face=name==='灰冠'&&state.wounded?1:a.x>hero.x?1:-1;
    });
    state.target=names.includes(explicitTarget)?explicitTarget:names[0];
    const [cx,cy]=state.place.focus;
    if(combatantNames.has(state.target)){
      for(const [dx,dy] of [[-10,7],[12,6]]) add(state.target,cx+dx,cy+dy,true);
    } else if(state.chapter===7 && ['festival','riddles','gate'].includes(state.art)) populateFair(state.art,add,actors);
    if(state.art==='shelter') {const h=actors.find(a=>a.name==='老猎户');if(h)h.knelt=true;}
    state.treated=kingIsDressed(state.chapter,state.scene);
    if(state.wounded){sprite('actor-dragon-hurt');sprite('actor-prince-shield');}
    if(state.treated||state.scene==='救治'){sprite('actor-dragon-treated');sprite('actor-prince-rest');}
    if(state.scene==='救治')for(const name of ['physician','physician-linen','physician-splint'])sprite('actor-'+name);
    if(state.chapter===8)state.rescue=palaceRescue(state.scene,hero,actors.find(a=>a.name==='灰冠'),actors.find(a=>a.name==='墨麟'));
    if(state.chapter===8 && /赤翎|救治/.test(state.scene)){
      state.princeDragon=true;state.wings=1;
      if(/赤翎/.test(state.scene)){const a=actors.find(a=>a.name==='赤翎');snap(a,nearestFloor(floor,85,66));approach(a,hero.x+4,hero.y,109);}
    }
    if(state.treated && state.art==='dragonhall'){
      // The top of the painted dais is above the navigable flagstones.
      snap(actors.find(a=>a.name==='灰冠'),[69,43.8]);
      const prince=actors.find(a=>a.name==='墨麟'),sister=actors.find(a=>a.name==='赤翎');
      if(prince){snap(prince,[59,52]);prince.knelt=state.scene!=='清算';prince.face=1;}
      if(sister)snap(sister,[48.5,62]);
      if(state.scene==='清算'){snap(hero,[42,66]);hero.knelt=true;if(sister)sister.knelt=true;}
    }
    if(state.chapter===8&&state.scene==='救治'){
      healers=palaceHealers({actors,hero,state,add,snap,approach,reduced:()=>reduce.matches});
    }
    camX=sameSite?camX:50;camY=sameSite?camY:60;
    background(state.art);container.dataset.scene=state.art;label.hidden=true;
    if(state.art==='palaceroad'){
      canvas.hidden=true;
      palace=mountPalace(container,{...options,...setup});palace.setPaused(paused);
    }
  }
  let mineVista;
  function cue({speaker,text='',zh='',type='',section='',line:sourceLine}={}) {
    if(!state)return; const who=canonical(speaker),line=String(zh||text);
    if(palace){palace.cue({speaker,section,text:line});return;}
    if(healers){
      healers.cue(sourceLine,!state.hasLine);
      state.treated=kingIsDressed(state.chapter,state.scene,sourceLine);
    }
    if(state.chapter===7)fairCue(line,actors,hero,approach);
    if(state.art==='riddles'&&line.includes('一只小龙窜了出来')&&cueAction('hatchling-dash'))approach(actors.find(a=>a.name==='小龙'),hero.x+5,hero.y+1,120);
    if(state.art==='riddles'&&line.includes('蹦蹦跳跳跑了')&&cueAction('hatchling-leaves'))approach(actors.find(a=>a.name==='小龙'),76,66,91);
    if(state.chapter===3 && section==='closing'){
      if(line.startsWith('矿谷穿过了')){
        mineVista??=loadVistas();state.lakeSince=clock;
        container.dataset.scene='lake';
      }else{
        const bank=chapterScene({chapter:4,scene:'田埂边'});
        Object.assign(state,{lakeSince:null,place:bank.place,art:bank.art,target:'',entryTime:clock});
        actors=[hero];snap(hero,bank.place.spawn);
        container.dataset.scene=bank.art;background(bank.art);
      }
    }
    if(state.chapter===8 && /带妹妹回家|允许妹妹留下/.test(state.scene)){
      const shot=epilogueFor(sourceLine,line);
      if(shot){
        const [,,chapter,scene,cast]=shot;
        const cut=chapterScene({chapter,scene});
        if(state.art!==cut.art) {
          Object.assign(state,{place:cut.place,art:cut.art,wounded:false,target:'',entryTime:clock});
          container.dataset.scene=cut.art;background(cut.art);
          actors=[hero];hero.knelt=false;snap(hero,cut.place.spawn);
          cast.forEach((name,i)=>add(name,cut.place.focus[0]+i*8,cut.place.focus[1]+i*3));
        }
      }
    }
    state.speaker=who;
    const a=actors.find(v=>v.name===who),king=actors.find(v=>v.name==='灰冠');
    if(a&&a!==hero&&!(state.wounded&&a===king)){a.face=hero.x<a.x?1:-1;}
    if(state.art==='village'&&(who==='六婶'||/六婶从墙角冲出来/.test(line))&&cueAction('aunt-runs')) approach(actors.find(v=>v.name==='六婶'),hero.x+6,hero.y-3,105);
    if(state.art==='village'&&(who==='老栓叔'||/老栓叔扛着猎弓走过来/.test(line))&&cueAction('hunter-arrives')) approach(actors.find(v=>v.name==='老栓叔'),hero.x+13,hero.y-7);
    if(state.art==='vault' && line.includes('整柄剑拔了出来') && cueAction('awaken')) emit('sword',hero,activeNpc(),980);
    if(state.art!=='vault' && type==='attack') emit('sword',hero,king||activeNpc(),580);
    if(state.chapter===7 && /他走到大将军桌前/.test(line) && cueAction('prince-tavern')) approach(actors.find(v=>v.name==='墨麟'),hero.x+4,hero.y-1);
    if(/跌坐|倒在|伤兵|蹒跚/.test(line)&&a&&a!==hero&&a.name!=='灰冠') a.knelt=true;
    if(state.chapter===7 && state.art==='gate'){
      const guard=actors.find(n=>n.name==='守卫龙');
      if(guard && line.includes('一步抢进去') && cueAction('rush-guard')) {
        approach(hero,guard.x-5,guard.y+3,220);state.heroOnCue=true;
      }
      if(guard && line.includes('长戟被一剑斩断') && cueAction('fall-guard')) {
        guard.fallen=true;emit('sword',hero,guard,630);
      }
      if(guard && line.includes('血从肩甲缝隙里淌出来')) guard.fallen=true;
    }
    state.rescue?.cue(sourceLine);
    if(/单膝撑地|手掌死死压住|膝盖|往后一瘫|坐在殿中央/.test(line)) hero.knelt=true;
    if(state.art!=='vault' && (type==='victory'||type==='success')&&cueAction('victory')) emit('sword',hero,activeNpc(),850);
    if(line) state.hasLine=true;
  }
  function interact(actor) {
    if(paused||!actor||clock-lastActivation<260) return;
    lastActivation=clock;requestedNpc=null;hero.route=[];hero.walking=false;hero.face=actor.x>=hero.x?-1:1;
    if(options.onInteract) options.onInteract(actor.name);
  }
  function moveTarget(index=1) {
    if(palace){palace.setPhase(index);return;}
    const target=activeNpc();if(!target) return;
    requestedNpc=null;hero.route=[];state.speaker='';
    const floor=state.place.floor;
    const trail=[[27,79],[69,57],[39,68],[72,74],[53,80]];
    const offset=Math.abs(Math.floor(Number(index)||0))%trail.length;
    const points=trail.map((_,i)=>nearestFloor(floor,...trail[(i+offset)%trail.length])).filter(Boolean);
    const dest=points.find(([x,y])=>distance({x,y},hero)>105 && distance({x,y},target)>58)
      || points.sort((a,b)=>distance({x:b[0],y:b[1]},hero)-distance({x:a[0],y:a[1]},hero))[0];
    if(!dest) return;
    snap(target,dest);target.fallen=false;target.knelt=false;target.face=target.x>hero.x?1:-1;
    actors.filter(a=>(a.extra && a.name===target.name) || (target.name==='龙警察甲' && a.name==='龙警察乙')).forEach((a,i)=>{
      snap(a,nearestFloor(floor,dest[0]+(i%2?-8:9),dest[1]+4+i));
    });
  }
  function choose(actor){
    if(paused||!actor)return;
    if(distance(actor,hero)<44){interact(actor);return;}
    requestedNpc=actor;approach(hero,actor.x+(hero.x<actor.x?-2.5:2.5),actor.y+2,105);
  }
  label.addEventListener('click',()=>choose(activeNpc()),events);
  function keyboard(e,down) {
    if(!state||palace||paused||!container.isConnected||container.offsetWidth===0)return;
    const key=e.key.toLowerCase();
    if(e.ctrlKey||e.altKey||e.metaKey||e.target?.closest?.('input,textarea,select,[contenteditable=true]'))return;
    const movement=['a','d','w','s','arrowleft','arrowright','arrowup','arrowdown'];
    if(movement.includes(key)){
      if(down){keys.add(key);requestedNpc=null;hero.route=[];}else keys.delete(key);
      e.preventDefault();
    }else if(key==='f'&&down&&!e.repeat){
      const actor=activeNpc();if(actor&&distance(actor,hero)<44){e.preventDefault();interact(actor);}
    }
  }
  window.addEventListener('keydown',e=>keyboard(e,true),events);window.addEventListener('keyup',e=>keyboard(e,false),events);
  window.addEventListener('blur',()=>keys.clear(),events);
  canvas.addEventListener('pointerdown',e=>{if(paused||touchId!==null)return;touchId=e.pointerId;canvas.setPointerCapture?.(e.pointerId);},events);
  canvas.addEventListener('pointercancel',()=>{touchId=null;},events);
  canvas.addEventListener('pointerup',e=>{
    if(paused||e.pointerId!==touchId||!view.scale)return;touchId=null;
    const b=canvas.getBoundingClientRect();
    const x=((e.clientX-b.left)/view.scale+view.left)/W*100,y=((e.clientY-b.top)/view.scale+view.top)/H*100;
    const target=activeNpc();
    if(target && Math.hypot((target.x-x)*7.2,(target.y-y)*4.8-target.look[2]*.38)<27){choose(target);return;}
    requestedNpc=null;approach(hero,x,y,104);
  },events);
  function render(now) {
    if(ended)return; frame=requestAnimationFrame(render);
    if(palace){prev=now;return;}
    if(!visible||document.hidden||!view.w||!view.h){prev=now;return;}
    const dt=Math.min(.05,Math.max(0,(now-(prev||now))/1000));prev=now;clock+=dt*1000;
    const floor=state.place.floor;
    const dx=Number(keys.has('d')||keys.has('arrowright'))-Number(keys.has('a')||keys.has('arrowleft'));
    const dy=Number(keys.has('s')||keys.has('arrowdown'))-Number(keys.has('w')||keys.has('arrowup'));
    if(!paused && (dx||dy)){hero.knelt=false;velocity(hero,dx,dy,dt,105,floor);}
    else if(!paused || state.heroOnCue){follow(hero,dt,floor);if(!hero.route.length) state.heroOnCue=false;}
    else hero.walking=false;
    if(state.chapter===7)fairActivity(actors,dt,clock,approach,reduce.matches,hero);
    for(const a of actors) if(a!==hero) follow(a,dt,floor);
    healers?.pose(dt);
    state.rescue?.update(dt);
    if(!paused && requestedNpc && distance(requestedNpc,hero)<39) interact(requestedNpc);
    if(ended||!container.isConnected)return;
    const {w,h}=view, pixelRatio=canvas.width/w;
    if(state.lakeSince!=null){
      const t=4.2+(clock-state.lakeSince)/1000;
      c.setTransform(pixelRatio,0,0,pixelRatio,0,0);c.globalAlpha=1;c.imageSmoothingEnabled=true;
      drawRailScene(c,w,h,mineVista,'launch',t,t,reduce.matches);
      label.hidden=true;return;
    }
    const scale=Math.max(w/W,h/H);
    // The framing follows on tall phones while preserving the environment on wide monitors.
    const focus=state.rescue?.focus()??healers?.focus()??hero;
    camX+=(focus.x-camX)*Math.min(1,dt*3.6);camY+=(focus.y-16-camY)*Math.min(1,dt*3.6);
    const left=clamp(camX*W/100-w/scale*.5,0,Math.max(0,W-w/scale));
    const top=clamp(camY*H/100-h/scale*.53,0,Math.max(0,H-h/scale));
    Object.assign(view,{scale,left,top});
    c.setTransform(pixelRatio*scale,0,0,pixelRatio*scale,-left*pixelRatio*scale,-top*pixelRatio*scale);
    c.globalAlpha=1;c.imageSmoothingEnabled=true;
    const image=background(state.art);
    if(image.complete && image.naturalWidth) c.drawImage(image,0,0,W,H);
    else {c.fillStyle='#20343b';c.fillRect(0,0,W,H);}
    const time=reduce.matches?clock*.3:clock;
    if(state.wounded && !state.treated) {
      const k=actors.find(a=>a.name==='灰冠');
      if(k){ellipse(c,k.x*7.2-10,k.y*4.8+1,41,5,'#361e28aa');ellipse(c,k.x*7.2-44,k.y*4.8+5,11,2,'#3b2631aa');}
    }
    if(state.art==='dragonhall'&&state.wounded){
      const haze=c.createLinearGradient(0,H*.3,W,H*.8);haze.addColorStop(0,'#9b7c7914');haze.addColorStop(1,'#dfb08b04');c.fillStyle=haze;c.fillRect(0,0,W,H);
    }
    if(!paused && hero.route.length && !requestedNpc) {
      const p=hero.route[hero.route.length-1];
      c.strokeStyle='#fbe2a4c0';c.lineWidth=1.2;c.beginPath();c.ellipse(p[0]*7.2,p[1]*4.8,5,2.5,0,0,TAU);c.stroke();
    }
    c.imageSmoothingEnabled=false;
    if(state.chapter===7)fairSet(c,state.art,sprite,time,reduce.matches);
    for(const a of [...actors].sort((a,b)=>a.y-b.y||Number(a===hero)-Number(b===hero))){
      if(!state.rescue?.draw(c,a))drawActor(c,a,state,time,a===hero);
      if(a.fair)fairEffects(c,a,reduce.matches,sprite);
    }
    if(healers && ['fetch','pressure','return'].includes(state.careBeat))drawEastPillar(c,image);
    particles(c,state.place.weather,time,state.chapter*53,reduce.matches);
    state.fx=state.fx.filter(f=>clock-f.at<f.duration);for(const f of state.fx)slash(c,f,clock);
    const fade=reduce.matches?0:Math.max(0,1-(clock-state.entryTime)/340);
    if(fade){c.fillStyle='rgba(16,22,27,'+(fade*.85)+')';c.fillRect(0,0,W,H);}
    const target=activeNpc();
    // The browser button follows the speaker and remains available to a screen reader.
    if(target&&!paused){
      const near=distance(target,hero)<44;
      const en=language==='en',name=en?(dialogueNames[target.name]||target.look[1]):target.name;
      const verb=combatantNames.has(target.name)?(en?'Challenge ':'迎战'):target.name==='剑灵'?(en?'Examine ':'查看'):(en?'Talk to ':'与');
      const caption=near?'F  '+verb+name+(!en&&verb==='与'?'交谈':''):(en?'Go to ':'前往  ')+name;
      if(label.textContent!==caption)label.textContent=caption;
      label.hidden=false;
      label.style.left=clamp((target.x*7.2-left)*scale,Math.min(72,w*.4),Math.max(w-72,w*.6))+'px';
      label.style.top=clamp((target.y*4.8-top-target.look[2]*.95-10)*scale,32,h-32)+'px';
    }else label.hidden=true;
  }
  function resize() {
    const b=container.getBoundingClientRect(),dpr=Math.min(1.6,window.devicePixelRatio||1);
    view.w=b.width;view.h=b.height;canvas.width=Math.max(1,Math.round(b.width*dpr));canvas.height=Math.max(1,Math.round(b.height*dpr));
  }
  const resizeObserver=new ResizeObserver(resize);resizeObserver.observe(container);
  const visibility=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;});visibility.observe(container);
  setScene(options);resize();frame=requestAnimationFrame(render);
  return {setScene,cue,moveTarget,afterContact:callback=>state?.rescue?.afterContact(callback)??false,
    setPaused(value){paused=Boolean(value);palace?.setPaused(paused);keys.clear();touchId=null;requestedNpc=null;if(paused){if(!state.heroOnCue)hero.route=[];label.hidden=true;}},
    destroy(){ended=true;palace?.destroy();cancelAnimationFrame(frame);lifecycle.abort();resizeObserver.disconnect();visibility.disconnect();container.remove();}};
}
