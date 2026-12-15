import * as T from '../noesis/vendor/three.module.min.js';
import {noise} from './rail-path.js';
import {panorama} from './rail-world.js';
const make=(color,metalness=0,roughness=.88)=>new T.MeshStandardMaterial({color,metalness,roughness,flatShading:true});
export function lakeSet(vistas,shale){
  const group=new T.Group(),box=new T.BoxGeometry(1,1,1),rock=new T.IcosahedronGeometry(1,1),cone=new T.ConeGeometry(1,1,7);
  const palette={stone:make(0x5e7580),peak:make(0x819b9c),light:make(0xb5b38b),pine:make(0x426e67),wood:make(0x77553e),iron:make(0xb1a791,.55,.4),shore:make(0x818d70)};
  const rows=new Map(),o=new T.Object3D();
  panorama(group,vistas,2,[0,45,-20],106,118,1.16);
  for(const m of [palette.stone,palette.shore,palette.peak]){m.map=shale;m.bumpMap=shale;m.bumpScale=.13;}
  function add(geom,m,x,y,z,sx,sy,sz,roll=0){o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.rotation.set(0,roll,0);o.updateMatrix();
    const k=m.uuid+geom.uuid;if(!rows.has(k))rows.set(k,{geom,m,data:[]});rows.get(k).data.push(o.matrix.clone());}
  for(let i=0;i<35;i++){
    const a=i*.44,dist=43+noise(i,8)*20,h=2+noise(i,3)*4;
    add(rock,palette.peak,Math.sin(a)*dist,h*.18-3,Math.cos(a)*dist-24,8+noise(i,4)*10,h,7+noise(i,5)*12,a);
  }
  for(const side of [-1,1])for(let i=0;i<19;i++){
    const x=side*(24+noise(i,side+3)*13),z=-35+i*4.2;
    add(rock,palette.shore,x,-1.4,z,4.8,2.1+noise(i,22),4.4,i);
    const n=noise(i,2)*3;
    for(let tier=0;tier<4;tier++)add(cone,palette.pine,x,1.3+tier*(.61+n*.12),z,(1.1+n*.42)*(1-tier*.17),1.8+n*.53,(.94+n*.40)*(1-tier*.17),i+tier*.75);
  }
  // The open mouth sits high on the cliff, with a timber trestle projecting over the lake.
  const mouthHalfWidth=2.5, frontFace=5.65;
  for(const side of [-1,1])for(let i=0;i<15;i++){
    const turn=i*.37,cs=Math.cos(turn),sn=Math.sin(turn);
    // An elongated boulder rotates into both the track and the side-camera shot.
    // Place its near surfaces, rather than its centre, outside those openings.
    const xRadius=Math.hypot(2.1*cs,3.7*sn),zRadius=Math.hypot(2.1*sn,3.7*cs);
    const x=side*Math.max(3.9+i%4*1.9,mouthHalfWidth+xRadius);
    add(rock,palette.stone,x,9.7+Math.floor(i/4)*2.4,frontFace+zRadius+noise(i,5)*2,2.1,2.3,3.7,turn);
  }
  for(let i=0;i<5;i++){
    const zRadius=Math.hypot(2*Math.sin(i),4*Math.cos(i));
    add(rock,palette.stone,(i-2)*1.7,17.2,frontFace+zRadius,2.0,1.9,4.0,i);
  }
  for(let i=0;i<22;i++){const z=12-i*.7;add(box,palette.wood,0,11.7,z,2.17,.21,.32);}
  for(const x of [-.69,.69]){
    add(box,palette.iron,x,11.94,4.65,.104,.12,15.25);
    add(box,palette.wood,x,7.8,1,.45,7.6,.4);
  }
  for(const {geom,m,data} of rows.values()){const mesh=new T.InstancedMesh(geom,m,data.length);data.forEach((row,i)=>mesh.setMatrixAt(i,row));mesh.userData.geometry=mesh.userData.material=true;group.add(mesh);}
  const water=new T.ShaderMaterial({uniforms:{uTime:{value:0},uSky:{value:vistas}},vertexShader:
    'varying vec3 wp; void main(){wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}',
    fragmentShader:`
      uniform sampler2D uSky;uniform float uTime;varying vec3 wp;
      void main(){
        vec2 p=wp.xz;float t=uTime;
        float a=sin(p.x*1.2+p.y*1.7+t*2.7+.7*sin(p.y*2.6-t));
        float b=sin(p.y*4.8-p.x*.9+t*3.+1.3*sin(p.x*.72+t*.9));
        float c0=sin(dot(p,vec2(13.7,8.3))-t*4.7);
        vec3 N=normalize(vec3(a*.018+b*.011+c0*.007,1.,b*.024+c0*.009));
        vec3 I=normalize(wp-cameraPosition),r=reflect(I,N);
        float angle=atan(r.x,r.z)/6.283185+.5;
        vec3 sky=texture2D(uSky,vec2(fract(angle-.184),clamp(.082+r.y*.58,.012,.326))).rgb;
        float fres=pow(1.-max(dot(-I,N),0.),3.);
        float light=pow(max(dot(r,normalize(vec3(-.52,.19,.84))),0.),54.);
        vec3 c=mix(vec3(.025,.22,.23),sky,.14+.49*fres)+vec3(1.,.68,.32)*light*.88;
        c+=vec3(.14,.24,.22)*smoothstep(.77,1.,a*b+c0*.14)*.44;
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`});
  water.color=new T.Color(0x479493);
  const surface=new T.Mesh(new T.PlaneGeometry(250,230),water);
  surface.rotation.x=-Math.PI/2;surface.position.set(0,-.08,-18);surface.userData.geometry=surface.userData.material=true;group.add(surface);
  const waterLines=[];
  for(let i=0;i<120;i++){const x=(noise(i,17)-.5)*62,z=12-noise(i,26)*73,w=.27+noise(i,7)*1.6;
    waterLines.push(x,.012,z,x+w,.012,z+.07);}
  const ripplesGeo=new T.BufferGeometry();ripplesGeo.setAttribute('position',new T.Float32BufferAttribute(waterLines,3));
  const ripples=new T.LineSegments(ripplesGeo,new T.LineBasicMaterial({color:0xc0ddcc,transparent:true,opacity:.54}));ripples.userData.geometry=ripples.userData.material=true;group.add(ripples);
  const foam=new T.InstancedMesh(rock,new T.MeshBasicMaterial({color:0xe1fbed}),72);foam.userData.geometry=foam.userData.material=true;foam.visible=false;foam.frustumCulled=false;group.add(foam);
  const circles=[];
  for(let i=0;i<3;i++){
    const ring=new T.Mesh(new T.RingGeometry(.94,1,70),new T.MeshBasicMaterial({color:0xe5f6da,side:T.DoubleSide,transparent:true,depthWrite:false}));
    ring.userData.geometry=ring.userData.material=true;ring.rotation.x=-Math.PI/2;ring.visible=false;group.add(ring);circles.push(ring);
  }
  const crownGeo=new T.CylinderGeometry(.78,.38,1.0,40,2,true),pos=crownGeo.attributes.position;
  for(let i=0;i<pos.count;i++)if(pos.getY(i)>.45){
    const j=Math.atan2(pos.getX(i),pos.getZ(i));pos.setY(i,.32+.58*Math.pow(Math.cos(j*7+.45),2));
  }
  const crown=new T.Mesh(crownGeo,new T.MeshBasicMaterial({color:0xc7ece2,transparent:true,opacity:.68,depthWrite:false,side:T.DoubleSide}));
  crown.userData.geometry=crown.userData.material=true;crown.visible=false;group.add(crown);
  function splash(hit,t){
    foam.visible=!!hit;if(!hit)return;
    const age=Math.max(0,t-hit.at);
    for(let i=0;i<3;i++){
      const a=age-i*.12,ring=circles[i];ring.visible=a>=0&&a<2.5;
      if(ring.visible){ring.position.set(hit.p[0],.035+i*.002,hit.p[2]);ring.scale.setScalar(.67+a*(2.8+i*.22));ring.material.opacity=Math.max(0,.72-a*.28);}
    }
    crown.visible=age<.83;crown.position.set(hit.p[0],.08,hit.p[2]);
    crown.scale.set(1.0+age*3.1,Math.max(.06,Math.sin(Math.min(1,age/.8)*Math.PI)*2.05),1+age*3.1);
    for(let i=0;i<foam.count;i++){
      const a=i*2.39996,r=(1.3+noise(i,32)*3.6)*age,h=(3+noise(i,4)*4.8)*age-5.7*age*age;
      const sz=Math.max(.008,(.06+noise(i,4)*.16)*(1-age*.52));
      o.position.set(hit.p[0]+Math.cos(a)*r,Math.max(.045,h),hit.p[2]+Math.sin(a)*r);
      o.scale.set(sz*1.8,Math.max(.014,sz*(h>0?2:.36)),sz);o.rotation.set(0,a,age);o.updateMatrix();foam.setMatrixAt(i,o.matrix);
    }foam.instanceMatrix.needsUpdate=true;
  }
  return {group,splash,tick(t){water.uniforms.uTime.value=t;}};
}
