import {studyMarkup} from '../../js/study.js';

export function el(tag, text, className) {
  const node = document.createElement(tag);
  if (text != null) node.textContent = text;
  if (className) node.className = className;
  return node;
}
export function button(label, action, cls) {
  const b = el('button', label, cls);
  b.type = 'button'; b.addEventListener('click', action);
  return b;
}
export function rich(tag, value, cls) {
  const node = el(tag, null, cls);
  node.innerHTML = studyMarkup(String(value || ''));
  return node;
}
export async function request(url, options) {
  const response = await fetch(url, options);
  if (!response.ok) throw Error('HTTP ' + response.status);
  return response.json();
}
export async function courseFor(session, lang) {
  const base = '/EduGame-Agent/rpg/expeditions/' + encodeURIComponent(session || '');
  const data = await request(session ? base + '/story-course' : new URL('./history.' + lang + '.json', import.meta.url));
  if (!data.questions?.length || !data.notes?.length) throw Error('Empty course');
  return {...data, grade: async (q,choice) => session ?
    request(base + '/story-answer',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({question_id:q.id,choice})}) :
    {correct:q.answer===choice, explanation:q.explanation}};
}

// A stable shuffled question deck, shared by every chapter and any saved encounter.
export function shuffleBank(questions, seed) {
  const deck = questions.slice(); let word = seed >>> 0;
  for (let i=deck.length-1;i>0;i--) {
    word = (Math.imul(1664525, word) + 1013904223) >>> 0;
    const j = Math.floor(word / 4294967296 * (i+1));
    [deck[i],deck[j]]=[deck[j],deck[i]];
  }
  return deck;
}

export function openBook(dialog, notes, focusId, en, afterClose) {
  const titles = en ? ['Course notebook','Close','Example','Source','Source excerpt'] : ['知识手册','合上手册','例子','出处','原文'];
  dialog.replaceChildren();
  const header=el('div',null,'reader-head');
  header.append(el('h2',titles[0]),button(titles[1],()=>dialog.close()));
  dialog.append(header);
  const ordered=notes.slice().sort((a,b)=>Number(b.id===focusId)-Number(a.id===focusId));
  ordered.forEach((n,i)=>{
    const item=el('details');
    item.open=i===0;
    item.append(el('summary',n.title),rich('p',n.body));
    if(n.example && n.example!==n.body && !n.body.includes(n.example)) item.append(rich('p',n.example));
    if(n.quote && !n.body.includes(n.quote)) item.append(rich('blockquote',n.quote));
    item.append(el('cite',titles[3]+'　'+n.source));
    dialog.append(item);
  });
  dialog.addEventListener('close',afterClose,{once:true});dialog.showModal();
}
