import * as T from '../noesis/vendor/three.module.min.js';
import {makeBlackDragon} from './mine-black-dragon.js';
import {offset,clamp,ease,noise,GAUGE,DRAGON_CONTACT_DELAY} from './rail-path.js';
import {poseDragon,strikeFlight,DRAGON_CLEAR_TIME} from './rail-dragon-flight.js';

// Wing wakes inherit the direction of the actual three-dimensional dive.
// Shorter cold streaks sit behind the silhouette; the hot spray starts at the horn.
function wingWake(scene){
  const geometry=new T.BufferGeometry(),count=32,xyz=new Float32Array(count*6);
  const colors=new Float32Array(count*6);
  for(let i=0;i<count;i++)colors.set([.005,.012,.020,.23,.53,.71],i*6);
  geometry.setAttribute('position',new T.BufferAttribute(xyz,3).setUsage(T.DynamicDrawUsage));
  geometry.setAttribute('color',new T.BufferAttribute(colors,3));
  const mat=new T.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.52,blending:T.AdditiveBlending,depthWrite:false});
  const mesh=new T.LineSegments(geometry,mat);mesh.frustumCulled=false;mesh.visible=false;scene.add(mesh);
  const end=new T.Vector3(),start=new T.Vector3();
  return {mesh,update(dragon,flight,intensity){
    mesh.visible=intensity>.01;if(!mesh.visible)return;
    for(let i=0;i<count;i++){
      const cycle=(flight.time*(.9+noise(i,21)*.3)+noise(i,4))%1;
      end.set((i%2?1:-1)*(1.15+4.65*noise(i,1)),.85+noise(i,3)*1.15,1.2+noise(i,8)*1.5);
      end.applyMatrix4(dragon.root.matrixWorld).addScaledVector(flight.forward,-.24-cycle*2.35);
      start.copy(end).addScaledVector(flight.forward,-intensity*(.9+noise(i,15)*3.2));
      xyz.set(start.toArray(),i*6);xyz.set(end.toArray(),i*6+3);
    }
    geometry.attributes.position.needsUpdate=true;mat.opacity=.22+.48*intensity;
  },dispose(){scene.remove(mesh);geometry.dispose();mat.dispose();}};
}

