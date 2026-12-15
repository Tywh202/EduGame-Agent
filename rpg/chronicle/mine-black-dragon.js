import * as T from '../noesis/vendor/three.module.min.js';

// Original articulated sculpture. Model space is metres, with the breastbone at
// the origin and the snout pointing down -Z. All meshes are generated locally.
const TAU = Math.PI * 2;
const vec = (x, y, z) => new T.Vector3(x, y, z);
const color = hex => new T.Color(hex);
const palette = {
  hide: 0x253440, belly: 0x363940, plates: 0x344652, edge: 0x617785,
  bone: 0x4d5d67, nail: 0xabac9e, web: 0x283849, vein: 0x414b53,
  gum: 0x3b2022, scaleTip: 0x75848b, copper: 0x9f512b, ember: 0xf67522,
  iris: 0xffc34e, pupil: 0x160c12,
};
const limit = x => Math.min(1, Math.max(0, x));
const mix = (a, b, t) => a + (b - a) * t;
const up = vec(0, 1, 0);

function joint(parent, name, x=0, y=0, z=0) {
  const g = new T.Group();
  g.name = name;
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}

// Relief lives in model space. It follows the skull and articulated limbs and
// needs neither an image download nor a texture seam along the back.
function chisel(material, surfaceType) {
  const membrane=surfaceType==='web', smoothHorn=surfaceType==='keratin';
  material.customProgramCacheKey=()=>'mine-dragon-model-v2-'+surfaceType;
  material.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 quarryUV; varying vec3 quarryN;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\nquarryUV=position;quarryN=normal;');
    shader.fragmentShader=`
      varying vec3 quarryUV; varying vec3 quarryN;
      float n3(vec3 p) {
        return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.543);
      }
      float stoneNoise(vec3 p){
        vec3 i=floor(p), f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(mix(n3(i),n3(i+vec3(1,0,0)),f.x),mix(n3(i+vec3(0,1,0)),n3(i+vec3(1,1,0)),f.x),f.y),
                   mix(mix(n3(i+vec3(0,0,1)),n3(i+vec3(1,0,1)),f.x),mix(n3(i+vec3(0,1,1)),n3(i+vec3(1)),f.x),f.y),f.z);
      }
      float shingle(vec2 uv) {
        vec2 tile=uv*vec2(16.,14.);tile.x+=fract(floor(tile.y)*.5);
        vec2 f=fract(tile)-.5;
        float shoulder=abs(f.x)*1.20+f.y;
        return smoothstep(-.18,.38,shoulder)*(1.-smoothstep(.42,.51,abs(f.x)))*
               (1.-smoothstep(.37,.54,shoulder))*.60;
      }
      `+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
        vec3 carv=quarryUV;
        vec3 geom=abs(normalize(quarryN+vec3(1e-8)));
        geom/=max(.001,geom.x+geom.y+geom.z);
        float fine=stoneNoise(carv*30.);
        float stone=stoneNoise(carv*8.);
        float closeRange=1.-smoothstep(.022,.084,length(fwidth(carv)));
        ${membrane?`
          float tendons=abs(sin(carv.x*36.+carv.z*11.+2.3*stone));
          float chis=.001*fine+.004*stone+.001*tendons;
          diffuseColor.rgb*=.87+.23*stone+.10*tendons;
        `:smoothHorn?`
          float grain=stoneNoise(carv*vec3(19.,12.,9.));
          float chis=.001*grain+.001*stone;
          diffuseColor.rgb*=.90+.24*grain;
        `:`
          float scales=dot(geom, vec3(shingle(carv.yz),shingle(carv.xz),shingle(carv.xy)));
          float chis=.005*scales+.0015*stone+.00065*fine;
          diffuseColor.rgb*=.78+.47*stone+.16*fine;
          diffuseColor.rgb+=closeRange*vec3(.014,.021,.027)*scales;
        `}
      `).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        vec3 dvx=dFdx(-vViewPosition),dvy=dFdy(-vViewPosition);
        vec3 rx=cross(dvy,normal),ry=cross(normal,dvx);
        float detb=dot(dvx,rx);
        vec3 relief=(rx*dFdx(chis)+ry*dFdy(chis))*sign(detb)/max(abs(detb),1e-7);
        normal=normalize(normal-closeRange*clamp(relief,vec3(-.44),vec3(.44)));
      `).replace('#include <opaque_fragment>',`
        float glancing=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
        outgoingLight+=vec3(.035,.054,.070)*glancing;
        #include <opaque_fragment>`);
  };
}

