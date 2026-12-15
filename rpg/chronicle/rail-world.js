import * as T from '../noesis/vendor/three.module.min.js';
import {frameAt,offset,routeWith,forkAt,laneCount,GAUGE,noise,clamp,ease,mix,spine,hasCrossing,crossingAt,withBypass,DRAGON_CONTACT_DELAY} from './rail-path.js';
import {landmarkSet} from './rail-landmarks.js';
import {railClearance,excavate} from './rail-clearance.js';
import {finish} from './rail-surface.js';
import {wreckClearance} from './rail-wreck.js';

const V=a=>new T.Vector3(...a), up=new T.Vector3(0,1,0);
const cube=new T.BoxGeometry(1,1,1), stone=new T.IcosahedronGeometry(1,1), diamond=new T.OctahedronGeometry(1,0);
const colors=[0xe4aa6c,0x67c8b2,0xe17b66,0x96acdf,0xbed687];
const signalPaint=[0xf4bd6c,0x65c7de,0x9ed17c,0xde99c2,0xaacde1,0xc0c1c7];
const make=(color,metalness=0,roughness=.8)=>new T.MeshStandardMaterial({color,metalness,roughness});
const tracks={rail:make(0x99a9b0,.75,.29),web:make(0x4a5054,.58,.49),tie:make(0x785039),beam:make(0x875c43),
  dark:make(0x383e44,.5),brass:make(0xba8453,.64,.47),rock:make(0x475461),mineral:make(0x75aeae,.3,.31),
  soil:make(0x464347),ore:make(0x8b6e65),rope:make(0x4d3a2e)};
