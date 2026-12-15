import * as T from '../noesis/vendor/three.module.min.js';
import {frameAt,wheelPoints} from './rail-path.js';
import {releaseCart} from './rail-physics.js';

const wagonHull=new T.Box3(new T.Vector3(-.99,-.13,-1.19),new T.Vector3(.99,1.25,1.19));
const riderHull=new T.Box3(new T.Vector3(-.60,-.76,-.46),new T.Vector3(.60,1.05,.46));
const unitScale=new T.Vector3(1,1,1);

// The bridge breaks outwards with the loose wagon. Remove the neighboring
// timber or steel section only if the simulated rider or wagon knocks it out.
export function wreckClearance(path,edge){
  const frame=frameAt(edge,path),bogies=wheelPoints(edge,path).map(([l,r])=>
    new T.Vector3().fromArray(l.center).lerp(new T.Vector3().fromArray(r.center),.5));
  const forward=bogies[1].sub(bogies[0]).normalize(),right=new T.Vector3().fromArray(frame.right);
  const up=new T.Vector3().crossVectors(right,forward).normalize();
  right.crossVectors(forward,up).normalize();
  const rotation=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(right,up,forward.negate()));
  const sim=releaseCart({origin:frame.p,forward:frame.f,rotation:rotation.toArray(),water:false,velocity:15});
  const envelopes=[],total=new T.Box3(),matrix=new T.Matrix4(),pos=new T.Vector3(),quat=new T.Quaternion();
  const previous=[];
  for(let tick=0;tick<=54;tick++){
    sim.sample(tick/30);
    [sim.cart,sim.hero].forEach((body,i)=>{
      matrix.compose(pos.copy(body.position),quat.copy(body.quaternion),unitScale);
      const box=(i===0?wagonHull:riderHull).clone().applyMatrix4(matrix).expandByScalar(.17);
      const sweep=box.clone();if(previous[i])sweep.union(previous[i]);
      previous[i]=box;envelopes.push(sweep);total.union(sweep);
    });
  }
  return {overlaps(box){return total.intersectsBox(box)&&envelopes.some(part=>part.intersectsBox(box));}};
}