// Each rigid bone uses indexed batches, rather than drawing every tooth, scale
// and horn separately. The software renderer reads flat material colours.
function modeller(soft) {
  const parts = new Map(), materials = new Map();
  function surface(part, tint, type='horn') {
    let entries = parts.get(part);
    if (!entries) { entries = new Map(); parts.set(part, entries); }
    const key = soft ? type + tint : type;
    let buf = entries.get(key);
    if (!buf) {
      let mat = materials.get(key);
      if (!mat) {
        const properties = {side:T.DoubleSide, color:soft ? tint : 0xffffff, vertexColors:!soft};
        mat = type === 'fire' ? new T.MeshBasicMaterial(properties) : new T.MeshStandardMaterial({
          ...properties, metalness:type === 'web' ? .08 : .37, roughness:type === 'web' ? .78 : .59,
        });
        if(!soft && type!=='fire' && type!=='flesh')chisel(mat,type);
        materials.set(key, mat);
      }
      buf = {p:[], c:[], index:[], mat};
      entries.set(key, buf);
    }
    return buf;
  }
  function point(buf, p, c) {
    const id = buf.p.length / 3;
    buf.p.push(p.x, p.y, p.z);
    if (!soft) buf.c.push(c.r, c.g, c.b);
    return id;
  }
  function sweep(part, path, tint, sides=9, {tip=null, type='horn', ribs=0}={}) {
    const b=surface(part,tint,type), ink=color(tint), end=color(tip ?? tint);
    const points=path.map(k=>vec(k[0],k[1],k[2]));
    const last=points.length-1, first=b.p.length/3;
    // Parallel transport keeps long swept horns and bent spars from twisting.
    let side=null;
    for (let i=0; i<=last; i++) {
      const t=i/last;
      const tangent=points[Math.min(last,i+1)].clone().sub(points[Math.max(0,i-1)]).normalize();
      if (!side) side=(Math.abs(tangent.dot(up))>.9 ? vec(0,0,1) : up.clone()).cross(tangent).normalize();
      else side.addScaledVector(tangent,-side.dot(tangent)).normalize();
      const crown=tangent.clone().cross(side);
      const [,,,radius,depth=radius]=path[i];
      const band=1+ribs*Math.cos(t*Math.PI*8);
      for (let j=0;j<sides;j++) {
        const a=j/sides*TAU;
        const p=points[i].clone().addScaledVector(side,Math.cos(a)*radius*band)
          .addScaledVector(crown,Math.sin(a)*depth*band);
        const c=ink.clone().lerp(end,t*t).multiplyScalar((.91+.09*Math.cos(j*1.71+i*.69))*band);
        point(b,p,c);
        if (i<last) {
          const k=first+i*sides+j, n=first+i*sides+(j+1)%sides;
          b.index.push(k,n,k+sides,n,n+sides,k+sides);
        }
      }
    }
    for(let j=1;j<sides-1;j++) {
      b.index.push(first,first+j+1,first+j);
      const base=first+last*sides;
      b.index.push(base,base+j,base+j+1);
    }
  }
  function sphere(part, xyz, size, tint, type='horn', lean=0) {
    const [x,y,z]=xyz, [rx,ry,rz]=size, ring=soft?4:8, sides=soft?6:13;
    const profile=[];
    for(let i=0;i<=ring;i++) {
      const a=Math.PI*i/ring, r=Math.max(.009,Math.sin(a)), dz=-Math.cos(a)*rz;
      profile.push([x,y+lean*dz,z+dz,rx*r,ry*r]);
    }
    sweep(part,profile,tint,sides,{type});
  }
  // A convex overlapping shield scale with a raised keel, two shoulders and
  // a tapered, hooked end. U spans its width, V points towards the tail.
  function scute(part, center, u, v, normal, width, length, lift, tint=palette.plates) {
    const b=surface(part,tint), ink=color(tint), edge=color(palette.scaleTip);
    const outline=[[0,-.53],[-.7,-.46],[-1,-.12],[-.72,.28],[0,.76],[.72,.28],[1,-.12],[.7,-.46]];
    if (soft) {
      outline.splice(7,1);
      outline.splice(1,1);
    }
    const ridge=point(b,center.clone().addScaledVector(normal,lift).addScaledVector(v,-.07*length),ink.clone().lerp(edge,.33));
    const border=outline.map(([a,h])=>point(b,center.clone().addScaledVector(u,a*width)
      .addScaledVector(v,h*length).addScaledVector(normal,h>.7 ? .55*lift : -.22*lift),
      ink.clone().lerp(edge,h>.7 ? .52 : .07).multiplyScalar(a>.2?1:.83)));
    for(let i=0;i<border.length;i++) b.index.push(ridge,border[(i+1)%border.length],border[i]);
  }
  function finish() {
    for(const [part,entries] of parts) for(const b of entries.values()) {
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));
      if(!soft) g.setAttribute('color',new T.Float32BufferAttribute(b.c,3));
      g.setIndex(b.index);g.computeVertexNormals();g.computeBoundingSphere();
      part.add(new T.Mesh(g,b.mat));
    }
    parts.clear();
  }
  return {surface,point,sweep,sphere,scute,finish,materials};
}

