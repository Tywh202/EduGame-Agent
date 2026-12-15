import {el, rich, button} from './library.js';

const pending = new WeakMap();

export function reviewPayload(course, state, lang, session) {
  const answers = [];
  for (const q of course.questions) {
    const r = state.answers?.[q.id];
    if (!r || !Number.isInteger(r.choice) || !q.options[r.choice]) continue;
    answers.push({question:q.id, choice:r.choice, affirmed:r.affirmed ?? null,
      ever_correct:Boolean(r.correct), ever_missed:Boolean(r.missed)});
  }
  return {language:lang, session_id:session, collected:state.seenNotes || [], answers};
}

function outcome(q, r, en) {
  if (!r) return en ? 'Unanswered' : '尚未作答';
  let latest = r.latestCorrect;
  if (latest === undefined && Number.isInteger(q.answer)) {
    const match = r.choice === q.answer;
    latest = typeof r.affirmed === 'boolean' ? r.affirmed === match : match;
  }
  if (latest === true) {
    if (r.missed) return en ? 'Correct after practice' : '练习后答对';
    return en ? 'Correct' : '答对';
  }
  if (latest === false) return en ? 'Review again' : '再练一次';
  if (r.correct && r.missed) return en ? 'Mixed results' : '答对过，也答错过';
  return r.correct ? (en ? 'Correct' : '答对') : (en ? 'Review again' : '再练一次');
}

async function adviceFor(state, payload, save) {
  const serialized = JSON.stringify(payload);
  const digest = globalThis.crypto?.subtle
    ? Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(serialized))),
      b => b.toString(16).padStart(2,'0')).join('') : serialized;
  const cached = state.studyReviews?.[payload.language];
  if (cached?.digest === digest && cached.result?.steps?.length) return cached.result;
  if (pending.get(state)?.digest === digest) return pending.get(state).promise;
  const promise = (async () => {
    const response = await fetch('/EduGame-Agent/rpg/chronicle/study-review', {
      method:'POST', headers:{'Content-Type':'application/json'}, body:serialized,
    });
    if (!response.ok) {
      const detail = await response.json().catch(() => ({}));
      throw Error(detail.error?.message || detail.detail || ('HTTP '+response.status));
    }
    const result = await response.json();
    if (!result.steps?.length || !result.model) throw Error('invalid_review');
    (state.studyReviews ??= {})[payload.language] = {digest, result};
    save();
    return result;
  })();
  pending.set(state, {digest, promise});
  try { return await promise; }
  finally { if (pending.get(state)?.promise === promise) pending.delete(state); }
}

