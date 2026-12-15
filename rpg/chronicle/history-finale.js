import {el,button} from './library.js';

// All words come from the selected manuscript ending. Long paragraphs are
// divided at word boundaries according to the reader's actual available space.
function fitPassage(node, remaining, english) {
  node.textContent=remaining;
  if(node.scrollHeight<=node.clientHeight+1)return remaining;
  const words=english?(remaining.match(/\S+\s*/gu)||[]):Array.from(remaining);
  let lo=1,hi=words.length;
  while(lo<hi){
    const n=Math.ceil((lo+hi)/2);
    node.textContent=words.slice(0,n).join('');
    if(node.scrollHeight<=node.clientHeight+1)lo=n;else hi=n-1;
  }
  const part=words.slice(0,lo).join('');
  const ends=[...part.matchAll(/[。？！；，、]|[.!?;,](?=\s)/gu)];
  const last=ends.at(-1)?.index;
  return last>part.length*.58?part.slice(0,last+1):part;
}

export function openHistoryBook(host,{branch,lang,lines,progress,remember,restart,alternate,summary}){
  const en=lang==='en',t=(zh,english)=>en?english:zh;
  const chapter=branch==='stay'?t('赤翎留在苍龙境','An Open Border'):t('兄妹归乡','The Road Home');
  const root=el('section',null,'history-finale');
  root.setAttribute('aria-label',t('尾声','Epilogue'));
  const table=el('div',null,'hf-table'),camera=el('div',null,'hf-camera'),book=el('div',null,'hf-book');
  const page=el('article',null,'hf-paper hf-map-page');
  const top=el('header',null,'hf-running');top.append(el('span',t('列国舆图','Atlas of the Realms')),el('span',t('卷八','Book VIII')));
  const atlas=el('div',null,'hf-atlas');
  atlas.setAttribute('role','img');
  atlas.setAttribute('aria-label',t('九国疆域图。沧澜国东南，越过雪岭是一处小山谷。谷中几户人家围着一座木殿，这便是苍龙境。',
    'Atlas of nine realms. A pass southeast of Canglan opens into a tiny valley. The timber hall and handful of homes there make up the Dragon Realm.'));
  // Positions follow the ink boundaries on the map. The valley label sits off its eastern edge.
  const realms=[
    [21,13,'北庭','Northern Court'],[51,17,'赤垣','Chiyuan'],[82,17,'澄湖','Chenghu'],
    [23,43,'沧澜国','Canglan'],[79,45,'东衡','Dongheng'],[12,77,'西陵','Xiling'],
    [43,81,'南越','Southern Yue'],[80,83,'海陵','Hailing'],[60,58,'苍龙境','Dragon Realm','valley'],
  ];
  for(const [x,y,zh,english,kind] of realms){
    const mark=el('span',t(zh,english),kind==='valley'?'hf-realm hf-valley':'hf-realm');
    mark.style.left=x+'%';mark.style.top=y+'%';atlas.append(mark);
  }
  const panel=el('div',null,'hf-caption');
  const legend=el('div',null,'hf-legend'),counter=el('span',null,'hf-counter');
  legend.append(el('span',t('尾声','Epilogue')),el('i'),counter);
  const text=el('p',null,'hf-passage');text.setAttribute('aria-live','polite');
  panel.append(legend,text);page.append(top,atlas,panel);

  const leaf=el('div',null,'hf-leaf'),painting=el('div',null,'hf-paper hf-painting');
  const photo=new Image();photo.src=new URL(branch==='stay'?'./finale-art/letters.webp':'./finale-art/scales.webp',import.meta.url);
  photo.alt=t(branch==='stay'?'将军留在抽屉里的一摞信':'赤翎窗台上装龙鳞的小匣子',
    branch==='stay'?'Chiling’s letters in the general’s drawer':'The box of scales on Chiling’s windowsill');
  painting.append(photo,el('h2',chapter));
  const cover=el('div',null,'hf-cover');cover.setAttribute('role','img');cover.setAttribute('aria-label',t('小篆书名：灯路远征','The Lantern Road, in small seal script'));
  leaf.append(painting,cover);book.append(page,leaf);camera.append(book);table.append(camera);
  const controls=el('nav',null,'hf-controls');controls.setAttribute('aria-label',t('阅读尾声','Epilogue playback'));
  const hold=button(t('暂停旁白','Pause narration'),()=>togglePause());
  const forward=button(t('下一段','Next passage'),()=>advance());
  controls.append(hold,forward);
  const actions=el('nav',null,'hf-actions');actions.setAttribute('aria-label',t('故事结束','Journey complete'));actions.hidden=true;
  const summaryBtn=button(t('查看知识小结','View learning summary'),async()=>{
    if(summaryBtn.disabled)return;
    summaryBtn.disabled=true;
    try{await summary();}catch{notice.textContent=t('知识小结暂时未能打开，请重试。','Could not open the learning summary. Please try again.');}
    finally{summaryBtn.disabled=false;}
  });
  const notice=el('p',null,'hf-notice');notice.setAttribute('role','status');
  actions.append(button(t('重新开始故事','Restart the story'),restart),
    button(t('查看另一结局','See the other ending'),alternate),summaryBtn);
  root.append(table,controls,actions,notice);host.replaceChildren(root);
  const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
  let index=Math.min(Math.max(0,progress.page||0),Math.max(0,lines.length-1));
  let offset=0,shown='',timer,paused=false,finished=false,remainingMs=0,started=0;
  function phase(value){root.dataset.phase=value;}
  function later(fn,delay){clearTimeout(timer);timer=setTimeout(fn,delay);}
  function read(){
    if(!lines.length){rest();return;}
    phase('reading');controls.hidden=false;
    const value=lines[index].slice(offset);
    shown=fitPassage(text,value,en);
    text.textContent=shown.trim();counter.textContent=(index+1)+' / '+lines.length;
    if(!reduce)text.animate([{opacity:0,transform:'translateY(3px)'},{opacity:1,transform:'translateY(0)'}],{duration:1000,fill:'both'});
    // Allow for reading aloud at a comfortable pace, including on small screens.
    remainingMs=Math.max(3200,en?shown.trim().split(/\s+/u).length*310:shown.length*180)+800;
    started=performance.now();if(!paused)later(advance,remainingMs);
    forward.textContent=index===lines.length-1&&offset+shown.length>=lines[index].length?t('读完了','Finish reading'):t('下一段','Next passage');
    remember(index,false);
  }
  function advance(){
    if(root.dataset.phase!=='reading')return;
    clearTimeout(timer);offset+=shown.length;
    while(offset<lines[index].length&&/\s/u.test(lines[index][offset]))offset++;
    if(!lines[index].slice(offset).trim()){index++;offset=0;}
    if(index>=lines.length)rest();else read();
  }
  function togglePause(){
    if(root.dataset.phase!=='reading')return;
    if(!paused){remainingMs=Math.max(100,remainingMs-(performance.now()-started));clearTimeout(timer);}
    else{started=performance.now();later(advance,remainingMs);}
    paused=!paused;
    hold.textContent=paused?t('继续旁白','Resume narration'):t('暂停旁白','Pause narration');
    hold.setAttribute('aria-pressed',String(paused));
  }
  function rest(){
    phase('rest');controls.hidden=true;
    later(()=>{phase('closing');later(()=>{phase('cover');later(()=>{phase('black');later(end,1400);},2150);},reduce?280:2450);},5000);
  }
  function end(){
    finished=true;phase('actions');controls.hidden=true;actions.hidden=false;
    remember(Math.max(0,lines.length-1),true);
    actions.firstElementChild.focus({preventScroll:true});
  }
  controls.hidden=true;
  if(progress.closed)end();
  else{phase('arrival');later(read,reduce?400:3600);}
  function resize(){
    if(root.dataset.phase==='reading'&&!finished)read();
  }
  window.addEventListener('resize',resize);
  return ()=>{clearTimeout(timer);window.removeEventListener('resize',resize);root.remove();};
}