function barb(m, part, start, bend, tip, radius, pale=false) {
  const a=new T.Vector3(...start), b=new T.Vector3(...bend), c=new T.Vector3(...tip);
  const n=m.soft?3:radius>.12?13:7, path=[];
  for(let i=0;i<=n;i++){
    const t=i/n, p=a.clone().lerp(b,t).lerp(b.clone().lerp(c,t),t);
    path.push([...p,radius*Math.max(.012,Math.pow(1-t,.84))]);
  }
  m.sweep(part,path,pale?palette.nail:palette.bone,m.soft?4:8,{type:'keratin',tip:pale?0xe0d1ac:0x97a3a9,ribs:.075});
}

// The radius of each axial ring is used again for fitting armour and gills.
function radiusAt(profile,z) {
  let i=0;
  while(i<profile.length-2 && profile[i+1][2]<z)i++;
  const a=profile[i], b=profile[i+1], t=limit((z-a[2])/(b[2]-a[2]));
  return [mix(a[1],b[1],t),mix(a[3],b[3],t),mix(a[4],b[4],t)];
}
function armour(m,part,profile,rows,cols,{vent=false,spines=.55}={}) {
  const start=profile[0][2],span=profile.at(-1)[2]-start, dz=span/rows;
  for(let i=0;i<rows;i++) {
    const z=start+(i+.5)*dz, [y,rx,ry]=radiusAt(profile,z);
    for(let j=0;j<cols;j++) {
      const phi=TAU*(j+(i%2)*.5)/cols;
      const nx=Math.sin(phi),ny=Math.cos(phi);
      const normal=vec(nx/rx,ny/ry,0).normalize(), u=vec(normal.y,-normal.x,0);
      const surface=vec(rx*nx,y+ry*ny,z).addScaledVector(normal,.012);
      const scaleColor=ny<-.47 ? palette.belly : (i+j)%5===0 ? palette.bone : palette.plates;
      m.scute(part,surface,u,vec(0,0,1),normal,(Math.hypot(rx*ny,ry*nx)*TAU/cols)*.52,
        dz*(ny<-.48?1.38:1.84),Math.min(.17,rx*.18),scaleColor);
    }
    const baseY=y+ry, h=spines*(.84+.20*Math.cos(i*.64))*(.58+rx*.55);
    barb(m,part,[0,baseY-.05,z],[.015,baseY+h*.83,z+.03],[0,baseY+h,z+h*.67],Math.min(.16,rx*.24));
    if (vent && i%2===0) {
      for(const k of [-1,1]) {
        const p=[[k*rx*.90,y-.30*ry,z-.07,.030],[k*rx*.74,y-.66*ry,z+.09,.048],
          [k*rx*.46,y-.86*ry,z+.17,.015]];
        m.sweep(part,p,palette.ember,m.soft?3:6,{type:'fire',tip:0xe05117});
      }
    }
  }
}

function bodyAndNeck(m, body) {
  const torso=[
    [0,.27,-1.19,.36,.42],[0,.17,-1.02,.61,.65],[0,.08,-.76,.83,.83],[0,.01,-.3,.88,.90],
    [0,-.015,.18,.83,.83],[0,.00,.63,.67,.67],[0,.035,.99,.59,.48],
    [0,.095,1.33,.71,.53],[0,.13,1.68,.65,.43],[0,.16,1.98,.42,.34],[0,.18,2.23,.28,.26],
  ];
  m.sweep(body,torso,palette.hide,m.soft?9:22);
  armour(m,body,torso,m.soft?5:12,m.soft?5:13,{vent:true,spines:.61});
  const neck=joint(body,'Neck',0,.23,-.85);
  const cervical=[[0,.54,-1.41,.31,.36],[0,.58,-1.16,.40,.42],[0,.54,-.92,.44,.49],
    [0,.40,-.63,.48,.54],[0,.24,-.29,.53,.56],[0,.10,.10,.46,.51]];
  m.sweep(neck,cervical,palette.hide,m.soft?9:18);
  armour(m,neck,cervical,m.soft?3:7,m.soft?5:11,{vent:true,spines:.62});
  // The clinker-like gill plates open onto a broken, glowing seam. Fit each
  // seam to the exterior of its plate so it stays visible from the cart below.
  for(const side of [-1,1]) {
    for(let i=0;i<4;i++){
      const z=-1.16+i*.28, [y,rx,ry]=radiusAt(cervical,z);
      const gill=(angle,dz,r)=>{
        const a=angle*Math.PI/180;
        return [side*(rx+.058)*Math.cos(a),y-(ry+.064)*Math.sin(a),z+dz,r];
      };
      const path=[gill(7,-.10,.007),gill(26,-.085,.020),gill(43,.006,.033),
        gill(61,.020,.029),gill(75,.095,.005)];
      m.sweep(neck,path,0xf46f20,m.soft?3:6,{type:'fire',tip:0xffae3d});
      const v=gill(39,0,.10);
      m.scute(neck,vec(...v.slice(0,3)),vec(side*.64,.76,0),vec(0,0,1),vec(side*.76,-.64,0),
        .160,.27,.055,palette.belly);
    }
    const fissure=[[side*.15,-.43,-1.10,.013],[side*.32,-.43,-.97,.029],[side*.39,-.55,-.84,.048],
      [side*.27,-.69,-.76,.036],[side*.405,-.675,-.62,.042],[side*.31,-.81,-.49,.024],
      [side*.37,-.82,-.30,.006]];
    m.sweep(body,fissure,0xe86524,m.soft?4:7,{type:'fire',tip:0xffaf46});
  }
  return neck;
}

