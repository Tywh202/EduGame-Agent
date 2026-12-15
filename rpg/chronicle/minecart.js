import {readChronicleSetting} from './profile-storage.js';
import {studyMarkup} from '../../js/study.js';
import {createRailRide} from './rail-ride.js';
import {forkAt,crossingAt,hasCrossing,spine,DRAGON_CONTACT_DELAY} from './rail-path.js';
import {holdLakeShot} from './mine-stage.js';
import {createRailAudio} from './mine-audio.js';

const FORKS=5, SECONDS=15, JUDGMENT=10, THROW_SWITCH=3;
const text={
  zh:{zones:['绞盘栈桥','落水晶窟','铜炉地沟','断层索桥','天光石门'],dragon:'黑龙撞轨',candidate:'候选答案',judge:'判断这个答案',yes:'正确',no:'错误',throw:'扳动道岔',left:'向左扳',right:'向右扳',escaped:'已转入避让线',collapse:'黑龙撞断了桥。矿车冲出了断口。',mistime:'没赶上道岔。矿车连着铁轨一起坠落。',title:'赤铆矿道',pause:'暂停',resume:'继续行车',leave:'离开矿道',sound:'音效',motion:'镜头',on:'开',off:'关',gentle:'平稳',full:'动态',fork:'岔道',choose:'选择轨道',seconds:'秒',boarding:'登上矿车',launch:'后山出口',revive:'复活，回到岔道',timeout:'岔道已过，矿车冲出了断轨。',wrong:'这条岔路的铁轨断了。',grade:'正在确认道岔',retry:'重新校验',network:'发车信号中断了，你的选择已经保留。',paused:'行车暂停',empty:'这趟矿车缺少可用的题目。',switch:'道岔已接通'},
  en:{zones:['Winding House','Crystal Falls','Copper Furnace','Faultline Trestle','Daybreak Gate'],dragon:'Dragon on the line',candidate:'Proposed answer',judge:'Judge this answer',yes:'True',no:'False',throw:'Throw the switch',left:'Switch left',right:'Switch right',escaped:'On the escape line',collapse:'The dragon tore through the bridge. The cart went over the edge.',mistime:'The switch slipped past. The track gave way beneath the cart.',title:'Rivet Mine',pause:'Pause',resume:'Continue ride',leave:'Leave mine',sound:'Sound',motion:'Camera',on:'on',off:'off',gentle:'steady',full:'dynamic',fork:'Junction',choose:'Choose a track',seconds:'s',boarding:'All aboard',launch:'The mountain exit',revive:'Revive at this junction',timeout:'The cart rolled past the switch and off the broken rail.',wrong:'The rails gave out on this branch.',grade:'Checking the switch',retry:'Retry check',network:'The signal was lost. Your choice is saved.',paused:'Ride paused',empty:'This ride needs a question with answer choices.',switch:'Track switched'},
};
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const step=(t)=>{t=clamp(t,0,1);return t*t*(3-2*t);};
function promptKey(q){
  if(q.id!=null)return String(q.id);
  let h=2166136261;
  for(const c of [q.prompt,...q.options].join('\u001f')) h=Math.imul(h^c.charCodeAt(0),16777619);
  return h.toString(36);
}
function makeDeck(questions,previous,hasGrader){
  const pool=new Map();
  for(const q of questions??[]){
    if(typeof q?.prompt!=='string'||!q.prompt.trim()||!Array.isArray(q.options)||q.options.length<2||
       q.options.some(option=>typeof option!=='string'||!option.trim())||
       (!hasGrader && (!Number.isInteger(q.answer)||q.answer<0||q.answer>=q.options.length)))continue;
    pool.set(promptKey(q),q);
  }
  if(!pool.size)return [];
  const size=FORKS+2;
  if(Array.isArray(previous)&&[FORKS,size].includes(previous.length)&&previous.every(key=>pool.has(key))){
    const kept=previous.map(key=>pool.get(key));
    const more=[...pool].filter(([key])=>!previous.includes(key)).map(([,q])=>q);
    return Array.from({length:size},(_,i)=>kept[i]??more[i-FORKS]??kept[(i-FORKS)%kept.length]);
  }
  const deck=[...pool.values()];
  for(let i=deck.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]];}
  return Array.from({length:size},(_,i)=>deck[i%deck.length]);
}
function element(tag,cls,label){
  const node=document.createElement(tag);if(cls)node.className=cls;if(label!=null)node.textContent=label;return node;
}
function button(cls,label,act){
  const node=element('button',cls,label);node.type='button';node.addEventListener('click',act);return node;
}
function linkStyles(){
  if(document.querySelector('link[data-mine-cart]'))return;
  const link=document.createElement('link');link.rel='stylesheet';link.href=new URL('./minecart.css',import.meta.url).href;
  link.dataset.mineCart='';document.head.append(link);
}
function pref(key){
  return readChronicleSetting('edugame.mine.'+key);
}
function savePref(key,value){
  try{localStorage.setItem('edugame.mine.'+key,value);}catch{}
}

