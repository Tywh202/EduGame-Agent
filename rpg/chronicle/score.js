// Dialogue within a scene shares one continuous piece.
export function storyCue(chapter,place,event) {
  if(event?.kind==='ride')return 'cart';
  if(event?.kind==='trial')return 'b-'+event.key;
  if(event?.section==='opening')return 'in'+chapter;
  if(event?.section==='closing'&&chapter<8)return 'out'+chapter;
  return 's'+place.line;
}
function decode(context,data){
  // WebKit versions exist with either the callback or the Promise API.
  return new Promise((resolve,reject)=>{
    const result=context.decodeAudioData(data,resolve,reject);
    if(result?.then)result.then(resolve,reject);
  });
}
const FADE=.85, LEVEL=.56;
function envelope(voice,from,to,now,duration){
  const volume=voice.gain.gain;
  volume.cancelScheduledValues(now);volume.setValueAtTime(from,now);
  volume.linearRampToValueAtTime(to,now+duration);
  voice.start=now;voice.finish=now+duration;voice.from=from;voice.to=to;
}
function currentLevel(voice,now){
  const progress=Math.max(0,Math.min(1,(now-voice.start)/(voice.finish-voice.start)));
  return voice.from+(voice.to-voice.from)*progress;
}
export function createScore(){
  let context,enabled=false,desired='title',live=null,retiring=null,loading=null,failed=null;
  const buffers=new Map();
  function cancelLoad(){
    if(loading){loading.controller.abort();loading=null;}
  }
  function stop(voice,at){
    try{voice.source.stop(at);}catch{/* It may already have ended when the tab resumed. */}
  }
  function startVoice(key,buffer){
    const now=context.currentTime;
    const source=context.createBufferSource(),gain=context.createGain(),voice={source,gain,key};
    source.buffer=buffer;source.loop=true;source.connect(gain);gain.connect(context.destination);
    source.onended=()=>{source.disconnect();gain.disconnect();if(retiring===voice)retiring=null;};
    envelope(voice,0,LEVEL,now,FADE);source.start(now);
    if(retiring)stop(retiring,now+.025);
    if(live){
      // The previous fade can be halfway through when a player skips dialogue.
      // Holding its computed level also works on Safari without cancelAndHoldAtTime.
      retiring=live;envelope(retiring,currentLevel(retiring,now),0,now,FADE);
      stop(retiring,now+FADE+.02);
    }
    live=voice;document.documentElement.dataset.score=key;
  }
  async function play(){
    if(!enabled||document.hidden||context?.state!=='running'||live?.key===desired||loading?.key===desired)return;
    const key=desired;
    if(failed?.key===key&&performance.now()-failed.at<2500)return;
    cancelLoad();const request={key,controller:new AbortController()};loading=request;
    try{
      let buffer=buffers.get(key);
      if(!buffer){
        const url=new URL('./music/'+key+'.mp3',import.meta.url);
        const response=await fetch(url,{signal:request.controller.signal,priority:'low'});
        if(!response.ok)throw Error('Music '+response.status);
        const bytes=await response.arrayBuffer();
        if(loading!==request)return;
        buffer=await decode(context,bytes);
      }
      if(loading!==request||!enabled||document.hidden||context.state!=='running'||desired!==key)return;
      startVoice(key,buffer);failed=null;
      buffers.delete(key);buffers.set(key,buffer);
      while(buffers.size>2)buffers.delete(buffers.keys().next().value);
    }catch(error){
      if(request.controller.signal.aborted||loading!==request)return;
      failed={key,at:performance.now()};console.warn('Lantern Road soundtrack',key,error.message);
    }finally{if(loading===request)loading=null;}
  }
  async function unlock(){
    if(!enabled||document.hidden)return;
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(!Audio)return;
    if(context?.state!=='running'&&navigator.userActivation&&!navigator.userActivation.hasBeenActive)return;
    context??=new Audio();
    if(context.state!=='running'){
      try{await context.resume();}catch{return;}
    }
    play();
  }
  for(const type of ['pointerdown','keydown'])document.addEventListener(type,unlock,{capture:true,passive:true});
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){cancelLoad();context?.suspend().catch(()=>{});}
    else unlock();
  });
  return {
    scene(key){
      if(!key||key===desired)return;
      desired=key;cancelLoad();failed=null;play();
    },
    setEnabled(on){
      enabled=Boolean(on);
      if(enabled)unlock();
      else{cancelLoad();context?.suspend().catch(()=>{});}
    },
    get cue(){return desired;}
  };
}
