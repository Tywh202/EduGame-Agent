// Blocking for the two palace tableaux, in the same 720 x 480 coordinates as the floor.
// The blade tip on hero-cut is (469,61); the resting king's feet are at y=416/460.
const bladeScale=.237, gripFoot=[245,309], bladeTip=[469,61];
const CONTACT=.49, RECOVER=1.19, READY=.94;
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
const mix=(a,b,t)=>a+(b-a)*t;
const plates=new Map();
function plate(path){
  if(!plates.has(path)){
    const img=new Image();img.decoding='async';img.src=new URL(path,import.meta.url).href;plates.set(path,img);
  }
  const img=plates.get(path);return img.complete&&img.naturalWidth?img:null;
}
const images={thrust:'./dragon-art/hero-cut.webp',guard:'./dragon-general.webp',down:'./dragon-art/hero-ready.webp',
  running:'./stage-art/actor-prince-run.webp',shield:'./stage-art/actor-prince-shield.webp'};

function rescueMarks(king) {
  const height=114*(.62+king.y*.0053),width=height*860/460;
  const neck=[king.x*7.2+width*(.222-.5),king.y*4.8+height*(.794-416/460)];
  const stand=[neck[0]-(bladeTip[0]-gripFoot[0])*bladeScale,neck[1]-(bladeTip[1]-gripFoot[1])*bladeScale];
  return {neck,stand,entry:[756,stand[1]+8],door:[stand[0]+134,stand[1]+7],
    hit:[stand[0]+23,stand[1]+4],shield:[stand[0]+29,stand[1]+3],recoil:[stand[0]-63,stand[1]+4]};
}
function at(actor,[x,y]){if(actor){actor.x=x/7.2;actor.y=y/4.8;}}
function dust(c,x,y,t,dir,amount){
  if(t<=0||t>=1)return;
  c.save();c.globalAlpha=.55*(1-t);
  for(let i=0;i<amount;i++){
    const rise=4+(i*11%9),speed=9+(i*17%28),w=1.2+(i%3)*.8;
    const px=x+dir*(speed*t+i%4*2),py=y-rise*4*t*(1-t)+i%3;
    c.fillStyle=i%2?'#c6a993':'#7e6e66';c.beginPath();c.ellipse(px,py,w*(1+t),w*.6,0,0,Math.PI*2);c.fill();
  }
  c.restore();
}
function feetShadow(c,x,y,width){
  c.fillStyle='rgba(22,17,24,.39)';c.beginPath();c.ellipse(x,y+.4,width,3.4,0,0,Math.PI*2);c.fill();
}
function princeSprite(c,form,x,y,scaleX,scaleY,angle){
  const image=plate(images[form]);if(!image)return;
  // The run plate is an atlas crop. Its right edge contains the adjoining wing.
  const [sx,sy,w,h]=form==='running'?[0,97,320,193]:[0,0,523,300];
  c.save();c.translate(x,y);c.rotate(angle);c.scale(scaleX,scaleY);
  if(form==='shield'){
    // The source frame ends inside the outer left wing. Restore its last
    // membrane and talon with the painted far-wing tip reflected at that edge.
    c.save();c.translate(-w/2,0);c.scale(-1,1);
    c.drawImage(image,461,0,62,300,-.8,-h,62.8,h);
    c.restore();
  }
  c.drawImage(image,sx,sy,w,h,-w/2,-h,w,h);c.restore();
}

