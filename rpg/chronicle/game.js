import {readChronicleSetting} from './profile-storage.js';
import {createCourseDesk} from './course-desk.js';
import {getLocale, setLocale} from '../../js/locale.js';
import {createScore,storyCue} from './score.js';
import {inventoryIcon} from './items.js';
import {cleanName,addressGeneral} from './general-name.js';
import {mountStage} from './stage.js';
import {kingIsDressed} from './palace-healers.js';
import {createTestimonyMemory} from './testimony-memory.js';
import {openHistoryBook} from './history-finale.js';
import {molinExpression, showMolinPortrait} from './molin-portraits.js';
import {openArchiveMap} from './palace.js';
import {chapterSlate} from './chapter-slates.js';
import {parseStory, eligible, displayTitle, restoreStoryOrder} from './script.js';
import {chaptersEn, numerals, names, portraitIndex, extraPortraits, direction, itemNames} from './direction.js';
import {button, el, rich, courseFor, shuffleBank, openBook} from './library.js';

const params = new URLSearchParams(location.search);
const session = params.get('session');
// Shared clips start a fresh encounter and keep the campaign save in its own slot.
const localReview = ['localhost','127.0.0.1','[::1]'].includes(location.hostname);
const reviewScenes = ['after-dragon','healers','ending','book','book-stay'];
const requestedPreview = params.get('preview');
const preview = !session && (['mine','dragon','palace-gate'].includes(requestedPreview) ||
  (localReview && reviewScenes.includes(requestedPreview))) ? requestedPreview : '';