const lamps=new T.MeshBasicMaterial({color:0xffc580});
const glyphTextures=new Map();
export function panorama(group,texture,row,center,radius,height,rotation=0){
  const geo=new T.CylinderGeometry(radius,radius,height,80,1,true);
  const mat=new T.ShaderMaterial({side:T.BackSide,transparent:true,depthWrite:false,
    uniforms:{art:{value:texture},atlas:{value:(2-row)/3},sky:{value:row===2?1:0}},
    vertexShader:'varying vec2 tex;void main(){tex=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`
      uniform sampler2D art;uniform float atlas;uniform float sky;varying vec2 tex;
      void main(){
        float y=tex.y*(1.+sky*.8);
        vec3 ink=texture2D(art,vec2(tex.x,atlas+.0014+clamp(y,0.,1.)*.3305)).rgb;
        float edge=smoothstep(0.,.15,y)*(1.-smoothstep(.73,1.,y));
        gl_FragColor=vec4(ink,edge*(.76+sky*.24));
        #include <colorspace_fragment>
      }`});
  mat.color=new T.Color(row===2?0x93b1a5:0x345065);
  const mesh=new T.Mesh(geo,mat);mesh.position.fromArray(center);mesh.rotation.y=rotation;mesh.userData.geometry=mesh.userData.material=true;group.add(mesh);
  mesh.renderOrder=-5;
}
const lanternsNow=[];
function lampHalos(group){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(lanternsNow.flat(),3));
  const m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:'void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=clamp(500./max(.1,-p.z),4.,95.);}',
    fragmentShader:'void main(){float r=length(gl_PointCoord-.5)*2.;float a=pow(max(0.,1.-r),3.);gl_FragColor=vec4(1.,.46,.12,a*.58);}'});
  const dots=new T.Points(g,m);dots.userData.geometry=dots.userData.material=true;group.add(dots);
}
function signTexture(letter,color){
  const key=letter+color;if(glyphTextures.has(key))return glyphTextures.get(key);
  const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
  const g=canvas.getContext('2d');g.fillStyle='#172528';g.fillRect(0,0,128,128);
  const hue='#'+color.toString(16).padStart(6,'0');g.strokeStyle=hue;g.lineWidth=6;g.strokeRect(5,5,118,118);
  g.fillStyle=hue;g.font='bold 91px Georgia,serif';g.textAlign='center';g.textBaseline='middle';g.fillText(letter,64,68);
  for(const x of [13,115])for(const y of [13,115]){g.beginPath();g.arc(x,y,2.4,0,Math.PI*2);g.fill();}
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
  const mat=new T.MeshBasicMaterial({map:tex,side:T.DoubleSide});glyphTextures.set(key,mat);return mat;
}
export function disposeWorld(group){
  group.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.userData.geometry)o.geometry?.dispose();
    if(o.userData.material)o.material?.dispose();});group.clear();
}
function batch(group,clearance=null,railHardware=!clearance){
  const batches=new Map(),tmp=new T.Object3D(),q=new T.Quaternion(),scale=new T.Vector3();
  const one=(geo,mat,pos,orientation,sizes)=>{
    tmp.position.copy(pos);tmp.quaternion.copy(orientation);tmp.scale.fromArray(sizes);tmp.updateMatrix();
    if(clearance){
      if(!geo.boundingBox)geo.computeBoundingBox();
      if(clearance.overlaps(geo.boundingBox.clone().applyMatrix4(tmp.matrix)))return;
    }
    let entry=batches.get(mat);if(!entry){entry=new Map();batches.set(mat,entry);}
    if(!entry.has(geo))entry.set(geo,[]);
    entry.get(geo).push(tmp.matrix.clone());return true;
  };
  return {
    box:(pos,sz,m=tracks.beam,rotation=0)=>one(cube,m,V(pos),q.setFromAxisAngle(up,rotation),sz),
    rock:(pos,sz,m=tracks.rock,rotation=0)=>one(stone,m,V(pos),q.setFromEuler(new T.Euler(rotation*.65,rotation,.17)),sz),
    gem:(pos,sz,m=tracks.mineral,rotation=0)=>one(diamond,m,V(pos),q.setFromEuler(new T.Euler(.14,rotation,rotation*.4)),sz),
    beam:(a,b,width,depth,m=tracks.beam)=>{
      const start=V(a),end=V(b);scale.subVectors(end,start);
      const length=scale.length();if(length<1e-5)return;
      const dir=scale.normalize();let right=new T.Vector3().crossVectors(up,dir);
      if(right.lengthSq()<.0001)right.set(1,0,0);else right.normalize();
      const normal=new T.Vector3().crossVectors(dir,right);
      q.setFromRotationMatrix(new T.Matrix4().makeBasis(right,normal,dir));
      one(cube,m,start.lerp(end,.5),q,[width,depth,length+.012]);
    },
    done:()=>{for(const [material,entries] of batches)for(const [geo,rows] of entries){
      const mesh=new T.InstancedMesh(geo,material,rows.length);rows.forEach((row,i)=>mesh.setMatrixAt(i,row));
      mesh.computeBoundingSphere();mesh.userData.structure=true;mesh.userData.railHardware=railHardware;mesh.userData.wreckAdjacent=railHardware && Boolean(clearance);group.add(mesh);
    }},
  };
}
const ring=[[-1,0],[-1.12,.28],[-1.02,.62],[-.81,.87],[-.38,1.04],[.05,1.11],[.52,.99],[.86,.83],[1.12,.43],[1,0]];
function cavern(group,path,start,end,wide,high,stoneTexture,key) {
  const positions=[],uv=[],tints=[];
  const ground=[],groundUV=[],groundTints=[];
  const divisions=Math.max(2,Math.ceil((end-start)/3));
  let old=null;
  for(let i=0;i<=divisions;i++){
    const d=start+(end-start)*i/divisions,fr=frameAt(d,path);
    const wall=ring.map(([x,y],j)=>offset(fr,x*wide*(.90+noise(i+key,j)*.18),y*high+(noise(i+2*key,j)-.5)*.53-.42));
    // Make one closed, excavated cross section. Both wall feet are shared
    // by the rock floor, down to the drainage gutters and the railbed.
    const width=wide;
    wall.push(offset(fr,width*.81,-1.14),offset(fr,width*.67,-1.58),
      offset(fr,1.48,-1.12),offset(fr,0,-1.09),offset(fr,-1.48,-1.12),
      offset(fr,-width*.67,-1.58),offset(fr,-width*.81,-1.14),wall[0]);
    if(old){
      for(let k=0;k<wall.length-1;k++){
        const q=[old[k],old[k+1],wall[k+1],wall[k]];
        const span=V(wall[k]).distanceTo(V(wall[k+1]))*.42,tc=[[0,0],[span,0],[span,1],[0,1]];
        for(const ii of [0,2,1,0,3,2]){
          const floor=k>=ring.length-1;
          (floor?ground:positions).push(...q[ii]);(floor?groundUV:uv).push(...tc[ii]);
          const shade=.56+noise(i+key,k+ii*.25)*.26;
          (floor?groundTints:tints).push(shade*.90,shade*.99,shade*1.03);
        }
      }
    }
    old=wall;
  }
  const mat=new T.MeshStandardMaterial({color:0xabbaae,map:stoneTexture,vertexColors:true,side:T.DoubleSide,roughness:1});
  for(const [p,u,c,isGround] of [[positions,uv,tints,false],[ground,groundUV,groundTints,true]]){
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(u,2));geo.setAttribute('color',new T.Float32BufferAttribute(c,3));geo.computeVertexNormals();
    const mesh=new T.Mesh(geo,mat);mesh.name=isGround?'Continuous tunnel floor':'Excavated mine walls';
    mesh.userData.tunnelFloor=isGround;mesh.userData.geometry=true;mesh.userData.material=!isGround;group.add(mesh);
  }
}
// Build the portal, its hillside and the bore as a single stone shell. The
// front arch shares its inner vertices with the tunnel wall, and its legs
// reach the bottom of the ravine. An isolated boulder never stands in for
// the crown. The facade is beyond the point where the four routes separate.
function stonePortal(group,path,from,to,texture,seed){
  const pos=[],uv=[],tints=[];
  function quad(a,b,c,d,tone,w=1,h=1){
    for(const [v,u,t] of [[a,0,0],[b,w,0],[c,w,h],[a,0,0],[c,w,h],[d,0,h]]){
      pos.push(...v);uv.push(u,t);tints.push(tone,tone*.95,tone*.86);
    }
  }
  function section(d,depth){
    const f=frameAt(d,path),inner=[],trim=[],outer=[];
    for(let k=0;k<ring.length;k++){
      const [x,y]=ring[k],rough=noise(k,seed)-.5;
      inner.push(offset(f,x*(3.8+rough*.15),y*5.6-.64));
      trim.push(offset(f,x*4.67,y*6.55-.68));
      // Rock shoulders widen into the hillside behind the dressed face.
      outer.push(offset(f,x*(7.5+.21*depth+.7*rough),y*(8.2+.09*depth)+rough*.8-1));
    }
    const feet=[0,ring.length-1].map(k=>{
      const sign=k===0?-1:1,foot=outer[k].slice(),inside=inner[k].slice();
      foot[0]+=sign*(2.5+depth*.08);foot[1]=inside[1]=f.p[1]-50;
      return {foot,inside};
    });
    return {inner,trim,outer,feet,floor:[offset(f,-3.8,-1.32),offset(f,3.8,-1.32)]};
  }
  let last;
  const slices=Math.ceil((to-from)/2.3);
  for(let i=0;i<=slices;i++){
    const depth=(to-from)*i/slices,now=section(from+depth,depth);
    for(let k=0;k<ring.length-1;k++){
      if(!last){
        quad(now.inner[k],now.trim[k],now.trim[k+1],now.inner[k+1],.82+.15*noise(k,seed),1,1);
        quad(now.trim[k],now.outer[k],now.outer[k+1],now.trim[k+1],.51+.13*noise(k,seed+2),2,1);
      }else{
        quad(last.inner[k],last.inner[k+1],now.inner[k+1],now.inner[k],.54+.08*noise(k,i),1.2,1);
        quad(last.outer[k],now.outer[k],now.outer[k+1],last.outer[k+1],.47+.09*noise(k,i+9),2,1);
      }
    }
    for(let j=0;j<2;j++){
      const k=j===0?0:ring.length-1,foot=now.feet[j];
      if(!last)quad(now.inner[k],now.outer[k],foot.foot,foot.inside,.64,2,12);
      else{
        quad(last.outer[k],now.outer[k],foot.foot,last.feet[j].foot,.53,1,12);
        quad(last.inner[k],last.feet[j].inside,foot.inside,now.inner[k],.48,1,12);
      }
    }
    if(last)quad(last.floor[0],last.floor[1],now.floor[1],now.floor[0],.55,2.3,1);
    last=now;
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(tints,3));g.computeVertexNormals();
  const m=new T.Mesh(g,new T.MeshStandardMaterial({map:texture,color:0xafaba4,vertexColors:true,side:T.DoubleSide,roughness:1}));
  m.name='Excavated stone portal';m.userData.geometry=m.userData.material=true;group.add(m);
}
function shaft(group,b,fr,texture,index){
  // A continuous excavated cavern connects the five tunnel mouths. Bands of
  // strata extend below the trestles, so the camera can follow a body into the shaft.
  const pos=[],uv=[],colors=[],rings=[];
  const tiers=[[-57,.23],[-42,.47],[-28,.70],[-10,.94],[2,1],[12,.96],[22,.69],[27,.28],[28,.012]];
  const segs=39;
  const width=[1,.88,1.07,.78,1.17][index],depth=[1,1.14,.83,1.30,.91][index];
  for(const [row,[y,rad]] of tiers.entries()){
    const ring=[];
    for(let i=0;i<=segs;i++){
      const k=i%segs,a=k/segs*Math.PI*2,grain=1+.052*Math.sin(3*a)+.044*noise(k,index+3);
      ring.push(offset(fr,Math.cos(a)*63*rad*grain*width,y*depth+(noise(k,row+88)-.5)*2.3,12+Math.sin(a)*70*rad*grain));
    }rings.push(ring);
  }
  for(let y=0;y<rings.length-1;y++)for(let i=0;i<segs;i++){
    const corners=[rings[y][i],rings[y][i+1],rings[y+1][i+1],rings[y+1][i]];
    for(const j of [0,1,2,0,2,3]){
      pos.push(...corners[j]);uv.push((i+(j===1||j===2?1:0))*1.32,y+(j>=2?1:0));
      const base=.46+noise(i,y)*.25;colors.push(base*.84,base*.99,base*1.02);
    }
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
  const wall=new T.Mesh(geo,new T.MeshStandardMaterial({color:0xb4c8c8,map:texture,emissive:0x849899,emissiveMap:texture,emissiveIntensity:.67,vertexColors:true,side:T.DoubleSide,roughness:1,fog:false}));
  wall.userData.material=wall.userData.geometry=true;group.add(wall);
  for(let k=0;k<16;k++){
    const x=-40+k*5.5,z=24+Math.sin(k*1.7)*6;
    b.beam(offset(fr,x,20,z-15),offset(fr,x,10-noise(k,44)*8,z-8),.068,.067,tracks.rope);
    if(k%3===0)lantern(b,offset(fr,x,10-noise(k,44)*8,z-8),1.6);
  }
  // A watercourse and scattered mineral deposits give a readable bottom far below the broken rails.
  for(let k=0;k<23;k++){
    const x=Math.sin(k*.30)*5-3,z=-7+k*1.9;
    b.beam(offset(fr,x,-34,z),offset(fr,Math.sin((k+1)*.30)*5-3,-34,z+1.95),2.4,.13,tracks.mineral);
  }
}
function lay(b,path,start,end,viaduct){
  for(let d=start;d<end-.01;d+=1.25){
    const a=frameAt(d,path),c=frameAt(Math.min(end,d+1.25),path);
    for(const side of [-1,1]){
      const x=side*GAUGE/2;
      b.beam(offset(a,x,-.042),offset(c,x,-.042),.093,.084,tracks.rail);
      b.beam(offset(a,x,-.15),offset(c,x,-.15),.071,.14,tracks.web);
      b.beam(offset(a,x,-.22),offset(c,x,-.22),.16,.046,tracks.web);
    }
  }
  for(let d=Math.ceil(start/.86)*.86;d<end;d+=.86){
    const f=frameAt(d,path);
    b.beam(offset(f,-1.04,-.34),offset(f,1.04,-.34),.23,.16,tracks.tie);
  }
  for(let d=Math.ceil(start/4.30)*4.30;d<end;d+=4.30){
    const f=frameAt(d,path),f2=frameAt(Math.min(d+4.3,end),path);
    for(const side of [-1,1]){
      const x=side*.78;
      b.beam(offset(f,x,-.54),offset(f2,x,-.54),.18,.24,tracks.beam);
      if(viaduct){
        b.beam(offset(f,side*.76,-.45),offset(f,side*1.30,-6.6),.19,.20,tracks.beam);
        b.beam(offset(f,side*.92,-1.4),offset(f2,side*1.14,-4.7),.12,.15,tracks.beam);
      }
    }
  }
}

// The two main girders and the deck travel with each span when the dragon
// strikes. The escape branch has its own continuous pair of stringers.
function bridgeTrack(b,path,start,end){
  lay(b,path,start,end,true);
  for(let d=start;d<end-.01;d+=1.45){
    const a=frameAt(d,path),e=frameAt(Math.min(d+1.45,end),path);
    b.beam(offset(a,0,-.50),offset(e,0,-.50),2.27,.19,tracks.tie);
    for(const side of [-1,1]){
      b.beam(offset(a,side*1.03,-.70),offset(e,side*1.03,-.70),.19,.45,tracks.dark);
      b.beam(offset(a,side*1.03,-.91),offset(e,side*1.03,-.91),.27,.10,tracks.brass);
      b.beam(offset(a,side*1.03,-.91),offset(e,side*1.03,-1.76),.12,.14,tracks.beam);
      b.beam(offset(a,side*1.03,-1.76),offset(e,side*1.03,-1.76),.19,.18,tracks.dark);
    }
  }
}

function bridgePier(b,f,depth){
  for(const side of [-1,1]){
    const foot=offset(f,side*1.26,-.85);foot[1]-=depth;
    b.beam(foot,offset(f,side*.97,-.77),.56,.68,tracks.beam);
    b.box(foot,[1.65,1.4,1.72],tracks.rock);
  }
  for(let y=1.5;y<depth-1;y+=4){
    b.beam(offset(f,-1,-y),offset(f,1,-Math.min(y+4,depth)),.20,.20,tracks.brass);
    b.beam(offset(f,1,-y),offset(f,-1,-Math.min(y+4,depth)),.20,.20,tracks.beam);
  }
}

// A single continuous rock valley supports the two bridge abutments. Its
// cross sections go behind both banks and close across the ravine bottom.
function bridgeRavine(group,path,split,texture){
  const stations=[[-91,31],[-66,23],[-47,16],[-33,6],[-27,-1],[-22,-11],[-15,-27],[0,-38],
                  [15,-29],[22,-12],[27,-1],[33,6],[47,16],[66,23],[91,31]];
  const pos=[],tint=[],uv=[],indices=[],columns=67;
  for(let i=0;i<=52;i++){
    const run=-56+i*2.6,center=spine(split+run,path);
    const depth=ease((run+42)/27)*(1-ease((run-23)/18));
    let station=1;
    for(let k=0;k<columns;k++){
      const localX=mix(-91,91,k/(columns-1));
      while(station<stations.length-1 && localX>stations[station][0])station++;
      const [west,y0]=stations[station-1],[east,y1]=stations[station];
      const valley=mix(y0,y1,(localX-west)/(east-west)),rough=ease(Math.abs(localX)/37);
      const x=center[0]+localX,z=center[2];
      const strata=Math.sin(localX*.15+run*.084)*.64+Math.sin(localX*.073-run*.15)*.67+.25*(noise(i,k)-.5);
      // The same Z station is shared by the entire cross section. Extruding
      // wide banks along a tight rail tangent folds their faces over each
      // other and exposes their dark underside from the passing carriage.
      const y=center[1]+(valley<0?mix(-2.1,valley,depth):valley)+rough*strata;
      pos.push(x,y,z);uv.push((x+y*.31)*.30,-z*.30);
      const tone=.64+.09*Math.sin(y*.51+x*.06)+.05*noise(i,k);
      tint.push(tone*.88,tone*.96,tone);
      if(i&&k){
        const now=i*columns+k,upper=now-columns;
        indices.push(upper-1,upper,now,upper-1,now,now-1);
      }
    }
  }
  const g=new T.BufferGeometry();g.setIndex(indices);g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(tint,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();
  const material=new T.MeshStandardMaterial({color:0xa5aaab,map:texture,vertexColors:true,roughness:1,side:T.DoubleSide});
  const mesh=new T.Mesh(g,material);mesh.name='Switch ravine and abutments';mesh.userData.geometry=mesh.userData.material=true;group.add(mesh);
}
function lantern(b,pos,scale=1){
  const [x,y,z]=pos,s=scale;
  if(!b.box([x,y,z],[.27*s,.45*s,.27*s],lamps))return;
  lanternsNow.push([x,y,z]);
  for(const h of [-.28,.28])b.box([x,y+h*s,z],[.41*s,.08*s,.41*s],tracks.dark);
  for(const i of [-1,1])for(const k of [-1,1])b.box([x+.17*i*s,y,z+.17*k*s],[.032*s,.60*s,.032*s],tracks.dark);
}
function truss(b,f,w,h,withLamp=true){
  for(const side of [-1,1]){
    const x=side*w;
    b.beam(offset(f,x,-2.00),offset(f,x,h),.30,.29);
    b.beam(offset(f,x,h-1.8),offset(f,x-side*1.18,h-.05),.22,.20);
    b.box(offset(f,x,1.2),[.38,.13,.39],tracks.iron||tracks.dark);
  }
  b.beam(offset(f,-w-.32,h),offset(f,w+.32,h),.38,.38);
  if(withLamp){const p=offset(f,w-.85,h-.78);b.beam(offset(f,w-.85,h),p,.048,.048,tracks.dark);lantern(b,p);}
}
function saltGallery(b,path,fork){
  const arch=[[-4.1,-1.7],[-4.1,2.55],[-2.40,4.35],[0,4.98],[2.40,4.35],[4.1,2.55],[4.1,-1.7]];
  let old;
  for(let d=fork-38;d<=fork-11;d+=5){
    const f=frameAt(d,path),ring=arch.map(([x,y])=>offset(f,x,y));
    for(let i=1;i<ring.length;i++)b.beam(ring[i-1],ring[i],.32,.42,tracks.beam);
    if(old)for(const i of [1,2,3,4,5])b.beam(old[i],ring[i],.15,.14,tracks.dark);
    for(const side of [-1,1]){
      const hanger=offset(f,side*2.70,3.27);
      b.beam(offset(f,side*2.70,4.0),hanger,.09,.09,tracks.brass);lantern(b,hanger,1.20);
    }
    old=ring;
  }
}
function signalRack(group,b,entries,clearance){
  const points=entries.map(({fr,rise=0})=>V(offset(fr,0,4.3+rise)));
  const spread=new T.Box3().setFromPoints(points);
  const safeHeight=(lo,hi)=>!clearance.overlaps(new T.Box3(lo,hi));
  const leftX=spread.min.x-4.7,rightX=spread.max.x+4.7;
  const cablesZ=points.map(p=>p.z),minZ=Math.min(...cablesZ)-2.1,maxZ=Math.max(...cablesZ)+2.1;
  let wireY=spread.max.y+3.3;
  while(!safeHeight(new T.Vector3(leftX-2,wireY-5.1,minZ),new T.Vector3(rightX+2,wireY+1.3,maxZ)))wireY+=1;
  const foundation=Math.min(...entries.map(({fr})=>fr.p[1]))-30;
  const ordered=points.map((point,i)=>({point,i})).sort((a,c)=>a.point.x-c.point.x);
  // Both towers stand outside the rail fan. Each is checked as one sweep,
  // including its cross braces and anchors, before any metal is fabricated.
  const anchors=[-1,1].map(side=>{
    const p=side<0?ordered[0].point:ordered.at(-1).point;
    let x=side<0?leftX:rightX;
    while(!safeHeight(new T.Vector3(x-2.4,foundation-2,p.z-2.1),new T.Vector3(x+2.4,wireY+1.6,p.z+2.1)))x+=side*2;
    return new T.Vector3(x,wireY+1,p.z);
  });
  for(const p of anchors){
    for(const dz of [-.76,.76]){
      b.beam([p.x-.67,foundation,p.z+dz],[p.x-.50,p.y,p.z+dz],.26,.29,tracks.dark);
      b.beam([p.x+.67,foundation,p.z+dz],[p.x+.50,p.y,p.z+dz],.26,.29,tracks.dark);
      for(let y=foundation;y<p.y-.7;y+=3.5){
        const top=Math.min(y+3.5,p.y);
        b.beam([p.x-.50,y,p.z+dz],[p.x+.50,top,p.z+dz],.13,.14,tracks.brass);
        b.beam([p.x+.50,y,p.z+dz],[p.x-.50,top,p.z+dz],.13,.14,tracks.dark);
      }
    }
    b.box([p.x,p.y,p.z],[1.7,.34,2.0],tracks.brass);
    b.box([p.x,foundation,p.z],[3.2,1.9,3.2],tracks.rock);
    lantern(b,[p.x,p.y+.53,p.z],1.15);
  }
  const [left,right]=anchors;
  const wireHeight=x=>wireY+1-1.9*(1-Math.pow((2*x-left.x-right.x)/(right.x-left.x),2));
  const hangers=ordered.map(({point,i})=>{
    const top=wireHeight(point.x),x=point.x,z=point.z;
    // The panel, the bridle and the chain get one continuous vertical slot,
    // even when a second branch passes higher than the labelled branch.
    while(!safeHeight(new T.Vector3(x-.95,point.y-.93,z-.95),new T.Vector3(x+.95,top+.36,z+.95)))point.y+=.55;
    const sign=new T.Mesh(new T.PlaneGeometry(1.30,1.30),signTexture(entries[i].label,entries[i].color));
    sign.position.copy(point);sign.lookAt(point.clone().sub(V(entries[i].fr.f)));
    sign.userData.geometry=true;sign.userData.railLabel=entries[i].label;group.add(sign);
    const collar=[x,point.y+1.12,z];
    b.beam([x,top,z],collar,.075,.075,tracks.brass);
    for(const hand of [-1,1]){
      const attach=sign.localToWorld(new T.Vector3(hand*.54,.60,0)).toArray();
      b.beam(collar,attach,.06,.06,tracks.brass);
    }
    b.box([x,top,z],[.30,.23,.23],tracks.brass);
    return new T.Vector3(x,top,z);
  });
  const nodes=[left,...hangers,right];
  for(let i=1;i<nodes.length;i++){
    const a=nodes[i-1],c=nodes[i],pieces=Math.ceil(a.distanceTo(c)/3);let start=a;
    for(let j=1;j<=pieces;j++){
      const end=a.clone().lerp(c,j/pieces);end.y=wireHeight(end.x);
      b.beam(start.toArray(),end.toArray(),.17,.17,tracks.dark);
      b.beam([start.x,start.y+.26,start.z],[end.x,end.y+.26,end.z],.11,.11,tracks.brass);start=end;
    }
  }
  return points.map(p=>p.toArray());
}
function ballast(group,b,path,start,end,seed,texture){
  // A cut railbed follows the same tangent and cant as the wheelsets.
  // Below steep curves a rotated six-metre boulder is never a safe foundation.
  const xyz=[],uv=[],cuts=Math.max(1,Math.ceil((end-start)/1.6));
  let previous;
  for(let i=0;i<=cuts;i++){
    const fr=frameAt(start+(end-start)*i/cuts,path);
    const strip=[[-3.9,-1.83],[-1.40,-1.14],[1.40,-1.14],[3.9,-1.83]].map(([x,y])=>offset(fr,x,y));
    if(previous)for(let k=0;k<3;k++){
      const quad=[previous[k],previous[k+1],strip[k+1],strip[k]],tc=[[k,i-1],[k+1,i-1],[k+1,i],[k,i]];
      for(const j of [0,1,2,0,2,3]){xyz.push(...quad[j]);uv.push(tc[j][0],tc[j][1]*.45);}
    }
    previous=strip;
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals();
  const bed=new T.Mesh(geo,new T.MeshStandardMaterial({map:texture,color:0x695b54,roughness:1,side:T.DoubleSide}));
  bed.userData.geometry=bed.userData.material=true;group.add(bed);
  for(let d=start;d<end;d+=2.7){
    const f=frameAt(d,path);
    // Dark earth never intersects the wheel flanges or the steel rail heads.
    for(const side of [-1,1]){
      const n=noise(d,seed+side),x=side*(2+n*2.5);
      b.rock(offset(f,x,-1.42+n*.52),[.50+n*.75,.35+n,.76+n],tracks.ore,n*3);
      if(n>.72)b.gem(offset(f,x,-1.17),[.26,.88,.30],tracks.mineral,n*.42);
    }
  }
}
export function makeRailWorld({index,history,count,broken,stoneTexture,vistas,side}){
  const clearance=railClearance({index,history,count,side});
  const group=new T.Group(),b=batch(group,clearance),rails=batch(group),fork=forkAt(index);
  lanternsNow.length=0;
  for(const [k,m] of Object.entries(tracks)){
    if(['rock','ore','soil'].includes(k)){m.map=stoneTexture;m.bumpMap=stoneTexture;m.bumpScale=.16;m.needsUpdate=true;}
    else if(!m.map)finish(m,['beam','tie','rope'].includes(k)?'timber':'steel');
  }
  const start=index===0?-17:forkAt(index-1)+13;
  const prior=history.slice(0,index),crossing=hasCrossing(index),split=crossingAt(index);
  const before=crossing?withBypass(prior,index,side):prior;
  const highway=crossing?withBypass(prior,index,0):before;
  const rockHue=colors[index%5];
  const failedBranch=Number.isInteger(broken);
  const neighboring=failedBranch?batch(group,wreckClearance(routeWith(before,index,broken,count),fork+10),true):rails;
  if(crossing){
    // A spur leaves the centre line above the chasm. Its far end stays on its
    // own alignment. Only the main bridge has joints which can be torn apart.
    cavern(group,highway,start,split-30,5.8,7.1,stoneTexture,index*11);
    ballast(group,b,highway,start,split-29,index,stoneTexture);
    lay(rails,highway,start,split-27,false);
    bridgeTrack(rails,highway,split-27,split+5);
    bridgeTrack(rails,highway,split+19.4,split+38);
    lay(rails,highway,split+38,split+66,false);
    bridgeTrack(rails,before,split,fork);
    bridgeRavine(group,highway,split,stoneTexture);
    // The intact railway continues into a visible mine mouth on the far
    // abutment. The end of the physical track is deep inside the bore.
    stonePortal(group,highway,split+37,split+68,stoneTexture,31+index);
    for(const run of [39,44,51,59,65]){
      const f=frameAt(split+run,highway);
      truss(b,f,3.25,4.65);
      lantern(b,offset(f,-2.70,2.05),1.30);
    }
    for(const [path,runs] of [[highway,[-17,-4,22,32]],[before,[15,26,38,48]]]){
      for(const run of runs)bridgePier(rails,frameAt(split+run,path),38);
    }
    for(let d=start+2;d<split-28;d+=10)truss(b,frameAt(d,highway),4.2,4.9);
    const divertFrame=frameAt(split+15,before);
    const signPost=offset(divertFrame,side*2.40,1.65);
    b.beam(offset(divertFrame,side*2.40,-1.80),signPost,.17,.17,tracks.brass);
    b.beam(offset(divertFrame,side*.93,-1.00),offset(divertFrame,side*2.40,-1.18),.24,.22);
    const arrow=side<0?'←':'→';
    const spurSign=new T.Mesh(new T.PlaneGeometry(1.52,1.07),signTexture(arrow,0x7ddaca));
    spurSign.position.fromArray(signPost);spurSign.lookAt(V(signPost).sub(V(divertFrame.f)));
    spurSign.userData.railLabel=arrow;spurSign.userData.geometry=true;group.add(spurSign);
    const bridge=[];
    for(let j=0;j<4;j++){
      const lo=split+5+j*3.6,part=new T.Group(),bits=batch(part),pivot=frameAt(lo+1.8,highway).p;
      part.name='Falling bridge span';
      const flight=frameAt(lo+1.8,highway).right.map((v,k)=>k===1?0:v*(-side)*(10.0+.70*j));
      bridgeTrack(bits,highway,lo,lo+3.6);bits.done();
      for(const child of part.children)child.position.fromArray(pivot).negate();
      part.position.fromArray(pivot);group.add(part);bridge.push({part,pivot,flight,j});
    }
    group.userData.collapse=age=>{
      for(const {part,pivot,flight,j} of bridge){
        const t=clamp((age??0)-DRAGON_CONTACT_DELAY-j*.055,0,2.7);
        // The joints tear in sequence. A lateral kick and the weight of the
        // falling span carry each timber out of the rider's ballistic corridor.
        part.position.set(pivot[0]+flight[0]*t,pivot[1]-4.3*t-4.9*t*t,pivot[2]+(flight[2]+1.8-j)*t);
        part.rotation.set(t*(.38+j*.23),t*(.25-j*.17),t*(j%2?-.69:.46));
      }
    };
  }else{
    const widths=[5.4,5.5,7.2,4.8,6.1],heights=[6.8,7.2,8.5,5.3,9.7];
    cavern(group,before,start,fork-(index===4?10:25),widths[index],heights[index],stoneTexture,index*11+5);
    lay(rails,before,start,fork-22,false);ballast(group,b,before,start,fork-24,index+1,stoneTexture);
    for(let d=Math.ceil(start/9)*9;d<fork-(index===4?38:25);d+=index===2?13:9)truss(b,frameAt(d,before),widths[index]*.79,heights[index]*.70);
    if(index===4){
      // These ribbed arches follow the carriage frame with fixed physical
      // stand-off. Culling their world-aligned boxes on steep grades can
      // delete a rafter while leaving a lamp dangling. Test their real mesh.
      const gallery=batch(group,null,false);saltGallery(gallery,before,fork);gallery.done();
    }
    lay(rails,before,fork-22,fork,true);
  }
  const main=frameAt(fork,before);
  const domeGeo=new T.SphereGeometry(1,32,16);
  const domeUV=domeGeo.attributes.uv;
  for(let i=0;i<domeUV.count;i++)domeUV.setXY(i,domeUV.getX(i)*8,domeUV.getY(i)*4);
  const domeMat=new T.MeshBasicMaterial({map:stoneTexture,side:T.BackSide,color:[0x756a61,0x819c98,0x96746a,0x8492a7,0xa0a08b][index],fog:false});
  const dome=new T.Mesh(domeGeo,domeMat);dome.scale.set(137,75,147);
  dome.position.fromArray(spine(fork-36,before));dome.rotation.y=index*.7;
  dome.userData.material=dome.userData.geometry=true;group.add(dome);
  // A single open hall spans both junctions; intersecting closed mine shells
  // would cut through the cart and the dragon on their approach.
  if(!crossing)shaft(group,b,main,stoneTexture,index);
  group.userData.animate=landmarkSet(group,main,index,clearance);
  // Distant painted strata wrap around the three-dimensional bridge and riders.
  // They occupy the inner cliff face, leaving the lower shaft and roof meshes visible.
  if(!crossing)panorama(group,vistas,1,offset(main,0,-6,11),64,58,.50+index*.53);
  for(let i=0;i<(crossing?38:88);i++){
    const a=i*2.39996,band=28+noise(i,34)*28;
    const x=Math.cos(a)*band, z=Math.sin(a)*band*.68+12, y=-9-(i%6)*4;
    if(!crossing || Math.abs(x)>27)b.rock(offset(main,x,y,z),[2+noise(i,3)*5,6+noise(i,2)*7,2+noise(i,6)*5],tracks.rock,a);
    if(i%9===0)b.gem(offset(main,x*.88,y+5,z),[1,3,.9],tracks.mineral,a);
  }
  const lanes=laneCount(count),indicators=[];
  for(let lane=0;lane<lanes;lane++){
    const path=routeWith(before,index,lane,count),dead=broken===lane;
    const railEnd=dead?fork+10:fork+60;
    lay(failedBranch&&!dead?neighboring:rails,path,fork,railEnd,true);
    indicators.push({fr:frameAt(fork+18,path),label:lane<count?String.fromCharCode(65+lane):'×',color:lane<count?signalPaint[lane%signalPaint.length]:0x859396,rise:index===3?5.2:0});
    stonePortal(group,path,fork+40,fork+64,stoneTexture,index*23+lane*6);
    for(let d=fork+44;d<fork+63;d+=8.8)truss(b,frameAt(d,path),2.85,4.6);
    if(dead){
      const brokenFrame=frameAt(railEnd,path);
      for(const side of [-1,1])b.beam(offset(brokenFrame,side*.72,-.04),offset(brokenFrame,side*.86,-.4,1.75),.09,.085,tracks.rail);
    }
  }
  group.userData.signalPositions=signalRack(group,b,indicators,clearance);
  if(index===0){
    const dock=frameAt(8,before);
    for(let i=-9;i<6;i++)rails.beam(offset(dock,-1.16,-.04,i*.43),offset(dock,-4.13,-.04,i*.43),.43,.15,tracks.tie);
    for(let i=0;i<4;i++){
      const crate=offset(dock,-3.45,.46+i%2*.40,-2-i*.81);
      b.box(crate,[.84,.9,.78],tracks.tie);
      for(const side of [-1,1])b.box([crate[0]+side*.28,crate[1],crate[2]],[.052,.95,.81],tracks.dark);
      lantern(b,offset(dock,-3.4,2.74,i*4-3),1.22);
    }
    for(const x of [-4.2,-1.22]){
      b.beam(offset(dock,x,.20,-6),offset(dock,x,3.75,-6),.24,.23);
      b.beam(offset(dock,x,2.01,-6),offset(dock,x,3.51,-5),.18,.16);
    }
    b.beam(offset(dock,-4.5,3.61,-6),offset(dock,-.78,3.61,-6),.34,.31);
    for(const x of [-3.1,-2.7])b.beam(offset(dock,x,3.64,-6),offset(dock,x,.98,-6),.036,.036,tracks.rope);
    for(let i=0;i<6;i++)b.rock(offset(dock,3.6+(i%2)*.5,.10+i*.14,i*.78-1),[.83,.91,.82],tracks.ore,i);
  }
  // Socket the incoming and outgoing tunnels through the cliff, the panorama,
  // the outer chamber and the railbed in their actual world positions.
  for(const shell of group.children){
    if(shell.isMesh&&!shell.isInstancedMesh&&!shell.userData.railLabel&&!shell.userData.tunnelFloor)excavate(shell,clearance);
  }
  if(neighboring!==rails)neighboring.done();
  b.done();rails.done();lampHalos(group);group.userData.rockHue=rockHue;return group;
}
