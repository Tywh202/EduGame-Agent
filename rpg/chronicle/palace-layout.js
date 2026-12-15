// The copyists drew the service lanes in three enclosures. All walk, sight,
// collision and map queries use this single plan in continuous tile units.
export const COLS=49,ROWS=19;
export const ENTRY=[2.5,14.5],EXIT=[46.5,3.5];
export const CHECKS=[[15,5],[31,14],[43,7]];
const grid=Array.from({length:ROWS},(_,y)=>Array.from({length:COLS},(_,x)=>x===0||y===0||x===COLS-1||y===ROWS-1?'#':'.'));
function wall(x1,y1,x2,y2){
  for(let y=y1;y<=y2;y++)for(let x=x1;x<=x2;x++)grid[y][x]='#';
}
for(const [x,gap] of CHECKS){
  wall(x,1,x,ROWS-2);grid[gap][x]='.';grid[gap+1][x]='.';
}
for(const rect of [[1,9,6,9],[5,4,5,8],[4,13,8,13],[8,5,8,11],[11,1,11,4],[11,8,11,14],[16,7,20,7],[19,3,19,5],[19,12,19,17],[22,1,22,9],[22,13,26,13],[25,5,25,11],[28,8,30,8],[32,10,35,10],[34,4,38,4],[35,6,35,8],[37,8,37,15],[40,2,40,7],[40,12,42,12],[44,11,47,11]])wall(...rect);
// Props live at cell centres. Each solid prop occludes vision and movement.
export const PROPS=[
 ['tree',3,4],['tree',4,11],['cart',8,15],['stones',12,6],['crate',11,15],['boulder',6,6],
 ['tree',17,10],['tree',23,11],['stones',20,10],['screen',26,3],['cart',27,15],['crate',29,13],
 ['tree',33,12],['tree',38,6],['cart',39,15],['stones',40,9],['boulder',34,16],['screen',42,5],
 ['tree',45,8],['stones',46,13],['crate',3,16],['brazier',13,4],['lamp',17,4],['lamp',29,16],['lamp',33,15],['lamp',41,6],['brazier',46,5],
 ['tree',2,16],['lamp',3,12],['stones',6,15],['tree',7,3],['boulder',9,3],['screen',14,10],
 ['tree',17,3],['brazier',21,5],['boulder',23,7],['screen',18,15],['lamp',26,9],['tree',30,2],
 ['crate',32,6],['brazier',34,8],['boulder',39,3],['tree',39,13],['screen',45,15],
];
for(const [id,x,y] of PROPS)grid[y][x]='o';
export const TRAPS=[
 ['chimes',7,10],['shards',10,6],['chimes',17,6],['shards',23,14],['chimes',28,11],
 ['shards',34,13],['chimes',39,8],['shards',42,9],
];
export const PLAN=grid.map(r=>r.join(''));
export const POSTS=[
 [[11.5,5.5],[13.5,6.5]],[[26.5,14.5],[28.5,14.5]],[[39.5,7.5],[41.5,8.5]]
];
export const ROUNDS=[
 [[[11.5,5.5],[12.5,5.5],[13.5,5.5]],[[13.5,6.5],[13.5,8.5],[12.5,8.5]]],
 [[[26.5,14.5],[24.5,14.5],[23.5,15.5]],[[28.5,14.5],[29.5,14.5],[29.5,12.5]]],
 [[[39.5,7.5],[38.5,7.5],[38.5,9.5]],[[41.5,8.5],[41.5,7.5],[42.5,7.5]]],
];
export function tile(x,y){return PLAN[Math.floor(y)]?.[Math.floor(x)]??'#';}
export function open(x,y){return tile(x,y)==='.';}
export function fits(x,y,r=.19){
  return open(x-r,y-r)&&open(x+r,y-r)&&open(x-r,y+r)&&open(x+r,y+r);
}
export function visible(a,b){
  const dx=b[0]-a[0],dy=b[1]-a[1],n=Math.ceil(Math.hypot(dx,dy)*9);
  for(let i=1;i<n;i++)if(!open(a[0]+dx*i/n,a[1]+dy*i/n))return false;
  return true;
}
export function route(a,b,maxX=COLS-2){
  const start=[Math.floor(a[0]),Math.floor(a[1])],end=[Math.floor(b[0]),Math.floor(b[1])];
  if(!open(...start)||!fits(b[0],b[1])||end[0]>maxX)return [];
  const idx=(x,y)=>y*COLS+x,first=idx(...start),last=idx(...end);
  if(first===last)return [b];
  const previous=new Int16Array(COLS*ROWS).fill(-1),queue=[first];
  previous[first]=first;
  for(let i=0;i<queue.length;i++){
    const k=queue[i],x=k%COLS,y=Math.floor(k/COLS);
    for(const [dx,dy] of [[1,0],[0,1],[-1,0],[0,-1]]){
      const u=x+dx,v=y+dy,j=idx(u,v);
      if(u>maxX||!open(u,v)||previous[j]!==-1)continue;
      previous[j]=k;queue.push(j);
      if(j===last){
        const result=[];let step=last;
        while(step!==first){result.unshift([step%COLS+.5,Math.floor(step/COLS)+.5]);step=previous[step];}
        result[result.length-1]=b;return result;
      }
    }
  }
  return [];
}
export function sees(actor,hero){
  const dx=hero[0]-actor.p[0],dy=hero[1]-actor.p[1],dist=Math.hypot(dx,dy);
  if(dist>(actor.range??3.7)||!visible(actor.p,hero))return false;
  return dist<.9||Math.abs(Math.atan2(Math.sin(Math.atan2(dy,dx)-actor.angle),Math.cos(Math.atan2(dy,dx)-actor.angle)))<.53;
}
