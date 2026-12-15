import {ENTRY,EXIT,CHECKS,TRAPS,POSTS,ROUNDS,COLS,ROWS,PLAN,fits,route,sees} from './palace-layout.js';
import {bakeGround,CELL,drawPlan,drawWorld} from './palace-art.js';
import {patrolSquads} from './stage-patrol.js';

const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const copy=p=>p.slice();
const valid=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&fits(...p);
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const elm=(name,cls,txt)=>{const e=document.createElement(name);e.className=cls;if(txt)e.textContent=txt;return e;};
const axes={w:[0,-1],s:[0,1],a:[-1,0],d:[1,0],arrowup:[0,-1],arrowdown:[0,1],arrowleft:[-1,0],arrowright:[1,0]};

// The field copy in the pack can be read as soon as the courier's chest opens.
// The interactive version on the actual road adds the live position marker.
export function openArchiveMap(dialog,lang) {
  const en=lang==='en';
  const head=elm('header',''),canvas=elm('canvas','');
  const close=elm('button','',en?'Close':'收起');
  close.type='button';close.onclick=()=>dialog.close();
  head.append(elm('h2','',en?'Frontier passage map':'苍龙境边关通道图'),close);
  dialog.classList.add('palace-plan');
  canvas.setAttribute('role','img');canvas.setAttribute('aria-label',en?'City detail from the frontier passage map':'边关通道图的宫道局部');
  dialog.replaceChildren(head,canvas,elm('p','',en?'Palace road detail. Follow the old locust trees north of Lantern City. The red seal marks the palace doors.':'宫道局部。灯城往北，两行老槐树夹着石板路。朱印标的是宫门。'));
  drawPlan(canvas,null,0,en);
  dialog.addEventListener('close',()=>dialog.classList.remove('palace-plan'),{once:true});
  if(!dialog.open)dialog.showModal();
  close.focus();
}

