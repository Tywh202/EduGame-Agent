// World units are metres. Positive route distance points down the mine (-Z).
export const GAUGE = 1.38;
export const DRAGON_CONTACT_DELAY = .76;
export const WHEEL_RADIUS = .27;
export const AXLE_SPACING = 1.42;
export const hasCrossing = index => index===1 || index===3;
export const crossingAt = index => forkAt(index)-55;
export function withBypass(path,index,side){
  return path.map((entry,i)=>i===index-1?{...entry,bypass:side}:entry);
}
export const forkAt = i => 105 + i * 125;
export const clamp = (x,lo=0,hi=1) => Math.max(lo,Math.min(hi,x));
export const ease = t => { t=clamp(t); return t*t*(3-2*t); };
const smoothSpur=t=>{t=clamp(t);return t*t*t*(10+t*(-15+6*t));};
export const mix = (a,b,t) => a+(b-a)*t;
export function laneCount(options){return Math.max(4,options);}
export function routeWith(history, index, lane, count=4) {
  return [...history.slice(0,index),{lane,count:laneCount(count)}];
}
function forkOffset(distance, index, chosen) {
  if(!chosen)return [0,0];
  const spread=(chosen.lane-(chosen.count-1)/2), d=distance-forkAt(index);
  if(d<=0)return [0,0];
  // The divergence has zero initial slope. Beyond the portal the path keeps
  // its displacement permanently, making the next fork part of THIS branch.
  const lateral=28*ease(d/42);
  // In the switch fan the rails share one grade. An adjacent rail must
  // clear the full wagon width before it starts climbing above this one.
  const elevation=[2.2,-5.4,3.9,-4.4,5.6][index]*ease((d-14)/30);
  return [spread*lateral,spread*elevation];
}
// Each crest has its own run-in and drop. A smooth profile keeps the wheelsets
// tangent to the rails through the crest instead of snapping the camera pitch.
const profile=[
  [0,0],[15,0],[45,6],[78,-7],[105,0],[138,11],[169,-8],[205,-13],[236,2],
  [268,16],[301,4],[337,-15],[364,-6],[389,5],[412,-10],[446,-3],[478,12],
  [502,2],[529,-14],[552,-9],[582,11],[615,17],[642,10],[665,14],
];
function height(d){
  let i=1;while(i<profile.length-1&&d>profile[i][0])i++;
  const [a,low]=profile[i-1],[b,high]=profile[i];
  return mix(low,high,ease((d-a)/(b-a)));
}
const naturalGrade=d=>height(d)+ease((d-15)/33)*1.5*Math.sin(d*.085);
function railGrade(d){
  const i=Math.round((d-forkAt(0))/125);
  if(i<0 || i>4)return naturalGrade(d);
  const fork=forkAt(i),run=d-fork;
  // Build a level switch plate through every frog. At an acute angle
  // two wheelsets cross the same steel at different route distances.
  // A shared height is essential until the full wagon has cleared it.
  const weight=run<0?ease((run+15)/13):1-ease((run-14)/16);
  return mix(naturalGrade(d),naturalGrade(fork),weight);
}
const naturalX=d=>ease((d-15)/33)*(7.6*Math.sin((d-26)*.042)+2.9*Math.sin(d*.076));
export function spine(d, history=[]) {
  let x=naturalX(d);
  let y=railGrade(d);
  // The salvage switches were built on straight bridge decks. A low constant
  // grade keeps the far portal visible at cab height. Ease back into the
  // original mine contours before the next four-way junction.
  const sector=d<300?1:3,bridge=crossingAt(sector),run=d-bridge;
  if(run>-44 && run<54){
    const weight=run<0?ease((run+44)/25):1-ease((run-31)/23);
    x=mix(x,naturalX(bridge)+.035*run,weight);
    y=mix(y,railGrade(bridge)+.055*run,weight);
  }
  for(let i=0;i<history.length;i++){
    const [dx,dy]=forkOffset(d,i,history[i]);x+=dx;y+=dy;
    if(history[i].bypass && hasCrossing(i+1)){
      const run=d-crossingAt(i+1);
      x+=history[i].bypass*18.5*smoothSpur(run/25);
      y+=3.0*smoothSpur((run-10)/22);
    }
  }
  return [x,y,-d];
}
const unit = a => {const n=Math.hypot(...a);return a.map(v=>v/n);};
const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export function frameAt(d,history) {
  const p=spine(d,history), a=spine(d-.16,history), b=spine(d+.16,history);
  const f=unit(b.map((v,i)=>v-a[i]));
  const raw=unit([-f[2],0,f[0]]);
  const up=cross(raw,f);
  const section=Math.round((d-forkAt(0))/125);
  const atSwitch=section>=0 && section<5?Math.abs(d-forkAt(section)):100;
  const bank=ease((atSwitch-4)/10)*clamp((a[0]+b[0]-2*p[0])/.0256*1.9,-.18,.18);
  const right=raw.map((v,i)=>v*Math.cos(bank)+up[i]*Math.sin(bank));
  return {p,f,right,up:cross(right,f)};
}
export function offset(frame,x,y=0,z=0) {
  return frame.p.map((v,i)=>v+frame.right[i]*x+frame.up[i]*y+frame.f[i]*z);
}
export function wheelPoints(distance,history) {
  return [-AXLE_SPACING/2, AXLE_SPACING/2].map(delta=>{
    const frame=frameAt(distance+delta,history);
    return [{...frame,contact:offset(frame,-GAUGE/2),center:offset(frame,-GAUGE/2,WHEEL_RADIUS)},
            {...frame,contact:offset(frame,GAUGE/2),center:offset(frame,GAUGE/2,WHEEL_RADIUS)}];
  });
}
export function noise(i,s=0){const n=Math.sin(i*127.1+s*91.7)*43758.5453;return n-Math.floor(n);}