export function palaceRescue(scene,hero,king,prince){
  if(!king||!['一剑之前','墨麟'].includes(scene))return null;
  for(const path of Object.values(images))plate(path);
  const m=rescueMarks(king);
  let phase=scene==='一剑之前'?'threat':'enter',elapsed=0,line=0,advance=null;
  let bladeFalls=false,trembles=false,princeHeight=0,heroHeight=0,heroAngle=0,princeAngle=0;
  let launchX=m.door[0],launchY=m.door[1],spread=0,pace=0;
  function update(dt){
    elapsed+=dt;heroAngle=heroHeight=princeHeight=princeAngle=pace=0;
    if(phase==='threat'||phase==='enter'||phase==='watch')at(hero,m.stand);
    if(phase==='enter'){
      const t=clamp(elapsed/.95);
      const out=1-(1-t)**2;
      at(prince,[mix(m.entry[0],m.door[0],out),mix(m.entry[1],m.door[1],out)+9*Math.sin(Math.PI*t)]);
      pace=(1-t)*.9;princeHeight=Math.abs(Math.sin(t*13))*4*(1-t);
      if(t>=1){phase='watch';elapsed=0;}
    }else if(phase==='watch'){at(prince,m.door);}
    else if(phase==='charge'){
      const t=clamp(elapsed/CONTACT),approach=t*t*(2-t);
      const past=Math.max(0,elapsed-CONTACT),push=1-(1-clamp((past-.047)/.45))**2;
      const hitstop=1-smooth(past/.15);
      at(prince,[mix(launchX,m.hit[0],approach)+6*smooth(past/.64),mix(launchY,m.hit[1],approach)-smooth(past/.64)]);
      princeHeight=5*Math.sin(Math.PI*t)-1.7*hitstop*Number(elapsed>=CONTACT);
      princeAngle=-.105*Math.sin(Math.PI*t)+.09*hitstop*Number(elapsed>=CONTACT);
      pace=Math.sin(Math.PI*t);
      at(hero,[mix(m.stand[0],m.recoil[0],push),mix(m.stand[1],m.recoil[1],push)]);
      heroHeight=11*Math.sin(Math.PI*push);
      heroAngle=-.41*Math.sin(Math.PI*push)-.11*smooth(past/.13)*(1-smooth((past-.4)/.32));
      spread=smooth((past-.09)/.53);
      if(elapsed>=RECOVER){phase='shield';elapsed=0;}
    }
    if(phase==='shield'){at(hero,m.recoil);at(prince,m.shield);spread=1;}
    if(advance&&(phase==='shield'||(phase==='charge'&&elapsed>=READY))){
      const callback=advance;advance=null;callback();
    }
  }
  function cue(source){
    if(scene!=='墨麟'||!Number.isInteger(source))return;
    const first=!line;line=source;
    trembles=source>=1683;bladeFalls=source>=1704;
    if(first&&source>1623){phase='shield';elapsed=0;}
    else if(source===1623 && phase!=='charge'&&phase!=='shield'){
      // Rapid clicks can outpace the run from the doorway. Cut to the launch
      // mark, leaving the full shoulder impact and rebound in this shot.
      if(phase==='enter')at(prince,m.door);
      launchX=prince.x*7.2;launchY=prince.y*4.8;
      phase='charge';elapsed=0;
    }else if(first&&source>=1618&&source<1623){phase='watch';elapsed=0;}
    update(0);
  }
  function draw(c,actor){
    if(actor!==hero&&actor!==prince)return false;
    const x=actor.x*7.2,y=actor.y*4.8;
    if(actor===hero){
      const struck=phase==='shield'||(phase==='charge'&&elapsed>CONTACT+.16);
      const form=bladeFalls?'down':struck?'guard':'thrust',image=plate(images[form]);
      if(!image)return false;
      feetShadow(c,x,y,20);c.save();c.translate(x,y-heroHeight);
      const shake=trembles&&!bladeFalls?.009*Math.sin(elapsed*21):0;
      c.rotate(heroAngle+shake);
      if(form==='thrust'){
        c.drawImage(image,-gripFoot[0]*bladeScale,-gripFoot[1]*bladeScale,image.width*bladeScale,image.height*bladeScale);
      }else if(form==='guard')c.drawImage(image,-31,-78,66,78);
      else c.drawImage(image,-43,-58,85,58);
      c.restore();
      if(phase==='charge')dust(c,x+5,y,(elapsed-CONTACT-.24)/.52,-1,10);
      return true;
    }
    if(!plate(images.running)||!plate(images.shield))return false;
    feetShadow(c,x,y,20);const breath=Math.sin(elapsed*3.4)*.004;
    const jog=Math.sin(elapsed*25)*pace;
    // Draw the run behind the opening wing fan for the first five frames.
    if(spread<.30){
      c.save();c.globalAlpha=1-smooth(spread/.30);
      princeSprite(c,'running',x,y-princeHeight,.258*(1+jog*.035),.258*(1-jog*.055),princeAngle+jog*.018);
      c.restore();
    }
    if(spread>0){
      c.save();c.globalAlpha=smooth(spread/.30);
      princeSprite(c,'shield',x,y,.239*(.64+.36*spread),.239*(.78+.22*spread+breath),0);
      c.restore();
    }
    if(phase==='charge'){
      const past=elapsed-CONTACT;
      dust(c,x+18,y,past/.51,1,11);
      if(past>=0&&past<.11){
        c.save();c.globalAlpha=1-past/.11;c.lineWidth=1.1;c.strokeStyle='#fff1c7';
        const cx=m.stand[0]+3,cy=m.stand[1]-31;
        for(const a of [-2.25,-1.46,.75,2.1]){
          c.beginPath();c.moveTo(cx+Math.cos(a)*4,cy+Math.sin(a)*4);
          c.lineTo(cx+Math.cos(a)*(7+past*18),cy+Math.sin(a)*(7+past*18));c.stroke();
        }
        c.restore();
      }
    }
    return true;
  }
  update(0);
  return {cue,update,draw,
    focus:()=>({x:(king.x+hero.x)*.5,y:hero.y+7}),
    afterContact(callback){
      if(phase!=='charge'||elapsed>=READY)return false;
      advance??=callback;return true;
    }
  };
}
