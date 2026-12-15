import * as T from '../noesis/vendor/three.module.min.js';
import {frameAt,offset,withBypass,crossingAt,GAUGE,DRAGON_CONTACT_DELAY,clamp,ease} from './rail-path.js';

export function strikeFrame(index,history){
  return frameAt(crossingAt(index)+6.8,withBypass(history,index,0));
}

// Choreograph the flight by its point of contact; pitch and bank then follow
// the tangent. All coordinates are metres in the frame of the first bridge joint.
const tipX=-GAUGE/2;
const approach=new T.CubicBezierCurve3(
  new T.Vector3(-11.2,7.2,-3.7),new T.Vector3(-7.0,8.55,-6.3),
  new T.Vector3(-4.45,6.9,3.4),new T.Vector3(tipX,0,0));
const entrance=new T.CubicBezierCurve3(new T.Vector3(-27.5,14.8,6.0),new T.Vector3(-22.0,8.8,1.0),
  approach.v0.clone().addScaledVector(approach.v0.clone().sub(approach.v1),.75),approach.v0);
const departure=new T.CubicBezierCurve3(
  approach.v3.clone(),approach.v3.clone().addScaledVector(approach.v3.clone().sub(approach.v2),.125),
  new T.Vector3(-12.5,8.5,8.0),new T.Vector3(-19.2,14.5,13.9));
const exitDirection=departure.v3.clone().sub(departure.v2).normalize();
export const DRAGON_CLEAR_TIME=2.18;
const axis=new T.Vector3(),wingUp=new T.Vector3(),point=new T.Vector3(),target=new T.Vector3();
const basis=new T.Matrix4();
export function flightAt(fr,side,progress,after=0){
  const u=clamp(progress),t=clamp(after/1.60),pos=new T.Vector3(),tangent=new T.Vector3();
  if(progress<0){
    entrance.getPoint(clamp(1+progress),pos);entrance.getTangent(clamp(1+progress),tangent);
  }else if(after<=0){
    approach.getPoint(u,pos);approach.getTangent(u,tangent);
  }else{
    departure.getPoint(t,pos);departure.getTangent(t,tangent);
    if(after>1.60)pos.addScaledVector(exitDirection,(after-1.60)*24.8);
    // The horn rebounds before the shoulders pitch up. Carry the heavier
    // body through the turn with a delay, keeping the wings over the bridge.
    const pullout=approach.getTangent(1).lerp(tangent,ease((after-.43)/.94));
    tangent.copy(pullout).normalize();
  }
  pos.x*=side;tangent.x*=side;
  const tip=new T.Vector3(...offset(fr,pos.x,pos.y,pos.z));
  const forward=new T.Vector3(...fr.right).multiplyScalar(tangent.x)
    .addScaledVector(axis.fromArray(fr.up),tangent.y)
    .addScaledVector(axis.fromArray(fr.f),tangent.z).normalize();
  const back=forward.clone().negate(),right=wingUp.fromArray(fr.up).cross(back).normalize();
  const crown=back.clone().cross(right).normalize();
  const rotation=new T.Quaternion().setFromRotationMatrix(basis.makeBasis(right,crown,back));
  const bank=-side*(.22*(1-ease(u))+.12*Math.sin(Math.PI*u)-.41*Math.sin(Math.PI*t));
  rotation.multiply(new T.Quaternion().setFromAxisAngle(axis.set(0,0,1),bank));
  // A single slowed wing stroke opens the dive. The shoulders fold for the
  // impact and push against the air as the animal climbs out.
  const time=.21+1.62*u+after*1.63+.75*Math.min(0,progress);
  const dive=ease(u/.91)*(1-ease(after/1.35));
  const recoil=after<=0?0:Math.sin(Math.PI*clamp(after/.42));
  return {tip,forward,rotation,time,dive,recoil};
}

export function poseDragon(dragon,flight){
  const root=dragon.root;
  root.position.set(0,0,0);root.quaternion.copy(flight.rotation);
  dragon.pose(flight.time,{dive:flight.dive,impact:flight.recoil});
  dragon.ramTip.getWorldPosition(point);
  root.position.copy(target.copy(flight.tip).sub(point));
  root.updateWorldMatrix(false,false);
}

export function strikeFlight(s,fr) {
  const after=Math.max(0,(s.strikeAge??0)-DRAGON_CONTACT_DELAY);
  return flightAt(fr,s.side,s.diveProgress??0,after);
}
