import {trials} from './direction.js';
import {button, el, rich} from './library.js';
import {isSkirmish,mountSkirmish} from './skirmish.js';

// The order of questions belongs to the course. The action and feedback belong to the scene.
const scenes = {
  sword: {
    actor:'sword', unit:['第 {n} 问','Question {n}'],
    hit:['剑刃又出鞘一截。','The blade slides another inch out of the scabbard.'],
    miss:['剑灵把剑扣了回去。再答一次。','The spirit catches the blade. It wants another answer.'],
    finish:['拔出宝剑','Draw the sword'], effect:'gleam',
  },
  bracelet: {
    actor:'farmer', unit:['阿帆','Afan'],
    hit:['阿帆松开布包，把那只系着红绳的护腕递给你。','Afan unwraps the bracer and hands it to you, red cord and all.'],
    miss:['阿帆还攥着布包，等你说仔细些。','Afan holds on to the bundle, waiting for you to explain.'],
    finish:['接过护腕','Take the bracer'], effect:'token',
  },
  archive: {
    actor:'archivist', unit:['戊字架','Shelf E'],
    hit:['铜锁咔哒一声开了。旧地图底下还压着几封折子。','The brass lock clicks open. A bundle of petitions lies under the map.'],
    miss:['锁舌还卡着。','The latch is still caught.'],
    finish:['取出旧图','Take the map'], effect:'unlock',
  },
  riddle: {
    actor:'fair-riddle', unit:['苍龙灯会','Dragon Lantern Fair'],
    hit:['小龙从灯下摘了个红包裹，两手递给你。','The little dragon takes a red parcel from under the lantern and holds it out.'],
    miss:['小龙把灯谜纸条翻过来，拉着你再猜一次。','The little dragon straightens the slip for you to try again.'],
    finish:['领取节礼','Collect the festival gift'], effect:'lantern',
  },
};

function loadStyle() {
  if (document.querySelector('link[data-chronicle-trials]')) return;
  const link = el('link');
  link.rel = 'stylesheet';
  link.href = new URL('./trials.css', import.meta.url).href;
  link.dataset.chronicleTrials = '';
  document.head.append(link);
}