export function openStudySummary(reader, {course, state, lang, save}) {
  if (reader.open) return;
  const en = lang === 'en', t = (zh, english) => en ? english : zh;
  const payload = reviewPayload(course, state, lang, new URL(location.href).searchParams.get('session'));
  const collected = new Set(payload.collected);
  const notes = new Map(course.notes.map(n => [n.id, n]));
  const attempted = payload.answers.length;
  const missed = payload.answers.filter(r => r.ever_missed).length;
  const entries = new Map();
  reader.replaceChildren();
  reader.classList.add('study-summary');
  reader.setAttribute('aria-labelledby','study-summary-title');
  reader.addEventListener('close', () => {
    reader.classList.remove('study-summary');
    reader.removeAttribute('aria-labelledby');
  }, {once:true});
  const title = el('h2', t('知识小结', 'Study summary'));
  title.id = 'study-summary-title';
  const head = el('header', null, 'reader-head');
  head.append(title, button(t('合上', 'Close'), () => reader.close()));
  const metrics = el('dl', null, 'study-totals');
  for (const [label, value] of [[t('已收录手记','Collected notes'),collected.size],
    [t('已作答题目','Questions attempted'),attempted],[t('曾答错的题','Questions missed at least once'),missed]]) {
    const tile = el('div');
    tile.append(el('dt', label), el('dd', String(value))); metrics.append(tile);
  }
  const navigation = el('nav', null, 'study-contents');
  navigation.setAttribute('aria-label', t('小结目录','Summary sections'));
  const content = el('section', null, 'study-content');
  const sections = [], navButtons = [];
  function show(index) {
    sections.forEach((panel,i) => {
      panel.hidden = i !== index;
      navButtons[i].setAttribute('aria-pressed', String(i === index));
    });
  }
  for (const text of [t('复习建议','Study plan'),t('知识手册','Notebook'),t('答题记录','Answers')]) {
    const index = sections.length, panel = el('section'), tab = button(text, () => show(index));
    panel.setAttribute('aria-label', text); sections.push(panel); navButtons.push(tab);
    navigation.append(tab); content.append(panel);
  }
  const [advice, notebook, records] = sections;
  for (const n of course.notes) {
    const entry = el('details'), name = el('summary');
    name.append(rich('span', n.title));
    if (!collected.has(n.id)) name.append(el('small', t('尚未收录','Uncollected')));
    entry.append(name, rich('p', n.body));
    if (n.example && !(n.body || '').includes(n.example)) entry.append(rich('blockquote',n.example));
    if (n.quote && !(n.body || '').includes(n.quote)) entry.append(rich('blockquote',n.quote));
    if (n.source) entry.append(el('cite', n.source));
    entries.set(n.id,entry); notebook.append(entry);
  }
  function goToNote(id) {
    show(1);
    const entry = entries.get(id);
    if (entry) { entry.open = true; entry.querySelector('summary').focus(); }
  }
  const answered = course.questions.filter(q => state.answers?.[q.id]);
  answered.sort((a,b) => Number(state.answers[b.id].missed) - Number(state.answers[a.id].missed));
  if (!answered.length) records.append(el('p', t('本次旅程还没有作答记录。','No questions have been answered on this journey.')));
  for (const q of answered) {
    const r = state.answers[q.id], entry = el('details'), label = el('summary');
    label.append(rich('span', q.prompt),el('small',outcome(q,r,en)));
    const judgment = typeof r.affirmed === 'boolean';
    const choice = rich('p',q.options[r.choice]);
    choice.prepend(judgment ? t('题目给出的答案：','Proposed answer: ') : t('上次选择：','Last choice: '));
    entry.append(label,choice);
    if (judgment) entry.append(el('p', t('我的判断：','My judgment: ') + (r.affirmed ? t('正确','True') : t('错误','False'))));
    if (r.attemptsExact && r.attempts > 0) entry.append(el('p',t('作答次数：','Attempts: ')+r.attempts));
    if (r.explanation) entry.append(rich('p',r.explanation));
    if (notes.has(q.note)) entry.append(button(notes.get(q.note).title, () => goToNote(q.note),'study-note-link'));
    records.append(entry);
  }
  async function loadAdvice() {
    const busy = el('p',t('正在根据手记和答题记录生成复习建议…','Preparing a study plan from your notes and answers…'));
    busy.setAttribute('role','status'); advice.replaceChildren(busy);
    try {
      const result = await adviceFor(state,payload,save);
      if (!reader.open || !reader.contains(advice)) return;
      const list = el('ol',null,'study-plan');
      for (const step of result.steps) {
        const note = notes.get(step.note_id);
        if (!note) continue;
        const item = el('li'), check = rich('p',step.self_check);
        check.prepend(el('strong',t('自测　','Self-check: ')));
        item.append(button(note.title,()=>goToNote(note.id),'study-note-link'),rich('p',step.practice),check); list.append(item);
      }
      advice.replaceChildren(list,el('small',t('生成模型　','Model: ')+result.model,'study-model'));
    } catch (error) {
      if (!reader.open || !reader.contains(advice)) return;
      const offline = ['review_model_not_configured','live_mode_required','HTTP 404','HTTP 405'].includes(error.message);
      const detail = offline ? t('可在课程服务器配置模型并以 live 模式启动后生成建议。','Configure a model on the course server and start it in live mode to generate suggestions.') :
        t('模型暂时未返回建议，可以重试。','The model could not return a plan. Please try again.');
      advice.replaceChildren(el('p',detail),button(t('重新生成','Try again'),loadAdvice));
    }
  }
  reader.append(head,metrics,navigation,content); show(0); reader.showModal();
  if (attempted || collected.size) loadAdvice();
  else advice.append(el('p',t('收录第一条手记或回答一道题后就能生成建议。','Collect a note or answer a question to generate a study plan.')));
}
