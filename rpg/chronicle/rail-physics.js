import {Body,Box,Vec3,World,Sphere} from '../../matching/vendor/cannon.mjs';

// Units are metres, kilograms and seconds. The integrator is decoupled from
// the render clock, so a lost frame never changes a jump or a collision.
const step=1/90;
const vec=a=>new Vec3(...a);
const xyz=p=>[p.x,p.y,p.z];
export function makeVault(){
  const world=new World({gravity:new Vec3(0,-9.81,0)});world.allowSleep=false;
  const seat=new Body({mass:0,shape:new Box(new Vec3(.67,.06,.45)),position:new Vec3(0,.65,.17)});
  const rider=new Body({mass:72,shape:new Sphere(.325),position:new Vec3(-1.31,.86,.24),linearDamping:.012});
  rider.velocity.set(2.06,3.58,0);world.addBody(seat);world.addBody(rider);
  let steps=0;
  return t=>{
    while(steps<Math.floor(t/step)){world.step(step);steps++;}
    return xyz(rider.position);
  };
}
export function releaseCart({origin,forward,rotation,water,velocity}){
  const world=new World({gravity:new Vec3(0,-9.81,0)});world.allowSleep=false;
  const cart=new Body({mass:110,linearDamping:.012,angularDamping:.07});
  cart.addShape(new Box(new Vec3(.74,.31,.90)),new Vec3(0,.70,0));
  for(const x of [-.69,.69])for(const z of [-.71,.71])cart.addShape(new Sphere(.27),new Vec3(x,.27,z));
  cart.position.copy(vec(origin));cart.quaternion.set(...rotation);
  cart.velocity.copy(vec(forward));cart.velocity.scale(velocity,cart.velocity);
  cart.angularVelocity.set(water?-.48:1.72,.30,water?.27:1.16);
  const hero=new Body({mass:71,linearDamping:.016,angularDamping:.14});
  hero.addShape(new Box(new Vec3(.23,.23,.15)),new Vec3(0,.15,0));
  hero.addShape(new Sphere(.15),new Vec3(0,.67,0));
  hero.addShape(new Box(new Vec3(.17,.20,.11)),new Vec3(0,-.29,0));
  const hip=cart.quaternion.vmult(new Vec3(0,1.05,.18));
  hero.position.copy(cart.position.vadd(hip));hero.quaternion.copy(cart.quaternion);
  hero.velocity.copy(cart.velocity);hero.velocity.y+=water?2.05:2.80;
  const side=cart.quaternion.vmult(new Vec3(water?1.65:2.60,0,-.55));hero.velocity.vadd(side,hero.velocity);
  // The impulse is applied off-centre to separate the rider and the tumbling tub.
  cart.applyImpulse(new Vec3(-22,9,0),new Vec3(0,0,.91));
  hero.angularVelocity.set(water?.69:1.16,-.45,water?.48:-1.37);
  // Initial contact is represented by the off-centre impulse. Excluding the
  // already seated pair prevents a second solver impulse from overlapping colliders.
  cart.collisionFilterGroup=2;cart.collisionFilterMask=1;
  hero.collisionFilterGroup=4;hero.collisionFilterMask=1;
  world.addBody(cart);world.addBody(hero);
  let steps=0,impact=null,heroImpact=null;
  return {
    cart,hero,
    sample(time){
      // Time on the defeat screen can be arbitrarily long; the last shot holds.
      const end=Math.floor(Math.min(5,Math.max(0,time))/step);
      while(steps<end){
        for(const body of [cart,hero]){
          if(!water)continue;
          const bodyY=body.position.y+(body===cart?.45:0);
          if(bodyY>0)continue;
          const depth=Math.min(2,-bodyY);
          if(body===cart && !impact)impact={p:xyz(body.position),at:steps*step};
          if(body===hero && !heroImpact)heroImpact={p:xyz(body.position),at:steps*step};
          const force=new Vec3(-body.velocity.x*2.8,9.81+depth*12-body.velocity.y*4.6,-body.velocity.z*2.8);
          force.scale(body.mass,force);body.applyForce(force);body.angularDamping=.78;
          if(body===hero){
            const headUp=body.quaternion.vmult(new Vec3(0,1,0)),axis=headUp.cross(new Vec3(0,1,0));
            axis.scale(18,axis);body.torque.vadd(axis,body.torque);
          }
        }
        world.step(step);steps++;
      }
      return {impact,heroImpact};
    },
  };
}
