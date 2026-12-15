import {kingSprites} from './dragon-damage.js';
import {wardOrbit} from './dragon-ward.js';
import {arenaTier, hasWard, kingWounds, WINDUP_MS} from './dragon-rules.js';
import {clamp, ease, ellipse, figure, flameSweep, fracturedFloor, glow, mix, ring, slashArc, spray, stun, TAU, texture} from './dragon-effects.js';
export {dragonSound} from './dragon-sound.js';

function asset(file){
  const image=new Image();
  image.decoding='async';image.src=new URL(file,import.meta.url);
  return image;
}
function paintPlate(c,img,w,h,opacity=1){
  if(!img.complete||!img.naturalWidth||opacity<=0)return;
  const s=Math.max((w+2)/img.naturalWidth,(h+2)/img.naturalHeight);
  c.save();c.globalAlpha*=opacity;c.drawImage(img,(w-s*img.naturalWidth)/2,(h-s*img.naturalHeight)/2,s*img.naturalWidth,s*img.naturalHeight);c.restore();
}
function drawIdleDragon(c,sprite,injury,x,y,h,t,beat,reduced){
  const a=sprite('torso',injury);
  if(!a.width){figure(c,sprite('boss',injury),x,y,h);return;}
  c.save();c.translate(x,y);c.scale(h/587,h/587);c.translate(-440,-587);
  const flutter=reduced?.25:1;
  for(const side of [-1,1]){
    const wing=sprite(side<0?'wing-left':'wing-right',injury);
    const sx=440+side*112,sy=269;
    c.save();c.translate(sx,sy);
    const lift=(.050*Math.sin(t*1.3)+beat*(.10+.16*Math.sin(t*3.6)))*flutter;
    c.rotate(side*(lift*(1-injury*.10)+(side>0&&injury===4?.105:0)));c.scale(1+beat*.055,1-.13*beat);
    c.translate(-sx,-sy);if(wing.width)c.drawImage(wing,0,0,880,587);c.restore();
  }
  const breath=(Math.sin(t*(2-injury*.15))+1)*(1.6+injury*.28)+beat*(7-injury);
  const sag=[0,.008,.028,.068,.135][injury];
  c.translate(440,570);c.rotate(-sag*.37);c.scale(1+beat*.018,(1+breath/570)*(1-sag));c.translate(-440,-570);
  c.drawImage(a,0,0,880,587);
  if(beat>.08){
    const heat=.1+beat*.65;
    glow(c,429,147,10+beat*5,'rgba(255,166,45,'+heat+')');glow(c,456,147,10+beat*5,'rgba(255,166,45,'+heat+')');
    glow(c,442,210,19+beat*17,'rgba(255,94,22,'+heat+')');
  }
  c.restore();
}
function drawSpilledBlood(c,x,y,h,injury){
  c.save();c.translate(x,y);c.scale(h,h);
  const drops=[[-.16,-.015,.037,.011],[-.22,.004,.020,.005],[-.06,.019,.069,.013],
    [.10,.009,.10,.016],[.25,-.027,.055,.012],[.04,.030,.012,.003]];
  const count=[0,1,2,4,6][injury];
  for(let i=0;i<count;i++){
    const [dx,dy,rx,ry]=drops[i],size=1+injury*.14;
    ellipse(c,dx,dy,rx*size,ry,'#2c1421d6');
    ellipse(c,dx-rx*.12,dy+ry*.13,rx*(size-.16),ry*.74,'#552334db');
    ellipse(c,dx+rx*.20,dy-ry*.20,rx*.28,ry*.088,'#ad6d7980');
  }
  c.restore();
}
function shadeRanks(c,art,frame){
  const {w,h,x,y,t,p,release,good,tier,variant,reduced}=frame;
  const troops=['lancer','blades','marshal','shield','lancer','blades'];
  const count=2+tier, dir=variant%2?-1:1,cut=release===null?0:release;
  const soldiers=[];
  for(let i=0;i<count;i++){
    const z=i/(count-1);
    const theta=Math.PI*mix(1.05,1.94,z)+Math.sin(t*.4+i)*.13;
    const lead=ease(p), distinct=Math.sin(t*(1.1+i*.1)+i);
    const orbit=.41-.22*lead+distinct*.017;
    let gx=x+Math.cos(theta)*w*orbit,gy=y+Math.sin(theta)*h*(.33-.14*lead);
    const thrust=release===null?0:clamp((release-.06*i)/.38);
    const lunge=Math.sin(thrust*Math.PI*.58);
    const ox=gx,oy=gy;
    gx=mix(gx,x+Math.cos(theta)*w*.042,lunge);
    gy=mix(gy,y+Math.sin(theta)*h*.018,lunge);
    const sh=h*(.17+.047*lead+.018*z),breaking=good&&cut>.30;
    const fade=release===null?1:1-ease((cut-(good?.36:.59)-i*.025)/.36);
    soldiers.push({gx,gy,z,sh,i,fade,thrust,breaking,ox,oy});
  }
  soldiers.sort((a,b)=>a.gy-b.gy);
  for(const g of soldiers){
    const {gx,gy,sh,i,fade,thrust,breaking,ox,oy}=g; const kind=troops[(i+variant)%troops.length];
    const facing=gx<x?1:-1;
    const strike=(thrust>.15&&thrust<.96)||(!release&&p>.7&&Math.sin(t*2+i)>.35);
    const img=strike&&art[kind+'-hit']?.naturalWidth?art[kind+'-hit']:art[kind];
    if(fade>.02){
      ellipse(c,gx,gy,sh*.24,sh*.046,'rgba(5,13,22,'+(.46*fade)+')');
      ring(c,gx,gy,sh*.29,sh*.06,'rgba(108,235,211,'+(.50*fade)+')',1.5);
      const stride=reduced?0:Math.sin(t*5+i);
      if(thrust>0&&thrust<.88){
        figure(c,img,mix(ox,gx,.74),mix(oy,gy,.74),sh,{flip:facing,opacity:fade*.22,tilt:facing*.16});
      }
      figure(c,img,gx,gy-Math.abs(stride)*sh*.024,sh*(1+thrust*.10),{flip:facing,
        opacity:fade*(.86+.12*Math.cos(t*2+i)),tilt:facing*(-.09*Math.sin(t*2+i)+thrust*.17),stretch:1+.035*stride});
      if(strike)slashArc(c,gx+facing*sh*.2,gy-sh*.42,sh*.46,release===null?.32:clamp(thrust),facing,'#97eddf');
    }
    if(breaking)spray(c,gx,gy-sh*.44,sh*.74,clamp((cut-.27-i*.022)/.6),i+71,{color:'#96e9df',count:31});
  }
  if(release!==null&&!good)slashArc(c,x,y-h*.092,h*.13,clamp(release*1.7),dir,'#bdfff2');
}
export function dragonStage(canvas,getState){
  const c=canvas.getContext('2d',{alpha:false});
  if(!c)return ()=>{};
  const art={base:asset('dragon-throne.webp'),fallen:asset('stage-art/actor-dragon-hurt.webp'),boss:asset('dragon-graycrown.webp'),general:asset('dragon-general.webp')};
  for(const key of ['ruins','torso','wing-left','wing-right','coil','bank','strike','land','plume-a','plume-b',
    'seal','ring','lancer','shield','blades','marshal','lancer-hit','shield-hit','blades-hit','marshal-hit','hero-ready','hero-jump','hero-roll','hero-cut'])
    art[key]=asset('dragon-art/'+key+'.webp');
  const sprite=kingSprites(art);
  const preference=matchMedia('(prefers-reduced-motion: reduce)');
  let frame=0,prev=-100;
  function render(ms){
    frame=requestAnimationFrame(render);
    if(document.hidden||ms-prev<(preference.matches?40:1000/50)-1)return;prev=ms;
    const s=getState(),rect=canvas.getBoundingClientRect();if(!s||rect.width<1||rect.height<1)return;
    const scale=Math.min(1.4,devicePixelRatio||1,1500/rect.width);
    const width=Math.max(1,Math.round(rect.width*scale)),height=Math.max(1,Math.round(rect.height*scale));
    if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
    const w=rect.width,h=rect.height,u=Math.min(w/1000,h/610);
    const reduced=preference.matches,now=s.pausedAt||Date.now(),t=(reduced?ms*.00032:ms*.001);
    const stage=arenaTier(s.kingHp),injury=kingWounds(s.kingHp);
    const fx=['result','won','lost'].includes(s.phase)&&s.outcome;
    const elapsed=fx?Math.max(0,now-s.started)/1000:0;
    // A short hold on the contact keyframe makes both the rush and the recoil legible.
    const actionT=elapsed<.205?elapsed:elapsed<.285?.205:elapsed-.08;
    const release=fx?clamp(actionT/1.12):null, good=Boolean(s.outcome?.correct);
    const readMs=s.windowMs||14000,held=s.pending?.at||now;
    const read=clamp(1-(s.deadline-held)/readMs);
    const windup=clamp((held-s.started)/WINDUP_MS);
    const p=s.phase==='windup'?.23*ease(windup):fx?1:.23+.77*read;
    const phaseChange=Number.isFinite(s.fractureAt)?clamp((now-s.fractureAt)/1150):1;
    const heroX=w*(w>h?.46:.49),heroY=h*.842;
    const perchY=h*.60,bossH=Math.min(h*.45,w*.46),heroH=Math.min(h*.21,w*.15);
    const raised=fx?0:p;
    const impact=fx?Math.exp(-9*Math.max(elapsed-.19,0))*(elapsed>.16&&elapsed<.85?1:0):0;
    const snap=impact*(s.attack==='dive'&&!good?12:good?4.5:6);
    const zoom=reduced?1:1+raised*(s.attack==='dive'?.075:.025)+impact*.027;
    const cameraX=w*.48,cameraY=h*.58;
    const rumble=reduced?0:(1-phaseChange)*4+snap;
    c.setTransform(width/w,0,0,height/h,0,0);
    c.save();c.fillStyle='#111521';c.fillRect(0,0,w,h);
    c.translate(cameraX+Math.sin(elapsed*109)*rumble*u,cameraY+Math.cos(elapsed*82)*rumble*.64*u);
    c.scale(zoom,zoom);
    if(!reduced&&s.attack==='dive')c.rotate(Math.sin(p*Math.PI)*(s.variant%2?-.009:.009)*(fx?1-release:1));
    c.translate(-cameraX,-cameraY);
    paintPlate(c,art.base,w,h);
    if(stage===3){c.save();c.filter='saturate(.40)';paintPlate(c,art.ruins,w,h,.58*ease(phaseChange));c.restore();}
    if(stage===2){const haze=c.createLinearGradient(0,0,w,h);haze.addColorStop(0,'#28173032');haze.addColorStop(1,'#5d2e1917');c.fillStyle=haze;c.fillRect(0,0,w,h);}
    fracturedFloor(c,w,h,stage,t,phaseChange);
    // Dust motes acquire vertical lift and ember colour as the stone chamber splits.
    for(let i=0;i<24;i++){
      const n=(i*157.3%997)/997,z=(t*(.043+(i%4)*.009)+n)%1;
      c.fillStyle=stage===3?'rgba(255,160,99,'+Math.sin(z*Math.PI)*.62+')':'rgba(201,208,201,'+Math.sin(z*Math.PI)*.42+')';
      c.fillRect(w*((n*4.31+Math.sin(z*4+i)*.018)%1),h*(.90-z*.71),1.2+(i%3),1.1);
    }
    const dir=s.variant%2?1:-1;
    let bx=w*.50,by=perchY,bh=bossH,pose='',angle=0,flip=1;
    const idle=t*.82,dead=s.phase==='won';
    if(injury)drawSpilledBlood(c,w*.5,perchY+bossH*.002,bossH,injury);
    if(s.attack==='dive'&&!dead){
      const swoop=k=>{
        if(k<.25){return [w*.50,perchY-h*.045*ease(k/.25),bossH*(1-.08*ease(k/.25)),'coil',dir*.04*k];}
        const arc=clamp((k-.25)/.75);
        return [mix(w*.5,heroX,arc)+dir*w*.20*Math.sin(Math.PI*arc),
          mix(perchY-h*.045,heroY+h*.014,arc**2)-h*.12*Math.sin(arc*Math.PI),
          bossH*(.92+.64*arc*arc),arc<.70?'bank':'strike',dir*(.32*Math.sin(arc*Math.PI)-.065*arc)];
      };
      if(!fx)[bx,by,bh,pose,angle]=swoop(p*.78);
      else if(release<.30)[bx,by,bh,pose,angle]=swoop(.78+.22*ease(release/.30));
      else{
        const back=ease((release-.30)/.70);bx=mix(heroX,w*.50,back);by=mix(heroY+h*.014,perchY,back)-Math.sin(back*Math.PI)*.10*h;
        bh=bossH*mix(1.56,1,back);pose=back<.28?'land':back<.74?'bank':'';angle=-dir*.20*Math.sin(back*Math.PI);
      }
      // Perspective carries the rising dragon into the upper gallery. Keep the
      // banking silhouette below the HUD so its folded wings are still readable.
      if(pose==='bank'){
        const ceiling=h*.155,overshoot=Math.max(0,ceiling-(by-bh));
        by+=overshoot*.42;bh-=overshoot*.58;
      }
      if(pose==='bank'||pose==='land')flip=-dir;
    }
    if(dead){by+=h*.035*ease(elapsed);bh*=1-.12*ease(elapsed);pose='land';angle=-.105*ease(elapsed);}
    ellipse(c,bx,Math.max(by,h*.51),bh*.48,bh*.066,'rgba(5,8,16,.42)');
    if(pose&&art[pose].complete&&art[pose].naturalWidth){
      const collapse=dead&&art.fallen.naturalWidth?ease((elapsed-.20)/.52):0;
      const sag=injury*.009;
      figure(c,sprite(pose,injury),bx,by,bh,{tilt:angle-(pose==='land'?sag:0),flip,
        stretch:1+Math.sin(t*4)*(.016-sag*.18)-sag,opacity:1-collapse});
      if(collapse)figure(c,art.fallen,bx,by,bh*(.67-.07*collapse),{opacity:collapse,tilt:.035*(1-collapse)});
    }
    else drawIdleDragon(c,sprite,injury,bx,by,bh,idle,s.attack==='fire'?raised:(.15+raised*.36),reduced);
    const mouth=[bx,by-bh*(.655-(pose?0:[0,.005,.022,.049,.096][injury]))],core=[bx,by-bh*.45];
    if(s.attack==='fire'&&(!fx||release<1)){
      flameSweep(c,art,{w,h,mouth,hero:[heroX,heroY],time:t,charge:p,release,variant:s.variant,tier:stage});
    }
    if(s.attack==='shade'&&(!fx||release<1)){
      shadeRanks(c,art,{w,h,x:heroX,y:heroY,t,p,release,good,tier:stage,variant:s.variant,reduced});
    }
    if(s.attack==='dive'&&(!fx||release<.75)){
      const k=fx?clamp(release*2.6):p;
      ring(c,heroX,heroY,w*(.115-.048*k),h*(.056-.031*k),'rgba(247,165,98,.76)',2*u);
      ellipse(c,heroX,heroY,w*(.05+.105*k),h*(.018+.031*k),'rgba(14,12,22,'+(.15+.29*k)+')');
      if(fx&&release>.18){
        const wave=clamp((release-.18)/.63);
        ring(c,heroX,heroY,w*.34*wave,h*.105*wave,'rgba(247,187,122,'+(1-wave)+')',5*u);
        spray(c,heroX,heroY,h*.33,wave,41,{rock:true,count:48});
      }
    }
    // An evasion changes pose, height and landing, in addition to translating the character.
    let hx=heroX,hy=heroY,heroPose=art.general,tilt=0;
    if(!fx&&p>.80&&art['hero-ready'].naturalWidth)heroPose=art['hero-ready'];
    if(fx&&release<.92){
      const reaction=Math.sin(Math.PI*release/.92);
      if(good){
        if(s.attack==='dive'){hx+=dir*reaction*w*.13;hy-=reaction*h*.038;heroPose=art['hero-roll'];tilt=dir*reaction*.26;}
        if(s.attack==='fire'){hy-=Math.sin(Math.PI*clamp(release/.76))*h*.21;heroPose=release<.66?art['hero-jump']:art['hero-cut'];}
        if(s.attack==='shade'){hx+=dir*reaction*w*.052;heroPose=art['hero-cut'];tilt=dir*reaction*.11;}
      }else{hy+=reaction*h*.023;tilt=-dir*reaction*(s.attack==='dive'?.68:.22);}
    }
    if(!heroPose?.naturalWidth)heroPose=art.general;
    ellipse(c,hx,heroY,heroH*(.24-.075*Math.max(0,(heroY-hy)/h)),heroH*.061,'rgba(2,7,15,.64)');
    const shieldFlash=Number.isFinite(s.wardFlashAt)?1-clamp((now-s.wardFlashAt)/520):0;
    const shieldShown=hasWard(s)||shieldFlash>0;
    if(shieldShown)wardOrbit(c,hx,hy,heroH,t,'rear',shieldFlash);
    figure(c,heroPose,hx,hy,heroH,{tilt});
    if(shieldShown)wardOrbit(c,hx,hy,heroH,t,'front',shieldFlash);
    if(s.stunnedUntil>now)stun(c,hx,hy-heroH*.91,heroH*.23,t);
    if(s.burn){const sh=heroH*(.65+.10*Math.sin(t*8));texture(c,art['plume-b'],hx,hy-sh*.36,sh,sh*.68,-Math.PI*.5,.86);}
    if(fx&&good&&release<1){
      const p=clamp((release-.05)/.74); const empowered=s.outcome.empowered;
      slashArc(c,hx,hy-heroH*.51,heroH*(empowered?.87:.72),p,dir,empowered?'#ffd56f':'#96f5f2');
      if(p>.35){const hit=clamp((p-.35)/.65);
        c.save();c.globalAlpha*=1-hit;c.strokeStyle=empowered?'#ffe59c':'#c8fff4';c.lineWidth=(empowered?6:3)*u;
        c.beginPath();c.moveTo(hx,hy-heroH*.66);c.quadraticCurveTo(w*(.62+.12*dir),h*.52,core[0],core[1]);c.stroke();c.restore();
        spray(c,core[0],core[1],h*(empowered?.35:.26),hit,10,{count:48,color:empowered?'#ffcf61':'#acf6eb'});
      }
    }
    if(fx&&release<.90&&elapsed>.17){
      const strike=good?s.outcome.strike:s.outcome.damage;
      if(strike>0){const q=clamp((elapsed-.17)/.75);c.save();c.globalAlpha=1-ease((q-.60)/.40);
        c.textAlign='center';c.font='bold '+Math.max(18,u*(s.outcome.empowered?44:34))+'px Georgia';
        c.lineWidth=4*u;c.strokeStyle='#211b23';c.fillStyle=good?'#fff1a9':'#ffab8b';
        const xx=good?bx+bh*.16:hx-heroH*.27,yy=(good?by-bh*.53:hy-heroH*.70)-q*h*.065;
        c.strokeText('−'+strike,xx,yy);c.fillText('−'+strike,xx,yy);c.restore();}
    }
    // The second question is an independent threat, with its own cast and hit.
    const incoming=s.incoming;
    if(incoming){
      const cast=incoming.phase==='question'?clamp(1-(incoming.deadline-(incoming.pending?.at??now))/incoming.windowMs):1;
      const strike=incoming.phase==='result'?clamp((now-incoming.started)/960):null;
      const fade=strike===null?1:1-ease(strike);
      c.save();c.globalAlpha*=fade;
      if(incoming.attack==='fire'){
        flameSweep(c,art,{w,h,mouth:[bx+bh*.13,by-bh*.62],hero:[heroX,heroY],time:t+.48,charge:.13+.86*cast,release:strike,variant:incoming.variant,tier:stage});
      }else if(incoming.attack==='shade'){
        shadeRanks(c,art,{w,h,x:heroX,y:heroY,t:t+.47,p:.32+.67*cast,release:strike,good:Boolean(incoming.outcome?.correct),tier:stage,variant:incoming.variant,reduced});
      }else{
        const k=strike===null?cast:1,spread=.12*(1-k)+.052;
        ellipse(c,heroX,heroY,w*(.065+.065*k),h*.024,'rgba(10,7,20,.70)');
        ring(c,heroX,heroY,w*spread,h*(spread*.42),'#d9acff',2*u);
        for(let i=0;i<3;i++)ring(c,heroX,heroY,w*(spread+.024*i),h*(spread*.42+.009*i),'rgba(170,130,239,'+(.48-.08*i)+')',1.4*u,0,t*.9+i,t*.9+i+2.5);
        if(strike!==null){
          const lift=1-Math.sin(Math.PI*strike);
          figure(c,sprite('strike',injury),heroX+w*.08*lift,heroY-h*.36*lift,h*(.43+.25*(1-lift)),{opacity:.8,tilt:.18*lift});
          spray(c,heroX,heroY,h*.26,strike,19,{rock:true,count:28});
        }
      }
      if(strike!==null&&incoming.outcome?.correct){
        slashArc(c,hx,hy-heroH*.54,heroH*.74,strike,dir,'#aeeaff');
        spray(c,core[0],core[1],h*.25,strike,71,{count:28,color:'#94e5ff'});
      }
      c.restore();
    }
    // The next technique is already gathering during recovery. Its hue follows the actual queued move.
    if(fx&&release>.34&&!dead&&s.phase!=='lost'&&s.queuedAttack){
      const col={fire:'255,148,64',dive:'199,166,244',shade:'115,249,223'}[s.queuedAttack];
      const intensity=ease((release-.34)/.66);
      for(let i=0;i<3;i++){
        const orbit=bh*(.11+.09*((t*.7+i/3)%1));
        ring(c,core[0],core[1],orbit,orbit*.33,'rgba('+col+','+.59*intensity+')',1.4*u,-.4+i*.4,t+i,t+i+3.8);
      }
    }
    c.restore();
    if(fx&&!good&&impact>.07&&!reduced){const border=c.createRadialGradient(w/2,h*.60,h*.23,w/2,h*.58,w*.67);
      border.addColorStop(0,'rgba(140,19,19,0)');border.addColorStop(1,'rgba(168,31,22,'+.52*impact+')');
      c.fillStyle=border;c.fillRect(0,0,w,h);}
  }
  frame=requestAnimationFrame(render);
  return ()=>cancelAnimationFrame(frame);
}