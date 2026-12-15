import {studyMarkup} from '../../js/study.js';
import {dragonSound, dragonStage} from './dragon-stage.js';
import {arenaTier, COUNTER_DAMAGE, counterWindow, findTurn, hasWard, KING_HP, kingWounds, newFight, nextTurn, openOverlap, POWER_DAMAGE, recoveryMs, restored, resolveAnswer, stock, syncFightClock, tick, upgradeFight, useItem} from './dragon-rules.js';

const words={
  fire:['龙息','Dragonfire'], dive:['飞扑','Skyfall'], shade:['龙卫虚影','Spectral guard'],
  power:['力量药水','Power draught'], ward:['护身符','Ward charm'], heal:['绷带','Bandage'],
};
function button(text,action,cls='') {const b=document.createElement('button');b.type='button';b.textContent=text;b.dataset.drAction=action;b.className=cls;return b;}

let styleReady;
function loadArenaStyle(){
  if(styleReady)return styleReady;
  const href=new URL('./dragon.css',import.meta.url).href;
  let link=document.querySelector('link[href="'+href+'"]');
  if(link?.sheet)return Promise.resolve();
  styleReady=new Promise(resolve=>{
    const create=!link;
    if(create){link=document.createElement('link');link.rel='stylesheet';link.href=href;}
    link.addEventListener('load',resolve,{once:true});
    link.addEventListener('error',()=>{styleReady=null;link.remove();resolve();},{once:true});
    if(create)document.head.append(link);
  });
  return styleReady;
}

