// All coordinates are arena pixels; the renderer supplies its current world transform.
export const clamp=(x,min=0,max=1)=>Math.max(min,Math.min(max,x));
export const mix=(a,b,t)=>a+(b-a)*t;
export const ease=t=>{t=clamp(t);return t*t*(3-2*t);};
export const TAU=Math.PI*2;
const jitter=(n)=>{const v=Math.sin(n*127.1+56.7)*43758.54;return v-Math.floor(v);};
export function glow(c,x,y,r,color){
  if(r<=0)return;const grad=c.createRadialGradient(x,y,0,x,y,r);
  grad.addColorStop(0,color);grad.addColorStop(1,'transparent');
  c.fillStyle=grad;c.fillRect(x-r,y-r,2*r,2*r);
}
export function ellipse(c,x,y,w,h,color){
  c.fillStyle=color;c.beginPath();c.ellipse(x,y,Math.max(.01,w),Math.max(.01,h),0,0,TAU);c.fill();
}
export function ring(c,x,y,w,h,color,width=1,rotate=0,start=0,end=TAU){
  c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.ellipse(x,y,Math.max(1,w),Math.max(1,h),rotate,start,end);c.stroke();
}
export function texture(c,image,x,y,w,h,rotation=0,opacity=1){
  if(!image?.complete||!image.naturalWidth||opacity<=.005||w<=0||h<=0)return;
  c.save();c.translate(x,y);if(rotation)c.rotate(rotation);c.globalAlpha*=clamp(opacity);
  c.drawImage(image,-w/2,-h/2,w,h);c.restore();
}
export function figure(c,img,x,y,height,opts={}){
  const iw=img?.naturalWidth??img?.width,ih=img?.naturalHeight??img?.height;
  if(img?.complete===false||!iw||!ih||height<=0)return;
  const width=iw/ih*height;
  c.save();c.translate(x,y);c.rotate(opts.tilt||0);c.scale(opts.flip||1,opts.stretch||1);
  c.globalAlpha*=clamp(opts.opacity??1);c.drawImage(img,-width/2,-height,width,height);c.restore();
}
export function spray(c,x,y,scale,progress,seed,{color='#ffb967',count=32,rock=false}={}){
  if(progress<=0||progress>=1)return;
  c.save();c.globalAlpha*=1-ease(progress);
  for(let i=0;i<count;i++){
    const a=jitter(i+seed)*TAU,speed=(.3+jitter(i*3+seed))*scale;
    const vx=Math.cos(a)*speed,vy=rock?-(.6+Math.abs(Math.sin(a)))*speed:Math.sin(a)*speed;
    const xx=x+vx*progress,yy=y+vy*progress+scale*progress*progress*(rock?1.4:.38);
    if(rock){
      c.save();c.translate(xx,yy);c.rotate(i+progress*4);const sz=(.02+.055*jitter(seed+i+2))*scale;
      c.fillStyle=i%3?'#514b50':'#99908b';c.fillRect(-sz/2,-sz*.4,sz,sz*.7);
      c.fillStyle='#c6a18b';c.fillRect(-sz/2,-sz*.4,sz,sz*.12);c.restore();
    }else{
      c.lineWidth=Math.max(.8,scale*.011);c.strokeStyle=i%3?color:'#fff3ca';
      c.beginPath();c.moveTo(xx,yy);c.lineTo(xx-vx*.065,yy-vy*.065);c.stroke();
    }
  }
  c.restore();
}
// Individual tile lips frame the crevasses; the main fracture branches refract in floor perspective.
export function fracturedFloor(c,w,h,tier,time,fracture){
  if(tier<2)return;
  c.save();const reveal=clamp(.15+fracture*2.8);
  const warm=tier===3;
  for(let side of [-1,1]){
    const points=[];const n=20;
    for(let k=0;k<=n;k++){
      const p=k/n;
      const x=w*(.50+side*(.08+.28*p)+(.018+.018*p)*(jitter(9*k+side)-.5));
      const y=h*(.50+.52*p);
      points.push([x,y]);
    }
    const limit=Math.max(1,Math.floor(n*reveal));
    for(let i=1;i<=limit;i++){
      const [x0,y0]=points[i-1],[x,y]=points[i],d=i/n,thick=w*(warm?.011:.006)*d;
      c.fillStyle='#111520';c.beginPath();c.moveTo(x0,y0);c.lineTo(x,y);c.lineTo(x+side*thick,y-5*d);c.lineTo(x0+side*thick,y0-2*d);c.fill();
      c.strokeStyle=warm?'#fb9260':'#b69e87';c.lineWidth=Math.max(1,d*w*.0013);
      c.beginPath();c.moveTo(x0,y0);c.lineTo(x+thick*side,y);c.stroke();
      if(i%4===2){c.strokeStyle=warm?'#d16649':'#24212b';c.beginPath();c.moveTo(x,y);
        c.lineTo(x+side*w*.016,y-h*.018);c.lineTo(x+side*w*.052,y-h*.012);c.stroke();}
    }
  }c.restore();
  if(fracture<1){
    for(let j=0;j<4;j++)spray(c,w*(.15+j*.22),h*(.57+j%2*.15),h*.19,fracture,61+j,{rock:true,count:12});
  }
  if(warm){
    for(let j=0;j<25;j++){
      const p=(time*(.14+.12*jitter(j+4))+jitter(j+52))%1;
      const x=w*(jitter(j+174)+Math.sin(time+j)*.006),y=h*(.94-.45*p);
      c.fillStyle='rgba(255,146,78,'+Math.sin(p*Math.PI)*.8+')';c.fillRect(x,y,1.1,2.7);
    }
  }
}
// A textured stream is built from overlapping directional plumes along the breath's spine.
export function flameSweep(c,art,{w,h,mouth,hero,time,charge,release,variant,tier}){
  const resolving=release!==null;
  const reached=resolving?clamp(.82+release*1.25,0,1.20):.14+charge*.65;
  const square=variant%2===1, shape=art[square?'seal':'ring'];
  const depth=p=>p*p*(2-p);
  const xy=p=>[mix(mouth[0],hero[0],p)+w*.14*Math.sin(p*Math.PI*(variant<2?1:2)+time*.9)*Math.sin(Math.PI*p),
    mix(mouth[1],hero[1],depth(p))];
  const fade=resolving?1-ease((release-.53)/.47):1;
  c.save();c.globalAlpha*=fade;
  glow(c,...mouth,h*(.055+charge*.055),'rgba(255,130,46,.8)');
  for(let i=0;i<6;i++){
    const p0=i/6*reached,p1=(i+1)/6*reached;
    const [x0,y0]=xy(p0),[x1,y1]=xy(p1);
    const angle=Math.atan2(y1-y0,x1-x0),length=Math.hypot(x1-x0,y1-y0);
    texture(c,art[(i+Math.floor(time*7))%2?'plume-a':'plume-b'],(x0+x1)/2,(y0+y1)/2,length*1.75,
      h*(.043+p1*.10)*(.93+Math.sin(time*9+i)*.07),angle,.80);
  }
  // The perimeter rides the floor in perspective. Each new wave has its own sweep and height.
  for(let k=0;k<(tier===3?3:2);k++){
    const p=clamp(reached-k*.17,0,1.17),[x,y]=xy(p);
    const wide=w*(.03+.32*p),hgt=h*(.025+.095*p);
    texture(c,shape,x,y,wide*2,hgt*2,Math.sin(time*1.2+k)*.055,.80);
    for(let j=-3;j<=3;j++){
      const xx=x+j/3*wide, yy=y+hgt*(.65-.3*Math.abs(j));
      const sh=h*(.036+p*.065)*(.7+.27*Math.sin(time*7+j*2));
      texture(c,art[(j+k+6)%2?'plume-a':'plume-b'],xx,yy-sh*.35,sh,sh*.43,-Math.PI/2+j*.11,.87);
    }
  }
  c.restore();
}
export function slashArc(c,x,y,size,p,sign,color){
  if(p<=0||p>=1)return;
  c.save();c.translate(x,y);c.scale(sign,1);c.rotate(-.38);
  const angle=-2.85+p*4.95,tail=angle-Math.sin(p*Math.PI)*2.0;
  c.strokeStyle=color;c.lineWidth=size*.10*Math.sin(Math.PI*p);c.lineCap='round';c.beginPath();c.ellipse(0,0,size,size*.50,0,tail,angle);c.stroke();
  c.strokeStyle='#fff9dd';c.lineWidth=Math.max(1,size*.035*Math.sin(Math.PI*p));c.stroke();c.restore();
}
export function stun(c,x,y,r,t){
  ring(c,x,y,r,r*.28,'#f3c783',1.5);
  for(let i=0;i<3;i++){
    const a=t*4+i*TAU/3,xx=x+Math.cos(a)*r,yy=y+Math.sin(a)*r*.28,sz=r*.16;
    c.fillStyle='#ffe6a2';c.beginPath();c.moveTo(xx,yy-sz);c.lineTo(xx+sz*.5,yy);c.lineTo(xx,yy+sz);c.lineTo(xx-sz*.5,yy);c.fill();
  }
}