function makeHead(m,neck) {
  const skull=joint(neck,'Crowned skull',0,.57,-1.32);
  const face=[[0,-.10,-1.56,.12,.085],[0,-.09,-1.45,.27,.13],[0,-.055,-1.23,.285,.14],
    [0,-.02,-.93,.31,.16],[0,.055,-.73,.36,.225],[0,.13,-.52,.42,.26],
    [0,.15,-.24,.47,.34],[0,.11,.05,.41,.31],[0,.055,.31,.29,.23]];
  m.sweep(skull,face,palette.hide,m.soft?9:16);
  const jaw=joint(skull,'Jaw hinge',0,-.05,-.05);
  m.sweep(jaw,[[0,-.14,-1.42,.12,.045],[0,-.145,-1.32,.235,.075],[0,-.16,-.95,.255,.08],
    [0,-.17,-.58,.30,.09],[0,-.13,-.26,.35,.13],[0,-.035,.12,.27,.17]],palette.bone,m.soft?7:15);
  m.sphere(jaw,[0,-.069,-.75],[.218,.025,.64],0x360e12,'flesh');
  m.sweep(jaw,[[0,-.062,-1.06,.055,.024],[0,-.041,-.89,.085,.039],[0,-.028,-.68,.11,.041],
    [0,-.014,-.43,.13,.044],[0,-.012,-.28,.112,.036]],0x813923,9,{type:'flesh',tip:0xb15d36});
  m.sphere(skull,[0,-.06,-.33],[.25,.15,.17],0xb13b18,'fire');
  for(let i=0;i<4;i++) {
    const z=-.43-i*.12;
    m.sweep(skull,[[-.25,-.108,z,.021],[-.13,-.145,z+.027,.033],[0,-.16,z+.04,.027],
      [.13,-.145,z+.027,.033],[.25,-.108,z,.021]],palette.gum,5);
  }
  for(const k of [-1,1]) {
    // Ridged pair of sweeping main horns, with an outer and a lower cheek crown.
    barb(m,skull,[k*.27,.34,-.02],[k*.53,.85,.19],[k*.68,1.03,1.02],.18);
    barb(m,skull,[k*.39,.22,.04],[k*.78,.57,.43],[k*.88,.50,1.04],.135);
    barb(m,skull,[k*.39,-.025,.04],[k*.67,-.01,.39],[k*.80,-.18,.68],.105);
    barb(m,skull,[k*.30,-.19,-.01],[k*.50,-.28,.20],[k*.57,-.42,.39],.07);
    // An inset red socket, slit pupil and a small hot eye catch light even
    // during a silhouette pass below the gallery lamps.
    const eyelid=[
      [k*.316,.135,-.83,.019],[k*.351,.152,-.74,.049],[k*.383,.167,-.62,.068],
      [k*.408,.201,-.53,.055],[k*.432,.246,-.43,.010]];
    m.sweep(skull,eyelid,0x391611,8);
    const eye=m.surface(skull,0xffa028,'fire'), rows=[];
    for(let i=0;i<=10;i++) {
      const t=i/10,w=Math.sin(Math.PI*t), x=k*(.346+.100*t+.060*w), y=.119+.1*t, z=-.813+.337*t;
      const halfHeight=.047*w;
      rows.push([m.point(eye,vec(x,y-halfHeight,z),color(0xf57419)),
        m.point(eye,vec(x+k*.009*w,y+.006*w,z),color(0xffdf75)),
        m.point(eye,vec(x,y+halfHeight,z),color(0xf8a61d))]);
      if(i)for(let j=0;j<2;j++)eye.index.push(rows[i-1][j],rows[i][j],rows[i-1][j+1],rows[i][j],rows[i][j+1],rows[i-1][j+1]);
    }
    m.sweep(skull,[[k*.463,.125,-.641,.003],[k*.469,.168,-.641,.008],
      [k*.463,.215,-.641,.002]],palette.pupil,5,{type:'flesh'});
    m.sweep(skull,[[k*.24,.12,-.98,.035],[k*.34,.245,-.73,.082],[k*.418,.31,-.45,.111],
      [k*.48,.32,-.17,.079],[k*.62,.44,.17,.008]],palette.plates,8,{tip:palette.edge});
    m.sphere(skull,[k*.179,-.011,-1.409],[.064,.027,.061],palette.pupil);
    m.sweep(skull,[[k*.157,.007,-1.48,.016],[k*.209,.037,-1.41,.027],
      [k*.194,.041,-1.33,.032],[k*.143,.043,-1.23,.014]],palette.bone,7);
    m.sweep(skull,[[k*.20,-.097,-1.42,.015],[k*.269,-.115,-1.28,.026],
      [k*.299,-.108,-1.06,.030],[k*.304,-.077,-.91,.025],[k*.342,-.054,-.72,.019]],
      0x613a32,6);
    m.sweep(jaw,[[k*.013,-.048,-1.03,.037],[k*.047,-.057,-1.14,.024],
      [k*.063,-.07,-1.24,.004]],0x823923,6);
    // Short overlapping shields turn into barbs around the sides of the snout.
    for(let j=0;j<(m.soft?3:8);j++){
      const z=-1.37+j*.095,[y,rx,ry]=radiusAt(face,z);
      m.scute(skull,vec(k*rx*.83,y+ry*.43,z),vec(k*.41,-.91,0),vec(0,0,1),vec(k*.91,.41,0),
        .063,.153,.019,j%3?palette.plates:palette.bone);
    }
    const teeth=m.soft?4:8;
    for(let i=0;i<teeth;i++){
      const t=i/(teeth-1), z=-1.32+.88*t;
      const x=k*mix(.215,.31,t),y=-.158+.045*t;
      const size=i===1?.18:i===teeth-2?.145:.076+.023*Math.cos(i);
      barb(m,skull,[x,y,z],[x+k*.014,y-size*.60,z+.012],[x-k*.005,y-size,z+.045],size*.28,true);
      if(i%2===0)barb(m,jaw,[x*.94,-.08,z+.05],[x*.95,-.01,z+.06],[x*.92,.014,z+.075],.023,true);
    }
    for(let j=0;j<(m.soft?2:5);j++) {
      const z=-.46+j*.145;
      m.scute(skull,vec(k*.396,.036,z),vec(0,.9,-.18),vec(0,.18,.98),vec(k,0,0),
        .11,.35,.052,j%2?palette.plates:palette.bone);
    }
  }
  for(let i=0;i<5;i++){
    const z=-1.16+i*.26,[y,,ry]=radiusAt(face,z);
    m.scute(skull,vec(0,y+ry-.012,z),vec(1,0,0),vec(0,0,1),up,
      .13+i*.027,.32,.037+i*.008,palette.plates);
  }
  // The chisel on the nasal boss is the point that takes the load on the rail.
  // The anchor follows the animated skull, including neck bend and recoil.
  const chisel=[0,-.16,-1.93];
  barb(m,skull,[0,.12,-1.26],[0,.10,-1.62],chisel,.135,true);
  const ramTip=joint(skull,'Rail-breaking horn',...chisel);
  return {skull,jaw,ramTip};
}

