import * as T from '../noesis/vendor/three.module.min.js';
import {fallCameraPosition} from './rail-fall-camera.js';
import {strikeFrame,flightAt,DRAGON_CLEAR_TIME} from './rail-dragon-flight.js';
import {frameAt,offset,routeWith,withBypass,hasCrossing,crossingAt,laneCount,forkAt} from './rail-path.js';

const vector=p=>new T.Vector3(...p);
const BIN=5;
const bucket=z=>Math.floor(z/BIN);

// Occupied volumes are made from consecutive pairs of canted track frames.
// This protects the space BETWEEN samples as well as the exact sample points.
export function railClearance({index,history,count,side}){
  const byZ=new Map(),fork=forkAt(index),split=crossingAt(index);
  const start=index===0?-17:forkAt(index-1)+13,prior=history.slice(0,index);
  const hasSpur=hasCrossing(index),direct=hasSpur?withBypass(prior,index,0):prior;
  const approach=hasSpur?withBypass(prior,index,side):prior;
  function add(box){
    for(let k=bucket(box.min.z);k<=bucket(box.max.z);k++){
      if(!byZ.has(k))byZ.set(k,[]);
      byZ.get(k).push(box);
    }
  }
  function scan(path,from,to,x0=-1.65,x1=1.65,y0=-.49,y1=3.45){
    let previous;
    for(let i=0,steps=Math.ceil((to-from)/1.0);i<=steps;i++){
      const fr=frameAt(from+(to-from)*i/steps,path);
      const face=new T.Box3().setFromPoints([offset(fr,x0,y0),offset(fr,x1,y0),offset(fr,x0,y1),offset(fr,x1,y1)].map(vector));
      if(previous)add(face.clone().union(previous).expandByScalar(.13));
      previous=face;
    }
  }
  function viewLine(a,b,r){
    const origin=vector(a),end=vector(b),steps=Math.max(1,Math.ceil(origin.distanceTo(end)/2));
    let prev=origin;
    for(let i=1;i<=steps;i++){
      const p=origin.clone().lerp(end,i/steps);
      add(new T.Box3().setFromPoints([prev,p]).expandByScalar(r));prev=p;
    }
  }
  function brokenBridge(path,edge,bypassSide=0){
    const f=frameAt(edge,path);
    // The trip starts at the lip, then travels under gravity for 1.45 s.
    // Keep the falling rider, tumbling cart and the line from the outside
    // tracking camera clear even when several branches occupy the same shaft.
    for(let i=0;i<=15;i++){
      const t=i*1.45/15;
      const eye=fallCameraPosition(path,edge,t+.90,bypassSide);
      const cart=f.p.map((v,j)=>v+f.f[j]*(15*t)+(j===1?-4.905*t*t:0));
      const rider=cart.map((v,j)=>v+f.up[j]+f.right[j]*2.65*t+(j===1?2.8*t:0));
      viewLine(eye,cart,1.32);viewLine(cart,rider,1.32);
    }
    for(let i=0;i<=9;i++){
      const t=i*.10,d=edge-16+16*t/.90;
      viewLine(fallCameraPosition(path,edge,t,bypassSide),offset(frameAt(d,path),0,1.0),1.0);
    }
  }
  if(index===0)scan(prior,2,14,-4.7,1.8,-.04,3.7);
  scan(direct,start-2,hasSpur?split+68:fork+1);
  if(hasSpur){
    scan(approach,split-2,fork+1);
    // The camera pulls behind and to the outside while the rider leans in.
    scan(approach,split-20,split+33,side===1?-4.65:-1.9,side===1?1.9:4.65,-.55,3.82);
    brokenBridge(direct,split+5,side);
    const strike=strikeFrame(index,prior),eye=offset(strike,-side*3.65,4,-13.35);
    const point=new T.Vector3();
    for(let i=-10;i<=38;i++){
      const f=i<0?flightAt(strike,side,i/10):i<=18?flightAt(strike,side,i/18):flightAt(strike,side,1,(i-18)/20*DRAGON_CLEAR_TIME);
      // Offsets from nose to the trunk, largest wing span and mobile tail.
      const body=(x,y,z)=>point.set(x,y,z).applyQuaternion(f.rotation).add(f.tip).toArray();
      viewLine(f.tip.toArray(),body(0,.8,12.8),2.05);
      viewLine(body(-8.15,1.45,5.8),body(8.15,1.45,5.8),3.05);
      if(i<=25)viewLine(eye,f.tip.toArray(),1.15);
    }
    viewLine(eye,fallCameraPosition(direct,split+5,1.69,side),1.28);
  }
  for(let lane=0;lane<laneCount(count);lane++){
    const branch=routeWith(approach,index,lane,count);
    scan(branch,fork-1,fork+63);
    brokenBridge(branch,fork+10);
  }
  // Geometric tests below are performed in world coordinates after scale,
  // rotation and translation, so tilted strata cannot slip through on slopes.
  function some(bounds,accept){
    const hi=bucket(bounds.max.z),lo=bucket(bounds.min.z);
    for(let k=lo;k<=hi;k++){
      const list=byZ.get(k);if(!list)continue;
      for(const box of list){
        if(k>lo&&bucket(box.min.z)<k)continue;
        if(box.intersectsBox(bounds)&&(!accept||accept(box)))return true;
      }
    }
    return false;
  }
  const tri=new T.Triangle(),bb=new T.Box3();
  function hits(a,b,c){
    tri.set(a,b,c);bb.setFromPoints([a,b,c]);
    return some(bb,box=>box.intersectsTriangle(tri));
  }
  return {overlaps:box=>some(box),hits};
}