export function mountTrial(host, options={}) {
  const {key, count, progress, questions, lang='zh', grade, notes=[],onNotes, onSave, onWin, onCue}=options;
  loadStyle();
  if(isSkirmish(key)&&questions?.length)return mountSkirmish(host,options);
  const scene = scenes[key], definition = trials[key];
  const english = String(lang).toLowerCase().startsWith('en');
  const tr = (zh, en) => english ? en : zh;
  const pick = pair => pair[english ? 1 : 0];
  const root = el('section', null, 'chron-trial');
  host.replaceChildren(root);
  let live = true;
  const dispose = () => { live = false; root.remove(); };
  const deck = (questions || []).filter(q => q && typeof q.prompt === 'string' && q.prompt.trim() &&
    Array.isArray(q.options) && q.options.length > 1 && q.options.every(o=>typeof o === 'string' && o.trim()));
  if (!scene || !deck.length || !Number.isInteger(count) || count < 1) {
    root.append(el('p', tr('这场挑战缺少题目，请重新打开课程。','This challenge needs questions. Please reopen the course.')));
    return dispose;
  }
  root.dataset.effect = scene.effect;
  const saved = progress?.key === key ? progress : {};
  let index = Number.isInteger(saved.index) && saved.index >= 0 && saved.index < count ? saved.index : 0;
  const question = () => deck[index % deck.length];
  const questionId = () => question().id ?? question().prompt;
  const matchesSave = saved.questionId === questionId();
  let choice = matchesSave && Number.isInteger(saved.choice) && saved.choice >= 0 && saved.choice < question().options.length ? saved.choice : null;
  let phase = choice !== null && saved.phase === 'feedback' && typeof saved.correct === 'boolean' ? 'feedback' :
    choice !== null && ['network','grading'].includes(saved.phase) ? 'network' : 'question';
  let correct = phase === 'feedback' ? saved.correct : null;
  let explanation = phase === 'feedback' ? String(saved.explanation || '') : '';
  if (phase === 'question') choice = null;

  const persist = () => onSave?.({key, index, questionId:questionId(), phase, choice, correct, explanation});
  const focus = node => { if (live && node?.isConnected) node.focus({preventScroll:true}); };
  function draw(actionFocus = '') {
    const q = question(), answered = phase === 'feedback';
    const header = el('header', null, 'trial-heading');
    const emblem = el('div', null, 'emblem');
    const art = new URL('./stage-art/actor-' + scene.actor + '.webp', import.meta.url).href;
    const tile = definition[2];
    if (key==='riddle' || tile < 0) {
      emblem.style.backgroundImage = 'url("' + art + '")';
      emblem.style.backgroundSize = 'contain';
      emblem.style.backgroundPosition = 'center';
    } else {
      // The actor remains visible while the illustrated tile sheet loads.
      emblem.style.backgroundImage = 'url("' + new URL('./encounters.webp',import.meta.url).href + '"),url("' + art + '")';
      emblem.style.backgroundPosition = ((tile%3)*50)+'% '+(Math.floor(tile/3)*50)+'%,center';
      emblem.style.backgroundSize = '300% 300%,contain';
    }
    emblem.setAttribute('aria-hidden','true');
    const titles = el('div',null,'trial-titles');
    const unit = pick(scene.unit).replace('{n}',String(index+1));
    titles.append(el('small', count > 1 ? unit + ' / ' + count : unit), el('h2',definition[english ? 1 : 0]));
    header.append(emblem,titles);
    const prompt = rich('div',q.prompt,'question');
    prompt.tabIndex = -1;
    const options = el('div',null,'choices');
    if (!answered) q.options.forEach((value,i) => {
      const item = button('',()=>submit(i),'trial-option');
      item.append(el('b',String.fromCharCode(65+i)),rich('span',value));
      item.disabled = phase !== 'question';
      if (i === choice) item.dataset.picked='true';
      options.append(item);
    });
    const foot = el('div',null,'trial-tools');
    let primary = null, feedback = null;
    if (answered) {
      feedback = el('div',null,'trial-result');
      feedback.dataset.outcome = correct ? 'correct' : 'wrong';
      const caption = pick(correct ? scene.hit : scene.miss);
      feedback.append(el('strong',(correct ? tr('答对了','Correct') : tr('答错了','Incorrect')) + '　' + caption));
      const chosen = rich('div',q.options[choice],'trial-selected');
      chosen.prepend(el('span',tr('你的选择　','Your answer　')));
      feedback.append(chosen);
      if (explanation) feedback.append(rich('div',explanation,'trial-explanation'));
      let label = correct ? tr('下一题','Next question') : tr('重答这题','Retry question');
      if (correct && index === count-1) label = pick(scene.finish);
      primary = button(label,advance,'primary');
    } else if (phase === 'network') {
      feedback = el('p',tr('判题连接中断，你的选择已保留。','The answer check was interrupted. Your choice is saved.'),'trial-notice');
      primary = button(tr('重试判题','Retry answer check'),()=>submit(choice),'primary');
    } else if (phase === 'grading') {
      feedback = el('p',tr('正在判题…','Checking your answer…'),'trial-notice');
    }
    if (feedback) { feedback.setAttribute('role','status'); }
    if (primary) foot.append(primary);
    if (typeof onNotes === 'function' && notes.length) {
      foot.append(button(tr('翻开知识手册','Open notebook'),()=>onNotes(q.note),'trial-notes'));
    }
    root.classList.toggle('trial-graded',answered && correct);
    root.replaceChildren(header,prompt);
    if (options.childElementCount) root.append(options);
    if (feedback) root.append(feedback);
    if (foot.childElementCount) root.append(foot);
    if (actionFocus) focus(actionFocus === 'action' && primary ? primary : prompt);
  }
  async function submit(i) {
    if (!live || !['question','network'].includes(phase) || !Number.isInteger(i)) return;
    const q = question();
    choice = i; phase = 'grading'; persist(); draw('prompt');
    let result;
    try {
      result = grade ? await grade(q,i) : Number.isInteger(q.answer) ? {correct:i===q.answer, explanation:q.explanation} : null;
      if (typeof result?.correct !== 'boolean') throw Error('Incomplete grade');
    } catch {
      if (live) { phase = 'network'; persist(); draw('action'); }
      return;
    }
    if (!live) return;
    correct = result.correct; explanation = String(result.explanation || q.explanation || '');
    phase = 'feedback'; persist(); draw('action');
    onCue?.(correct ? scene.effect : 'miss');
  }
  function advance() {
    if (!live || phase !== 'feedback') return;
    const cleared = correct;
    if (cleared && index === count - 1) {
      live = false; onWin?.(); return;
    }
    if (cleared) index++;
    correct = null; choice = null; explanation = ''; phase = 'question';
    persist();
    draw('prompt');
  }
  root.addEventListener('keydown',event=>{
    if (!live || event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;
    if (/^[1-9]$/.test(event.key) && phase === 'question' && +event.key <= question().options.length) {
      event.preventDefault(); event.stopPropagation();
      if (!event.repeat) submit(Number(event.key)-1);
    }
    // The reader and story have their own keyboard commands underneath this panel.
    if (['Enter',' ','f','F'].includes(event.key)) event.stopPropagation();
    if (event.repeat && ['Enter',' '].includes(event.key)) event.preventDefault();
  });
  persist(); draw('prompt');
  return dispose;
}