/** Mount one self-contained five-junction ride. The caller owns the host and the save slot. */
export function mountMinecart(host,{questions,lang='zh',grade,onWin,onExit,resume,onSave}={}) {
  linkStyles();
  const t=text[String(lang).toLowerCase().startsWith('en')?'en':'zh'];
  const saved=resume?.version===1?resume:{};
  const deck=makeDeck(questions,saved.deck,typeof grade==='function');
  const rm=matchMedia('(prefers-reduced-motion: reduce)');
  let reduced=pref('motion')==null?rm.matches:pref('motion')==='steady';
  let muted=pref('sound')==='off', paused=false, hidden=document.hidden, disposed=false, winCalled=false;
  let pending=false, message='', frame=0, previousTime=0, lastSecond=SECONDS;
  let reason=['timeout','mistime','collapse'].includes(saved.reason)?saved.reason:'wrong', explanation=String(saved.explanation??'');
  let switchSound=false, impactSound=false, splashSound=false;
  let index=clamp(Math.floor(Number(saved.index)||0),0,FORKS-1);
  const restored=deck.length&&Array.isArray(saved.deck)&&[FORKS,FORKS+2].includes(saved.deck.length)&&saved.deck.every((key,i)=>deck[i]&&promptKey(deck[i])===key);
  if(!restored)index=0;
  let phase=!deck.length?'empty':restored?(['wasted','question','launch','ride','hazard','qte'].includes(saved.phase)?saved.phase:'ride'):'boarding';
  let distance=index*125+8, fork=forkAt(index), clock=0, speed=0, elapsed=0;
  const firstSide=restored&&[-1,1].includes(saved.firstSide)?saved.firstSide:-1;
  const firstClaimTrue=Math.random()<.5;
  const choicesForCheck=deck.slice(FORKS).map((q,i)=>{
    const held=saved.proposals?.[i];if(restored&&Number.isInteger(held)&&held>=0&&held<q.options.length)return held;
    if(Number.isInteger(q.answer))return ((i===0)===firstClaimTrue)?q.answer:(q.answer+1+Math.floor(Math.random()*(q.options.length-1)))%q.options.length;
    return Math.floor(Math.random()*q.options.length);
  });
  let crossing=restored&&hasCrossing(index)&&Boolean(saved.crossing||phase==='hazard'||phase==='qte');
  if(restored&&Number.isFinite(saved.distance))distance=clamp(saved.distance,index===0?8:forkAt(index-1)+4,fork-4);
  if(phase==='question'||phase==='wasted')distance=crossing?crossingAt(index)-10:fork-5;
  const crossSlot=()=>index===1?0:1;
  const side=()=>index===1?firstSide:-firstSide;
  const limit=()=>phase==='qte'?THROW_SWITCH:crossing?JUDGMENT:SECONDS;
  let strikeAge=crossing&&phase==='wasted'?4:null;
  let diveAtAnswer=Number.isFinite(saved.diveAtAnswer)?clamp(saved.diveAtAnswer,0,.58):.3;
  let diveAtRelease=0;
  const currentCard=()=>crossing?deck[FORKS+crossSlot()]:deck[index];
  let remaining=['question','hazard','qte'].includes(phase)?clamp(Number.isFinite(saved.remaining)?saved.remaining:limit(),0,limit()):SECONDS;
  let selected=['question','hazard'].includes(phase)&&Number.isInteger(saved.selection)&&saved.selection>=0&&saved.selection<(crossing?2:deck[index].options.length)?saved.selection:null;
  if(selected!==null)message='network';
  const history=Array.from({length:index},(_,i)=>{
    const count=Math.max(4,deck[i]?.options.length||4),lane=saved.track?.[i]?.lane;
    const row={count,lane:Number.isInteger(lane)&&lane>=0&&lane<count?lane:Math.floor((count-1)/2)};
    if(hasCrossing(i+1) && (saved.track?.[i]?.bypass || i+1<index || (i+1===index&&!crossing&&(phase==='question'||phase==='wasted'))))row.bypass=i===0?firstSide:-firstSide;
    return row;
  });
  let failureStart=distance;
  let chosenLane=phase==='wasted'&&Number.isInteger(saved.failedLane)?saved.failedLane:null;
  const audio=createRailAudio();
  if(muted)audio.mute(true);
  else if(!hidden&&navigator.userActivation?.hasBeenActive)audio.unlock();
  const root=element('section','mine-run');
  root.setAttribute('aria-label',t.title);root.tabIndex=-1;root.dataset.phase=phase;
  const canvas=element('canvas','mine-film');canvas.setAttribute('aria-hidden','true');
  const glass=element('div','mine-glass'),hud=element('div','mine-hud'),loc=element('div','mine-location');
  const locName=element('strong','',t.title), milestones=element('div','mine-milestones');milestones.setAttribute('role','img');loc.append(locName,milestones);
  for(let i=0;i<FORKS;i++)milestones.append(element('i'));
  const tools=element('div','mine-tools');
  const soundBtn=button('', '',()=>{muted=!muted;audio.mute(muted);savePref('sound',muted?'off':'on');updateTools();});
  const motionBtn=button('', '',()=>{reduced=!reduced;savePref('motion',reduced?'steady':'dynamic');updateTools();});
  const pauseBtn=button('',t.pause,()=>setPause(true));tools.append(soundBtn,motionBtn,pauseBtn);hud.append(loc,tools);
  const panel=element('section','mine-question'),barRow=element('div','mine-qhead'),forkLabel=element('span'),timerBar=element('span','mine-timer-track'),meter=element('i'),secondsLabel=element('span','mine-seconds');
  timerBar.append(meter);barRow.append(forkLabel,timerBar,secondsLabel);
  const prompt=element('div','mine-prompt'), choices=element('div','mine-choices'),status=element('p','mine-message');
  status.setAttribute('role','status');
  panel.append(barRow,prompt,choices,status);
  const qte=button('mine-qte','',()=>throwSwitch(side()));
  qte.append(element('kbd'),element('span'));
  const qteMeter=element('i','mine-qte-meter');qte.append(qteMeter);
  const subtitle=element('div','mine-subtitle'),overlay=element('div','mine-overlay'),live=element('div','mine-live');
  live.setAttribute('aria-live','polite');root.append(canvas,glass,hud,panel,qte,subtitle,overlay,live);host.append(root);
  const film=createRailRide(canvas);
  const resize=()=>{
    const box=root.getBoundingClientRect();film.resize(box.width,box.height);
  };
  const observer=new ResizeObserver(resize);observer.observe(root);resize();
  function snapshot() {
    let checkpoint=phase,at=index;
    if(phase==='boarding')checkpoint='ride';
    if(phase==='approach')checkpoint='question';
    if(phase==='fall')checkpoint='wasted';
    if(phase==='divert')checkpoint='ride';
    if(phase==='boost'){at=Math.min(FORKS-1,index+1);checkpoint=index===FORKS-1?'launch':'ride';}
    return {version:1,deck:deck.map(promptKey),index:at,phase:checkpoint,remaining:['question','hazard','qte'].includes(phase)?remaining:SECONDS,
      firstSide,proposals:choicesForCheck,crossing:phase==='divert'?false:crossing,distance,diveAtAnswer,
      track:history.slice(0,checkpoint==='launch'?FORKS:at),failedLane:checkpoint==='wasted'?chosenLane:null,
      selection:['question','hazard'].includes(phase)?selected:null,reason,explanation:checkpoint==='wasted'?explanation:''};
  }
  function persist(){if(deck.length && !disposed && !winCalled)onSave?.(snapshot());}
  function updateTools(){
    soundBtn.textContent=t.sound+' '+(muted?t.off:t.on);soundBtn.setAttribute('aria-pressed',String(!muted));
    motionBtn.textContent=t.motion+' '+(reduced?t.gentle:t.full);motionBtn.setAttribute('aria-pressed',String(reduced));
    pauseBtn.hidden=phase==='wasted'||phase==='empty';
  }
  function leave(){persist();onExit?.();}
  function setPause(value){
    if(disposed||paused===value)return;
    paused=value;previousTime=0;audio.pause(paused||hidden);
    updateOverlay();if(!paused&&phase==='question'&&selected===null)choices.firstElementChild?.focus({preventScroll:true});
    persist();
  }
  function updateOverlay(){
    overlay.replaceChildren();overlay.className='mine-overlay';
    const showing=paused||phase==='empty'||phase==='wasted';
    overlay.hidden=!showing;
    if(!showing)return;
    const card=element('div','mine-card'),actions=element('div','mine-actions');
    if(paused){card.append(element('h2','',t.paused));actions.append(button('mine-primary',t.resume,()=>setPause(false)));}
    else if(phase==='empty')card.append(element('h2','',t.empty));
    else {
      overlay.classList.add('mine-death');
      const title=element('h2','','WASTED');
      card.append(title,element('p','',t[reason]));
      if(explanation){const copy=element('p','mine-explanation');copy.innerHTML=studyMarkup(explanation);card.append(copy);}
      actions.append(button('mine-primary',t.revive,()=>{audio.unlock();distance=crossing?crossingAt(index)-16:fork-5;remaining=crossing?JUDGMENT:SECONDS;strikeAge=null;selected=null;chosenLane=null;message='';setPhase(crossing?'hazard':'question');}));
    }
    actions.append(button('mine-secondary',t.leave,leave));
    card.append(actions);overlay.append(card);actions.firstElementChild?.focus({preventScroll:true});
  }
  function showQuestion(){
    const current=currentCard();forkLabel.textContent=crossing?t.dragon+' / '+t.judge:t.fork+' '+(index+1)+' / '+FORKS;
    prompt.innerHTML=studyMarkup(current.prompt);
    choices.replaceChildren();
    if(crossing){
      const claim=element('div','mine-claim');claim.append(element('small','',t.candidate));
      const proposed=element('span');proposed.innerHTML=studyMarkup(current.options[choicesForCheck[crossSlot()]]);claim.append(proposed);prompt.append(claim);
    }
    (crossing?[t.yes,t.no]:current.options).forEach((option,i)=>{
      const answer=button('mine-choice','',()=>submit(i));
      answer.setAttribute('aria-label',String.fromCharCode(65+i)+' '+option);answer.dataset.choice=String(i);
      const value=element('span');value.innerHTML=studyMarkup(option);answer.append(element('b','',String.fromCharCode(65+i)),value);
      choices.append(answer);
    });
    updateGrade();updateTimer();live.textContent=forkLabel.textContent+'。'+current.prompt;
    if(selected===null)choices.firstElementChild?.focus({preventScroll:true});
  }
  function updateGrade(){
    for(const [i,node] of [...choices.children].entries()){node.disabled=selected!==null;node.classList.toggle('selected',i===selected);}
    status.replaceChildren();status.hidden=!pending&&!message;
    if(pending)status.textContent=t.grade;
    else if(message==='network'){
      status.append(element('span','',t.network+' '),button('mine-secondary',t.retry,()=>submit(selected,true)));
    }
  }
  function setPhase(next){
    phase=next;elapsed=0;switchSound=false;impactSound=false;splashSound=false;
    root.dataset.phase=phase;
    root.dataset.direction=side()<0?'left':'right';
    root.dataset.zone=String(index);locName.textContent=t.zones[index];
    qte.hidden=phase!=='qte';
    if(!qte.hidden){
      qte.firstChild.textContent=side()<0?'←':'→';qte.children[1].textContent=t.throw+'  '+(side()<0?t.left:t.right);
      qte.setAttribute('aria-label',qte.children[1].textContent);qte.focus({preventScroll:true});live.textContent=qte.children[1].textContent;
      qteMeter.style.transform='scaleX('+clamp(remaining/THROW_SWITCH,0,1)+')';
    }
    panel.hidden=!['question','hazard'].includes(phase);
    subtitle.hidden=!['boarding','launch','boost','divert'].includes(phase);
    subtitle.textContent=phase==='boarding'?t.boarding:phase==='launch'?t.launch:phase==='boost'?t.switch:phase==='divert'?t.escaped:'';
    for(let i=0;i<milestones.children.length;i++)milestones.children[i].className=(i<index||phase==='launch'||(phase==='boost'&&i===index))?'done':i===index?'current':'';
    milestones.setAttribute('aria-label',t.fork+' '+(index+1)+' / '+FORKS);
    if(phase==='question'||phase==='hazard'){speed=.32;showQuestion();audio.cue(crossing?'dragon':'fork');}
    if(phase==='boost'){audio.cue('switch');live.textContent=t.switch;}
    if(phase==='fall'){speed=0;audio.cue('fall');live.textContent=t[reason];}
    if(phase==='launch'){speed=0;audio.cue('launch');}
    updateTools();updateOverlay();persist();
  }
  function throwSwitch(direction){
    if(disposed||paused||hidden||phase!=='qte')return;
    audio.unlock();if(direction!==side()){fail('mistime');return;}
    launchStrike();
    history[index-1].bypass=side();crossing=false;selected=null;
    audio.cue('switch');setPhase('divert');
  }
  function fail(why,detail=''){
    reason=why;explanation=detail;pending=false;message='';failureStart=distance;
    if(crossing)launchStrike();
    chosenLane=crossing?null:selected??Math.floor((deck[index].options.length-1)/2);setPhase('fall');
  }
  async function submit(choice,retry=false) {
    if(disposed||paused||hidden||!['question','hazard'].includes(phase)||pending||!Number.isInteger(choice)||
      (!retry&&selected!==null)||(retry&&(message!=='network'||selected!==choice)))return;
    audio.unlock();
    selected=choice;message='';pending=true;updateGrade();persist();
    const current=currentCard(),probe=crossing?choicesForCheck[crossSlot()]:choice,assertion=crossing?{affirmed:choice===0}:undefined;
    try{
      const result=typeof grade==='function'?await grade(current,probe,assertion):{correct:probe===current.answer,explanation:current.explanation};
      if(disposed||!['question','hazard'].includes(phase))return;
      if(typeof result?.correct!=='boolean')throw Error('Invalid grade');
      pending=false;
      if(crossing){
        if(result.correct!==(choice===0)){fail('collapse',String(result.explanation??current.explanation??''));return;}
        diveAtAnswer=flightProgress();remaining=THROW_SWITCH;setPhase('qte');return;
      }
      if(result.correct){
        chosenLane=choice;history[index]={lane:choice,count:Math.max(4,current.options.length)};setPhase('boost');
      }
      else fail('wrong',String(result.explanation??current.explanation??''));
    }catch{
      if(disposed)return;
      pending=false;message='network';updateGrade();persist();
    }
  }
  function updateTimer(){
    const sec=Math.ceil(Math.max(0,remaining));
    if(lastSecond!==sec && sec>0 && sec<=3)audio.cue('tick');
    lastSecond=sec;secondsLabel.textContent=sec+' '+t.seconds;meter.style.transform='scaleX('+clamp(remaining/limit(),0,1)+')';
    panel.classList.toggle('hurry',sec<=4);
  }
  function flightProgress(){
    if(strikeAge!==null){
      if(strikeAge>=DRAGON_CONTACT_DELAY)return 1+strikeAge-DRAGON_CONTACT_DELAY;
      const u=strikeAge/DRAGON_CONTACT_DELAY;
      return diveAtRelease+(1-diveAtRelease)*u*(.20+.80*u);
    }
    if(phase==='hazard')return .58*(1-remaining/JUDGMENT);
    if(phase==='qte')return diveAtAnswer+(.78-diveAtAnswer)*(1-remaining/THROW_SWITCH);
    return 0;
  }
  function launchStrike(){
    diveAtRelease=flightProgress();strikeAge=0;
  }
  function tick(dt){
    clock+=dt;elapsed+=dt;
    if(strikeAge!==null){
      const before=strikeAge;strikeAge+=dt;
      if(before<DRAGON_CONTACT_DELAY&&strikeAge>=DRAGON_CONTACT_DELAY)audio.cue('crash');
    }
    if(phase==='boarding'){
      if(elapsed>.9&&!switchSound){switchSound=true;audio.cue('board');}
      if(elapsed>=3.02)setPhase('ride');
    }else if(phase==='ride'){
      const gradeAhead=spine(distance+1,history)[1]-spine(distance,history)[1];
      speed=clamp(18-gradeAhead*8,12,26);
      distance+=speed*dt;
      if(hasCrossing(index)&&!history[index-1]?.bypass&&distance>=crossingAt(index)-17){
        crossing=true;distance=crossingAt(index)-17;remaining=JUDGMENT;strikeAge=null;selected=null;message='';setPhase('hazard');
      }else if(distance>=fork-30){distance=fork-30;setPhase('approach');}
    }else if(phase==='approach'){
      const u=clamp(elapsed/2.75,0,1);
      speed=.32+17*(1-step(u));distance=fork-30+25*(1-(1-u)*(1-u));
      if(u>=1){remaining=SECONDS;selected=null;message='';setPhase('question');}
    }else if(phase==='qte'){
      remaining=Math.max(0,remaining-dt);
      distance=Math.min(crossingAt(index)-8,distance+.45*dt);
      qteMeter.style.transform='scaleX('+clamp(remaining/THROW_SWITCH,0,1)+')';if(remaining===0)fail('mistime');
    }else if(phase==='divert'){
      speed=5+20*step(elapsed/1.25);distance+=speed*dt;
      if(distance>=crossingAt(index)+30){strikeAge=null;setPhase('ride');}
    }else if(phase==='question'||phase==='hazard'){
      if(!pending && !message){
        remaining=Math.max(0,remaining-dt);const before=lastSecond;updateTimer();
        if(crossing)distance=crossingAt(index)-17+(JUDGMENT-remaining)*.55;
        if(remaining<=0)fail(crossing?'collapse':'timeout');
        else if(lastSecond!==before&&lastSecond%3===0)persist();
      }
    }else if(phase==='boost'){
      speed=3+21*step(elapsed/1.4);distance+=speed*dt;
      if(elapsed>=2.05){
        if(index===FORKS-1)setPhase('launch');
        else{index++;fork=forkAt(index);selected=null;chosenLane=null;remaining=SECONDS;setPhase('ride');}
      }
    }else if(phase==='fall'){
      if(elapsed>=1.65&&!impactSound){impactSound=true;audio.cue('impact');}
      if(elapsed>=2.35)setPhase('wasted');
    }else if(phase==='launch'){
      if(elapsed>=2.25&&!splashSound){splashSound=true;audio.cue('splash');}
      if(elapsed>=4.35 && !winCalled){winCalled=true;holdLakeShot(film.capture());onWin?.({used:new Set(deck.map(promptKey)).size});}
    }
    audio.roll(['ride','approach','question','boost','divert','hazard'].includes(phase)?speed:0,dt);
  }
  function draw(){
    film.render({distance,index,count:deck[index]?.options.length??4,lastCount:deck[index-1]?.options.length,speed,phase,elapsed,clock,
      lane:chosenLane,history,failureStart,reduced,crossing,firstSide,side:side(),strikeAge,diveProgress:flightProgress()});
  }
  function animate(now){
    if(disposed)return;
    const dt=previousTime?Math.max(0,(now-previousTime)/1000):0;previousTime=now;
    if(!paused&&!hidden){
      // Choices use real elapsed foreground time; ride animation is capped after a stalled frame.
      tick(['question','hazard','qte'].includes(phase)?dt:Math.min(dt,.16));
      if(disposed)return;
      draw();
    }
    frame=requestAnimationFrame(animate);
  }
  function visibility(){hidden=document.hidden;previousTime=0;audio.pause(paused||hidden);if(hidden)persist();}
  function keys(e){
    if(disposed||!root.isConnected||e.defaultPrevented||e.repeat||e.altKey||e.ctrlKey||e.metaKey||
      (e.target!==document.body&&!root.contains(e.target)))return;
    if(e.key==='Escape'){e.preventDefault();e.stopPropagation();if(phase!=='wasted'&&phase!=='empty')setPause(!paused);return;}
    if(!paused&&phase==='qte'&&e.target===qte&&['Enter',' '].includes(e.key)){
      // Physical keyboards must throw the indicated lever; a held answer key
      // should never activate the newly focused touch control.
      e.preventDefault();e.stopPropagation();return;
    }
    if(!paused&&phase==='qte'&&['ArrowLeft','ArrowRight'].includes(e.key)){
      e.preventDefault();e.stopPropagation();throwSwitch(e.key==='ArrowLeft'?-1:1);return;
    }
    if(paused||!['question','hazard'].includes(phase)||pending||selected!==null)return;
    const n=/^[1-9]$/.test(e.key)?Number(e.key)-1:/^[a-f]$/i.test(e.key)?e.key.toUpperCase().charCodeAt(0)-65:-1;
    if(n>=0&&n<(crossing?2:deck[index].options.length)){e.preventDefault();e.stopPropagation();submit(n);}
  }
  const unlock=()=>audio.unlock();
  const systemMotion=()=>{if(pref('motion')===null){reduced=rm.matches;updateTools();}};
  root.addEventListener('pointerdown',unlock,{passive:true});
  root.addEventListener('keydown',unlock);
  document.addEventListener('visibilitychange',visibility);
  window.addEventListener('pagehide',persist);
  document.addEventListener('keydown',keys,true);
  rm.addEventListener('change',systemMotion);
  setPhase(phase);draw();frame=requestAnimationFrame(animate);
  return ()=>{
    if(disposed)return;persist();disposed=true;
    cancelAnimationFrame(frame);observer.disconnect();audio.dispose();film.dispose();
    document.removeEventListener('visibilitychange',visibility);window.removeEventListener('pagehide',persist);
    document.removeEventListener('keydown',keys,true);rm.removeEventListener('change',systemMotion);root.remove();
  };
}