// Excavation is geometric. Cut intersecting shell triangles and retain the
// surrounding stone, recursively refining only the edge of each tunnel mouth.
export function excavate(mesh,clearance){
  mesh.updateWorldMatrix(true,false);
  const g=mesh.geometry;g.computeBoundingBox();
  if(!clearance.overlaps(g.boundingBox.clone().applyMatrix4(mesh.matrixWorld)))return;
  const pos=g.attributes.position,uv=g.attributes.uv,col=g.attributes.color;
  const vertices=Array.from({length:pos.count},(_,i)=>{
    const p=new T.Vector3().fromBufferAttribute(pos,i);
    return {p,w:p.clone().applyMatrix4(mesh.matrixWorld),
      uv:uv?new T.Vector2().fromBufferAttribute(uv,i):null,c:col?new T.Vector3().fromBufferAttribute(col,i):null};
  });
  const positions=[],coords=[],colors=[];
  let changed=false;
  function midpoint(a,b){
    return {p:a.p.clone().lerp(b.p,.5),w:a.w.clone().lerp(b.w,.5),
      uv:a.uv?.clone().lerp(b.uv,.5),c:a.c?.clone().lerp(b.c,.5)};
  }
  function keep(a,b,c,depth){
    if(clearance.hits(a.w,b.w,c.w)){
      changed=true;
      if(depth>=3 || Math.max(a.w.distanceToSquared(b.w),a.w.distanceToSquared(c.w),b.w.distanceToSquared(c.w))<2)return;
      const ab=midpoint(a,b),bc=midpoint(b,c),ca=midpoint(c,a);
      keep(a,ab,ca,depth+1);keep(ab,b,bc,depth+1);keep(ca,bc,c,depth+1);keep(ab,bc,ca,depth+1);return;
    }
    for(const v of [a,b,c]){
      positions.push(v.p.x,v.p.y,v.p.z);
      if(uv)coords.push(v.uv.x,v.uv.y);
      if(col)colors.push(v.c.x,v.c.y,v.c.z);
    }
  }
  const indices=g.index?.array;
  for(let i=0;i<(indices?.length??pos.count);i+=3)keep(vertices[indices?indices[i]:i],vertices[indices?indices[i+1]:i+1],vertices[indices?indices[i+2]:i+2],0);
  if(!changed)return;
  const next=new T.BufferGeometry();next.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  if(uv)next.setAttribute('uv',new T.Float32BufferAttribute(coords,2));
  if(col)next.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  next.computeVertexNormals();mesh.geometry=next;g.dispose();
}
