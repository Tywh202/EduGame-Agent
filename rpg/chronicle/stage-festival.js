// A small cast of neighbours. Each stall keeps its own sight line to the
// General; crossing travellers walk behind them using the same depth order.
export const fairCast={
  '煎饼摊矮龙':['fair-cook','Pancake cook',47],'卖枣婆婆':['fair-granny','Date seller',46],'彩绸长龙':['fair-ribbon','Ribbon dragon',66],
  '伸手的男孩':['fair-boy','Boy with a lantern',35],'双髻女孩':['fair-girl','Girl with hair buns',35],
  '白鳞幼龙':['fair-ivory','Ivory hatchling',32],'铃铛幼龙':['fair-indigo','Bell hatchling',34],
  '鱼灯姑娘':['fair-lantern','Fish-lantern bearer',49],'吹笛老人':['fair-flute','Flute player',52],'炒栗摊主':['fair-chestnuts','Chestnut vendor',52],
  '糖糕贩':['fair-sweets','Sweet-cake seller',49],'抱婴妇人':['fair-mother','Mother and baby',48],
  '说书人':['fair-fan','Storyteller',52],'谜纸伙计':['fair-papers','Riddle seller',48],'街鼓手':['fair-drum','Drummer',49]
};
const places=[
 ['煎饼摊矮龙',19,70,'flip'],['伸手的男孩',24,71,'reach'],['双髻女孩',29,71,'queue'],
 ['卖枣婆婆',70,63,'tie'],['彩绸长龙',76,62,'bow'],['白鳞幼龙',64,77,'hop'],
 ['铃铛幼龙',68,76,'hop'],['鱼灯姑娘',35,85,'walk',[[35,85],[57,70],[74,78],[44,87]]],
 ['吹笛老人',66,55,'flute'],['炒栗摊主',83,68,'stir'],['糖糕贩',18,61,'stir'],
 ['抱婴妇人',56,82,'walk',[[53,81],[34,74],[38,64],[56,72]]],['说书人',42,60,'fan'],
 ['谜纸伙计',64,61,'riddle'],['街鼓手',46,56,'drum']
];
export function populateFair(art,add,actors){
  const count=art==='gate'?5:places.length;
  const group=art==='gate'?[
    ['抱婴妇人',54,60,'walk',[[49,58],[54,67],[61,78]]],
    ['说书人',46,69,'walk',[[49,57],[44,66],[34,76]]],
    ['白鳞幼龙',56,64,'hop'],['鱼灯姑娘',61,77,'walk',[[45,63],[54,70],[63,77]]],['谜纸伙计',36,77,'riddle']
  ]:places;
  for(let i=0;i<count;i++){
    const [name,x,y,act,trail]=group[i];
    const a=actors.find(actor=>actor.name===name)||add(name,x,y,true);if(!a)continue;
    a.fair={act,trail,step:0,wait:(i%3)*.6,phase:i*1.67,home:[a.x,a.y]};
    a.face=i%3===0?-1:1;
  }
}
export function fairActivity(actors,dt,clock,approach,reduced,hero){
  for(const a of actors){
    const f=a.fair;if(!f)continue;
    const t=clock*.001+f.phase;f.time=t;a.lift=0;a.lean=0;
    if(f.fleeing){continue;}
    if(f.trail&&!a.route.length){
      f.wait-=dt;
      if(f.wait<=0){f.step=(f.step+1)%f.trail.length;approach(a,...f.trail[f.step],30+f.phase%13);f.wait=1.1+f.phase%1.3;}
    }else if(!reduced){
      if(['hop','reach'].includes(f.act))a.lift=Math.max(0,Math.sin(t*3.4)-.35)*5;
      if(f.act==='bow')a.lean=.06*Math.sin(t*1.1);
      if(f.act==='drum'||f.act==='stir')a.lean=Math.sin(t*4)*.045;
      if(f.act==='tie')a.lift=Math.max(0,Math.sin(t*1.65))*1.8;
    }
    if(!f.trail&&Math.abs(hero.x-a.x)>5&&f.act==='queue')a.face=hero.x<a.x?1:-1;
  }
}
export function fairCue(line,actors,hero,approach){
  if(line.includes('四散尖叫')){
    for(const a of actors.filter(v=>v.fair)){a.fair.fleeing=true;approach(a,a.x<53?22:80,85,110);}
  }else if(line.includes('看见剑上的血痕')){
    for(const a of actors.filter(v=>v.fair?.act==='walk'))approach(a,a.x+(a.x<hero.x?-6:6),a.y+3,75);
  }
}
export function fairEffects(c,a,reduced,texture){
  const f=a.fair;if(!f)return;
  const t=reduced?f.phase:f.time??0,x=a.x*7.2,y=a.y*4.8;
  c.save();
  const prop=f.act==='flip'?'griddle':f.act==='tie'?'dates':a.name==='炒栗摊主'?'chestnutpan':null;
  if(prop){
    const obj=texture('prop-'+prop);
    if(obj){const width=prop==='griddle'?35:prop==='dates'?24:31,height=width*obj.height/obj.width;
      c.drawImage(obj,x-(prop==='dates'?6:18)-width/2,y-height+4,width,height);}
  }
  if(f.act==='flip'){
    const k=(t%2.7)/2.7;
    const h=28*Math.sin(Math.PI*k);
    c.translate(x-14+k*9,y-28-h);c.rotate(k*6.28);
    c.fillStyle='#6f3a25';c.beginPath();c.ellipse(0,0,5.4,2.7,0,0,7);c.fill();c.fillStyle='#f1c16f';c.beginPath();c.ellipse(.2,-.9,4.9,2,0,0,7);c.fill();
  }else if(f.act==='stir'){
    for(let i=0;i<3;i++){const z=(t*.45+i*.32)%1;c.strokeStyle='rgba(255,236,201,'+(.35*(1-z))+')';c.lineWidth=1.2;c.beginPath();c.moveTo(x-5+Math.sin(z*4+i)*3,y-20-z*18);c.quadraticCurveTo(x+2,y-23-z*20,x-3,y-28-z*18);c.stroke();}
  }else if(f.act==='riddle'){
    for(let i=0;i<3;i++){const dx=x-11+i*10,sy=y-52+i%2*3;c.fillStyle=i%2?'#edcd7d':'#f0ce9c';const sway=Math.sin(t*2+i)*2;c.beginPath();c.moveTo(dx,sy);c.lineTo(dx+4,sy);c.lineTo(dx+4+sway,sy+11);c.lineTo(dx+sway,sy+13);c.fill();}
  }
  c.restore();
}
export function fairSet(c,art,texture,clock,reduced){
  if(art==='riddles'){
    const rack=texture('prop-riddlerack');
    if(rack){const x=57*7.2,y=60*4.8;c.drawImage(rack,x-40,y-60,82,65);}
  }
  if(art!=='festival')return;
  const t=clock*.001;
  // The little showers of sparks start at the festival tower, far above the stalls.
  if(!reduced){
    for(let j=0;j<2;j++){
      const x=413+j*101,y=37+j*13,phase=(t+j*3.3)%8;
      if(phase<.62){
        const u=phase/.62;c.strokeStyle='#ffe1a3';c.beginPath();c.moveTo(x-5*(1-u),y+42*(1-u));c.lineTo(x-5*(1-u),y+42*(1-u)+4);c.stroke();
      }else if(phase<1.8){
        const u=(phase-.62)/1.18;c.strokeStyle=j?'rgba(130,226,218,'+(.7*(1-u))+')':'rgba(255,195,126,'+(.85*(1-u))+')';
        for(let s=0;s<13;s++){const angle=s*Math.PI*2/13,z=4+18*u;c.beginPath();c.moveTo(x+Math.cos(angle)*z,y+Math.sin(angle)*z*.8+4*u*u);c.lineTo(x+Math.cos(angle)*(z-2),y+Math.sin(angle)*(z-2)*.8+4*u*u);c.stroke();}
      }
    }
  }
}
