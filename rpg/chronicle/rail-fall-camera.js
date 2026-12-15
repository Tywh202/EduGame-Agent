import {frameAt,offset,clamp} from './rail-path.js';

// The free end of the chosen track is an open camera corridor. Follow its
// natural extension, so the lens looks back at the tumbling cart from a slight
// angle without sliding sideways through neighbouring bridges in the fan.
export function fallCameraPosition(path,edge,elapsed,bypassSide=0){
  const pull=clamp((elapsed-.54)/1.63);
  if(bypassSide){
    const lip=frameAt(edge,path);
    return offset(lip,-bypassSide*(7.5+4.2*pull),3.1-6.4*pull,4.4+12*pull);
  }
  const extension=frameAt(edge+10+14*pull,path);
  return offset(extension,-2.2*(1+.20*pull),3.4-5.1*pull);
}