function makeLeg(m, body, side, fore) {
  const leg=joint(body,fore?'Forelimb':'Hindlimb',side*(fore?.58:.50),fore?.01:.08,fore?-.64:1.30);
  leg.scale.x=side;
  const elbow=fore?[.39,-.75,.19]:[.44,-.66,-.40];
  const wrist=fore?[.54,-1.31,-.36]:[.59,-1.05,.66];
  const palm=fore?[.59,-1.41,-.53]:[.64,-1.46,.42];
  m.sweep(leg,[[0,.15,0,fore?.29:.37],[.20,-.20,fore?.04:-.16,fore?.295:.39],
    [.30,-.44,fore?.13:-.28,fore?.21:.31],[...elbow,fore?.165:.24]],palette.hide,m.soft?6:14);
  m.sweep(leg,[[...elbow,.18],[(elbow[0]+wrist[0])*.5,(elbow[1]+wrist[1])*.5,
    (elbow[2]+wrist[2])*.5,fore?.175:.20],[...wrist,fore?.094:.13],[...palm,.14]],palette.bone,m.soft?6:12);
  m.sphere(leg,elbow,[fore?.17:.23,.16,fore?.17:.21],palette.hide);
  m.sphere(leg,wrist,[.113,.105,.12],palette.plates);
  m.sweep(leg,[[elbow[0]+.104,elbow[1]-.02,elbow[2]+.055,.089],
    [(elbow[0]+wrist[0])*.5+.11,(elbow[1]+wrist[1])*.5,(elbow[2]+wrist[2])*.5+.03,.091],
    [wrist[0]+.074,wrist[1],wrist[2],.037]],palette.plates,8);
  barb(m,leg,[elbow[0]+.03,elbow[1]+.10,elbow[2]],[elbow[0]+.14,elbow[1]+.11,elbow[2]+.22],
    [elbow[0]+.21,elbow[1]+.15,elbow[2]+.50],.09);
  m.sphere(leg,palm,[.21,.115,.21],palette.plates);
  for(let i=0;i<3;i++){
    const spread=i-1,x=palm[0]+spread*.112,y=palm[1]-.025,z=palm[2]-.05;
    const toe=[x+spread*.085,y-.08,z-.22-(i===1?.07:0)];
    m.sweep(leg,[[x,y,z,.079],[x+spread*.047,y-.07,z-.11,.072],[...toe,.057]],palette.hide,m.soft?4:8);
    barb(m,leg,toe,[toe[0]+spread*.027,toe[1]-.03,toe[2]-.18],
      [toe[0]+spread*.036,toe[1]-.24,toe[2]-.22],.056,true);
  }
  barb(m,leg,[palm[0]-.13,palm[1]+.041,palm[2]+.06],[palm[0]-.24,palm[1]-.02,palm[2]+.24],
    [palm[0]-.23,palm[1]-.20,palm[2]+.26],.07,true);
  if(!m.soft) for(let i=0;i<4;i++){
    m.scute(leg,vec(.22+.045*i,-.16-i*.12,fore?.13:.02),vec(0,0,-1),
      vec(0,-.98,.17),vec(1,0,0),.20-i*.02,.32,.07);
  }
  return leg;
}