function shutter(scene){
  const uniforms={focus:{value:new T.Vector2()},drift:{value:new T.Vector2()},strength:{value:0},time:{value:0},ratio:{value:1}};
  const material=new T.ShaderMaterial({uniforms,transparent:true,blending:T.AdditiveBlending,depthTest:false,depthWrite:false,
    vertexShader:'varying vec2 coord;void main(){coord=uv*2.-1.;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`
      varying vec2 coord;uniform vec2 focus,drift;uniform float strength,time,ratio;
      float hash(float n){return fract(sin(n*91.713+13.51)*4127.29);}
      void main(){
        vec2 p=(coord-focus)*vec2(ratio,1.)-drift*.12;
        float angle=(atan(p.y,p.x)+3.14159)/6.28318*182.;
        float id=floor(angle),fraction=fract(angle);
        float width=.016+.044*hash(id+4.);
        float thread=1.-smoothstep(width,width+.023,abs(fraction-.5));
        float sweep=fract(length(p)*(.58+.19*hash(id))+hash(id+7.)-time*(.68+.32*hash(id+19.)));
        float dash=smoothstep(.28,.64,sweep)*(1.-smoothstep(.82,1.,sweep));
        float border=smoothstep(.48,1.03,max(abs(coord.x),abs(coord.y)*.96));
        float a=strength*thread*dash*border*(.09+.31*hash(id+22.));
        gl_FragColor=vec4(.58,.79,1.,a);
      }`});
  const geometry=new T.PlaneGeometry(2,2),mesh=new T.Mesh(geometry,material);
  mesh.frustumCulled=false;mesh.renderOrder=10;mesh.visible=false;scene.add(mesh);
  const a=new T.Vector3(),b=new T.Vector3();
  return {mesh,update(cam,flight,intensity){
    mesh.visible=intensity>.02;if(!mesh.visible)return;
    a.copy(flight.tip).project(cam);b.copy(flight.tip).addScaledVector(flight.forward,2).project(cam);
    uniforms.focus.value.set(clamp(a.x,-.76,.76),clamp(a.y,-.65,.7));
    uniforms.drift.value.set(b.x-a.x,b.y-a.y).normalize();
    uniforms.strength.value=intensity;uniforms.time.value=flight.time;uniforms.ratio.value=cam.aspect;
  },dispose(){scene.remove(mesh);material.dispose();geometry.dispose();}};
}

export function dragonPass(scene,lowDetail){
  const dragon=makeBlackDragon({lowDetail});dragon.root.scale.setScalar(1.18);scene.add(dragon.root);
  const rim=new T.DirectionalLight(0x99ddff,2.6);scene.add(rim,rim.target);
  const geo=new T.IcosahedronGeometry(1,0);
  const debris=new T.InstancedMesh(geo,new T.MeshStandardMaterial({color:0xcb9c72,roughness:.85,flatShading:true}),44);
  const sparks=new T.InstancedMesh(geo,new T.MeshBasicMaterial({color:0xffae58}),32);
  for(const mesh of [debris,sparks]){mesh.frustumCulled=false;scene.add(mesh);}
  const flare=new T.PointLight(0xffb35c,0,15);scene.add(flare);
  const wake=wingWake(scene),screen=lowDetail?null:shutter(scene);
  const chip=new T.Object3D(),shotTarget=new T.Vector3(),impact=new T.Vector3(),up=new T.Vector3(0,1,0);
  const fragmentMatrix=new T.Matrix4(),fragmentPosition=new T.Vector3(),fragmentScale=new T.Vector3();
  let current=null,intensity=0;
  function hide(){
    current=null;dragon.root.visible=debris.visible=sparks.visible=rim.visible=wake.mesh.visible=false;
    if(screen)screen.mesh.visible=false;
    flare.intensity=0;
  }
  function frame(s,fr){
    const age=s.strikeAge,after=(age??0)-DRAGON_CONTACT_DELAY;
    if(s.phase==='wasted'||(age!=null&&after>=DRAGON_CLEAR_TIME)){hide();return;}
    current=strikeFlight(s,fr);poseDragon(dragon,current);
    dragon.root.visible=rim.visible=true;rim.target.position.copy(dragon.root.position);
    rim.position.copy(dragon.root.position).addScaledVector(up,7).addScaledVector(new T.Vector3(...fr.right),-s.side*8);
    shotTarget.copy(current.tip).lerp(dragon.root.position,.44);
    intensity=s.reduced?0:age==null?.11+.24*current.dive:Math.max(.0,.96*(1-ease((after-.40)/1.50)));
    wake.update(dragon,current,intensity);
    const hit=age!=null&&after>=0&&after<1.86;
    debris.visible=hit;sparks.visible=hit&&after<.57;flare.intensity=0;
    if(hit){
      // Debris and incandescent steel start at the same world-space contact.
      impact.fromArray(offset(fr,-s.side*GAUGE/2,0,0));
      for(const mesh of [debris,sparks]){
        if(!mesh.visible)continue;
        for(let i=0;i<mesh.count;i++){
          const hot=mesh===sparks,k=hot?1.7:1,t=after;
          const vx=-s.side*(1+noise(i,4)*8)+(noise(i,2)-.5)*8,vy=2+noise(i,7)*7,vz=(noise(i,22)-.56)*11;
          chip.position.copy(impact).addScaledVector(new T.Vector3(...fr.right),vx*t*k)
            .addScaledVector(new T.Vector3(...fr.f),vz*t*k).addScaledVector(up,vy*t*k-6.7*t*t);
          chip.rotation.set(i+t*(1+i%5),t*(i%7-3),t*(1.5+i%4));
          const r=hot?.016+.018*noise(i,3):.047+.12*noise(i,18);
          chip.scale.set(r*(hot?5:2),r,r*(1+i%4));chip.updateMatrix();mesh.setMatrixAt(i,chip.matrix);
        }
        mesh.instanceMatrix.needsUpdate=true;
      }
      flare.position.copy(impact).addScaledVector(up,.42);flare.intensity=(1-ease(after/.35))*80;
    }
  }
  function compose(camera){
    if(!current)return;
    screen?.update(camera,current,intensity);
    // A fragment crossing the near plane can become a giant orange triangle.
    // Limit its angular size, then shrink it out inside the lens's near field.
    for(const mesh of [debris,sparks]){
      if(!mesh.visible)continue;
      for(let i=0;i<mesh.count;i++){
        mesh.getMatrixAt(i,fragmentMatrix);
        fragmentPosition.setFromMatrixPosition(fragmentMatrix).applyMatrix4(camera.matrixWorldInverse);
        const depth=-fragmentPosition.z;
        fragmentScale.setFromMatrixScale(fragmentMatrix);
        const radius=Math.max(fragmentScale.x,fragmentScale.y,fragmentScale.z);
        const scale=Math.min(1,Math.max(.0001,depth*.055/radius))*ease((depth-.80)/1.65);
        if(scale<1){
          fragmentMatrix.scale(fragmentScale.setScalar(Math.max(.00001,scale)));mesh.setMatrixAt(i,fragmentMatrix);
        }
      }
      mesh.instanceMatrix.needsUpdate=true;
    }
  }
  return {frame,hide,focus:()=>current?shotTarget:null,tip:()=>current?.tip??null,compose,dispose(){
    for(const mesh of [debris,sparks]){scene.remove(mesh);mesh.dispose();mesh.material.dispose();}
    scene.remove(dragon.root,flare,rim,rim.target);rim.dispose();dragon.dispose();geo.dispose();flare.dispose();wake.dispose();screen?.dispose();
  }};
}
