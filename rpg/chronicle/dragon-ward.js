// A small 3D mesh is projected into arena space. Split the orbit at the hero's
// depth so rear guards disappear behind the general and front plates occlude him.
const TAU=Math.PI*2;
const outline=[[0,-1],[.64,-.72],[.61,.10],[.36,.58],[0,.94],[-.36,.58],[-.61,.10],[-.64,-.72]];
const front=['#9de8ff','#4abaff','#1983cf','#0b5490','#0e66ae','#1f96e3','#73ceff','#c0edff'];
function polygon(c,points,color,stroke,width=1) {
  c.beginPath();c.moveTo(...points[0]);
  for(const p of points.slice(1))c.lineTo(...p);
  c.closePath();c.fillStyle=color;c.fill();
  if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}
}
export function wardOrbit(c,x,feet,height,time,layer,flash=0){
  const y=feet-height*.43,r=height*.70,sh=height*.36;
  const shields=Array.from({length:5},(_,i)=>{
    const a=time*1.40+i*TAU/5,z=Math.sin(a);
    return {a,z,x:x+r*Math.cos(a),y:y+height*.16*z+Math.sin(a*2+time)*height*.035};
  }).filter(p=>layer==='front'?p.z>=0:p.z<0).sort((a,b)=>a.z-b.z);
  c.save();c.lineJoin='round';
  for(const panel of shields){
    const {a,z}=panel;
    const h=sh*(1+z*.16),normalX=Math.cos(a),normalZ=Math.sin(a);
    const project=(u,v,depth=0)=>[panel.x+h*(u*normalZ+depth*normalX),panel.y+h*(v*.97+u*normalX*.095-depth*normalZ*.22)];
    const rim=outline.map(([u,v])=>project(u,v,.035)),back=outline.map(([u,v])=>project(u*.97,v*.97,-.24));
    const xray=.08+.09*flash;
    const halo=c.createRadialGradient(panel.x,panel.y,1,panel.x,panel.y,h*1.5);
    halo.addColorStop(0,'rgba(95,197,255,'+(.21+xray)+')');halo.addColorStop(1,'rgba(29,101,248,0)');
    c.fillStyle=halo;c.fillRect(panel.x-1.5*h,panel.y-1.5*h,3*h,3*h);
    const gleam=(z+1)*.5,bright=flash>.25?'#f2ffff':'#9fe6ff';
    polygon(c,back,'#114679','#579ccd',Math.max(.8,h*.032));
    for(let i=0;i<outline.length;i++){
      const j=(i+1)%outline.length;
      polygon(c,[rim[i],rim[j],back[j],back[i]],i<4?'#215483':'#2c7fb7');
    }
    const ridge=project(0,-.15,.24);
    for(let i=0;i<rim.length;i++){
      const j=(i+1)%rim.length;
      polygon(c,[rim[i],rim[j],ridge],front[(i+(z<0?3:0))%front.length]);
    }
    c.beginPath();c.moveTo(...rim[0]);for(const p of rim.slice(1))c.lineTo(...p);c.closePath();
    c.strokeStyle=bright;c.lineWidth=Math.max(1,h*.055);c.stroke();
    const inlay=outline.map(([u,v])=>project(u*.72,v*.76,.14));
    c.beginPath();c.moveTo(...inlay[0]);for(const p of inlay.slice(1))c.lineTo(...p);c.closePath();
    c.strokeStyle='rgba(181,237,255,'+(.58+gleam*.34)+')';c.lineWidth=Math.max(.8,h*.036);c.stroke();
    polygon(c,[project(0,-.55,.23),project(.17,-.19,.22),project(0,.38,.26),project(-.17,-.19,.22)],'#caefff');
    polygon(c,[project(0,-.42,.28),project(.075,-.17,.26),project(0,.11,.28),project(-.075,-.17,.26)],'#2074ce');
    if(flash>0){c.beginPath();c.moveTo(...rim[7]);c.lineTo(...rim[0]);c.lineTo(...rim[1]);c.strokeStyle='rgba(255,255,255,'+flash+')';c.lineWidth=h*.11;c.stroke();}
  }
  c.restore();
}