function makeTail(m,body) {
  let parent=body;
  const tail=[],sizes=[.33,.29,.24,.18,.12,.08,.047,.012];
  const lengths=[.62,.60,.56,.48,.43,.38,.36];
  for(let i=0;i<lengths.length;i++) {
    const len=lengths[i],r=sizes[i];
    const part=joint(parent,'Tail '+(i+1),0,i===0?.17:0,i===0?2.07:lengths[i-1]);
    const profile=[[0,0,-.045,r*1.06,r],[0,.012,len*.27,r,r*.93],[0,.004,len*.78,
      mix(r,sizes[i+1],.72),mix(r,sizes[i+1],.72)*.90],[0,0,len,sizes[i+1],sizes[i+1]*.88]];
    m.sweep(part,profile,palette.hide,m.soft?6:12);
    if(i<5) {
      armour(m,part,profile,m.soft?1:2,m.soft?3:7,{spines:r*.90+.12});
      if(i<3) for(const k of [-1,1])barb(m,part,[k*r*.87,.04,len*.45],
        [k*(r+.11),.06,len*.56],[k*(r+.19),.11,len*.82],r*.21);
    } else for(const k of [-1,1])barb(m,part,[k*r*.6,.01,.05],
      [k*(r+.10),.045,len*.42],[k*(r+.14),.07,len+.13],r*.68);
    parent=part;tail.push(part);
  }
  return tail;
}

const wrist=vec(2.63,1.21,-1.14);
const wingRays=[
  [[4.14,1.43,-1.06],[5.57,1.01,-.56],[6.15,.40,.73]],
  [[3.93,1.07,-.48],[4.89,.56,.62],[5.23,-.25,2.17]],
  [[3.28,.86,-.24],[3.91,.22,1.18],[3.70,-.46,2.80]],
  [[2.77,.67,-.06],[2.73,.06,1.47],[2.32,-.54,2.65]],
  [[2.34,.57,.14],[1.67,.23,1.38],[1.03,-.34,2.16]],
  [[1.64,.27,-.62],[.59,.09,.30],[.02,-.22,1.52]],
].map(([a,b,c])=>new T.CubicBezierCurve3(wrist.clone(),new T.Vector3(...a),
  new T.Vector3(...b),new T.Vector3(...c)));

