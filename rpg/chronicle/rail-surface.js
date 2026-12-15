import * as T from '../noesis/vendor/three.module.min.js';
import {noise} from './rail-path.js';
const textures=new Map();
export function finish(material,kind){
  if(!textures.has(kind)){
    const cvs=document.createElement('canvas');cvs.width=cvs.height=256;const g=cvs.getContext('2d'),data=g.createImageData(256,256);
    for(let y=0;y<256;y++)for(let x=0;x<256;x++){
      const i=(y*256+x)*4,rand=noise(y*256+x,kind.length);
      const streak=Math.sin(y*.67+.7*Math.sin(x*.045)+1.2*Math.sin(x*.013+y*.019));
      const cloud=Math.sin(x*.044+Math.sin(y*.047))*Math.cos(y*.071+Math.sin(x*.083));
      const v=Math.max(64,Math.min(255,kind==='timber'?193+17*streak+21*cloud+25*rand:
        kind==='steel'?193+17*cloud+11*rand+4*Math.sin(y*1.9):
        198+14*cloud+18*rand+6*Math.sin(x*2)*Math.cos(y*2)));
      data.data[i]=v;data.data[i+1]=kind==='timber'?v*.94:v;data.data[i+2]=kind==='timber'?v*.86:v;data.data[i+3]=255;
    }
    g.putImageData(data,0,0);
    for(let i=0;i<(kind==='timber'?92:56);i++){
      const x=noise(i,42)*256,y=noise(i,33)*256,len=(kind==='timber'?65:25)*noise(i,25);
      g.strokeStyle=i%4===0?'rgba(245,229,199,.28)':'rgba(36,31,34,.24)';g.lineWidth=i%8===0?1.5:.7;
      g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+len*.55,y+(kind==='timber'?3:len*.14),x+len,y+(kind==='timber'?.5:len*.24));g.stroke();
    }
    const tex=new T.CanvasTexture(cvs);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.colorSpace=T.SRGBColorSpace;textures.set(kind,tex);
  }
  material.map=textures.get(kind);material.bumpMap=material.map;material.bumpScale=kind==='timber'?.055:.012;material.needsUpdate=true;
}
