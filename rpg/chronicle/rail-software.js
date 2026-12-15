import * as T from '../noesis/vendor/three.module.min.js';

// A small z-sorted projection of the same three-dimensional scene for browsers
// that disable WebGL. The rail mesh, axle positions and rigid bodies are shared.
export function softwareRail(canvas){
  const c=canvas.getContext('2d',{alpha:false}), view=new T.Matrix4(),m=new T.Matrix4(),local=new T.Matrix4(),world=new T.Matrix4();
  const normal=new T.Vector3(),cross=new T.Vector3(),l=new T.Vector3(-.35,.78,.35).normalize(),col=new T.Color(),q=new T.Vector3();
  const cache=new WeakMap(),position=new T.Vector3(),scale=new T.Vector3(),faces=[];
  const tint=new T.Color(),sky=new T.Color();
  let exposure=null;
  function geometry(g){
    if(cache.has(g))return cache.get(g);
    const p=g.attributes.position, vertices=Array.from({length:p.count},(_,i)=>new T.Vector3().fromBufferAttribute(p,i));
    const faces=[];
    const n=g.index?.count??p.count;
    for(let i=0;i<n;i+=3)faces.push(g.index?[g.index.getX(i),g.index.getX(i+1),g.index.getX(i+2)]:[i,i+1,i+2]);
    const out={vertices,faces};cache.set(g,out);return out;
  }
  // Project a triangle after clipping to the near plane. A single vertex
  // behind the lens must not cut a window through the floor or a rock wall.
  function nearClipped(points,near){
    const poly=[];
    for(let i=0;i<3;i++){
      const a=points[i],b=points[(i+1)%3];
      if(a.w>=near)poly.push(a);
      if((a.w>=near)===(b.w>=near))continue;
      const t=(near-a.w)/(b.w-a.w);
      poly.push(a.clone().lerp(b,t));
    }
    return poly;
  }
  function triangles(obj,transform,cam,near,far){
    const geom=obj.geometry;
    if(!geom.boundingSphere)geom.computeBoundingSphere();
    position.copy(geom.boundingSphere.center).applyMatrix4(transform).applyMatrix4(cam.matrixWorldInverse);
    const depth=-position.z;
    scale.setFromMatrixScale(transform);
    const r=geom.boundingSphere.radius*Math.max(scale.x,scale.y,scale.z);
    if(depth+r<near||depth-r>far||Math.abs(position.x)>Math.max(3,depth)*cam.aspect*1.5+r||Math.abs(position.y)>Math.max(3,depth)*1.4+r)return;
    const g=geometry(geom),colors=obj.material.vertexColors?geom.attributes.color:null;
    const vp=m.multiplyMatrices(view,transform);
    const clip=g.vertices.map(v=>new T.Vector4(v.x,v.y,v.z,1).applyMatrix4(vp));
    const divide=p=>new T.Vector3(p.x/p.w,p.y/p.w,p.z/p.w);
    const points=clip.map(p=>p.w>=near?divide(p):null);
    const normalMat=new T.Matrix3().getNormalMatrix(transform);
    for(const [a,b,d] of g.faces){
      let poly=[points[a],points[b],points[d]];
      if(poly.some(v=>!v)){
        if(poly.every(v=>!v))continue;
        poly=nearClipped([clip[a],clip[b],clip[d]],near).map(divide);
      }
      if(poly.every(p=>p.z>1)||poly.every(p=>p.x>1.01)||poly.every(p=>p.x< -1.01)||poly.every(p=>p.y>1.01)||poly.every(p=>p.y< -1.01))continue;
      const [pa,pb,pc]=poly;
      const winding=(pb.x-pa.x)*(pc.y-pa.y)-(pb.y-pa.y)*(pc.x-pa.x);
      if(Math.abs(winding)<.000003 || (obj.material.side===T.FrontSide&&winding<0) || (obj.material.side===T.BackSide&&winding>0))continue;
      normal.subVectors(g.vertices[b],g.vertices[a]);cross.subVectors(g.vertices[d],g.vertices[a]);normal.cross(cross).applyMatrix3(normalMat).normalize();
      const shade=obj.material.isMeshBasicMaterial?1.0:.58+Math.max(0,normal.dot(l))*.62;
      col.copy(obj.material.color).multiplyScalar(shade);
      if(obj.userData.railLabel)col.setHex(0x273530);
      if(colors)col.multiply(tint.fromBufferAttribute(colors,a));
      if(obj.material.map&&!obj.userData.railLabel)col.multiplyScalar(.60);
      const dist=(clip[a].w+clip[b].w+clip[d].w)/3;
      if(obj.material.fog)col.lerp(sky,T.MathUtils.smoothstep(dist,22,100)*.75);
      const ink='#'+col.getHexString();
      for(let i=1;i<poly.length-1;i++)faces.push([pa,poly[i],poly[i+1],(pa.z+poly[i].z+poly[i+1].z)/3,ink]);
    }
  }
  return {render(scene,cam,focus=null,pull=0){
    if(!c)return;
    const w=canvas.width,h=canvas.height;
    sky.copy(scene.fog?.color??scene.background);
    c.fillStyle='#'+scene.background.getHexString();c.fillRect(0,0,w,h);faces.length=0;
    scene.updateMatrixWorld();cam.updateMatrixWorld();view.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
    const labels=[];
    scene.traverseVisible(obj=>{
      if(!obj.isMesh||!obj.geometry.attributes.position)return;
      if(obj.userData.railLabel){
        q.setFromMatrixPosition(obj.matrixWorld).project(cam);
        if(q.z>0&&q.z<1)labels.push([q.x,q.y,q.z,obj.userData.railLabel]);
      }
      if(obj.isInstancedMesh){for(let i=0;i<obj.count;i++){
        obj.getMatrixAt(i,local);world.multiplyMatrices(obj.matrixWorld,local);triangles(obj,world,cam,.12,84);
      }}else triangles(obj,obj.matrixWorld,cam,.12,95);
    });
    faces.sort((a,b)=>b[3]-a[3]);
    for(const [a,b,e,,color] of faces){c.fillStyle=color;c.beginPath();c.moveTo((a.x+1)*w*.5,(1-a.y)*h*.5);c.lineTo((b.x+1)*w*.5,(1-b.y)*h*.5);c.lineTo((e.x+1)*w*.5,(1-e.y)*h*.5);c.fill();}
    for(const [x,y,z,char] of labels){c.font='bold '+Math.max(11,Math.min(35,(1-z)*h*4))+'px Georgia';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#ffe5a5';c.fillText(char,(x+1)*w*.5,(1-y)*h*.5);}
    if(focus&&pull>.001){
      exposure??=document.createElement('canvas');
      if(exposure.width!==w||exposure.height!==h){exposure.width=w;exposure.height=h;}
      exposure.getContext('2d').drawImage(canvas,0,0);
      q.copy(focus).project(cam);
      const x=T.MathUtils.clamp((1+q.x)/2,.15,.85)*w,y=T.MathUtils.clamp((1-q.y)/2,.15,.85)*h;
      c.save();
      for(const [s,alpha] of [[pull*.30,.24],[pull*.72,.12]]){
        c.globalAlpha=alpha;c.drawImage(exposure,-x*s,-y*s,w*(1+s),h*(1+s));
      }
      c.restore();
    }
  },dispose(){faces.length=0;exposure=null;}};
}