// Each scallop is bounded by two curved wing fingers. The trailing edge
// recedes between the joints. A convex camber and fine radial creases give
// the membrane depth in a grazing light.
function membranePoint(panel,s,t) {
  const tension=Math.sin(Math.PI*t),edge=s**3,span=s-.13*edge*tension;
  const p=wingRays[panel].getPoint(span).lerp(wingRays[panel+1].getPoint(span),t);
  p.y+=(.27*Math.sin(Math.PI*s)-.16*edge)*tension
    -.036*Math.sin(Math.PI*t*4)**2*Math.sin(Math.PI*s);
  return p;
}
function makeWing(m,body,side) {
  const wing=joint(body,'Wing root',side*.50,.32,-.54);
  wing.scale.x=side;
  const humerus=[[0,0,0,.244],[.49,.04,.10,.237],[.99,.18,.41,.187],[1.35,.24,.50,.144],
    [1.55,.45,.31,.13],[2.04,.78,-.35,.094],[...wrist,.117]];
  m.sweep(wing,humerus,palette.bone,m.soft?6:12);
  m.sphere(wing,[1.35,.25,.48],[.15,.15,.15],palette.plates);
  barb(m,wing,[wrist.x,wrist.y,wrist.z],[2.75,1.48,-1.47],[2.69,1.43,-1.68],.082,true);
  barb(m,wing,[2.53,1.12,-1.02],[2.46,1.32,-1.35],[2.39,1.31,-1.47],.062);
  const buf=m.surface(wing,palette.web,'web'),shadow=color(0x1e2937),silk=color(0x556575),
    rusty=color(0x5b443d);
  const propatagium=[[0,0,0],[.49,.04,.10],[.99,.18,.41],[1.35,.24,.50],[1.55,.45,.31],
    [2.04,.78,-.35],[...wrist],[2.15,.81,-.91],[1.50,.54,-.69],[.79,.23,-.34],[.14,-.01,-.17]];
  const mid=m.point(buf,vec(1.22,.17,-.23),silk.clone().lerp(shadow,.55));
  const border=propatagium.map(p=>m.point(buf,new T.Vector3(...p),shadow));
  for(let i=0;i<border.length;i++)buf.index.push(mid,border[i],border[(i+1)%border.length]);
  const rows=m.soft?4:12,cols=m.soft?3:10;
  for(let panel=0; panel<wingRays.length-1;panel++) {
    const first=buf.p.length/3;
    for(let i=0;i<=rows;i++) for(let j=0;j<=cols;j++){
      const s=Math.max(.003,i/rows),t=j/cols,bay=Math.sin(Math.PI*t);
      const light=.14+.48*bay*Math.sin(Math.PI*s)+.13*Math.cos(t*TAU*2+s*2.8)
        +.045*Math.sin(s*15+t*71+panel*4);
      const c=shadow.clone().lerp(silk,limit(light)).lerp(rusty,.14*(1-s)*bay);
      m.point(buf,membranePoint(panel,s,t),c);
      const k=first+i*(cols+1)+j;
      if(i<rows && j<cols)buf.index.push(k,k+cols+1,k+1,k+1,k+cols+1,k+cols+2);
    }
    const edge=[];
    const n=m.soft?4:10;
    for(let i=0;i<=n;i++) edge.push([...membranePoint(panel,1,i/n),.020]);
    m.sweep(wing,edge,palette.vein,m.soft?3:5);
    // In the light, the smaller veins can be read through the membrane.
    if(!m.soft)for(let j=1;j<=3;j++) {
      const line=[];
      for(let i=0;i<=8;i++) {
        const s=.19+.79*i/8,t=j/4;
        const p=membranePoint(panel,s,t+.055*Math.sin(s*6+j)*(1-s));
        p.y+=.011;line.push([...p,mix(.012,.004,i/8)]);
      }
      m.sweep(wing,line,palette.vein,4);
    }
  }
  wingRays.slice(0,5).forEach((ray,j)=>{
    const path=[],n=m.soft?4:13;
    for(let i=0;i<=n;i++){
      const t=i/n,r=mix(j===0?.115:.077,.010,t)*(1+.19*Math.exp(-((t-.52)**2)/.002));
      const p=ray.getPoint(t);p.y+=.016;path.push([...p,r,r*.86]);
    }
    m.sweep(wing,path,j===0?palette.bone:palette.vein,m.soft?4:8,{tip:palette.edge});
  });
  const under=wingRays[5], inside=[];
  for(let i=0;i<8;i++){
    const t=i/7;inside.push([...under.getPoint(t),mix(.074,.035,t)]);
  }
  m.sweep(wing,inside,palette.hide,6);
  return wing;
}

