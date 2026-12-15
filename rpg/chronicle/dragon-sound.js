// Short physical accents. The streaming orchestral score is controlled by the adventure mixer.
export function dragonSound(){
  let context, noiseBuffer, muted=false;
  function burst(at,duration,from,to,type,level){
    const src=context.createBufferSource(),filter=context.createBiquadFilter(),gain=context.createGain();
    src.buffer=noiseBuffer;src.loop=true;filter.type=type;filter.Q.value=.85;
    filter.frequency.setValueAtTime(from,at);filter.frequency.exponentialRampToValueAtTime(to,at+duration);
    gain.gain.setValueAtTime(.0001,at);gain.gain.exponentialRampToValueAtTime(level,at+.018);gain.gain.exponentialRampToValueAtTime(.0001,at+duration);
    src.connect(filter).connect(gain).connect(context.destination);src.start(at);src.stop(at+duration+.02);
    src.onended=()=>{src.disconnect();filter.disconnect();gain.disconnect();};
  }
  function tone(at,duration,from,to,level,wave='sine'){
    const src=context.createOscillator(),env=context.createGain();src.type=wave;
    src.frequency.setValueAtTime(from,at);src.frequency.exponentialRampToValueAtTime(to,at+duration);
    env.gain.setValueAtTime(.0001,at);env.gain.exponentialRampToValueAtTime(level,at+.012);env.gain.exponentialRampToValueAtTime(.0001,at+duration);
    src.connect(env).connect(context.destination);src.start(at);src.stop(at+duration+.03);src.onended=()=>{src.disconnect();env.disconnect();};
  }
  return {
    unlock(){
      if(muted)return;
      try{
        const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
        if(!context){
          context=new AC();noiseBuffer=context.createBuffer(1,context.sampleRate,context.sampleRate);
          const samples=noiseBuffer.getChannelData(0);
          for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
        }
        if(context.state==='suspended')context.resume().catch(()=>{});
      }catch{}
    },
    mute(value){muted=value;},
    play(key){
      if(muted||context?.state!=='running')return;
      const t=context.currentTime+.008;
      if(key==='fire'){burst(t,.8,210,1600,'lowpass',.13);tone(t,.8,97,52,.08,'triangle');}
      if(key==='dive'){burst(t,.58,2300,320,'bandpass',.15);tone(t,.55,125,37,.12);}
      if(key==='shade'){for(let i=0;i<3;i++){burst(t+i*.10,.20,3100,720,'bandpass',.07);tone(t+i*.10,.29,610-i*67,220,.024);}}
      if(key==='slash'){burst(t,.17,5100,650,'bandpass',.20);tone(t+.04,.25,135,45,.17);tone(t+.065,.40,1320,1030,.026);}
      if(key==='wound'){burst(t,.34,1200,100,'lowpass',.20);tone(t,.32,92,29,.19);}
      if(key==='use'){tone(t,.23,533,710,.04);tone(t+.09,.28,710,840,.035);}
      if(key==='victory'){for(let i=0;i<3;i++)tone(t+i*.1,1.0,[212,318,425][i],[209,315,420][i],.055);}
    },
    close(){if(context&&context.state!=='closed')context.close().catch(()=>{});}
  };
}
