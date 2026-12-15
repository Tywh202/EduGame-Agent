export const KING_HP = 100;
export const COUNTER_DAMAGE = 5;
export const POWER_DAMAGE = 10;
export const MAX_HP = 100;
export const WINDUP_MS = 1500;
export const OVERLAP_MS = 3000;
export const STRIKES = ['fire', 'dive', 'shade'];
const equipment = ['power','ward','heal'];
const turnFields = ['round','q','attack','variant','phase','started','readyAt','deadline','windowMs','outcome','pending','following','studyCycle'];
const active = s => s.phase !== 'won' && s.phase !== 'lost';
// Permanent injuries follow HP, independently of the arena's three attack tiers.
export function kingWounds(hp) {
  return hp<=20 ? 4 : hp<=40 ? 3 : hp<=60 ? 2 : hp<=80 ? 1 : 0;
}
export const arenaTier = hp => hp > 65 ? 1 : hp > 30 ? 2 : 3;
export const counterWindow = (hp, reading=0) => (16 - 2 * arenaTier(hp)) * 1000 + Math.min(6000,Math.max(0,reading));
export const recoveryMs = turn => Math.max(turn.readyAt,turn.started+1600);
export const hasWard = s => Boolean(s.ward || s.burns?.some(b=>b.guarded));
export const findTurn = (s,round) => s.round===round ? s : s.incoming?.round===round ? s.incoming : null;
export function stock(items={}) {
  return Object.fromEntries(equipment.map(k=>[k,Math.max(0,Math.trunc(Number(items?.[k])||0))]));
}
function shuffled(values,random) {
  const a=[...values];
  for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}
  return a;
}
function draw(s,key,values,last,random) {
  if(!s[key].length){
    s[key]=shuffled(values,random);
    if(s[key].length>1 && s[key].at(-1)===last)[s[key][0],s[key][s[key].length-1]]=[s[key].at(-1),s[key][0]];
  }
  return s[key].pop();
}
function makeTurn(s,size,now,overlap,random,reading) {
  if(s.mastered.length===size){
    s.cycle++;s.mastered=s.nextMastered;s.nextMastered=[];
  }
  let studyCycle=s.cycle;
  const indices=Array.from({length:size},(_,i)=>i).filter(i=>!overlap||i!==s.q);
  let available=indices.filter(i=>!s.mastered.includes(i));
  // If the first card is the last outstanding concept, reserve a different card
  // from the next pass. Its grade survives the deck boundary in either order.
  if(overlap&&!available.length&&indices.length){
    studyCycle++;available=indices.filter(i=>!s.nextMastered.includes(i));
    if(!available.length)available=indices;
  }
  if(!available.length)return null;
  s.qBag=s.qBag.filter(i=>available.includes(i));
  const q=draw(s,'qBag',available,s.q,random);
  const attack=s.queuedAttack||draw(s,'aBag',STRIKES,s.attack,random);
  const following=draw(s,'aBag',STRIKES,attack,random);
  const readyAt=now+(overlap?0:WINDUP_MS);
  const windowMs=counterWindow(s.kingHp,reading?.(q)||0);
  return {round:++s.sequence,q,attack,following,studyCycle,variant:Math.floor(random()*4),phase:overlap?'question':'windup',
    started:now,readyAt,deadline:readyAt+windowMs,windowMs,pending:null,outcome:null};
}
function adopt(s,turn) {
  for(const key of turnFields)s[key]=turn[key];
  s.queuedAttack=turn.following;s.incoming=null;
}
export function nextTurn(s,size,now=Date.now(),random=Math.random,reading) {
  if(!size || s.phase!=='fresh' && (s.phase!=='result'||now<s.readyAt))return false;
  const next=s.incoming||makeTurn(s,size,now,false,random,reading);
  if(!next)return false;
  adopt(s,next);
  return true;
}
export function openOverlap(s,size,now,random=Math.random,reading) {
  if(s.phase!=='question'||s.incoming||s.pending||s.deadline-now>OVERLAP_MS||now>=s.deadline)return false;
  s.incoming=makeTurn(s,size,now,true,random,reading);
  return Boolean(s.incoming);
}
export function newFight(size,items,now=Date.now(),random=Math.random,reading) {
  const s={v:2,hp:MAX_HP,kingHp:KING_HP,hits:0,phase:'fresh',round:0,sequence:0,q:-1,qBag:[],aBag:[],mastered:[],cycle:0,nextMastered:[],attack:null,
    items:stock(items),ward:false,power:false,burns:[],burn:0,burnAt:0,burnDamage:0,incoming:null};
  nextTurn(s,size,now,random,reading);return s;
}
export function restored(s,size) {
  const valid=t=>t&&Number.isInteger(t.q)&&t.q>=0&&t.q<size&&STRIKES.includes(t.attack)&&Number.isInteger(t.round)&&t.round>0;
  return (s?.v===1||s?.v===2)&&valid(s)&&['windup','question','result','lost','won'].includes(s.phase)&&
    Number.isInteger(s.hits)&&s.hits>=0&&Number.isFinite(s.hp)&&Array.isArray(s.qBag)&&s.qBag.every(i=>Number.isInteger(i)&&i>=0&&i<size)&&
    Array.isArray(s.aBag)&&s.aBag.every(k=>STRIKES.includes(k))&&(!s.incoming||(valid(s.incoming)&&s.incoming.round>s.round&&['question','result'].includes(s.incoming.phase)));
}
function syncBurn(s) {
  const b=s.burns;
  s.burn=b.length?Math.max(...b.map(v=>v.left)):0;
  s.burnAt=b.length?Math.min(...b.map(v=>v.nextAt)):0;
  s.burnDamage=b.reduce((sum,v)=>sum+v.damage,0);
}
export function upgradeFight(s) {
  s.cycle??=0;s.nextMastered??=[];s.studyCycle??=s.cycle;
  if(s.incoming)s.incoming.studyCycle??=s.cycle;
  if(s.v===1){
    s.v=2;s.sequence=s.round;s.mastered??=[];s.incoming=null;s.following=s.queuedAttack;
    s.kingHp??=Math.max(0,KING_HP-s.hits*5);
    s.burns=s.burn?[{round:s.round,left:s.burn,nextAt:s.burnAt,damage:s.burnDamage,guarded:Boolean(s.outcome?.guarded)}]:[];
    if(s.phase==='result'&&s.burn)s.readyAt=s.started+1000;
    syncBurn(s);
  }
  return s;
}
export function syncFightClock(s,duration) {
  if(!Number.isFinite(duration)||duration<=0)return;
  for(const turn of [s,s.incoming].filter(Boolean)){
    for(const key of ['started','readyAt','deadline'])if(Number.isFinite(turn[key]))turn[key]+=duration;
    if(turn.pending)turn.pending.at+=duration;
  }
  for(const key of ['stunnedUntil','fractureAt','wardFlashAt'])if(Number.isFinite(s[key]))s[key]+=duration;
  for(const b of s.burns)b.nextAt+=duration;
  syncBurn(s);
}
function finish(s,phase,turn) {
  if(turn&&turn!==s)adopt(s,turn);
  s.phase=phase;s.pending=null;s.incoming=null;s.burns=[];syncBurn(s);
}
function hurt(s,damage,turn){
  s.hp=Math.max(0,s.hp-damage);
  if(s.hp===0)finish(s,'lost',turn);
}
export function tick(s,now) {
  if(!active(s))return false;
  let changed=false;
  // Process combat in timestamp order even after a delayed animation frame.
  while(active(s)){
    const events=[];
    for(const turn of [s,s.incoming].filter(Boolean)){
      if(turn.phase==='windup')events.push({at:turn.readyAt,kind:'ready',turn});
      if(turn.phase==='question'&&!turn.pending)events.push({at:turn.deadline,kind:'timeout',turn});
    }
    for(const burn of s.burns)events.push({at:burn.nextAt,kind:'burn',burn});
    events.sort((a,b)=>a.at-b.at);
    const e=events[0];if(!e||!Number.isFinite(e.at)||e.at>now)break;
    changed=true;
    if(e.kind==='ready'){e.turn.phase='question';continue;}
    if(e.kind==='timeout'){resolveAnswer(s,false,-1,e.at,e.turn.round);continue;}
    const b=e.burn;b.left--;b.nextAt+=1000;
    if(b.guarded)s.wardFlashAt=e.at;
    s.burns=s.burns.filter(v=>v.left);syncBurn(s);hurt(s,b.damage);
  }
  return changed;
}
export function resolveAnswer(s,correct,choice,now=Date.now(),round=s.round) {
  const turn=findTurn(s,round);
  if(!active(s)||turn?.phase!=='question')return false;
  turn.phase='result';turn.started=now;turn.readyAt=now+1000;turn.pending=null;
  const outcome={correct,choice,timedOut:choice===-1,guarded:false,damage:0,empowered:false};turn.outcome=outcome;
  if(correct){
    const learned=turn.studyCycle>s.cycle?s.nextMastered:s.mastered;
    if(!learned.includes(turn.q))learned.push(turn.q);
    const before=s.kingHp;s.hits++;outcome.empowered=s.power;
    s.kingHp=Math.max(0,before-(s.power?POWER_DAMAGE:COUNTER_DAMAGE));s.power=false;outcome.strike=before-s.kingHp;
    if(arenaTier(s.kingHp)>arenaTier(before))s.fractureAt=now;
    if(s.kingHp===0)finish(s,'won',turn);
  }else{
    outcome.guarded=s.ward;s.ward=false;
    const base={fire:5,dive:34,shade:12}[turn.attack];
    const damage=outcome.guarded?base/2:base;
    if(outcome.guarded)s.wardFlashAt=now;
    if(turn.attack==='fire'){
      s.burns.push({round:turn.round,left:5,nextAt:now+1000,damage,guarded:outcome.guarded});
      syncBurn(s);outcome.damage=5*damage;
    }else{
      outcome.damage=damage;hurt(s,damage,turn);
      if(turn.attack==='dive')s.stunnedUntil=now+(outcome.guarded?550:1250);
    }
  }
  return true;
}
export function useItem(s,kind) {
  if(!equipment.includes(kind)||!s.items[kind]||!active(s))return false;
  if(kind==='heal'){
    if(s.hp>=MAX_HP)return false;
    s.hp=Math.min(MAX_HP,s.hp+15);
  }
  if(kind==='power'){
    if(s.power)return false;s.power=true;
  }
  if(kind==='ward'){
    if(s.ward)return false;
    if(s.burns.length){
      const open=s.burns.filter(b=>!b.guarded);if(!open.length)return false;
      for(const b of open){
        b.guarded=true;b.damage/=2;
        const o=findTurn(s,b.round)?.outcome;
        if(o){o.guarded=true;o.damage-=b.left*b.damage;}
      }
      syncBurn(s);
    }else s.ward=true;
  }
  s.items[kind]--;return true;
}
