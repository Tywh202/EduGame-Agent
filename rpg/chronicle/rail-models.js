import * as T from '../noesis/vendor/three.module.min.js';
import {GAUGE,AXLE_SPACING,WHEEL_RADIUS,clamp} from './rail-path.js';
import {finish} from './rail-surface.js';

const unitBox=new T.BoxGeometry(1,1,1);
const unitCylinder=new T.CylinderGeometry(1,1,1,14);
const unitBall=new T.SphereGeometry(1,12,8);
const mat=(color,metalness=0,roughness=.7,emissive=0)=>new T.MeshStandardMaterial({color,metalness,roughness,emissive});
export const palette={
  iron:mat(0x343c45,.68,.47), steel:mat(0x9aa4a7,.7,.31), edge:mat(0xe0aa68,.56,.38),
  copper:mat(0x9b5335,.54,.53), plate:mat(0x4d656b,.62,.54), wood:mat(0x70442b,0,.91), dark:mat(0x202a34,.16,.74),
  cloth:mat(0x9d2832,0,.88), cloak:mat(0xbc3942,0,.79), border:mat(0xe4ac58,.44,.49), armor:mat(0x3d6371,.57,.42),
  mail:mat(0x456064,.52,.60), leather:mat(0x54352a,.06,.72), skin:mat(0xd8a274,0,.69), hair:mat(0x28262a,0,.92),
  lamp:mat(0xffd297,.12,.33,0xff8b2b),
};
function piece(group,geo,material,x,y,z,sx,sy,sz) {
  const obj=new T.Mesh(geo,material);obj.position.set(x,y,z);obj.scale.set(sx,sy,sz);group.add(obj);return obj;
}
function box(g,m,x,y,z,w,h,d){return piece(g,unitBox,m,x,y,z,w,h,d);}
function ball(g,m,x,y,z,w,h,d){return piece(g,unitBall,m,x,y,z,w,h,d);}
function tube(g,m,a,b,r) {
  const start=new T.Vector3(...a),end=new T.Vector3(...b),line=end.clone().sub(start);
  const o=piece(g,unitCylinder,m,0,0,0,r,line.length(),r);
  o.position.addVectors(start,end).multiplyScalar(.5);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),line.normalize());
  return o;
}
function plate(g,m,points){
  const d=new T.BufferGeometry();const verts=[];
  for(let i=1;i<points.length-1;i++)verts.push(...points[0],...points[i],...points[i+1]);
  d.setAttribute('position',new T.Float32BufferAttribute(verts,3));d.computeVertexNormals();const obj=new T.Mesh(d,m);g.add(obj);
}
const v=new T.Vector3(),n=new T.Vector3(),normal=new T.Matrix3();
// Collapse each rigid component into a handful of draw calls. Articulated joints
// remain independent Objects; no skeleton or animation is baked into the camera.
export function bake(group){
  for(const child of [...group.children])if(!child.isMesh)bake(child);
  const batches=new Map();
  for(const child of [...group.children]){
    if(!child.isMesh||Array.isArray(child.material))continue;
    child.updateMatrix(); normal.getNormalMatrix(child.matrix);
    let batch=batches.get(child.material);if(!batch){batch={p:[],n:[],uv:[]};batches.set(child.material,batch);}
    const g=child.geometry,pos=g.attributes.position,norm=g.attributes.normal,len=g.index?.count??pos.count;
    for(let ii=0;ii<len;ii++){
      const i=g.index?g.index.getX(ii):ii;
      v.fromBufferAttribute(pos,i).applyMatrix4(child.matrix);n.fromBufferAttribute(norm,i).applyMatrix3(normal).normalize();
      batch.p.push(v.x,v.y,v.z);batch.n.push(n.x,n.y,n.z);
      batch.uv.push(g.attributes.uv?.getX(i)??0,g.attributes.uv?.getY(i)??0);
    }group.remove(child);
  }
  for(const [m,b] of batches){
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(b.n,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2));
    const mesh=new T.Mesh(g,m);mesh.userData.baked=true;group.add(mesh);
  }
}
export function makeCart(){
  const body=new T.Group(),p=palette;
  for(const [k,m] of Object.entries(p))if(!m.map&&k!=='skin'&&k!=='lamp')finish(m,k==='wood'?'timber':m.metalness>.30?'steel':'woven');
  box(body,p.dark,0,.35,0,1.42,.19,1.76);box(body,p.wood,0,.47,0,1.32,.11,1.52);
  for(const side of [-1,1]){
    const x=side*.73;
    const wall=box(body,p.plate,side*.746,.78,0,.075,.69,1.86);wall.rotation.z=-side*.19;
    tube(body,p.edge,[side*.82,1.12,-.98],[side*.82,1.12,.98],.047);
    for(const z of [-.85,-.42,0,.42,.85]){
      tube(body,p.copper,[x*.88,.43,z],[side*.82,1.105,z],.037);
      for(const h of [.49,.79,1.04])ball(body,p.edge,side*(.704+(h-.47)*.19),h,z,.055,.05,.048);
    }
    for(const z of [-.88,.88]){
      box(body,p.iron,x*.73,.32,z,.18,.19,.44);
      for(const h of [.32,.35,.38])box(body,p.steel,x*.8,h,z,.13,.022,.43-(h-.32)*2);
    }
  }
  for(const sign of [-1,1]){
    const panel=box(body,p.plate,0,.78,sign*.89,1.45,.67,.065);panel.rotation.x=sign*.2;
    tube(body,p.edge,[-.81,1.13,sign*.98],[.81,1.13,sign*.98],.045);
    for(const x of [-.61,.61])tube(body,p.copper,[x*.88,.46,sign*.85],[x,1.08,sign*.974],.035);
    for(const x of [-.6,0,.6])ball(body,p.edge,x,.75,sign*.926,.041,.041,.03);
    for(const x of [-.53,-.27,0,.27,.53]){
      ball(body,p.copper,x,.98,sign*.873,.026,.024,.034);
      box(body,p.dark,x,.99,sign*.868,.020,.006,.03);
    }
    tube(body,p.iron,[-.52,.88,sign*.831],[.52,.88,sign*.831],.032);
    for(const x of [-.44,.44])box(body,p.iron,x,.24,sign*1.045,.10,.09,.25);
  }
  box(body,p.wood,0,.70,.24,1.34,.10,.38);box(body,p.edge,0,.64,.24,1.02,.035,.34);
  tube(body,p.steel,[.54,.49,-.51],[.57,1.18,-.62],.036);ball(body,p.leather,.57,1.19,-.62,.064,.074,.065);
  // Bolted safety lamp and a wire cage on the prow.
  box(body,p.dark,0,.85,-1.024,.31,.30,.12);
  box(body,p.lamp,0,.85,-1.10,.21,.20,.025);
  for(const x of [-.085,0,.085])tube(body,p.iron,[x,.74,-1.13],[x,.96,-1.13],.011);
  for(const y of [.75,.95])tube(body,p.edge,[-.13,y,-1.125],[.13,y,-1.125],.014);
  const grille=box(body,p.copper,0,.35,1.16,.41,.12,.08);grille.rotation.x=.08;
  bake(body);
  const axles=[];
  for(let i=0;i<2;i++){
    const axle=new T.Group(),wheels=[];
    tube(axle,p.iron,[-.78,0,0],[.78,0,0],.071);
    for(const side of [-1,1]){
      const wheel=new T.Group();
      const flange=piece(wheel,unitCylinder,p.iron,-side*.052,0,0,WHEEL_RADIUS+.035,.043,WHEEL_RADIUS+.035);flange.rotation.z=Math.PI/2;
      const rim=piece(wheel,unitCylinder,p.steel,0,0,0,WHEEL_RADIUS,.098,WHEEL_RADIUS);rim.rotation.z=Math.PI/2;
      const inset=piece(wheel,unitCylinder,p.dark,side*.061,0,0,.221,.035,.221);inset.rotation.z=Math.PI/2;
      for(let j=0;j<6;j++){const a=j*Math.PI/3; tube(wheel,p.iron,[side*.09,0,0],[side*.091,.204*Math.sin(a),.204*Math.cos(a)],.025);}
      const cap=piece(wheel,unitCylinder,p.edge,side*.097,0,0,.078,.045,.078);cap.rotation.z=Math.PI/2;
      bake(wheel);wheel.position.x=side*GAUGE/2;axle.add(wheel);wheels.push(wheel);
    }
    axles.push({axle,wheels,localZ:(i===0?1:-1)*AXLE_SPACING/2});
  }
  const hands=new T.Group();
  for(const s of [-1,1]){
    const x=s*.51;
    tube(hands,p.leather,[x+s*.13,.83,-.35],[x,1.08,-.75],.063);
    tube(hands,p.armor,[x+s*.14,.83,-.34],[x+s*.045,1.01,-.60],.081);
    ball(hands,p.leather,x,1.105,-.80,.073,.045,.093);
    for(let j=0;j<4;j++){
      const xx=x+s*(j-1.5)*.028;
      tube(hands,p.leather,[xx,1.14,-.8],[xx,1.148,-.902],.022);
      tube(hands,p.leather,[xx,1.148,-.902],[xx,1.092,-.932],.019);
    }
    tube(hands,p.leather,[x-s*.038,1.108,-.79],[x-s*.097,1.12,-.87],.026);
  }
  bake(hands);body.add(hands);
  return {body,axles,hands};
}
function joint(parent,x,y,z){const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;}
export function makeGeneral(){
  const g=new T.Group(),p=palette;
  // The pelvis pivot is also the rigid-body origin after ejection.
  box(g,p.armor,0,.25,0,.47,.49,.29);
  box(g,p.leather,0,.055,0,.51,.103,.33);box(g,p.border,0,.057,-.18,.112,.083,.035);
  for(let row=0;row<4;row++)for(let col=0;col<7;col++){
    const x=(col-3)*.058+(row%2)*.013,y=.13+row*.079;
    box(g,row%2?p.mail:p.armor,x,y,-.158,.055,.091,.032);
    if(col%2===0)ball(g,p.border,x,y+.02,-.178,.014,.012,.009);
  }
  for(let row=0;row<3;row++)for(const side of [-1,1])box(g,p.armor,side*.188,-.045-row*.075,.01,.16,.093,.33);
  const sash=box(g,p.cloth,0,.29,-.19,.091,.57,.026);sash.rotation.z=-.55;
  tube(g,p.border,[-.23,.52,-.12],[.2,.12,-.16],.018);
  const neck=joint(g,0,.54,0);ball(neck,p.skin,0,.135,-.016,.14,.169,.124);
  for(const s of [-1,1]){
    ball(neck,p.skin,s*.134,.142,-.012,.028,.046,.029);
    ball(neck,p.skin,s*.071,.115,-.11,.061,.039,.028);
    const brow=box(neck,p.hair,s*.056,.182,-.124,.070,.013,.017);brow.rotation.z=s*.15;
    box(neck,p.skin,s*.055,.157,-.128,.054,.024,.011);box(neck,p.hair,s*.055,.156,-.135,.026,.019,.012);
    const flap=box(neck,p.armor,s*.135,.13,.025,.042,.17,.146);flap.rotation.z=-s*.085;
  }
  ball(neck,p.skin,0,.122,-.135,.031,.041,.032);
  box(neck,p.leather,0,.084,-.129,.056,.008,.009);
  for(const side of [-1,1]){
    tube(neck,p.border,[side*.121,.275,-.063],[side*.047,.361,.004],.009);
    for(let i=0;i<3;i++)box(neck,p.mail,side*.15,.075+i*.035,.036,.013,.028,.14);
  }
  ball(neck,p.armor,0,.235,.015,.169,.144,.154);box(neck,p.border,0,.198,-.129,.256,.027,.066);
  ball(neck,p.hair,0,.37,.034,.075,.075,.077);
  ball(neck,p.cloak,0,.42,.085,.06,.07,.105);ball(neck,p.cloth,0,.37,.16,.041,.09,.12);
  box(neck,p.cloak,0,-.016,0,.335,.095,.26);
  const cape=joint(g,0,.47,.165);
  plate(cape,new T.MeshStandardMaterial({color:0xb73740,side:T.DoubleSide,roughness:.82}),
    [[-.22,0,0],[.2,0,0],[.29,-.77,.12],[.10,-.72,.09],[-.07,-.84,.08],[-.28,-.72,.12]]);
  const blade=joint(g,-.26,-.01,.20);blade.rotation.z=-.35;
  box(blade,p.dark,0,-.24,0,.071,.76,.062);box(blade,p.edge,0,.13,0,.18,.042,.079);
  box(blade,p.leather,0,.235,0,.057,.16,.061);ball(blade,p.border,0,.329,0,.043,.042,.043);
  const limbs=[];
  for(const side of [-1,1]){
    const arm=joint(g,side*.292,.428,0),fore=joint(arm,0,-.273,0);
    ball(arm,p.armor,0,-.006,0,.128,.121,.166);box(arm,p.border,0,-.065,0,.202,.035,.256);
    tube(arm,p.mail,[0,-.08,0],[0,-.25,0],.073);
    tube(fore,p.leather,[0,-.022,0],[0,-.216,0],.069);
    box(fore,p.armor,0,-.126,-.038,.144,.14,.105);ball(fore,p.skin,0,-.25,0,.065,.08,.058);
    for(let k=0;k<4;k++)ball(fore,p.leather,side*(k-1.5)*.023,-.291,-.036,.013,.036,.023);
    const hip=joint(g,side*.138,-.106,0),shin=joint(hip,0,-.329,0);
    tube(hip,p.leather,[0,0,0],[0,-.315,0],.097);
    ball(hip,p.armor,0,-.292,-.036,.104,.101,.096);
    tube(shin,p.dark,[0,0,0],[0,-.27,0],.081);box(shin,p.leather,0,-.287,-.038,.16,.112,.245);
    box(shin,p.border,0,-.151,-.013,.16,.031,.154);limbs.push({side,arm,fore,hip,shin});
  }
  bake(g);
  function pose(t,seat,air,run=0){
    const march=Math.sin(t*11)*run;
    for(const {side,arm,fore,hip,shin} of limbs){
      arm.rotation.set(.12+.76*seat+march*side*.68+air*(1.25+.30*Math.sin(t*6+side)),0,side*(.09+air*.86));
      fore.rotation.x=.28+.84*seat+air*(.39+.31*Math.sin(t*4-side));
      hip.rotation.x=1.45*seat+march*side*.76+air*(.36+side*.45*Math.sin(t*4.2));
      shin.rotation.x=-1.40*seat-Math.max(0,-side*march)*1.02-air*(.64+.24*side);
    }
    neck.rotation.x=.09*seat-.14*air;cape.rotation.x=-.21-.43*seat-air*(.48+.15*Math.sin(t*5));
  }
  return {root:g,pose};
}