const rehearsal = preview || (localReview ? params.get('rehearsal') : '');
const slot = reviewScenes.includes(preview) ? 'preview-'+preview : rehearsal;
const saveKey = 'edugame.lantern.chronicle.1.'+(session || 'history')+(slot ? '.'+slot:'');
const $ = id=>document.getElementById(id);
const cover=$('title-screen'),hud=$('scene-ui'),reader=$('reader'),curtain=$('curtain');
const testimonyMemory=createTestimonyMemory($('testimony-memory'));
const music=createScore();
let lang=['en','zh'].includes(params.get('lang')) ? params.get('lang') : getLocale();
setLocale(lang);
const tr=(zh,en)=>lang==='en'?en:zh;
let chapters,translations={},course,deck,state,stage,sceneKey='',disposeChallenge,active=false;
let currentMode='',timer=0,toastTimer=0,generation=0,busy=false,lastCue='',sound=false;
function readLocal(key) {try{return JSON.parse(readChronicleSetting(key));} catch{return null;}}
const rememberedSound=readLocal('edugame.lantern.chronicle.music');
sound=rememberedSound!==false;
function fresh() {
  return {v:1,storyOrder:2,chapter:1,at:0,choices:{},seed:crypto.getRandomValues(new Uint32Array(1))[0],draw:0,
    items:{power:0,ward:0,heal:0}, encountered:[],seenNotes:[], answers:{}, pending:null, walk:false, done:false};
}
function saved() {
  const s=readLocal(saveKey);
  return s?.v===1 && chapters?.[s.chapter-1] && Number.isInteger(s.at) && s.at>=0 &&
    s.at<=chapters[s.chapter-1].events.length && typeof s.seed==='number' && s.items && Array.isArray(s.seenNotes) ? restoreStoryOrder(s,chapters[s.chapter-1]) : null;
}
function save() {
  try {localStorage.setItem(saveKey,JSON.stringify(state));}
  catch {toast(tr('浏览器存储空间不足，本次进度暂存在当前页面。','Browser storage is full. This session can only keep progress in this tab.'));}
}
function ch(){return chapters[state.chapter-1];}
function event(){return ch().events[state.at];}
function translated(e) {
  let value=lang==='en'?translations[e.line]:e.text;
  if (!value) value=e.text;
  if (e.line===436) {
    if (lang==='en') return state.choices.route==='sea'?'Reeking of fish but still on his feet, the General reached the mouth of Red Rivet Valley.':'With leaves in his hair but still on his feet, the General reached the mouth of Red Rivet Valley.';
    value=value.replace('满身腥味（海路）或满头树叶（陆路）',state.choices.route==='sea'?'满身腥味':'满头树叶');
  }
  return addressGeneral(e,value,state.heroName,lang);
}
const chapterTitle=()=>lang==='en'?chaptersEn[state.chapter-1]:displayTitle(ch().title);
const chapterNo=()=>tr('第'+numerals[state.chapter-1]+'章','Chapter '+state.chapter);
function currentPlace() {
  const events=ch().events;
  for(let i=Math.min(state.at,events.length-1);i>=0;i--) if(events[i].kind==='scene'&&eligible(events[i],state.choices))return events[i];
  return events.find(e=>e.kind==='scene');
}
function toast(text){
  clearTimeout(toastTimer);const node=$('reward');node.replaceChildren(...(Array.isArray(text)?text:[text]));node.hidden=false;
  toastTimer=setTimeout(()=>node.hidden=true,2500);
}
function hints(e=currentPlace()) {
  const d=direction(state.chapter,e.title);
  $('objective').textContent=tr(d[2],d[3]);
  return d;
}
function stageAt(e) {
  const key=state.chapter+':'+e.line;
  const d=direction(state.chapter,e.title);
  const info={chapter:state.chapter,scene:e.title,title:e.title,characters:e.characters,lang,target:d[1],onInteract:interact,
    patrolSave:state.patrolMap,onPatrolSave:blob=>{state.patrolMap=blob;save();}};
  if(!stage)stage=mountStage($('stage'),info);
  else if(key!==sceneKey)stage.setScene(info);
  if(key!==sceneKey){sceneKey=key;lastCue='';}
  $('chapter-label').textContent=chapterNo()+'　'+chapterTitle();
  $('place-label').textContent=tr(displayTitle(e.title),d[0]);
}
function clearPanels() {
  for(const id of ['story-panel','trial-panel','choice-panel','objective'])$(id).hidden=true;
}
function cleanEncounter() {
  const dispose=disposeChallenge;disposeChallenge=null;
  dispose?.();$('special').replaceChildren();$('special').hidden=true;
  $('trial-panel').replaceChildren();hud.hidden=!active;
}
function book(noteId) {
  if(reader.open || !active)return;
  stage?.setPaused(true);
  const collected=course.notes.filter(n=>state.seenNotes.includes(n.id));
  openBook(reader,collected,noteId,lang==='en',()=>stage?.setPaused(currentMode!=='walk'));
}
function rememberNotes(list) {
  const ids=new Set(state.seenNotes);
  for(const q of list) if(q?.note)ids.add(q.note);
  state.seenNotes=[...ids];
}
function reviewAnswers(){
  const records=state.answers||{};
  reader.replaceChildren();
  const head=el('div',null,'reader-head');
  head.append(el('h2',tr('答题记录','Practice record')),button(tr('收起','Close'),()=>reader.close()));
  reader.append(head);
  const attempted=course.questions.filter(q=>records[q.id]);
  const mastered=attempted.filter(q=>records[q.id].correct);
  reader.append(el('p',tr('作答 '+attempted.length+' 道，已答对 '+mastered.length+' 道。','Attempted '+attempted.length+' questions. Answered '+mastered.length+' correctly.')));
  for(const q of attempted.sort((a,b)=>Number(records[b.id].missed)-Number(records[a.id].missed))){
    const entry=el('details'),record=records[q.id];
    const label=el('summary');label.append(rich('span',q.prompt));
    const answer=rich('p',q.options[record.choice]);
    const judgment=typeof record.affirmed==='boolean';
    answer.prepend(judgment?tr('待判断的答案：','Proposed answer: '):tr('上次选择：','Last choice: '));
    entry.append(label,answer);
    if(judgment)entry.append(el('p',tr('我的判断：','My judgment: ')+(record.affirmed?tr('正确','True'):tr('错误','False'))));
    entry.append(rich('p',record.explanation));
    const note=course.notes.find(n=>n.id===q.note);
    if(note)entry.append(el('cite',note.source));
    reader.append(entry);
  }
  stage?.setPaused(true);reader.addEventListener('close',()=>stage?.setPaused(currentMode!=='walk'),{once:true});
  reader.showModal();
}
function deckFromHere(){
  const start=state.draw%deck.length;
  return [...deck.slice(start),...deck.slice(0,start)];
}
function earn(kind,count=1){
  state.items[kind]+=count;
  toast([inventoryIcon(kind,count,lang)]);
}
function interact() {
  if(!active || reader.open || currentMode!=='walk')return;
  if(state.walk) {state.walk=false;if(state.pending?.patrolExit){next();return;}save();render();return;}
  if(event()?.kind==='scene') {
    const already=state.seenNotes.length;
    rememberNotes(deckFromHere().slice(0,3));
    next();
    if(state.seenNotes.length>already)toast(tr('手记收录了新的课件条目','New course entries added to your notebook'));
  }
}
function next() {state.at++;state.pending=null;state.walk=false;save();render();}
function advanceSpeech(){
  const current=event();
  const advance=()=>{if(currentMode==='speech'&&event()===current&&!reader.open)next();};
  if(!stage.afterContact(advance))advance();
}
function nextEndingBeat(e){
  if(e?.section!=='双结局分支')return 0;
  if(e.line<1877)return 1877; // Chiling asks to stay.
  if(e.line<1902)return 1902; // The work she hopes to do when the border opens.
  return 0;
}
function skipDialogue(){
  if(currentMode!=='speech')return;
  const stopAt=nextEndingBeat(event());
  // Stop before any encounter, choice, gift or new location.
  while(ch().events[state.at+1]?.kind==='line' && !ch().events[state.at+1].epilogue && ch().events[state.at+1].line!==stopAt &&
    eligible(ch().events[state.at+1],state.choices))state.at++;
  next();
}
function speech(e) {
  currentMode='speech';stage.setPaused(true);
  if(state.chapter===3 && e.section==='closing')$('place-label').textContent=tr('后山湖畔','Lake beyond the mine');
  if(lastCue!==e.line){stage.cue({...e,zh:e.text});lastCue=e.line;}
  const box=$('story-panel');box.hidden=false;box.className=e.speaker?'':'narration';
  box.replaceChildren();
  if(e.speaker){
    const p=el('div',null,'portrait');
    const expression=e.speaker==='六婶'&&state.chapter===1?0:e.speaker==='铆青'?1:
      state.chapter===8&&e.line<1820&&e.speaker==='赤翎'?2:undefined;
    const courtFace={'小龙':'fair-riddle','龙警察甲':'watch-seeds','龙警察乙':'watch-tail'}[e.speaker];
    if(e.speaker==='墨麟'){
      showMolinPortrait(p,molinExpression(ch(),e));
    }else if(courtFace){
      p.classList.add('extra');p.style.backgroundImage='url("'+new URL('./stage-art/actor-'+courtFace+'.webp',import.meta.url).href+'")';
    }else if(e.speaker==='灰冠'){
      const duel=ch().events.findIndex(event=>event.key==='dragon');
      const wounded=state.chapter===8&&duel>=0&&state.at>duel;
      const dressed=wounded&&kingIsDressed(state.chapter,currentPlace().title,e.line);
      const portrait=dressed?'./stage-art/actor-dragon-treated.webp':wounded?'./stage-art/actor-dragon-hurt.webp':'./dragon-portrait.webp';
      p.style.backgroundImage='url("'+new URL(portrait,import.meta.url).href+'")';
      p.style.backgroundSize=dressed?'197% auto':wounded?'232% auto':'cover';p.style.backgroundPosition=wounded?'0% 76%':'center';
    }else if(expression!==undefined){
      p.style.backgroundImage='url("'+new URL('./faces.webp',import.meta.url).href+'")';
      p.style.backgroundSize='200% 200%';
      p.style.backgroundPosition=(expression%2)*100+'% '+Math.floor(expression/2)*100+'%';
    }else if(e.speaker in portraitIndex){
      const i=portraitIndex[e.speaker];p.style.backgroundPosition=(i%4)*100/3+'% '+Math.floor(i/4)*100/3+'%';
    }else if(extraPortraits[e.speaker]){
      p.classList.add('extra');p.style.backgroundImage='url("'+new URL('./stage-art/actor-'+extraPortraits[e.speaker]+'.webp',import.meta.url).href+'")';
    }
    p.setAttribute('aria-hidden','true');box.append(p);
  }
  const body=el('div',null,'speech'),text=translated(e);
  body.append(el('div',e.speaker==='大将军'&&state.heroName?state.heroName:e.speaker?tr(e.speaker,names[e.speaker]||e.speaker):tr('旁白','Narrator'),'speaker'),
    el('p',e.speaker?text:tr('（'+text+'）','('+text+')')));
  const foot=el('div',null,'speech-foot');
  const beat=nextEndingBeat(e);
  const skip=beat===1877?tr('听赤翎的打算','Hear Chiling out'):beat===1902?tr('听她的理由','Hear her reasons'):tr('跳过本段','Skip scene');
  foot.append(button(skip,skipDialogue,'quiet'),button(tr('下一句　›','Next　›'),advanceSpeech,'primary'));
  body.append(foot);box.append(body);
}
function walk() {
  currentMode='walk';stage.setPaused(false);hints();$('objective').hidden=false;
  if(state.walk){
    $('objective').textContent=event()?.key==='patrol'?tr('查看旧图，借掩体潜入宫门  M','Consult the map and slip through to the palace  M'):tr('沿路寻找下一拨守敌','Scout the road ahead');
    stage.moveTarget?.(state.pending?.walkIndex || 1);
  }
}
function choose(e){
  currentMode='choice';stage.setPaused(true);
  const panel=$('choice-panel');panel.hidden=false;panel.replaceChildren();
  const row=el('div',null,'button-row');
  const route=e.key==='route';
  panel.append(el('h2',route?tr('从哪里去矿谷？','Which way to the mines?'):tr('你怎么回答赤翎？','How do you answer Chiling?')),row);
  const opts=route?[['sea','走礁石滩','Cross the reef'],['land','走北边山脊','Take the ridge']]:
    [['home','请她先陪我回京','Ask her to come to the capital first'],['stay','支持她留下','Support her decision to stay']];
  for(const [id,zh,en] of opts) row.append(button(tr(zh,en),()=>{state.choices[e.key]=id;next();}));
}
async function encounter(e) {
  const token=++generation;
  currentMode='loading';stage.setPaused(true);
  const special=e.kind==='ride'||e.key==='dragon';
  const mod=await (e.kind==='ride'?import('./minecart.js'):e.key==='dragon'?import('./dragon.js'):import('./trials.js'));
  if(token!==generation || !active)return;
  currentMode=special?'special':'trial';
  const node=$(special?'special':'trial-panel');node.hidden=false;
  if(special)hud.hidden=true;
  const expected=e.kind==='ride'?7:e.count;
  const combat=['reef','ridge','mine','grove','snow','patrol'].includes(e.key);
  const questions=deckFromHere().slice(0,Math.max(combat?expected*4:expected,1));
  rememberNotes(questions);save();
  const callbacks={
    questions, count:e.count, key:e.key, lang, notes:course.notes, items:{...state.items},heroName:state.heroName,
    grade:async(q,choice,judgment)=>{
      const result=await course.grade(q,choice);
      if(token===generation && active){
        state.answers??={};
        const previous=state.answers[q.id];
        const isJudgment=typeof judgment?.affirmed==='boolean';
        const correct=isJudgment ? result.correct===judgment.affirmed : result.correct;
        state.answers[q.id]={choice,...(isJudgment?{affirmed:judgment.affirmed}:{}),
          latestCorrect:correct, attempts:(previous?.attempts??(previous?1:0))+1,
          attemptsExact:previous?previous.attemptsExact===true:true,
          correct:correct||Boolean(previous?.correct),missed:!correct||Boolean(previous?.missed),explanation:result.explanation};
        save();
      }
      return result;
    },
    progress:state.pending?.data, resume:state.pending?.data, onNotes:book,
    onItems:items=>{state.items={...items};save();},
    onSave:data=>{state.pending={...state.pending,data};if(e.key==='dragon')music.scene(data.kingHp<=30?'b-dragon-3':data.kingHp<=65?'b-dragon-2':'b-dragon');save();},
    onCue:type=>{stage.cue({type,text:e.key+':'+(state.pending?.data?.index??0)});},
    onExit:()=>{if(token===generation)toTitle();},
    onPauseWalk:index=>{
      if(token!==generation)return;
      state.walk=true;state.pending={...state.pending,walkIndex:index};save();cleanEncounter();render();
    },
    onVictoryWave:index=>{
      if(token!==generation)return;
      const receipt=e.key+':'+index;
      state.waveRewards??=[];
      if(!state.waveRewards.includes(receipt)){
        const kind=['power','ward','heal'][state.waveRewards.length%3];
        state.waveRewards.push(receipt);earn(kind);save();
      }
      return state.items;
    },
    onWin:(report)=>{
      if(token!==generation)return;
      state.draw+=report?.used??expected;
      if(e.key==='archive'){
        state.archiveMap=true;
        toast(tr('苍龙境边关通道图已放进行囊','Frontier passage map added to your pack'));
      }
      if(combat)state.encountered.push(e.key);
      cleanEncounter();
      if(e.key==='patrol'){state.walk=true;state.pending={walkIndex:3,patrolExit:true};save();render();}
      else next();
    }
  };
  const mount=e.kind==='ride'?mod.mountMinecart:e.key==='dragon'?mod.mountDragon:mod.mountTrial;
  disposeChallenge=mount(node,callbacks);
}
function transition(){
  clearTimeout(timer);
  const place=currentPlace(),reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
  music.scene('in'+state.chapter);
  if(!stage)stageAt(place);
  stage.setPaused(true);clearPanels();currentMode='curtain';
  const intro=ch().events.find(e=>e.section==='opening'&&e.kind==='line');
  const sentence=translated(intro).split(lang==='en'?/(?<=[.!?])\s+/:/(?<=[。！？])/u)[0];
  if(lang==='zh')curtain.replaceChildren(chapterSlate(state.chapter));
  else curtain.replaceChildren(el('small',chapterNo()),el('h2',chapterTitle()),el('p','('+sentence+')'));
  curtain.hidden=false;curtain.getAnimations().forEach(a=>{a.cancel();a.play();});
  // Change scenery at full black so the old chapter can actually fade out.
  const blackout=reduced?220:640,total=reduced?1320:3920;
  timer=setTimeout(()=>{
    stageAt(place);stage.setPaused(true);
    timer=setTimeout(()=>{curtain.hidden=true;render();},total-blackout);
  },blackout);
}
function render() {
  if(!active)return;
  clearPanels();hud.hidden=false;
  while(event()&&!eligible(event(),state.choices))state.at++;
  testimonyMemory(state.chapter,state.walk?null:event());
  if(!event()){
    if(state.chapter<chapters.length){state.chapter++;state.at=0;save();transition();return;}
    state.done=true;save();ending();return;
  }
  const e=event(), place=currentPlace();
  stageAt(place);
  music.scene(state.walk?'s'+place.line:storyCue(state.chapter,place,e));
  if(e.epilogue){state.done=true;save();ending();return;}
  $('scene-ui').querySelector('[data-act="notes"]').textContent=tr('知识手册','Notebook');
  $('scene-ui').querySelector('[data-act="menu"]').textContent=tr('行囊  E','Pack  E');
  if(e.kind==='scene'){
    // Once the duel ends these scenes unfold continuously inside the same palace.
    if(state.chapter===8&&ch().events.findIndex(v=>v.key==='dragon')<state.at){next();return;}
    walk();return;
  }
  if(state.walk){walk();return;}
  if(e.kind==='line'){speech(e);return;}
  if(e.kind==='choice'){
    if(e.key==='ending'&&state.choices.ending){next();return;}
    choose(e);return;
  }
  if(e.kind==='gift'){for(const key of Object.keys(itemNames))state.items[key]++;next();toast(Object.keys(itemNames).map(key=>inventoryIcon(key,1,lang)));return;}
  encounter(e).catch(error=>errorScreen(error,()=>start(false)));
}
function menu(){
  if(reader.open || !active || currentMode==='special')return;
  stage?.setPaused(true);reader.replaceChildren();
  const heading=el('div',null,'reader-head');
  heading.append(el('h2',tr('行囊','Pack')),button(tr('收起','Close'),()=>reader.close()));reader.append(heading);
  const stock=el('p',null,'pack-stock');stock.append(...Object.keys(itemNames).map(key=>inventoryIcon(key,state.items[key],lang)));reader.append(stock);
  const list=el('div',null,'menu-list');reader.append(list);
  if(state.archiveMap)list.append(button(tr('苍龙境边关通道图','Frontier passage map'),()=>{
    reader.close();
    setTimeout(()=>{
      stage?.setPaused(true);openArchiveMap(reader,lang);
      reader.addEventListener('close',()=>stage?.setPaused(currentMode!=='walk'),{once:true});
    },0);
  }));
  list.append(button(tr('知识手册','Notebook'),()=>{reader.close();setTimeout(()=>book(),0);}),
    button(tr('答题记录','Practice record'),()=>{reader.close();setTimeout(reviewAnswers,0);}),
    button(tr('配乐署名','Music credits'),()=>{reader.close();setTimeout(credits,0);}),
    button(sound?tr('关闭音乐','Mute music'):tr('开启音乐','Play music'),()=>{sound=!sound;localStorage.setItem('edugame.lantern.chronicle.music',JSON.stringify(sound));music.setEnabled(sound);reader.close();}),
    button(tr('全屏','Fullscreen'),()=>{if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen?.().catch(()=>{});}),
    button(tr('存档并回到标题','Save and return to title'),()=>{reader.close();toTitle();}));
  reader.addEventListener('close',()=>stage?.setPaused(currentMode!=='walk'),{once:true});
  reader.showModal();
}
function ending(){
  cleanEncounter();clearPanels();currentMode='ending';stage?.setPaused(true);hud.hidden=true;
  const node=$('special'),branch=state.choices.ending==='stay'?'stay':'home';
  const pages=ch().events.filter(e=>e.epilogue&&e.branch===branch);
  const savedFolio=state.folio?.branch===branch?state.folio:null;
  const offset=pages.findIndex(e=>e.line===event()?.line);
  node.hidden=false;
  music.scene('s'+ch().events.find(e=>e.kind==='scene'&&e.branch===branch).line);
  disposeChallenge=openHistoryBook(node,{
    branch,lang,lines:pages.map(translated),progress:savedFolio??{page:Math.max(0,offset)},
    remember:(page,closed)=>{state.folio={branch,page,closed};save();},
    restart:confirmRestart,
    alternate:()=>{
      cleanEncounter();state.folio=null;state.done=false;state.choices.ending=branch==='home'?'stay':'home';
      state.at=ch().events.findIndex(e=>e.kind==='scene'&&e.branch===state.choices.ending);state.pending=null;state.walk=false;
      save();render();
    },
    summary:async()=>{
      const {openStudySummary}=await import('./study-summary.js');
      if(currentMode==='ending'&&!reader.open)openStudySummary(reader,{course,state,lang,save});
    },
  });
}
function toTitle() {
  testimonyMemory();
  active=false;generation++;clearTimeout(timer);curtain.hidden=true;cleanEncounter();stage?.destroy();stage=null;
  sceneKey='';lastCue='';currentMode='title';hud.hidden=true;cover.hidden=false;title();
}
async function credits(){
  reader.replaceChildren();
  const head=el('div',null,'reader-head');head.append(el('h2',tr('配乐署名','Music credits')),button(tr('收起','Close'),()=>reader.close()));reader.append(head);
  const label=el('p',tr('录音与作曲：Kevin MacLeod。游戏对原曲作了节选、响度调整和循环剪辑。','Music and recordings by Kevin MacLeod. Excerpted, level-matched and edited to loop.'));
  const license=el('a','Creative Commons Attribution 4.0');license.href='https://creativecommons.org/licenses/by/4.0/';license.target='_blank';license.rel='noopener';
  reader.append(label,license);reader.showModal();
  try{
    const data=await fetch(new URL('./music/tracks.json',import.meta.url)).then(r=>r.json());
    const list=el('ul');for(const t of Object.values(data)){
      const li=el('li'),a=el('a',t.title);a.href='https://incompetech.com/music/royalty-free/index.html?isrc='+encodeURIComponent(t.isrc);
      a.target='_blank';a.rel='noopener';li.append(a);list.append(li);
    }
    if(reader.contains(head))reader.append(list);
  }catch{const a=el('a',tr('作曲家曲库','Composer’s catalog'));a.href='https://incompetech.com/music/royalty-free/music.html';if(reader.contains(head))reader.append(a);}
}
const desk=createCourseDesk({session,locale:()=>lang,externalUpload:'/EduGame-Agent/course/?game=chronicle'});
let enteredName='';
function nameField(value){
  const wrapper=el('label',null,'hero-registration'),input=document.createElement('input');
  input.value=value||'';input.id='general-name';input.maxLength=40;input.autocomplete='off';
  input.placeholder=tr('可留空','Optional');input.addEventListener('input',()=>{enteredName=cleanName(input.value);});
  wrapper.append(el('span',tr('将军姓名','General’s name')),input);return wrapper;
}
function title(){
  music.scene('title');music.setEnabled(sound);document.documentElement.lang=lang==='en'?'en':'zh-CN';
  cover.querySelector('h1').textContent=tr('灯路远征','The Lantern Road');
  const buttons=$('cover-actions');buttons.replaceChildren();
  const s=saved();
  cover.querySelector('.hero-registration')?.remove();
  if(!s)buttons.before(nameField(enteredName));
  buttons.append(button(s?tr('继续旅程','Continue journey'):tr('启程','Begin journey'),()=>start(false),'primary'));
  if(s)buttons.append(button(tr('重新启程','New journey'),confirmRestart));
  const uploadButton=button(tr('用自己的课件','Use my course'),()=>desk.open(true));
  uploadButton.id='chronicle-upload';buttons.append(uploadButton);desk.localize();
  const meta=el('div',null,'title-meta');
  cover.querySelector('.title-meta')?.remove();cover.querySelector('.cover-copy').append(meta);
  meta.append(button(lang==='zh'?'English':'中文',()=>{lang=lang==='zh'?'en':'zh';setLocale(lang);const url=new URL(location.href);url.searchParams.set('lang',lang);history.replaceState(null,'',url);title();},'cover-secondary'));
  
  meta.firstElementChild.id='chronicle-language';
  meta.append(button(tr('返回首页','Home'),()=>location.assign('/EduGame-Agent/'),'cover-secondary'));
  meta.append(button(tr('配乐署名','Music credits'),credits,'cover-secondary'));
  if(s){const text=el('span',tr('第'+numerals[s.chapter-1]+'章','Chapter '+s.chapter),'cover-secondary');meta.append(text);}
}
function confirmRestart(){
  reader.replaceChildren(el('h2',tr('从第一章重新开始？','Begin again from chapter one?')),
    el('p',tr('这会替换这份课件的故事进度。','This will replace the story progress for this course.')),
    nameField(enteredName=saved()?.heroName||''),
    button(tr('保留进度','Keep progress'),()=>reader.close()),
    button(tr('重新启程','Begin again'),()=>{reader.close();cleanEncounter();sceneKey='';start(true,true);},'primary'));
  reader.showModal();
}
function jumpForReview(){
  if(rehearsal==='book'||rehearsal==='book-stay'){
    state.chapter=8;state.choices.ending=rehearsal==='book'?'home':'stay';
    state.at=ch().events.findIndex(e=>e.epilogue&&e.branch===state.choices.ending);return;
  }
  const targets={mine:[3,e=>e.kind==='ride'],dragon:[8,e=>e.key==='dragon'],sword:[1,e=>e.key==='sword'],
    'after-dragon':[8,(_event,index,events)=>events[index-1]?.key==='dragon'],
    healers:[8,e=>e.kind==='scene'&&e.title==='救治'],
    wings:[8,e=>e.kind==='scene'&&e.title==='墨麟'],ending:[8,e=>e.kind==='scene'&&e.title==='双结局分支'],
    battle:[2,e=>e.key==='reef'],festival:[7,e=>e.kind==='scene'&&e.title==='灯城街道'],
    patrol:[8,e=>e.kind==='scene'&&e.title.startsWith('宫道')],
    'palace-gate':[8,e=>e.speaker==='墨麟'&&e.text.startsWith('你进去跟龙王说清楚')]};
  const target=targets[rehearsal];if(!target)return;
  state.chapter=target[0];state.at=ch().events.findIndex(target[1]);state.items={power:3,ward:3,heal:4};
  if(rehearsal==='battle')state.choices.route='sea';
}
async function start(reset,fromChapterOne=false) {
  if(busy)return;busy=true;currentMode='loading';
  const buttons=$('cover-actions');buttons.replaceChildren(el('p',tr('正在打开行囊…','Opening your pack…')));
  const old=reset?null:saved();
  try {
    const rawCourse=await courseFor(session,lang);
    if(lang==='en') {
      const packs=await Promise.all(chapters.map(c=>fetch(new URL('./en-'+c.number+'.json',import.meta.url)).then(r=>{if(!r.ok)throw Error('English text '+c.number);return r.json();})));
      translations=Object.assign({},...packs);
    }
    state=old||fresh();if(!old)state.heroName=cleanName(enteredName);course=rawCourse;deck=shuffleBank(course.questions,state.seed);
    if(!old&&rehearsal&&!fromChapterOne)jumpForReview();
    if(!state.archiveMap && (state.chapter>5 || state.chapter===5 && state.at>chapters[4].events.findIndex(e=>e.key==='archive')))state.archiveMap=true;
    if(!state.seenNotes.length)rememberNotes(deckFromHere().slice(0,1));
    active=true;cover.hidden=true;hud.hidden=false;music.setEnabled(sound);save();
    if(state.done){stageAt(currentPlace());ending();}else if(state.at===0)transition();else render();
  } catch(error) {errorScreen(error,()=>start(reset));}
  finally{busy=false;}
}
function errorScreen(error,retry){
  testimonyMemory();
  console.error('Lantern Road',error);active=false;cleanEncounter();stage?.destroy();stage=null;sceneKey='';
  cover.hidden=false;hud.hidden=true;
  $('cover-actions').replaceChildren(el('p',tr('读取故事或课件失败。请重试，或重新选择课件。','The story or course could not be loaded. Retry or choose your course again.'),'toast-error'),
    button(tr('重试','Retry'),retry),button(tr('选择课件','Choose course'),()=>desk.open(true)));
}
hud.querySelector('[data-act="notes"]').onclick=()=>book();
hud.querySelector('[data-act="menu"]').onclick=menu;
window.addEventListener('keydown',e=>{
  if(!active||reader.open||e.repeat||['special','ending','curtain'].includes(currentMode))return;
  if(e.key.toLowerCase()==='e'||e.key==='Escape'){e.preventDefault();menu();return;}
  if(currentMode==='speech' && [' ','Enter','f','F'].includes(e.key) && (e.key!=='Enter'||document.activeElement?.tagName!=='BUTTON')){e.preventDefault();advanceSpeech();}
});
window.addEventListener('storage', e=>{if(active && e.key===saveKey && e.newValue){if(reader.open)reader.close();toTitle();}});
async function init(){
  try{
    const data=await fetch(new URL('./script.zh.md',import.meta.url));if(!data.ok)throw Error('Manuscript');
    chapters=parseStory(await data.text());title();
    if(params.get('prepare')==='1')desk.open(true);
    else if(rehearsal || (session&&saved()&&params.get('menu')!=='1'))await start(Boolean(preview));
  }catch(error){errorScreen(error,init);}
}
init();