export function mountDragon(host,{questions=[], lang='zh', heroName, items, onItems, onWin, onExit, resume, onSave, notes=[], grade}={}) {
  const english=String(lang).toLowerCase().startsWith('en');
  const tr=(zh,en)=>english?en:zh;
  const word=key=>words[key][english?1:0];
  const root=document.createElement('section');root.className='dr-arena';root.lang=english?'en':'zh-CN';root.tabIndex=-1;
  const oldFocus=document.activeElement;
  host.replaceChildren(root);
  const layout=loadArenaStyle();
  const escape=()=>onExit?.();
  if(!Array.isArray(questions)||!questions.length) {
    const msg=document.createElement('p');msg.className='dr-empty';msg.textContent=tr('需要至少一道课程题目才能进入内殿。','Add a course question to enter the inner hall.');
    msg.append(button(tr('返回','Return'),'exit'));root.append(msg);msg.lastChild.onclick=escape;
    return ()=>root.remove();
  }
  function readingTime(index){
    const q=questions[index],length=q.prompt.length+q.options.join('').length;
    return Math.max(0,length-(english?210:95))*(english?14:28);
  }
  let s=restored(resume,questions.length)?upgradeFight(structuredClone(resume)):newFight(questions.length,items,Date.now(),Math.random,readingTime);
  if(s.pausedAt){syncFightClock(s,Date.now()-s.pausedAt);delete s.pausedAt;}
  if(!s.deadline){s.windowMs=counterWindow(s.kingHp,readingTime(s.q));s.deadline=(s.readyAt||Date.now())+s.windowMs;}
  s.items=stock(s.items??items);
  if(resume && items && Object.keys(s.items).some(k=>s.items[k]!==items[k]))onItems?.({...s.items});
  root.hidden=true;
  const loadingAt=Date.now();
  const audio=dragonSound();let muted=false,disposed=false,overlay=false,wonDelivered=false;
  const busy=new Set(), panelKeys=new WeakMap();
  let toast='',toastEnd=0,lastTools='',focusBeforeNotes=null;
  root.innerHTML='<canvas class="dr-stage" aria-hidden="true"></canvas><header class="dr-head"><div class="dr-hero"><span class="dr-caption"></span><strong></strong><div class="dr-track"><i></i></div><small></small></div><div class="dr-king"><span class="dr-caption"></span><strong></strong><div class="dr-track"><i></i></div><small></small></div><nav class="dr-nav"></nav></header><div class="dr-cue" aria-hidden="true"></div><article class="dr-challenge" data-slot="current" aria-live="polite"></article><article class="dr-challenge" data-slot="incoming" aria-live="polite" hidden></article><footer class="dr-belt"><div class="dr-slots"></div><div class="dr-status" role="status"></div><div class="dr-book"></div></footer><aside class="dr-manual" role="dialog" aria-modal="true" hidden></aside>';
  const find=sel=>root.querySelector(sel);
  const hero=find('.dr-hero'),king=find('.dr-king'),primary=find('[data-slot=current]'),secondary=find('[data-slot=incoming]'),cue=find('.dr-cue'),manual=find('.dr-manual'),status=find('.dr-status');
  hero.children[0].textContent=heroName||tr('镇国大将军','Royal General');king.children[0].textContent=tr('苍龙境王宫','Dragon Court');
  king.children[1].textContent=tr('黑龙王 灰冠','Graycrown, the Black Dragon');
  hero.children[1].textContent=tr('血量','HP');
  function meter(node,label,value,max) {
    const bar=node.children[2];bar.firstChild.style.width=(value/max*100)+'%';bar.setAttribute('role','meter');bar.setAttribute('aria-label',label);
    bar.setAttribute('aria-valuemin','0');bar.setAttribute('aria-valuemax',max);bar.setAttribute('aria-valuenow',value);
  }
  const exit=button(tr('退出战斗','Leave fight'),'exit');
  const sound=button(tr('音效 开','Sound on'),'sound');sound.setAttribute('aria-pressed','true');
  find('.dr-nav').append(sound,exit);
  const book=button(tr('知识手册','Field notes'),'notes','dr-book-button');book.setAttribute('aria-haspopup','dialog');find('.dr-book').append(book);
  const itemText={power:tr('下次反击造成 '+POWER_DAMAGE+' 点伤害（通常为 '+COUNTER_DAMAGE+' 点）。','Your next counter deals '+POWER_DAMAGE+' damage (normally '+COUNTER_DAMAGE+').'),
    ward:tr('下次受击伤害减半。在灼烧中使用，剩余的火伤减半。','Halve damage from the next hit. Use while burning to halve the remaining fire damage.'),
    heal:tr('恢复 15 点血量。','Restore 15 HP.')};
  const attackTell={
    fire:tr('火焰逼近，准备跃过火线','The fire closes in. Ready your jump.'),
    dive:tr('龙翼收紧，准备向侧面闪避','Its wings fold. Prepare to dodge sideways.'),
    shade:tr('虚影拔刀，准备出剑','A spectral guard draws its blade. Ready your sword.')
  };
  const successText={fire:tr('跃过龙焰','Leapt over the fire'),dive:tr('闪过飞扑','Dodged the dive'),shade:tr('挥剑斩散龙卫','Cut through the guard')};
  const failText={fire:tr('龙焰灼烧','Dragonfire burns'),dive:tr('被龙翼压倒','Caught under its wings'),shade:tr('被龙卫砍中','Hit by the guard')};
  const injuryNames=[
    tr('鳞甲完好','Armour intact'),tr('左肩负伤','Shoulder wound'),tr('翼膜撕裂','Torn wing'),
    tr('胸鳞剥落','Broken chest scales'),tr('右翅折断','Shattered wing'),
  ];
  const save=()=>onSave?.(structuredClone(s));
  function announce(text) {toast=text;toastEnd=Date.now()+2800;status.textContent=toast;}
  function rich(tag,cls,text) {const el=document.createElement(tag);el.className=cls+' study-content';el.innerHTML=studyMarkup(text||'');return el;}
  function plain(tag,cls,text){const el=document.createElement(tag);el.className=cls;el.textContent=text;return el;}
  function showNotes() {
    if(overlay)return;overlay=true;focusBeforeNotes=document.activeElement;
    manual.hidden=false;manual.setAttribute('aria-label',tr('知识手册','Field notes'));
    const top=plain('div','dr-manual-head','');top.append(plain('h2','',tr('知识手册','Field notes')),plain('span','dr-manual-timer',''),button(tr('合上手册','Close notes'),'close-notes'));
    const list=plain('div','dr-pages','');
    if(!notes?.length)list.append(plain('p','',tr('尚未收集课程笔记。','Your notebook is empty.')));
    const topic=questions[s.q]?.note;
    const entries=[...notes].sort((a,b)=>Number(b.id===topic)-Number(a.id===topic));
    for(const n of entries){
      const a=plain('article','','');
      a.append(rich('h3','',n.title),rich('div','',n.body));
      if(n.example && !n.body.includes(n.example))a.append(rich('p','',n.example));
      if(n.quote && !n.body.includes(n.quote))a.append(rich('blockquote','',n.quote));
      if(n.source)a.append(plain('small','',String(n.source)));
      list.append(a);
    }
    manual.replaceChildren(top,list);manual.querySelector('button').focus();draw();
  }
  function closeNotes() {overlay=false;manual.hidden=true;manual.replaceChildren();(focusBeforeNotes?.isConnected?focusBeforeNotes:book).focus();draw();}
  function renderPanel(panel,turn,now) {
    panel.hidden=!turn || turn.phase==='windup';
    if(panel.hidden){if(panel.firstChild)panel.replaceChildren();panelKeys.delete(panel);return;}
    const q=questions[turn.q],r=turn.outcome;
    const checking=busy.has(turn.pending?.nonce);
    panel.dataset.round=String(turn.round);panel.dataset.phase=turn.phase;
    const key=[turn.round,turn.phase,turn.pending?.choice??'',checking,r?.guarded].join('/');
    if(panelKeys.get(panel)===key)return;
    panelKeys.set(panel,key);panel.replaceChildren();
    if(turn.phase==='question'){
      const head=plain('div','dr-challenge-head','');head.append(plain('b','',tr('第 '+turn.round+' 招　','Attack '+turn.round+'   ')+word(turn.attack)),plain('span','',attackTell[turn.attack]));
      const dial=plain('div','dr-dial','');dial.setAttribute('role','timer');dial.setAttribute('aria-live','off');
      dial.append(plain('i','',''),plain('span','',''));
      panel.append(head,dial,rich('div','dr-prompt',q.prompt));
      const opts=plain('div','dr-options','');const upcoming=panel===secondary;
      q.options.forEach((v,i)=>{const b=button('','answer','dr-option');b.dataset.choice=String(i);b.ariaLabel=(upcoming?'Shift + ':'')+(i+1)+' '+v;b.setAttribute('aria-keyshortcuts',(upcoming?'Shift+':'')+(i+1));
        b.disabled=checking||turn.pending!=null;b.append(plain('em','',(upcoming?'⇧':'')+(i+1)),rich('span','',v));opts.append(b);});panel.append(opts);
      if(turn.pending){panel.append(plain('p','dr-connection',checking?tr('正在判题…','Checking your answer…'):tr('这道题尚待判分，已保留你的选择。','Your selection is saved and is awaiting a grade.')));
        if(!checking)panel.append(button(tr('重新判定','Retry grading'),'retry','dr-advance'));}
      return;
    }
    if(turn.phase==='lost'||turn.phase==='won') {
      const won=turn.phase==='won';
      panel.append(plain('div','dr-challenge-head',tr('黑龙殿','Hall of the Black Dragon')),
        plain('h2','',won?tr('灰冠伏地','Graycrown yields'):tr('大将军倒下了','The general has fallen')),
        plain('p','',won?tr('龙翼垂落，灰冠仍望着你。','Its wings fall. Its golden eyes remain on you.'):tr('复活后回满血，从第一招重新迎战。','Revive at full health and face the first attack again.')),
        button(won?tr('走近龙王','Approach Graycrown'):tr('复活，重新挑战','Revive and retry'),won?'win':'revive','dr-advance'));
      return;
    }
    const outcome=r.correct?successText[turn.attack]:(r.timedOut?tr('错过时机　','Too late  '):'')+failText[turn.attack];
    const head=plain('div','dr-challenge-head','');
    let rate=r.correct?(r.empowered?tr('强化反击','Empowered counter'):tr('反击命中','Counter landed'))+'　−'+(r.strike??5)
      :turn.attack==='fire'&&s.burn?tr('持续灼烧','Burning'):tr('血量 −','HP −')+r.damage;
    if(r.guarded)rate+='　'+tr('护符减伤','Charm protection');
    head.append(plain('b','',outcome),plain('span','',rate));panel.append(head);
    if(!r.correct && q.options[r.answer??q.answer]!==undefined)panel.append(rich('div','dr-correct',tr('答案  ','Answer  ')+q.options[r.answer??q.answer]));
    const reason=r.explanation||q.explanation;if(reason)panel.append(rich('div','dr-reason',reason));
    if(!s.incoming &&s.queuedAttack)panel.append(plain('small','dr-next',tr('灰冠正在蓄势　','Graycrown is readying  ')+word(s.queuedAttack)));
  }
  function draw() {
    const now=Date.now();meter(hero,tr('血量','HP'),s.hp,100);meter(king,tr('灰冠血量','Graycrown HP'),s.kingHp,KING_HP);
    hero.children[3].textContent=s.hp+' / 100';
    const injury=kingWounds(s.kingHp);
    root.dataset.wound=String(injury);
    king.children[3].textContent=tr('血量 ','HP ')+s.kingHp+' / '+KING_HP+'　'+injuryNames[injury];
    root.dataset.phase=s.phase;root.dataset.attack=s.attack;root.dataset.hits=s.hits;
    const tier=arenaTier(s.kingHp);
    root.dataset.overlap=String(Boolean(s.incoming));root.dataset.kingHp=String(s.kingHp);
    root.dataset.burn=String(s.burn);root.dataset.ward=String(hasWard(s));
    root.dataset.tier=String(tier);
    const region=tr(['石台','断阶','裂殿'][tier-1],['The Dais','Broken Steps','The Rift'][tier-1]);
    king.children[0].textContent=tr('苍龙境王宫　','Dragon Court   ')+region;
    const wardInUse=hasWard(s);
    const wardBlocked=s.ward||(s.burns.length>0&&s.burns.every(b=>b.guarded));
    const key=[...Object.values(s.items),wardBlocked,s.power,s.phase==='won'||s.phase==='lost',s.hp===100].join('/');
    if(key!==lastTools){lastTools=key;const row=find('.dr-slots');row.replaceChildren();
      for(const name of ['power','ward','heal']){const b=button('','item','dr-item');b.dataset.item=name;b.title=itemText[name];b.setAttribute('aria-label',word(name)+' '+s.items[name]+'. '+itemText[name]);
        b.disabled=s.items[name]===0||['won','lost'].includes(s.phase)||(name==='heal'&&s.hp===100)|| (name==='power'&&s.power)||(name==='ward'&&wardBlocked);
        const image=document.createElement('img');image.className='dr-item-icon';image.alt='';image.src=new URL('./items/'+name+'.webp',import.meta.url).href;
        b.append(image,plain('span','',word(name)),plain('b','','×'+s.items[name]));row.append(b);}
    }
    if(now>toastEnd){const flags=[];if(s.stunnedUntil>now)flags.push(tr('眩晕','Stunned'));if(wardInUse)flags.push(tr('护符生效','Charm active'));if(s.power)flags.push(tr('蓄力','Charged'));if(s.burn)flags.push(tr('灼烧 ','Burn ')+s.burn+' s');
      const flagsText=flags.join(' / ');if(status.textContent!==flagsText)status.textContent=flagsText;}
    cue.textContent=s.phase==='windup'?word(s.attack):'';cue.hidden=s.phase!=='windup';
    for(const [panel,turn] of [[primary,s],[secondary,s.incoming]]){
      renderPanel(panel,turn,now);
      if(turn?.phase!=='question')continue;
      const remaining=Math.max(0,turn.deadline-(turn.pending?.at??now));
      panel.dataset.urgency=remaining<=4000?'high':'normal';
      if(panel===primary)root.dataset.urgency=panel.dataset.urgency;
      const label=turn.pending?tr('正在校验','Checking'):Math.ceil(remaining/1000)+' s';
      const dial=panel.querySelector('.dr-dial');
      if(dial){
        dial.firstChild.style.transform='scaleX('+Math.min(1,remaining/turn.windowMs)+')';
        if(dial.lastChild.textContent!==label)dial.lastChild.textContent=label;
        dial.setAttribute('aria-label',tr('应战剩余 ','Counter window ')+label);
      }
      if(overlay && panel===primary){const countdown=manual.querySelector('.dr-manual-timer');if(countdown)countdown.textContent=tr('应战剩余 ','Counter window ')+label;}
    }
  }
  async function answer(round,choice) {
    if(disposed||overlay||['lost','won'].includes(s.phase))return;
    const turn=findTurn(s,round);
    if(turn?.phase!=='question'||!Number.isInteger(choice)||!questions[turn.q]?.options[choice])return;
    if(turn.pending&&(turn.pending.choice!==choice||busy.has(turn.pending.nonce)))return;
    const q=questions[turn.q];
    if(!turn.pending&&Date.now()>=turn.deadline){pulse();return;}
    if(!turn.pending){turn.pending={choice,at:Date.now(),nonce:globalThis.crypto?.randomUUID?.()||String(Date.now())+'-'+Math.random()};save();}
    const marker=turn.pending.nonce;busy.add(marker);draw();
    try {
      let result;
      if(typeof grade==='function')result=await grade(q,choice,marker);
      else if(Number.isInteger(q.answer))result={correct:q.answer===choice,explanation:q.explanation,answer:q.answer};
      else throw Error('No grader');
      const settled=findTurn(s,round);
      if(disposed||settled?.pending?.nonce!==marker)return;
      if(typeof result?.correct!=='boolean')throw Error('Invalid grade');
      // Resolve any damage which already landed while the grade travelled.
      const landedAt=s.pausedAt??Date.now();
      tick(s,landedAt);
      if(!resolveAnswer(s,result.correct,choice,landedAt,round)){save();return;}
      const outcome=settled.outcome;
      outcome.explanation=typeof result.explanation==='string'?result.explanation:q.explanation||'';
      const right=result.answer??result.correct_index??q.answer;
      if(Number.isInteger(right)&&right>=0&&right<q.options.length)outcome.answer=right;
      if(overlay)closeNotes();
      save();audio.play(s.phase==='won'?'victory':result.correct?'slash':'wound');
    } catch { /* The saved selection keeps its original nonce for retry. */ }
    finally {if(!disposed){busy.delete(marker);draw();}}
  }
  function action(event) {
    const b=event.target.closest('[data-dr-action]');if(!b||!root.contains(b)||b.disabled)return;
    const a=b.dataset.drAction;
    if(a==='close-notes'){closeNotes();return;}
    if(overlay)return;
    audio.unlock();
    if(a==='sound'){muted=!muted;audio.mute(muted);sound.setAttribute('aria-pressed',String(!muted));sound.textContent=muted?tr('音效 关','Sound off'):tr('音效 开','Sound on');}
    if(a==='notes')showNotes();
    if(a==='exit'){pauseClock();escape();}
    if(a==='item'){
      // Settle ticks already due before applying an item to the remaining burn.
      if(tick(s,Date.now()))save();
      if(useItem(s,b.dataset.item)){save();onItems?.({...s.items});audio.play('use');announce(word(b.dataset.item)+'  '+itemText[b.dataset.item]);}
      draw();
    }
    const round=Number(b.closest('[data-round]')?.dataset.round);
    if(a==='answer')void answer(round,Number(b.dataset.choice));
    if(a==='retry'){const turn=findTurn(s,round);if(turn?.pending)void answer(round,turn.pending.choice);}
    if(a==='revive'&&s.phase==='lost'){s=newFight(questions.length,s.items,Date.now(),Math.random,readingTime);save();audio.play('use');draw();}
    if(a==='win'&&s.phase==='won'&&!wonDelivered){wonDelivered=true;onWin?.({used:s.hits});}
  }
  function keys(e){
    if(disposed||!root.isConnected||e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.defaultPrevented)return;
    if(overlay){if(e.key==='Escape'||e.key.toLowerCase()==='n'){e.preventDefault();closeNotes();}else if(e.key==='Tab'){e.preventDefault();manual.querySelector('button')?.focus();}return;}
    if(e.key==='Escape'){e.preventDefault();pauseClock();escape();return;}
    if(e.key.toLowerCase()==='n'){e.preventDefault();showNotes();return;}
    const digit=/^Digit([1-9])$/.exec(e.code)?.[1]||(/^[1-9]$/.test(e.key)?e.key:null);
    const turn=e.shiftKey?s.incoming:s;
    if(digit&&turn?.phase==='question'&&!turn.pending){e.preventDefault();audio.unlock();void answer(turn.round,Number(digit)-1);}
  }
  root.addEventListener('click',action);root.addEventListener('pointerdown',audio.unlock,{once:true});
  window.addEventListener('keydown',keys);
  function pauseClock(){if(!s.pausedAt){s.pausedAt=Date.now();save();}}
  function visibility(){
    if(document.hidden)pauseClock();
    else if(s.pausedAt){syncFightClock(s,Date.now()-s.pausedAt);delete s.pausedAt;save();draw();}
  }
  function pulse(){
    if(s.pausedAt || disposed)return;
    const now=Date.now(),before=s.phase;
    const incomingBefore=s.incoming?.phase;
    let changed=tick(s,now);
    if(before==='question'&&s.phase!=='question'||incomingBefore==='question'&&s.incoming?.phase==='result'){
      if(overlay)closeNotes();
      audio.play('wound');
    }
    if(s.phase==='result'&&now>=recoveryMs(s)&&nextTurn(s,questions.length,now,Math.random,readingTime)){
      audio.play(s.attack);changed=true;
    }
    if(openOverlap(s,questions.length,now,Math.random,readingTime)){
      audio.play(s.incoming.attack);changed=true;
    }
    if(changed)save();
    draw();
  }
  document.addEventListener('visibilitychange',visibility);window.addEventListener('pagehide',pauseClock);window.addEventListener('pageshow',visibility);
  let timer,stopStage;
  layout.then(()=>{
    if(disposed)return;
    syncFightClock(s,Date.now()-loadingAt);root.hidden=false;
    pulse();save();stopStage=dragonStage(find('canvas'),()=>s);
    timer=setInterval(pulse,80);
  });
  return ()=>{if(disposed)return;disposed=true;clearInterval(timer);stopStage?.();audio.close();window.removeEventListener('keydown',keys);root.remove();
    document.removeEventListener('visibilitychange',visibility);window.removeEventListener('pagehide',pauseClock);window.removeEventListener('pageshow',visibility);
    if(oldFocus?.isConnected)oldFocus.focus({preventScroll:true});};
}
