import {createStage} from '../battle/stage.js';
import {button,el,rich} from './library.js';
import {patrolSquads} from './stage-patrol.js';

// New opponents use the expedition's returning combat camera, impact frames, receipts and sound.
const enemies={
  reef:['海妖','Reef demon','sea','reef',36,16],
  ridge:['山精','Ridge spirit','hill','ridge',39,17],
  mine:['矿道妖物','Tunnel crawler','minebeast','mine',45,19],
  grove:['山妖','Grove fiend','wood','forest',40,16],
  snow:['冰蝎','Ice scorpion','scorpion','snow',38,23],
  patrol:['龙城巡卫','Palace watch','watch-seeds','palaceroad',46,19]
};
export const isSkirmish=key=>Object.hasOwn(enemies,key);
const art=id=>new URL('./stage-art/'+id+'.webp',import.meta.url).href;
function style(path){
  const url=new URL(path,import.meta.url).href;
  if(![...document.styleSheets].some(s=>s.href===url)&&!document.querySelector('link[href="'+url+'"]')){
    const node=document.createElement('link');node.rel='stylesheet';node.href=url;document.head.append(node);
  }
}
export function mountSkirmish(host,{key,questions,count,lang,progress,heroName,onSave,onWin,onPauseWalk,onNotes,
  grade,items={},onItems,onVictoryWave}){
  style('../battle/stage.css');style('./skirmish.css');
  const tr=(zh,en)=>lang==='en'?en:zh;
  const def=enemies[key], separated=key==='ridge'||key==='patrol';
  const initial={key,index:0,step:0,hp:100,foe:def[4],charge:0,action:'strike',phase:'question',choice:null};
  const s={...initial,...(progress?.duel===1&&progress.key===key?progress:{index:Math.min(progress?.index||0,count-1)})};
  if(s.phase==='grading')s.phase='network';
  let alive=true,busy=false,sequence=0;
  const persist=()=>onSave?.({...s,duel:1,questionId:questions[s.step%questions.length].id});
  host.classList.add('duel-active');
  const stageHost=el('div',null,'sk-stage'),hud=el('div',null,'sk-hud'),root=el('section',null,'chron-trial sk-command');
  const actions=el('div',null,'sk-actions');
  host.replaceChildren(stageHost,hud,actions,root);
  const combatArt={backdrop:art(def[3]),hero:art('actor-general'),foe:art('actor-'+def[2])};
  const stage=createStage(stageHost,{storyArt:combatArt,muted:false,reducedMotion:matchMedia('(prefers-reduced-motion:reduce)').matches});
  const heroLabel=heroName||tr('大将军','The General');
  const id=()=>questions[s.step%questions.length];
  const pair=()=>key==='patrol'?patrolSquads[s.index%patrolSquads.length].actors:null;
  const unit=()=>pair()?.[s.foe<def[4]&&s.foe>0?1:0];
  const partner=key==='patrol'?el('img',null,'sk-wingman'):null;
  if(partner){partner.alt='';stageHost.querySelector('.rpg-stage-world').append(partner);}
  const foeName=()=>unit()?(lang==='en'?unit().en:unit().name):tr(def[0],def[1]);
  function view(playerHp,enemyHp){
    return {phase:'combat',session_id:'chronicle-'+key,battle:{
      player:{hp:playerHp,hero_class:'vanguard'},enemy:{hp:enemyHp,name:foeName()},
      tactics:{encounter_id:key}
    }};
  }
  function bar(label,hp,max,side){
    const wrap=el('div',null,'sk-side '+side), line=el('div',null,'sk-identity');
    line.append(el('strong',label),el('small',tr('血量 ','HP ')+hp+' / '+max));
    const meter=document.createElement('meter');meter.min=0;meter.max=max;meter.value=hp;meter.setAttribute('aria-label',label+' '+tr('血量','HP'));
    wrap.append(line,meter);return wrap;
  }
  function stats(hp=s.hp,foe=s.foe){
    hud.replaceChildren(bar(heroLabel,hp,100,'hero'),bar(foeName(),foe,def[4],'foe'));
  }
  const command={strike:['普攻','Strike'],guard:['格挡','Guard'],burst:['破阵斩','Sundering slash']};
  function draw(){
    const q=id();root.replaceChildren();actions.replaceChildren();
    stats();if(unit()){
      combatArt.foe=art('actor-'+unit().asset);
      const other=pair().find(a=>a!==unit());partner.src=art('actor-'+other.asset);
      partner.hidden=s.foe<=0;
    }
    stage.setView(view(s.hp,s.foe));
    stageHost.querySelector('.rpg-stage-world').setAttribute('aria-label',heroLabel+' / '+foeName());
    const wave=el('div',null,'sk-wave');wave.append(el('b',tr('第 '+(s.index+1)+' 战','Encounter '+(s.index+1))+' / '+count),
      el('span',tr('剑势 ','Charge ')+s.charge+' / 2'));actions.append(wave);
    for(const [key,labels] of Object.entries(command)){
      const b=button(tr(...labels),()=>{s.action=key;persist();draw();},'sk-move');
      b.dataset.move=key;b.disabled=s.phase!=='question'||key==='burst'&&s.charge<2;b.setAttribute('aria-pressed',String(s.action===key));actions.append(b);
    }
    const prompt=rich('div',q.prompt,'question');prompt.tabIndex=-1;root.append(prompt);
    if(s.phase==='question'){
      const grid=el('div',null,'choices');q.options.forEach((value,i)=>{
        const b=button('',()=>submit(i),'trial-option');b.append(el('b',String.fromCharCode(65+i)),rich('span',value));grid.append(b);
      });root.append(grid);
    }else if(s.phase==='feedback'){
      const result=el('div',null,'trial-result');result.dataset.outcome=s.correct?'correct':'wrong';result.setAttribute('role','status');
      result.append(el('strong',s.correct?tr('命中','Hit'):tr('受击','Hit taken')),rich('span',s.reason||''));root.append(result);
    }else if(s.phase==='network'||s.phase==='grading'){
      const text=el('p',s.phase==='network'?tr('这次作答已保留，可以重试判题。','Your answer is saved. Retry grading.'):tr('正在判题…','Checking…'));
      text.setAttribute('role','status');root.append(text);
    }
    const foot=el('div',null,'trial-tools');
    if(s.phase==='feedback'){
      const label=s.hp<=0?tr('包扎后再战','Recover and retry'):s.foe>0?tr('接招','Next exchange'):
        s.index+1===count?tr('收剑','Sheathe sword'):separated?tr('继续赶路','Onward'):tr('迎击下一波','Next wave');
      foot.append(button(label,advance,'primary'));
    }else if(s.phase==='network')foot.append(button(tr('重试判题','Retry grading'),()=>submit(s.choice),'primary'));
    if(onNotes)foot.append(button(tr('翻开知识手册','Open notebook'),()=>onNotes(q.note),'trial-notes'));
    if(items.heal>0&&s.hp>0&&s.hp<100&&!busy){
      const b=button(tr('绷带','Bandage')+' ×'+items.heal,()=>{if(s.hp>=100||!items.heal||busy)return;items.heal--;s.hp=Math.min(100,s.hp+15);onItems?.({...items});persist();draw();});
      foot.append(b);
    }
    root.append(foot);
  }
  async function submit(choice){
    if(!alive||busy||!['question','network'].includes(s.phase)||choice==null)return;
    const q=id(),ticket=++sequence,move=s.action;
    busy=true;s.choice=choice;s.phase='grading';persist();draw();
    let result;
    try{result=grade?await grade(q,choice):{correct:q.answer===choice,explanation:q.explanation};
      if(typeof result.correct!=='boolean')throw Error('Invalid grade');
    }catch{if(alive&&ticket===sequence){busy=false;s.phase='network';persist();draw();}return;}
    if(!alive||ticket!==sequence)return;
    const before=view(s.hp,s.foe),oldHp=s.hp,oldFoe=s.foe;
    const damage=result.correct?Math.min(s.foe,move==='burst'?37:move==='guard'?15:23):0;
    const received=result.correct?0:Math.min(s.hp,move==='guard'?Math.ceil(def[5]*.4):def[5]);
    s.foe-=damage;s.hp-=received;s.charge=move==='burst'?0:Math.min(2,s.charge+(result.correct?(move==='guard'?2:1):0));
    s.correct=result.correct;s.reason=result.explanation;s.phase='feedback';persist();
    const after=view(s.hp,s.foe);after.battle.last_event={correct:s.correct,skill:move,damage_dealt:damage,damage_received:received,
      damage_blocked:!s.correct&&move==='guard'?Math.max(0,def[5]-received):0,critical:move==='burst',tactics:{broke_shield:s.correct&&s.foe===0}};
    root.dataset.striking='true';root.querySelector('.question').textContent=tr('交锋','Clash');root.querySelector('[role=status]')?.remove();
    await stage.play({before,after,action:move,technique:tr(...command.burst),onContact:side=>{if(alive)stats(side==='hero'?s.hp:oldHp,side==='foe'?s.foe:oldFoe);}});
    if(!alive||ticket!==sequence)return;
    busy=false;delete root.dataset.striking;draw();
  }
  function advance(){
    if(!alive||busy||s.phase!=='feedback')return;
    if(s.hp<=0){s.hp=100;s.foe=def[4];s.charge=0;}
    else if(s.foe<=0){
      const stock=onVictoryWave?.(s.index);
      if(stock)Object.assign(items,stock);
      if(s.index+1===count){alive=false;onWin?.({used:s.step+1});return;}
      s.index++;s.foe=def[4];
    }
    const cleared=Boolean(s.correct&&s.foe===def[4]);
    // Hold missed questions for a second attempt and advance only after a correct hit.
    if(s.correct)s.step++;
    s.phase='question';s.action='strike';s.choice=null;persist();
    if(cleared&&separated&&onPauseWalk){alive=false;onPauseWalk(s.index);return;}
    draw();
  }
  root.addEventListener('keydown',e=>{if(s.phase==='question'&&/^[1-4]$/.test(e.key)&&!e.repeat&&Number(e.key)<=id().options.length){
    e.preventDefault();e.stopPropagation();submit(Number(e.key)-1);
  }});
  persist();draw();
  return ()=>{alive=false;sequence++;stage.destroy();host.classList.remove('duel-active');host.replaceChildren();};
}