export function mountPalace(container,options){
  const en=options.lang==='en',tr=(z,e)=>en?e:z;
  const old=options.patrolSave?.version===1?options.patrolSave:{};
  let hero=valid(old.pos)?copy(old.pos):copy(ENTRY),companion=valid(old.companion)?copy(old.companion):[hero[0]-.25,hero[1]+.3];
  let phase=Number.isInteger(old.phase)?clamp(old.phase,0,3):0,caught=!!old.caught,ceased=false,paused=true;
  let alert=0,alarmTime=0,slow=0,spent={...old.spent},guards=[],frameId=0,previous=0,time=0,elapsed=0,savedAt=0,savedTile='',face=-1,moving=false,hit=false,settled=false,heading=0;
  let way=[],footpath=[],mapDirty=true,keys=new Set(),view=null,opening=false;
  let recentAction='',noticeUntil=0;
  const scene=elm('section','palace-stealth'),field=elm('canvas','palace-field');
  scene.setAttribute('aria-label',tr('苍龙境宫道','Palace lanes'));
  field.setAttribute('aria-label',tr('宫墙外的石板小路，用方向键移动，M 显示旧图','Stone lanes. Arrow keys to move. M opens the archive map.'));
  const rail=elm('div','palace-tools'),readMap=elm('button','palace-map-toggle',tr('复写馆旧图  M','Archive map  M'));
  readMap.type='button';readMap.setAttribute('aria-haspopup','dialog');
  const meter=elm('span','palace-alarm');meter.setAttribute('role','status');
  const hold=elm('button','palace-crouch',tr('慢行','Sneak'));hold.type='button';hold.setAttribute('aria-pressed','false');
  const dial=elm('dialog','palace-plan'),hd=elm('header',''),title=elm('h2','',tr('复写馆旧图','The copyists’ map')),close=elm('button','',tr('收起  M','Close  M'));
  const chart=elm('canvas',''),legend=elm('p','',tr('青点是你，朱印是宫门。虚线是关卡，三角是机关。看图时也可用方向键，或轻点身边的巷道。','Teal dot: you. Red seal: palace entrance. Dashes: checkpoints. Triangles: traps. Use the arrow keys or tap a nearby lane while reading.'));
  chart.setAttribute('role','img');chart.setAttribute('aria-label',tr('宫道旧图，标示当前位置与宫门','Palace plan showing your current position and the inner doors'));
  const paper=elm('div','palace-chart-area'),zoomMap=elm('button','palace-map-zoom',tr('放大','Zoom'));
  zoomMap.type='button';zoomMap.setAttribute('aria-pressed','false');paper.append(chart);
  hd.append(title,zoomMap,close);dial.append(hd,paper,legend);
  const mobile=elm('div','palace-pad');
  for(const [code,glyph] of [['w','↑'],['a','←'],['s','↓'],['d','→']]){
    const b=elm('button','',glyph);b.type='button';b.dataset.dir=code;
    b.setAttribute('aria-label',tr(({w:'向上',a:'向左',s:'向下',d:'向右'})[code],({w:'Up',a:'Left',s:'Down',d:'Right'})[code]));
    mobile.append(b);
  }
  rail.append(readMap,hold,meter);scene.append(field,rail,mobile,dial);container.append(scene);
  const controller=new AbortController(),events={signal:controller.signal};
  const ctx=field.getContext('2d',{alpha:false});let ground=bakeGround();
  Promise.all([0,1,2,3].map(i=>{
    const texture=new Image();texture.src=new URL('./stage-art/floor-palace-'+i+'.webp',import.meta.url);
    return texture.decode().then(()=>texture);
  })).then(textures=>{if(!ceased)ground=bakeGround(textures);}).catch(()=>{});
  const cover=new Image();cover.src=new URL('./stage-art/palaceroad.webp',import.meta.url);
  function record(force=false){
    const tile=hero.map(n=>Math.floor(n*3)).join(',');
    if(!force&&(tile===savedTile||time-savedAt<380))return;
    savedTile=tile;savedAt=time;
    options.onPatrolSave?.({version:1,pos:copy(hero),companion:copy(companion),phase,caught,spent:{...spent}});
  }
  function announce(text,duration=1600){recentAction=text;noticeUntil=time+duration;}
  function squad(){
    guards=(patrolSquads[phase]?.actors??[]).map((a,i)=>({...a,p:copy(POSTS[phase][i]),angle:Math.PI,face:1,path:[],index:i,step:0,
      wait:i*1.4+.55,range:i===0?3.6:2.85,moving:false,knelt:phase===0}));
  }
  function setPhase(index){
    if(phase===index)return;
    phase=clamp(index,0,3);caught=false;hit=false;settled=false;alert=0;way=[];alarmTime=0;keys.clear();mapDirty=true;squad();record(true);
  }
  squad();record(true);
  function read(){if(ceased||paused||dial.open)return;way=[];keys.clear();mapDirty=true;record(true);drawPlan(chart,hero,phase,en);dial.showModal();close.focus();}
  function fold(){if(dial.open)dial.close();keys.clear();}
  readMap.addEventListener('click',read,events);close.addEventListener('click',fold,events);
  function centerChart(){
    if(paper.classList.contains('magnified'))paper.scrollLeft=chart.clientWidth*hero[0]/COLS-paper.clientWidth*.5;
  }
  zoomMap.addEventListener('click',()=>{
    const zoomed=paper.classList.toggle('magnified');zoomMap.setAttribute('aria-pressed',String(zoomed));
    zoomMap.textContent=zoomed?tr('全图','Full map'):tr('放大','Zoom');centerChart();
  },events);
  let sneak=false;
  const toggleSneak=()=>{sneak=!sneak;hold.setAttribute('aria-pressed',String(sneak));};
  hold.addEventListener('click',toggleSneak,events);
  const input=(e,down)=>{
    const k=e.key.toLowerCase();
    if(dial.open&&down&&['m','escape'].includes(k)){e.preventDefault();e.stopImmediatePropagation();fold();return;}
    if(paused||(!dial.open&&document.querySelector('dialog[open]'))||e.ctrlKey||e.metaKey||e.altKey)return;
    if(k==='m'&&down&&!e.repeat){e.preventDefault();e.stopImmediatePropagation();read();return;}
    if(k in axes||k==='shift'){
      e.preventDefault();if(down){keys.add(k);way=[];}else keys.delete(k);
    }
  };
  window.addEventListener('keydown',e=>input(e,true),{...events,capture:true});
  window.addEventListener('keyup',e=>input(e,false),events);
  window.addEventListener('blur',()=>keys.clear(),events);
  for(const b of mobile.children){
    b.addEventListener('pointerdown',e=>{if(paused)return;e.preventDefault();b.setPointerCapture(e.pointerId);keys.add(b.dataset.dir);way=[];},events);
    for(const event of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(event,()=>keys.delete(b.dataset.dir),events);
  }
  function movePoint(p,dx,dy,speed,dt,gate=true){
    const d=Math.hypot(dx,dy);if(d<.001)return false;
    const k=Math.min(1,speed*dt/d),x=p[0]+dx*k,y=p[1]+dy*k;
    const maxX=gate&&phase<3?CHECKS[phase][0]+.65:COLS-1;
    let changed=false;
    if(x<maxX&&fits(x,p[1])){changed||=Math.abs(x-p[0])>.0001;p[0]=x;}
    if(fits(p[0],y)){changed||=Math.abs(y-p[1])>.0001;p[1]=y;}
    return changed;
  }
  function walkPath(p,path,speed,dt,gate=true){
    const to=path[0];if(!to)return false;
    if(distance(p,to)<.038){path.shift();return path.length?walkPath(p,path,speed,dt,gate):false;}
    return movePoint(p,to[0]-p[0],to[1]-p[1],speed,dt,gate);
  }
  field.addEventListener('pointerup',e=>{
    if(paused||dial.open||caught||!view)return;
    const b=field.getBoundingClientRect(),x=((e.clientX-b.left)/view.zoom+view.ox)/CELL,y=((e.clientY-b.top)/view.zoom+view.oy)/CELL;
    if(!fits(x,y))return;
    const path=route(hero,[x,y],phase<3?CHECKS[phase][0]:COLS-2);
    // A tap moves to a point in view. The archive map is for orientation only.
    if(path.length)way=path;
  },events);
  chart.addEventListener('pointerup',e=>{
    if(paused||caught||!dial.open)return;
    const b=chart.getBoundingClientRect(),p=[(e.clientX-b.left)/b.width*COLS,(e.clientY-b.top)/b.height*ROWS];
    if(distance(hero,p)>5||!valid(p))return;
    way=route(hero,p,phase<3?CHECKS[phase][0]:COLS-2);
  },events);
  function pursue(guard,dt,i){
    if(guard.knelt)guard.knelt=false;
    if(guard.wait>0)guard.wait-=dt;
    if(guard.wait<=0||!guard.path.length){
      guard.wait=.40;
      const sides=[[.55,-.1],[-.5,-.40]],o=sides[i];
      const jail=[hero[0]+o[0],hero[1]+o[1]];
      guard.path=route(guard.p,valid(jail)?jail:hero);if(!guard.path.length)guard.path=route(guard.p,hero);
    }
    const dx=(guard.path[0]?.[0]??hero[0])-guard.p[0];if(Math.abs(dx)>.03)guard.face=dx>0?-1:1;
    guard.moving=walkPath(guard.p,guard.path,4.7,dt,false);
  }
  function roam(guard,dt,i){
    if(guard.wait>0){
      guard.wait-=dt;
      guard.angle=(guard.face<0?0:Math.PI)+Math.sin(time*.0013+i)*.8;guard.moving=false;
    }else{
      if(!guard.path.length){const routes=ROUNDS[phase][i];guard.step=(guard.step+1)%routes.length;guard.path=route(guard.p,routes[guard.step]);guard.knelt=false;}
      const dest=guard.path[0],x=guard.p[0],y=guard.p[1];
      guard.moving=walkPath(guard.p,guard.path,phase===0?.60:1.04+i*.10,dt,false);
      const dx=guard.p[0]-x,dy=guard.p[1]-y;if(Math.abs(dx)+Math.abs(dy)>.0001){guard.angle=Math.atan2(dy,dx);if(Math.abs(dx)>.001)guard.face=dx>0?-1:1;}
      if(!dest||!guard.path.length){guard.wait=1.2+i*.53;guard.knelt=phase===0;}
    }
  }
  function trigger(ambush){
    if(caught||hit)return;
    fold();
    hit=true;settled=ambush;elapsed=0;way=[];keys.clear();record(true);
    announce(ambush?tr('岗哨拦住了去路','The watch steps into your path'):tr('巡卫听见了动静','The watch is closing in'),2100);
    guards.forEach(g=>{g.wait=0;g.path=[];g.knelt=false;});
  }
  function caughtUp(){
    if(caught)return;
    caught=true;hit=false;record(true);
    options.onInteract?.(patrolSquads[phase]?.actors[0].name??'宫门',{patrol:phase,undetected:settled});
  }
  function update(dt){
    if(paused||caught)return;
    if(hit){
      elapsed+=dt;guards.forEach((g,i)=>pursue(g,dt,i));
      if(elapsed>.35&&guards.some(g=>distance(g.p,hero)<1.18))caughtUp();
      return;
    }
    const prev=copy(hero),wasMoving=moving,sneaking=sneak||keys.has('shift');let dx=0,dy=0;
    for(const k of keys)if(axes[k]){dx+=axes[k][0];dy+=axes[k][1];}
    const speed=(sneaking?1.88:3.55)*(slow>0?.48:1);
    if(dx||dy){const len=Math.hypot(dx,dy);moving=movePoint(hero,dx/len,dy/len,speed,dt);}
    else moving=walkPath(hero,way,speed,dt);
    if(Math.abs(hero[0]-prev[0])>.001)face=hero[0]>prev[0]?-1:1;
    if(moving){
      if(!footpath.length||distance(hero,footpath.at(-1))>.25)footpath.push(copy(hero));
      while(footpath.length>3||distance(companion,hero)>1.5&&footpath.length){
        if(distance(companion,footpath[0])<.21){footpath.shift();continue;}
        if(!walkPath(companion,footpath,3.85,dt,false))footpath.shift();break;
      }
      mapDirty=true;record();
    }
    if(wasMoving&&!moving)record(true);
    slow=Math.max(0,slow-dt);alarmTime=Math.max(0,alarmTime-dt);
    for(const [kind,x,y] of TRAPS){
      const id=x+','+y;if(spent[id]||distance(hero,[x+.5,y+.5])>.45||sneaking)continue;
      spent[id]=true;alarmTime=kind==='chimes'?2.8:.85;slow=kind==='shards'?2.4:.60;
      announce(kind==='chimes'?tr('竹铃响了，附近的巡卫转过身','Bamboo chimes ring. The watch turns.'):tr('踩碎了陶片，脚步慢了下来','A pot breaks underfoot. Your pace slows.'),2200);
      guards.forEach(g=>{if(distance(g.p,hero)<5.2){g.angle=Math.atan2(hero[1]-g.p[1],hero[0]-g.p[0]);g.wait=2.2;}});record(true);
    }
    if(phase<3){
      guards.forEach((g,i)=>{if(alarmTime&&distance(g.p,hero)<5.2){g.angle=Math.atan2(hero[1]-g.p[1],hero[0]-g.p[0]);g.face=hero[0]>g.p[0]?-1:1;g.moving=false;}else roam(g,dt,i);});
      const seen=guards.some(g=>sees(g,hero));
      alert=clamp(alert+(seen?(sneaking?.55:1.1)*dt:-dt*1.1),0,1);
      if(alert>=1)trigger(false);
      else if(hero[0]>CHECKS[phase][0]+.02)trigger(true);
    }else if(distance(hero,EXIT)<.9)caughtUp();
  }
  function paint(now){
    if(ceased)return;frameId=requestAnimationFrame(paint);
    const dt=Math.min(.065,(now-(previous||now))/1000);previous=now;if(document.hidden)return;
    time+=dt*1000;const rect=field.getBoundingClientRect(),w=Math.round(rect.width),h=Math.round(rect.height);if(!w||!h)return;
    const dpr=Math.min(1.65,devicePixelRatio||1);
    if(field.width!==Math.round(w*dpr)||field.height!==Math.round(h*dpr)){field.width=Math.round(w*dpr);field.height=Math.round(h*dpr);}
    update(dt);if(ceased||!scene.isConnected)return;
    const zoom=clamp(Math.max(Math.min(w/540,h/385),h/(ROWS*CELL)),.88,2.5);
    const ox=clamp(hero[0]*CELL-w/(2*zoom),0,Math.max(0,COLS*CELL-w/zoom));
    const oy=clamp(hero[1]*CELL-h/(2*zoom),0,Math.max(0,ROWS*CELL-h/zoom));
    view={w,h,ox,oy,zoom};ctx.setTransform(dpr,0,0,dpr,0,0);ctx.imageSmoothingEnabled=false;
    drawWorld(ctx,ground,{...view,hero,guards,companion,moving:!paused&&!hit&&moving,face,t:time,alarm:alert,phase,stealth:sneak||keys.has('shift'),triggered:caught,waypoint:way.at(-1),slowed:slow>0});
    if(opening&&cover.complete&&cover.naturalWidth){
      const s=Math.max(w/cover.width,h/cover.height);ctx.drawImage(cover,(w-cover.width*s)/2,(h-cover.height*s)/2,cover.width*s,cover.height*s);
    }
    const info=time<noticeUntil?recentAction:phase===3?tr('穿过内院，找到宫门','Find the doors across the inner court'):
      tr(patrolSquads[phase].label[0],patrolSquads[phase].label[1])+'　'+(alert>.05?tr('警觉 ','Suspicion ')+Math.round(alert*100)+'%':tr('潜行','In cover'));
    if(meter.textContent!==info)meter.textContent=info;
    if(dial.open&&mapDirty){drawPlan(chart,hero,phase,en);centerChart();mapDirty=false;}
  }
  window.addEventListener('pagehide',()=>record(true),events);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)record(true);},events);
  frameId=requestAnimationFrame(paint);
  return {setPhase, setPaused(value){paused=!!value;rail.hidden=paused;mobile.hidden=paused;if(paused){fold();keys.clear();way=[];moving=false;record(true);}else{opening=false;}},
    cue(e){opening=e.section==='opening';if(e.speaker==='龙警察甲'||e.speaker==='龙警察乙'){const g=guards[e.speaker==='龙警察甲'?0:1];if(g)g.knelt=false;}},
    destroy(){ceased=true;record(true);cancelAnimationFrame(frameId);controller.abort();fold();scene.remove();}};
}
