import * as T from '../noesis/vendor/three.module.min.js';
import {frameAt,offset,wheelPoints,routeWith,forkAt,mix,ease,clamp,WHEEL_RADIUS,GAUGE,DRAGON_CONTACT_DELAY,noise,hasCrossing,crossingAt,withBypass} from './rail-path.js';
import {makeCart,makeGeneral} from './rail-models.js';
import {makeRailWorld,disposeWorld} from './rail-world.js';
import {lakeSet} from './rail-scenery.js';
import {makeVault,releaseCart} from './rail-physics.js';
import {dragonPass} from './rail-dragon-pass.js';
import {strikeFrame} from './rail-dragon-flight.js';
import {createRailShutter} from './rail-shutter.js';
import {softwareRail} from './rail-software.js';
import {fallCameraPosition} from './rail-fall-camera.js';

const V=p=>new T.Vector3(...p);
const basis=new T.Matrix4(),p0=new T.Vector3(),p1=new T.Vector3(),tempQ=new T.Quaternion();
function oriented(f){
  return tempQ.setFromRotationMatrix(basis.makeBasis(V(f.right),V(f.up),V(f.f).negate()));
}
const xyz=q=>[q.x,q.y,q.z,q.w];
function light(scene){
  scene.add(new T.HemisphereLight(0xc4e8f2,0x9b6750,1.70));
  const sun=new T.DirectionalLight(0xffcb93,2.45);sun.position.set(-10,19,6);scene.add(sun);
  const edge=new T.DirectionalLight(0x7bbcc4,1.4);edge.position.set(13,7,-19);scene.add(edge);
  const lamp=new T.PointLight(0xffbe72,56,28,1.6);scene.add(lamp);
  return lamp;
}
export function createRailRide(canvas){
  const scene=new T.Scene();const camera=new T.PerspectiveCamera(69,1,.095,260);
  let gpu=null,software=null,drawCanvas=canvas,disposed=false,dragon=null;
  let shutter=null,pull=0;
  let gl;
  try{gl=canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'high-performance'});}catch{}
  if(gl){
    try{gpu=new T.WebGLRenderer({canvas,context:gl,antialias:true,alpha:false});
      gpu.outputColorSpace=T.SRGBColorSpace;gpu.toneMapping=T.ACESFilmicToneMapping;gpu.toneMappingExposure=1.19;
    }catch{gpu=null;}
  }
  function fallback(){
    if(software)return;
    shutter?.dispose();shutter=null;
    dragon?.dispose();dragon=null;
    // Browsers cannot create a 2D context on a canvas that once held WebGL.
    if(gl){drawCanvas=canvas.cloneNode(false);canvas.replaceWith(drawCanvas);}
    software=softwareRail(drawCanvas);
    drawCanvas.closest('.mine-run').dataset.renderer='software-3d';
  }
  const lost=e=>{e.preventDefault();fallback();};
  if(gpu)shutter=createRailShutter(gpu);
  if(!gpu)fallback();else{canvas.closest('.mine-run').dataset.renderer='webgl-3d';canvas.addEventListener('webglcontextlost',lost);}
  const rock=new T.TextureLoader().load(new URL('./mine-shale.webp',import.meta.url).href);
  const vistas=new T.TextureLoader().load(new URL('./mine-vistas.webp',import.meta.url).href);
  vistas.colorSpace=T.SRGBColorSpace;
  rock.wrapS=rock.wrapT=T.RepeatWrapping;rock.colorSpace=T.SRGBColorSpace;rock.anisotropy=gpu?Math.min(4,gpu.capabilities.getMaxAnisotropy()):1;
  const cart=makeCart(),hero=makeGeneral();scene.add(cart.body,hero.root);
  for(const {axle} of cart.axles)scene.add(axle);
  const sparksGeo=new T.BufferGeometry(),sparksXYZ=new Float32Array(34*6),sparksColor=new Float32Array(34*6);
  for(let i=0;i<34;i++)sparksColor.set([1,.83,.39,.85,.22,.035],i*6);
  sparksGeo.setAttribute('position',new T.BufferAttribute(sparksXYZ,3).setUsage(T.DynamicDrawUsage));
  sparksGeo.setAttribute('color',new T.BufferAttribute(sparksColor,3));
  const sparks=new T.LineSegments(sparksGeo,new T.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.91,depthWrite:false,blending:T.AdditiveBlending}));
  sparks.frustumCulled=false;scene.add(sparks);
  const lamp=light(scene);
  let geometry=null,sceneKey='',lake=null,physics=null,lastPhase='',wheelAngle=0,lastDistance=null,lastWheelPoint=null,boarding=makeVault();
  let lastPaint=-Infinity,lastHeight=0,lastWidth=0,lastFrame=null;
  function resize(width,height){
    if(width<1||height<1)return;
    camera.aspect=width/height;camera.updateProjectionMatrix();
    const ratio=gpu&&!software?Math.min(window.devicePixelRatio||1,1.35,1440/width,900/height):Math.min(.82,800/width,550/height);
    const w=Math.max(1,Math.round(width*ratio)),h=Math.max(1,Math.round(height*ratio));
    if(lastWidth===w&&lastHeight===h)return;lastWidth=w;lastHeight=h;
    if(gpu&&!software){gpu.setSize(w,h,false);}else{drawCanvas.width=w;drawCanvas.height=h;}
  }
  function attachToRails(d,path){
    const f=frameAt(d,path),wh=wheelPoints(d,path);
    if(lastDistance!==null&&lastWheelPoint)wheelAngle+=Math.sign(d-lastDistance)*V(f.p).distanceTo(lastWheelPoint)/WHEEL_RADIUS;
    lastDistance=d;lastWheelPoint=V(f.p);
    for(let j=0;j<cart.axles.length;j++){
      const {axle,wheels}=cart.axles[j], [l,r]=wh[j];
      axle.position.addVectors(V(l.center),V(r.center)).multiplyScalar(.5);axle.quaternion.copy(oriented(l));
      for(const wheel of wheels)wheel.rotation.x=-wheelAngle;
    }
    // The chassis bridges the two bogies. Camera and rider share this transform,
    // while each bogie's two contact patches use the actual gauge and cant.
    const rear=cart.axles[0].axle.position,front=cart.axles[1].axle.position;
    const forward=p0.subVectors(front,rear).normalize(),right=V(f.right);
    const localUp=p1.crossVectors(right,forward).normalize();right.crossVectors(forward,localUp).normalize();
    cart.body.quaternion.setFromRotationMatrix(basis.makeBasis(right,localUp,forward.clone().negate()));
    cart.body.position.addVectors(front,rear).multiplyScalar(.5).addScaledVector(localUp,-WHEEL_RADIUS);
    return f;
  }
  function seatPerson(t){
    hero.root.position.set(0,1.035,.21).applyQuaternion(cart.body.quaternion).add(cart.body.position);
    hero.root.quaternion.copy(cart.body.quaternion);hero.pose(t,1,0);
  }
  function wheelSparks(f,s,phase,clock){
    sparks.visible=['approach','boost','fall','divert'].includes(phase);
    if(!sparks.visible)return;
    for(let i=0;i<34;i++){
      const age=(clock*.94+noise(i,42))%.46, side=i%2?1:-1, spread=.7+noise(i,43)*2.4;
      const wheel=offset(f,side*.69,-.03,.71);
      const point=t=>wheel.map((v,j)=>v+f.right[j]*side*(.05+spread*t)+f.up[j]*(2.65*t-4.9*t*t)-f.f[j]*(.4+s*.13)*t);
      sparksXYZ.set(point(age),i*6);sparksXYZ.set(point(Math.max(0,age-.036)),i*6+3);
    }
    sparksGeo.attributes.position.needsUpdate=true;
  }
  function looseWheels(){
    for(const {axle,wheels,localZ} of cart.axles){
      axle.position.set(0,WHEEL_RADIUS,localZ).applyQuaternion(cart.body.quaternion).add(cart.body.position);
      axle.quaternion.copy(cart.body.quaternion);for(const wheel of wheels)wheel.rotation.x=-wheelAngle;
    }
  }
  function gaze(eye,point,upVector=new T.Vector3(0,1,0),fov=69){
    camera.up.copy(upVector);camera.position.copy(eye);camera.lookAt(point);camera.fov=fov;camera.updateProjectionMatrix();
  }
  function fromRail(f,x,y,z){return V(offset(f,x,y,z));}
  function strikeShot(s,eye,look,railUp){
    const fr=strikeFrame(s.index,s.history),age=s.strikeAge;
    const target=fromRail(fr,-s.side*GAUGE/2,1.3,0);
    const actor=dragon?.focus();
    if(actor)target.lerp(actor,age==null?.68:.68*(1-ease((age-.39)/.50)));
    if(age!=null){
      // Detach from the speeding cart before impact. The intact turnout and
      // the rail about to break remain in the same shot on both outcomes.
      eye.lerp(fromRail(fr,-s.side*3.65,4.0,-13.35),ease(age/.57));
      railUp.lerp(new T.Vector3(0,1,0),ease(age/.57));
      if(!s.reduced){
        const after=age-DRAGON_CONTACT_DELAY,shock=ease(after/.045)*(1-ease((after-.04)/.26));
        eye.addScaledVector(V(fr.right),.13*Math.sin(after*63)*shock);
        eye.y+=.08*Math.sin(after*51)*shock;
      }
    }
    look.copy(target);
    const width=age==null?53:mix(53,62,ease(age/.53));
    return Math.min(94,T.MathUtils.radToDeg(2*Math.atan(Math.tan(T.MathUtils.degToRad(width)/2)*Math.max(1,1.44/camera.aspect))));
  }
  function lights(s,lakeExterior){
    if(lakeExterior){scene.background.setHex(0xcacbb9);scene.fog.color.setHex(0xc4ccbb);scene.fog.near=20;scene.fog.far=95;lamp.intensity=5;}
    else{scene.background.setHex(0x142332);scene.fog.color.setHex([0x29434c,0x244a47,0x463441,0x343c53,0x34483e][s.index%5]);scene.fog.near=s.crossing?13:10;scene.fog.far=s.crossing?126:98;lamp.intensity=28;}
    lamp.position.copy(cart.body.position).add(new T.Vector3(.48,2.05,-2.6).applyQuaternion(cart.body.quaternion));
  }
  scene.background=new T.Color();scene.fog=new T.Fog(0x283c41,9,75);
  function applySimulation(dt,water){
    const hit=physics.sample(dt);
    cart.body.position.copy(physics.cart.position);cart.body.quaternion.copy(physics.cart.quaternion);
    hero.root.position.copy(physics.hero.position);hero.root.quaternion.copy(physics.hero.quaternion);
    hero.pose(dt,clamp(1-dt*2),clamp(dt*2));wheelAngle+=.11;looseWheels();
    if(water)lake.splash(hit.heroImpact||hit.impact,dt);
  }
  function drawWorld(){
    const focus=dragon?.focus();
    if(software){software.render(scene,camera,focus,pull);return;}
    if(pull>.001&&shutter&&focus)shutter.draw(scene,camera,focus,pull);
    else gpu.render(scene,camera);
  }
  function render(s){
    if(disposed)return;
    // Actual render cadence is independent of the simulation clock and cannot
    // enqueue hundreds of GPU frames when the tab resumes or time is fast-forwarded.
    const wall=performance.now(),changed=lastPhase!==s.phase;
    if(!changed && wall-lastPaint<(software?56:12))return;
    lastPaint=wall;
    if(changed){physics=null;if(s.phase==='boarding')boarding=makeVault();lastPhase=s.phase;}
    const {index,count,distance,phase,elapsed,clock,reduced}=s, fork=forkAt(index);
    const fall=phase==='fall'||phase==='wasted';
    const broken=fall&&!s.crossing?(Number.isInteger(s.lane)?s.lane:Math.floor((count-1)/2)):null;
    const history=s.history;
    const branch=Number.isInteger(s.lane)?s.lane:Math.floor((count-1)/2);
    const path=(Number.isInteger(s.lane)||fall)&&!s.crossing?routeWith(history,index,branch,count):history.slice(0,index);
    const lakeExterior=phase==='launch';
    const crossingFailure=fall && s.crossing;
    // Keep the visible bridge and portal behind the cart until it is actually
    // inside the selected bore. Progress can already point at the next question.
    const throughPrevious=index>0&&phase==='ride'&&distance<forkAt(index-1)+44;
    const setIndex=throughPrevious?index-1:index;
    const setCount=throughPrevious?(s.lastCount||4):count;
    const setSide=setIndex===1?s.firstSide:-s.firstSide;
    const setPath=hasCrossing(setIndex)?withBypass(history.slice(0,setIndex),setIndex,setSide):history.slice(0,setIndex);
    const key=[setIndex,JSON.stringify(setPath),setCount,broken,lakeExterior,crossingFailure].join('/');
    if(key!==sceneKey){
      if(geometry){scene.remove(geometry);disposeWorld(geometry);geometry=null;}
      if(lake)lake.group.visible=lakeExterior;
      if(lakeExterior){
        if(!lake){lake=lakeSet(vistas,rock);scene.add(lake.group);}lake.group.visible=true;
      }else{geometry=makeRailWorld({index:setIndex,history,count:setCount,broken,crossingFailure,stoneTexture:rock,vistas,side:setSide});scene.add(geometry);}
      sceneKey=key;
    }
    geometry?.userData.animate?.(clock);
    // The bank starts in real time in the last eight metres of the approach.
    // Its final tangent and pose are the first frame of the timed slow shot.
    const entry=hasCrossing(index)&&setIndex===index&&phase==='ride'&&!history[index-1]?.bypass
      ?clamp((distance-crossingAt(index)+25)/8):0;
    if(hasCrossing(index)&&!lakeExterior&&setIndex===index){
      const crossed=Boolean(history[index-1]?.bypass);
      geometry?.userData.collapse?.(s.strikeAge??(crossed?4:null));
      if(s.crossing||phase==='divert'||entry>0){
        dragon??=dragonPass(scene,Boolean(software));
        const center=strikeFrame(index,history);
        dragon.frame(entry?{...s,diveProgress:entry-1}:s,center);
      }else dragon?.hide();
    }else dragon?.hide();
    hero.root.visible=true;cart.body.visible=true;sparks.visible=false;
    cart.hands.visible=['ride','boost','question','approach','hazard','qte','divert'].includes(phase);
    cart.hands.rotation.z=phase==='divert'?-s.side*.27*Math.sin(Math.PI*ease(elapsed/1.66)):0;
    if(phase==='boarding'||phase==='empty'){
      const t=phase==='empty'?0:elapsed;
      const d=6.4+1.6*ease((t-1.82)/1.20);const f=attachToRails(d,[]);
      if(t<.70){
        const run=ease(t/.70);
        hero.root.position.copy(fromRail(f,mix(-3.35,-1.31,run),.75+.045*Math.sin(t*16),-.24));
        hero.root.quaternion.copy(oriented(f)).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),-1.57+run*.62));hero.pose(t,0,0,1);
      }else{
        const p=boarding(Math.min(1.18,t-.70)),settle=ease((t-1.45)/.50);
        hero.root.position.copy(fromRail(f,mix(p[0],0,settle),mix(p[1],1.035,settle),-mix(p[2],.21,settle)));
        hero.root.quaternion.copy(oriented(f)).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),-.9*(1-ease((t-.70)/.73))));
        hero.pose(t,ease((t-1.03)/.63),.47*Math.sin(Math.PI*ease((t-.7)/.85)));
      }
      const push=ease((t-1.82)/1.2),orbit=reduced?0:.43*Math.sin(t*.7);
      const vision=fromRail(f,-.5-.22*(1-push),1.16,0);
      const side=fromRail(f,-3.54-orbit,2.20+orbit*.2,3.90-.4*t);
      const eye=fromRail(f,0,1.58,.06),look=fromRail(f,0,1.6,7);
      gaze(side.lerp(eye,push),vision.lerp(look,push),V(f.up),mix(44,69,push));
    }else if(fall){
      const t=phase==='wasted'?2.35:elapsed,rollTime=.90,edge=s.crossing?crossingAt(index)+5:fork+10;
      const d=mix(s.failureStart??fork-5,edge,Math.min(1,t/rollTime));
      const f=attachToRails(d,path);
      seatPerson(t);
      if(t<rollTime)wheelSparks(f,17,'fall',clock);
      if(t>=rollTime){
        if(!physics)physics=releaseCart({origin:f.p,forward:f.f,rotation:xyz(cart.body.quaternion),water:false,velocity:15});
        applySimulation(t-rollTime,false);
      }
      const view=clamp((t-.54)/1.63),focus=cart.body.position.clone().lerp(hero.root.position,.70);
      // Third-person camera tracks part of the fall, keeping the broken rail
      // high in frame as a fixed depth reference while the two bodies separate.
      const stamp=V(fallCameraPosition(path,edge,t,s.crossing?s.side:0));
      if(s.crossing&&t<1.69){
        const cut=ease((t-.97)/.72);
        const eye=fromRail(f,0,1.72,-.21),look=new T.Vector3(),up=V(f.up);
        const field=strikeShot(s,eye,look,up);
        hero.root.visible=t>.36;cart.hands.visible=t<=.36;
        gaze(eye.lerp(stamp,cut),look.lerp(focus,cut),up.lerp(new T.Vector3(0,1,0),cut),mix(field,mix(49,62,view),cut));
      }else gaze(stamp,focus,new T.Vector3(0,1,0),mix(49,62,view));
    }else if(lakeExterior){
      const t=elapsed,release=.56,launchDir=[0,.19,-.982];
      lake.tick(t);
      if(t<release){
        cart.body.position.set(0,12,mix(4.2,-2.65,t/release));cart.body.quaternion.identity();looseWheels();seatPerson(t);
      }else{
        if(!physics)physics=releaseCart({origin:[0,12,-2.65],forward:launchDir,rotation:[0,0,0,1],water:true,velocity:12.3});
        applySimulation(t-release,true);
      }
      const follow=cart.body.position.clone().lerp(hero.root.position,.7+.29*ease((t-2.05)/1.0));
      const landing=ease((t-1.85)/1.3);
      const eye=new T.Vector3(mix(9.2+2*t,6.9,landing),mix(12.4-1.65*Math.min(3,t),3.15,landing),2-8*t);
      const target=follow.clone();target.y+=.50;
      gaze(eye,target,new T.Vector3(0,1,0),mix(49,59,ease(t/3)));
    }else{
      const f=attachToRails(distance,path);seatPerson(clock);hero.root.visible=false;
      wheelSparks(f,s.speed,phase,clock);
      const shake=reduced?0:clamp(s.speed/19), bob=shake*.025*Math.sin(distance*6.9);
      const eye=fromRail(f,0,1.72+bob,-.21);
      const look=fromRail(frameAt(distance+10,path),0,1.58+bob+.030*Math.sin(clock*7)*shake,0);
      // Once the points are set, follow the chosen rails into the bend.
      // Looking back at the other signs makes the carriage appear to slide sideways.
      const signFocus=phase==='boost'?1-ease(elapsed/.95):1;
      const junction=(1-ease((Math.abs(distance-fork)-7)/22))*signFocus;
      let field=68+7*shake;
      const signPositions=geometry?.userData.signalPositions;
      if(junction>.01 && signPositions?.length){
        // The general rises from the seat at the signal. On the crown of the
        // trestle the downhill rails would otherwise drop behind the cart lip.
        eye.addScaledVector(V(f.up),junction*(index===3?1.05:.44));
        eye.addScaledVector(V(f.f),junction*.56);
        const signs=signPositions.map(V);
        const middle=signs[0].clone().lerp(signs.at(-1),.5);middle.y-=.86;
        look.lerp(middle,junction);
        gaze(eye,look,V(f.up),field);camera.updateMatrixWorld();
        let required=field;
        for(const sign of signs){
          const v=sign.clone().applyMatrix4(camera.matrixWorldInverse);
          if(v.z>=-.1)continue;
          const horizontal=(Math.abs(v.x)+.86)/(camera.aspect*.86);
          const vertical=(Math.abs(v.y)+.86)/.78;
          required=Math.max(required,T.MathUtils.radToDeg(2*Math.atan(Math.max(horizontal,vertical)/-v.z)));
        }
        field=mix(field,Math.min(146,required),junction);
      }
      let up=V(f.up);
      if(entry>0){
        const staging=look.clone();
        const narrower=strikeShot(s,eye,staging,up);
        look.lerp(staging,ease(entry));field=mix(field,narrower,ease(entry));
      }else if(s.crossing||phase==='divert'){
        field=strikeShot(s,eye,look,up);
        if(phase==='divert'){
          const cut=ease((elapsed-.97)/.53),cab=ease((distance-crossingAt(index)-12)/16);
          hero.root.visible=elapsed>.36&&cab<.82;cart.hands.visible=elapsed<=.36||cab>.85;
          const lean=ease(elapsed/.33)*(1-ease((elapsed-.85)/.78));
          hero.root.rotateZ(-s.side*.54*lean);hero.root.position.addScaledVector(V(f.right),s.side*.29*lean);
          hero.pose(clock,1,.28*lean);
          const chaseEye=fromRail(f,-s.side*3.5,2.8,-4.5).lerp(fromRail(f,0,1.72,-.21),cab);
          const chaseLook=fromRail(f,0,1.12,2.3).lerp(fromRail(frameAt(distance+10,path),0,1.58),cab);
          eye.lerp(chaseEye,cut);look.lerp(chaseLook,cut);up.lerp(V(f.up),cut);
          field=mix(field,mix(65,68+7*shake,cab),cut);
        }
      }
      gaze(eye,look,up,field);
    }
    lights(s,lakeExterior);
    camera.updateMatrixWorld();dragon?.compose(camera);
    pull=0;
    if(!reduced&&(s.crossing||phase==='divert')&&dragon?.focus()){
      const progress=clamp(s.diveProgress??0);
      const release=s.strikeAge==null?1:1-ease((s.strikeAge-.68)/.59);
      pull=(.026+.075*progress)*release;
    }
    drawWorld();
    lastFrame={camera:camera.position.toArray(),cart:cart.body.position.toArray(),hero:hero.root.position.toArray(),phase,branch,cameraType:!fall&&!lakeExterior&&phase!=='boarding'?'cab':'external'};
  }
  return {render,resize,frame:()=>lastFrame,capture(){
    if(gpu&&!software)drawWorld();
    return drawCanvas;
  },dispose(){
    disposed=true;canvas.removeEventListener('webglcontextlost',lost);if(geometry)disposeWorld(geometry);
    if(lake)disposeWorld(lake.group);for(const g of [cart.body,...cart.axles.map(x=>x.axle),hero.root])g.traverse(o=>{if(o.userData.baked)o.geometry.dispose();});
    shutter?.dispose();dragon?.dispose();sparksGeo.dispose();sparks.material.dispose();rock.dispose();vistas.dispose();software?.dispose();gpu?.dispose();gpu?.forceContextLoss();scene.clear();
  }};
}