// Distributed wing bend acts on the complete spar/membrane surface. It uses
// explicit joint weights so both the canvas renderer and WebGL show the same
// flexion without extra draw calls or texture fetches.
function wingFlex(wing) {
  const skins=[];
  for(const mesh of wing.children) {
    if(!mesh.isMesh)continue;
    const g=mesh.geometry, p=g.attributes.position, n=g.attributes.normal;
    const rest=p.array.slice(), normals=n.array.slice(), weights=new Float32Array(p.count*2);
    for(let i=0;i<p.count;i++) {
      const x=rest[3*i], t=limit((x-.50)/5.65);
      weights[2*i]=t*t*4.3;
      weights[2*i+1]=t*t*(1.35+.15*Math.max(0,rest[3*i+2]));
    }
    g.boundingSphere.radius+=2.5;
    p.setUsage(T.DynamicDrawUsage);n.setUsage(T.DynamicDrawUsage);
    skins.push({p,n,rest,normals,weights});
  }
  let previous=-100;
  return (bend,sweep)=>{
    if(Math.abs(bend-previous)<.006 && !sweep)return;
    previous=bend;
    for(const {p,n,rest,normals,weights} of skins) {
      const pos=p.array, normal=n.array;
      for(let i=0,k=0;i<p.count;i++,k+=3) {
        const w=weights[i*2], f=weights[i*2+1];
        pos[k]=rest[k]-sweep*w*.38;
        pos[k+1]=rest[k+1]+bend*w;
        pos[k+2]=rest[k+2]+sweep*f;
        normal[k]=normals[k]-bend*w*.22*normals[k+1]-sweep*f*.23*normals[k+2];
      }
      p.needsUpdate=n.needsUpdate=true;
    }
  };
}

export function makeBlackDragon({lowDetail=false}={}) {
  const root=new T.Group();root.name='Obsidian mine dragon';
  const body=joint(root,'Flight skeleton');
  const model=modeller(lowDetail);model.soft=lowDetail;
  const neck=bodyAndNeck(model,body),{skull,jaw,ramTip}=makeHead(model,neck);
  const limbs=[], wings=[];
  for(const side of [-1,1]) {
    limbs.push({leg:makeLeg(model,body,side,true),fore:true,side});
    limbs.push({leg:makeLeg(model,body,side,false),fore:false,side});
    wings.push({wing:makeWing(model,body,side),side});
  }
  const tail=makeTail(model,body);
  model.finish();
  for(const w of wings)w.flex=wingFlex(w.wing);
  function pose(timeSeconds,{dive=0,impact=0}={}) {
    const time=Number.isFinite(timeSeconds)?timeSeconds:0;
    const attack=limit(dive),hit=limit(impact),phase=time*4.55;
    const stroke=Math.sin(phase), glide=1-.77*attack;
    body.position.y=.049*stroke*glide;
    body.rotation.x=.034*Math.sin(phase-.8)*glide-.09*hit;
    body.rotation.z=.034*Math.sin(time*.91);
    neck.rotation.x=.052*Math.sin(phase-.4)+.14*attack-.21*hit;
    skull.rotation.x=-.035*Math.sin(phase-.72)-.16*attack+.24*hit;
    skull.rotation.y=.085*Math.sin(time*1.4);
    jaw.rotation.x=-.053-.065*(1+Math.sin(time*2.2))-.30*attack-.23*hit;
    for(const {wing,side,flex} of wings) {
      wing.rotation.z=side*(.20+.48*stroke*glide+.39*attack-.59*hit);
      wing.rotation.y=side*(-.30*attack-.065*Math.cos(phase)-.12*hit);
      flex(.27*Math.sin(phase-1.24)*glide-.09*attack+.15*hit,.53*attack+.12*Math.cos(phase));
    }
    for(const {leg,fore,side} of limbs) {
      leg.rotation.x=(fore?-.39:-.29)+.085*Math.sin(phase-.5+side*.32)+(fore?.82:.46)*hit
        +(fore?.50:-.18)*attack;
      leg.rotation.z=side*((fore?.12:.10)+.24*hit);
    }
    for(let i=0;i<tail.length;i++) {
      tail[i].rotation.y=(.075+.012*i)*Math.sin(time*2.25-i*.54)+attack*.023;
      tail[i].rotation.x=.025*Math.sin(phase*.62-i*.45)-.03+.028*i;
    }
  }
  function dispose() {
    root.traverse(obj=>obj.geometry?.dispose());
    for(const mat of model.materials.values())mat.dispose();
    root.clear();
  }
  pose(0);
  return {root,ramTip,pose,dispose};
}
