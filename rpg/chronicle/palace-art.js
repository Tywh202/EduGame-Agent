import {PLAN,COLS,ROWS,CHECKS,TRAPS,PROPS,EXIT,open} from './palace-layout.js';
import {sprite} from './stage-cast.js';
export const CELL=42;
const seed=(x,y,k=0)=>{const v=Math.sin(x*73.765+y*57.363+k*17.67)*43758.54;return v-Math.floor(v);};
const polygon=(c,pts,fill)=>{c.fillStyle=fill;c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();};
const propSize={tree:[91,99],cart:[64,49],stones:[54,36],crate:[42,37],wall:[56,42],pillar:[42,61],lamp:[32,57],brazier:[41,37],boulder:[44,32],shards:[31,19],chimes:[42,25],screen:[54,47]};
function viewSprite(c,key,x,y,w,h){
  const art=sprite(key);if(!art)return false;
  const scale=Math.min(w/art.width,h/art.height),sw=art.width*scale,sh=art.height*scale;
  c.drawImage(art,x-sw/2,y-sh,sw,sh);return true;
}
function light(c,x,y,r,color){
  const glow=c.createRadialGradient(x,y,0,x,y,r);glow.addColorStop(0,color);glow.addColorStop(1,'transparent');
  c.fillStyle=glow;c.fillRect(x-r,y-r,r*2,r*2);
}
export function bakeGround(tiles=[]){
  const layer=document.createElement('canvas');layer.width=COLS*CELL;layer.height=ROWS*CELL;
  const g=layer.getContext('2d',{alpha:false});
  g.fillStyle='#373c48';g.fillRect(0,0,layer.width,layer.height);
  // Interlocking rows of dressed bluestone. High contrast joints and chipped
  // corners remain legible even on a small screen.
  const shades=['#515968','#626675','#586274','#67727d','#586272','#596674','#6a727b'];
  for(let j=-1;j<layer.height/12+1;j++)for(let i=-1;i<layer.width/26+1;i++){
    const x=i*26+(j%2)*13,y=j*12,n=seed(i,j),t=3*n;
    polygon(g,[[x+t,y+1],[x+23,y+.6],[x+25,y+3],[x+24,y+10],[x+2,y+11],[x,y+9]],shades[~~(n*shades.length)]);
    g.fillStyle='rgba(165,183,191,.26)';g.fillRect(x+3,y+1,12+8*n,.8);
    if(n>.74){g.fillStyle='#454f5b';g.fillRect(x+4+t,y+4,2,1);g.fillRect(x+5+t,y+5,2,1);}
    if(n<.07){g.fillStyle='#535f51';g.fillRect(x+3,y+10,6,1.5);}
  }
  if(tiles.length===4){
    const size=CELL*4;
    for(let j=0;j<layer.height/size;j++)for(let i=0;i<layer.width/size;i++){
      const ox=i*size,oy=j*size;g.drawImage(tiles[0],ox,oy,size+.25,size+.25);
    }
    // Irregular patches of wet slate, moss, and worn dirt soften the joins.
    const patch=document.createElement('canvas');patch.width=patch.height=size;
    const paint=patch.getContext('2d');
    for(let j=-1;j<layer.height/size+1;j++)for(let i=-1;i<layer.width/size+1;i++){
      const texture=i>=4&&i<8&&j>2?3:(i+j)%2===0?1:2;
      paint.globalCompositeOperation='source-over';paint.clearRect(0,0,size,size);
      paint.drawImage(tiles[texture],0,0,size,size);paint.globalCompositeOperation='destination-in';
      const mask=paint.createRadialGradient(size/2,size/2,8,size/2,size/2,size*.51);
      mask.addColorStop(0,'rgba(0,0,0,.90)');mask.addColorStop(1,'transparent');paint.fillStyle=mask;paint.fillRect(0,0,size,size);
      g.drawImage(patch,i*size+(seed(i,j)-.4)*size*.6,j*size+(seed(j,i)-.4)*size*.55);
    }
  }
  for(const [type,x,y] of PROPS){
    const sx=(x+.5)*CELL,sy=(y+.6)*CELL;
    if(type==='tree'){
      g.save();g.translate(sx,sy);g.rotate(-.35);g.scale(1.7,.52);
      light(g,0,0,59,'rgba(10,29,41,.75)');g.restore();
      for(let b=0;b<22;b++){
        const u=(seed(x,y,b)-.35)*96,v=(seed(y,x,b)-.5)*53;
        polygon(g,[[sx+u,sy+v],[sx+u+3,sy+v-1],[sx+u+4,sy+v+1],[sx+u,sy+v+2]],b%3?'#74674b':'#82946c');
      }
    }
    if(type==='lamp'||type==='brazier')light(g,sx,sy,60,'rgba(245,162,80,.45)');
  }
  for(const [x,y] of CHECKS){g.fillStyle='rgba(210,174,108,.3)';g.fillRect(x*CELL,y*CELL+2,CELL,2*CELL-4);}
  return layer;
}
const wallTiles=new Map();
function stoneWall(c,x,y){
  const front=PLAN[y+1]?.[x]!=='#',pillar=x%5===0||PLAN[y]?.[x-1]!=='#';
  const signature=Number(front)+'/'+Number(pillar)+'/'+((x*13+y*5)%7);
  let baked=wallTiles.get(signature);
  if(!baked){
    baked=document.createElement('canvas');baked.width=CELL+7;baked.height=CELL+23;
    const tile=baked.getContext('2d');tile.translate(3-x*CELL,15-y*CELL);
    paintWall(tile,x,y);
    if(sprite('prop-wall')&&sprite('prop-pillar'))wallTiles.set(signature,baked);
  }
  c.drawImage(baked,x*CELL-3,y*CELL-15);
}
function paintWall(c,x,y){
  const ox=x*CELL,oy=y*CELL,front=PLAN[y+1]?.[x]!=='#';
  const segment=sprite('prop-wall'),pillar=sprite('prop-pillar');
  if(segment){
    if(front){
      c.fillStyle='rgba(10,18,30,.40)';c.fillRect(ox+2,oy+CELL+3,CELL,3);
      c.drawImage(segment,segment.width*.16,4,segment.width*.68,segment.height-9,ox,oy-5,CELL+.4,CELL+9);
      if(pillar&&(x%7===0||PLAN[y]?.[x-1]!=='#'))c.drawImage(pillar,ox-2,oy-6,16,CELL+10);
    }else{
      // Draw a continuous ridge along a wall that runs into the distance.
      c.fillStyle='#323b45';c.fillRect(ox,oy-4,CELL+.5,CELL+6);
      c.drawImage(segment,segment.width*.18,segment.height*.50,segment.width*.64,segment.height*.46,ox+3,oy-4,CELL-6,CELL+2);
      c.save();c.translate(ox+9,oy+CELL-2);c.rotate(-Math.PI/2);
      c.drawImage(segment,segment.width*.18,segment.height*.04,segment.width*.64,segment.height*.30,0,0,CELL+.7,CELL-13);c.restore();
    }
    return;
  }
  const light=seed(x,y)>.65;
  c.fillStyle=light?'#626774':'#555d6d';c.fillRect(ox,oy-10,CELL+1,CELL+1);
  for(let row=0;row<3;row++)for(let j=0;j<3;j++){
    const zx=ox+j*15+(row%2)*4,zy=oy-10+row*14;
    c.fillStyle=seed(x*3+j,y,row)>.5?'#727781':'#616b78';c.fillRect(zx,zy,Math.min(13,ox+CELL-zx),12);
    c.fillStyle='#85878b';c.fillRect(zx+1,zy,7,1);
  }
  if(front){
    c.fillStyle='#343e4c';c.fillRect(ox,oy+CELL-12,CELL+1,15);
    for(let row=0;row<2;row++)for(let k=0;k<3;k++){
      const xx=ox+k*16+row*5,yy=oy+CELL-10+row*6;
      c.fillStyle=seed(x+k,y,row)>.4?'#4b5360':'#57606b';
      c.fillRect(xx,yy,Math.max(0,Math.min(14,ox+CELL-xx)),5);
    }
    c.fillStyle='#9b9b93';c.fillRect(ox,oy+CELL-13,CELL+1,2);
    c.fillStyle='rgba(12,20,30,.35)';c.fillRect(ox+1,oy+CELL+3,CELL,4);
  }
}
function prop(c,id,x,y,time){
  const [w,h]=propSize[id],sx=(x+.5)*CELL,sy=(y+.74)*CELL;
  if(id==='lamp'||id==='brazier')light(c,sx,sy-h*.62,22+Math.sin(time*.005+x)*1.8,'rgba(255,176,74,.39)');
  if(id==='tree'){c.save();c.translate(sx,sy);c.rotate(Math.sin(time*.0008+x)*.008);viewSprite(c,'prop-'+id,0,0,w,h);c.restore();}
  else viewSprite(c,'prop-'+id,sx,sy,w,h);
}
function person(c,key,p,h,face,moving,t,alpha=1,crouch=false){
  const a=sprite('actor-'+key);if(!a)return;
  const x=p[0]*CELL,y=p[1]*CELL,step=moving?Math.sin(t*.013+x*.015):0;
  c.save();c.globalAlpha=.42*alpha;c.fillStyle='#121724';c.beginPath();c.ellipse(x,y,h*.23,h*.062,0,0,Math.PI*2);c.fill();c.restore();
  c.save();c.translate(x,y-Math.abs(step)*1.5);c.scale(face||1,crouch?.86:1);c.rotate(step*.025);c.globalAlpha=alpha;
  const w=h*a.width/a.height;
  if(moving){
    const knee=Math.round(a.height*.75),high=h*knee/a.height,half=Math.floor(a.width/2);
    c.drawImage(a,0,0,a.width,knee,-w/2,-h,w,high+.3);
    c.drawImage(a,0,knee,half,a.height-knee,-w/2+step*1.7,-h+high,w*half/a.width,h-high);
    c.drawImage(a,half,knee,a.width-half,a.height-knee,-w/2+w*half/a.width-step*1.7,-h+high,w*(a.width-half)/a.width,h-high);
  }else c.drawImage(a,-w/2,-h+Math.sin(t*.002)*.4,w,h);
  c.restore();
}
function cone(c,g){
  const [x,y]=g.p,reach=g.range,pts=[[x*CELL,y*CELL]];
  // Clip each ray against walls so a guard's torch never shines through stone.
  for(let r=-8;r<=8;r++){
    const a=g.angle+r*.53/8;let d=.1;
    for(;d<reach;d+=.11)if(!open(x+Math.cos(a)*d,y+Math.sin(a)*d))break;
    pts.push([(x+Math.cos(a)*d)*CELL,(y+Math.sin(a)*d)*CELL]);
  }
  const fill=c.createRadialGradient(x*CELL,y*CELL,2,x*CELL,y*CELL,reach*CELL);
  fill.addColorStop(0,'rgba(255,202,115,.27)');fill.addColorStop(1,'rgba(255,228,153,.06)');
  polygon(c,pts,fill);c.strokeStyle='rgba(245,210,134,.45)';c.lineWidth=.75;c.stroke();
}
export function drawWorld(c,ground,frame){
  const {w,h,ox,oy,zoom,hero,guards,companion,moving,face,t,alarm,phase,stealth,triggered,waypoint,slowed}=frame;
  c.save();c.scale(zoom,zoom);c.translate(-ox,-oy);
  const x0=Math.max(0,Math.floor(ox/CELL)-2),x1=Math.min(COLS-1,Math.ceil((ox+w/zoom)/CELL)+2),y0=Math.max(0,Math.floor(oy/CELL)-2),y1=Math.min(ROWS-1,Math.ceil((oy+h/zoom)/CELL)+2);
  c.drawImage(ground,0,0);
  if(phase<3&&!triggered)guards.forEach(g=>cone(c,g));
  const depth=[];
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
    if(PLAN[y][x]==='#')depth.push([y+.87,()=>stoneWall(c,x,y)]);
  }
  for(const [id,x,y] of [...PROPS,...TRAPS])if(x>=x0&&x<=x1&&y>=y0&&y<=y1)depth.push([y+.56,()=>prop(c,id,x,y,t)]);
  for(const g of guards)depth.push([g.p[1],()=>person(c,g.asset,g.p,g.height*.87,g.face,g.moving,t,1,g.knelt)]);
  depth.push([companion[1],()=>person(c,'prince',companion,39,face,moving,t+300)]);
  depth.push([hero[1],()=>person(c,'general',hero,56,face,moving,t,1,stealth)]);
  const [gx,gy]=EXIT;
  if(gx>x0-2&&gx<x1+2&&gy>y0-2&&gy<y1+2){
    light(c,gx*CELL,gy*CELL,44,'rgba(243,200,137,.40)');
    depth.push([gy-.4,()=>viewSprite(c,'prop-palacedoor',gx*CELL,(gy-.1)*CELL,153,114)]);
  }
  depth.sort((a,b)=>a[0]-b[0]).forEach(([,paint])=>paint());
  if(waypoint){const [tx,ty]=waypoint;c.strokeStyle='#aed7d1';c.lineWidth=1.4;c.beginPath();c.ellipse(tx*CELL,ty*CELL,7,3,0,0,Math.PI*2);c.stroke();}
  if(alarm>.03&&!triggered){
    c.fillStyle=alarm>.6?'#ff9b68':'#ffdb96';c.font='bold 14px serif';c.textAlign='center';
    for(const g of guards)c.fillText(alarm>.7?'!':'?',g.p[0]*CELL,g.p[1]*CELL-g.height*.9-6);
  }
  if(slowed){c.strokeStyle='#ddbc79';c.lineWidth=1;c.beginPath();c.ellipse(hero[0]*CELL,hero[1]*CELL,13+(t*.015)%13,5,0,0,Math.PI*2);c.stroke();}
  c.restore();
  const shade=c.createRadialGradient(w*.51,h*.53,Math.min(w,h)*.24,w*.5,h*.48,w*.66);
  shade.addColorStop(0,'rgba(7,19,39,.025)');shade.addColorStop(1,'rgba(5,15,31,.53)');c.fillStyle=shade;c.fillRect(0,0,w,h);
}
export function drawPlan(canvas,hero,phase,en){
  const w=980,h=380,cell=20;if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
  const c=canvas.getContext('2d');c.fillStyle='#e8d4a6';c.fillRect(0,0,w,h);
  for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++){
    const floor=PLAN[y][x];
    if(floor==='#'){c.fillStyle=seed(x,y)>.7?'#6e6551':'#7a705c';c.fillRect(x*cell+.6,y*cell+.6,cell-.6,cell-.5);}
    else if(floor==='o'){c.fillStyle='#968966';c.beginPath();c.arc((x+.5)*cell,(y+.5)*cell,5.5,0,Math.PI*2);c.fill();}
  }
  for(let i=0;i<CHECKS.length;i++){
    const [x,y]=CHECKS[i];c.strokeStyle=i<phase?'#466e61':'#9e5941';c.lineWidth=2;c.setLineDash([4,3]);c.strokeRect(x*cell+2,y*cell+1,cell-4,cell*2-2);
  }
  c.setLineDash([]);c.fillStyle='#403922';c.strokeStyle='#ead7a6';c.lineWidth=4;c.font='bold 15px Georgia,serif';
  const caption=(text,x,y)=>{c.strokeText(text,x,y);c.fillText(text,x,y);};
  caption(en?'Locust court':'老槐院',32,45);caption(en?'Watch house':'巡夜值房',335,44);caption(en?'Inner court':'内墙',655,44);
  c.strokeStyle='#a43b2a';c.strokeRect(EXIT[0]*cell-8,EXIT[1]*cell-8,16,16);
  c.fillStyle='#b43d2e';c.beginPath();c.moveTo(EXIT[0]*cell-5,EXIT[1]*cell-3);c.lineTo(EXIT[0]*cell,EXIT[1]*cell-8);c.lineTo(EXIT[0]*cell+5,EXIT[1]*cell-3);c.fill();
  for(const [,x,y] of TRAPS){c.fillStyle='#ac854d';c.beginPath();c.moveTo((x+.5)*cell,y*cell+3);c.lineTo((x+.2)*cell,(y+.8)*cell);c.lineTo((x+.8)*cell,(y+.8)*cell);c.closePath();c.fill();}
  if(hero){c.beginPath();c.arc(hero[0]*cell,hero[1]*cell,9,0,Math.PI*2);c.fillStyle='#176762';c.fill();c.strokeStyle='#ffedb8';c.lineWidth=2.7;c.stroke();}
}
