import {generate, glossary, localPost, paragraphs, practice, samples, selectExcerpts} from '../runtime/course-import.js';

const byId = id => document.getElementById(id);
const form = byId('editor');
const notes = byId('notes');
const fileInput = byId('file');
const localeKey = 'learning2game.locale';
const game = () => form.elements.game.value;
const local = () => form.elements.mode.value === 'local';
const getLang = () => { try { return localStorage.getItem(localeKey); } catch { return null; } };
let language = getLang() === 'en' ? 'en' : 'zh';
const tr = (zh, en) => language === 'en' ? en : zh;
function saveLang(value) {
  try { localStorage.setItem(localeKey, value); } catch { /* The game can still read the language query. */ }
}
let sources = [], loading = false, submitting = false, cancelRequest;
const requested = new URL(location.href).searchParams.get('game');
if (['court', 'lantern', 'chronicle', 'noesis'].includes(requested)) form.elements.game.value = requested;
const defaults = {
  openai: ['https://api.deepseek.com', 'deepseek-flash'],
  gemini: ['https://generativelanguage.googleapis.com/v1beta', ''],
  anthropic: ['https://api.anthropic.com/v1', ''],
};
function status(message = '', failed = false) {
  const box = byId('status');
  box.hidden = !message;
  box.classList.toggle('error', failed);
  box.textContent = message;
}
function documentRows() {
  const rows = sources.flatMap(file => file.sections.flatMap(section =>
    section.text.split(/\r?\n/).filter(line => line.trim()).map(text => ({text, ref: section.ref}))));
  return rows.concat(paragraphs(notes.value, language));
}
function refresh() {
  const rows = documentRows();
  const items = local() ? glossary(rows) : selectExcerpts(rows);
  const cap = game() === 'court' ? 12 : 48;
  const count = Math.min(items.length, local() ? cap : 36);
  byId('files').hidden = !sources.length;
  byId('filenames').textContent = sources.map(f => f.name).join(' / ');
  byId('faction-row').hidden = game() !== 'noesis';
  byId('local-info').hidden = !local();
  byId('limit').textContent = tr('本次最多使用前 ' + cap + ' 组术语。', 'Uses up to the first ' + cap + ' pairs.');
  byId('provider').disabled = byId('provider').hidden = local();
  if (local()) byId('key').value = '';
  byId('help').textContent = (local()
    ? tr('每行一组“术语：释义”，至少四组。普通讲义可切换到自选模型出题。', 'Use at least four lines of “term: definition”. For prose, choose your own AI model.')
    : tr('将从资料中选取最多 36 段正文。展开下方预览可核对发送内容。', 'Up to 36 excerpts will be sent. Review them below before generating.'))
    + (sources.some(f => f.sampled_pages) ? tr(' 长文档已抽样读取。', ' Long files were sampled.') : '');
  byId('count').textContent = !rows.length ? '' : local()
    ? tr('识别出 ' + items.length + ' 组', items.length + ' pairs found') : tr(count + ' 段摘录', count + ' excerpts');
  byId('preview').hidden = !count;
  byId('preview').querySelector('summary').textContent = local()
    ? tr('预览练习范围', 'Preview the selected terms') : tr('核对发送内容', 'Review outgoing text');
  const list = byId('preview').querySelector('ol');
  list.replaceChildren(...items.slice(0, count).map(item => {
    const li = document.createElement('li');
    li.textContent = local() ? item.quote : item.text;
    return li;
  }));
  byId('start').disabled = loading || submitting;
  byId('start').textContent = local() ? tr('生成并进入游戏', 'Create and play') : tr('发送给模型并生成', 'Send to model and play');
  byId('file').disabled = byId('sample').disabled = loading || submitting;
  const url = new URL(location.href);
  url.searchParams.set('game', game());
  history.replaceState(null, '', url);
}
function translate() {
  const en = language === 'en';
  document.documentElement.lang = en ? 'en' : 'zh-CN';
  document.title = tr('导入课程', 'Import a course') + ' - EduGame Agent';
  for (const el of document.querySelectorAll('[data-en]')) {
    el.dataset.zh ??= el.textContent;
    el.textContent = en ? el.dataset.en : el.dataset.zh;
  }
  byId('language').textContent = tr('English', '中文');
  fileInput.setAttribute('aria-label', tr('选择课程文件', fileInput.dataset.label));
  notes.setAttribute('placeholder', samples[language].split('\n').slice(0, 2).join('\n'));
  if (notes.value === samples.en || notes.value === samples.zh) notes.value = samples[language];
  byId('output').value = language;
  refresh();
}
byId('language').onclick = () => {
  language = tr('en', 'zh');
  saveLang(language);
  status();
  translate();
};
function clearFiles() {
  sources = [];
  fileInput.value = '';
}
byId('sample').onclick = () => {
  if ((sources.length || (notes.value.trim() && !Object.values(samples).includes(notes.value)))
      && !confirm(tr('用示例替换当前资料？', 'Replace your current material with the sample?'))) return;
  notes.value = samples[language];
  clearFiles();
  status();
  refresh();
};
byId('remove').onclick = () => { clearFiles(); status(); refresh(); };
byId('protocol').onchange = () => {
  [byId('base').value, byId('model').value] = defaults[byId('protocol').value];
  byId('key').value = '';
};
byId('base').oninput = () => { byId('key').value = ''; };
window.addEventListener('pagehide', () => { byId('key').value = ''; cancelRequest?.abort(); });
for (const radio of form.querySelectorAll('input[type="radio"]')) {
  radio.onchange = () => { status(); refresh(); };
}
notes.oninput = () => { status(); refresh(); };

async function read(files) {
  if (!files.length || submitting || loading) return;
  if (files.length > 4 || files.some(f => !f.size || f.size > 24 * 1024 ** 2)) {
    status(tr('一次可选 1 至 4 个文件，每份最大 24 MiB，请移除空文件。', 'Choose 1–4 nonempty files of up to 24 MiB each.'), true);
    fileInput.value = '';
    return;
  }
  loading = true;
  byId('sample').disabled = byId('remove').disabled = true;
  refresh();
  try {
    const next = [];
    for (const file of files) {
      status(tr('正在本地读取 ', 'Reading locally: ') + file.name);
      const data = new FormData();
      data.set('file', file);
      next.push(await localPost('read', data, language));
    }
    sources = next;
    status();
  } catch (error) { status(error.message, true); }
  finally {
    loading = false;
    fileInput.value = '';
    byId('sample').disabled = byId('remove').disabled = false;
    refresh();
  }
}
fileInput.onchange = () => read(Array.from(fileInput.files));
const drop = byId('drop');
drop.ondragover = e => { e.preventDefault(); drop.classList.add('drag'); };
drop.ondragleave = () => drop.classList.remove('drag');
drop.ondrop = e => {
  e.preventDefault();
  drop.classList.remove('drag');
  read(Array.from(e.dataTransfer.files));
};
byId('cancel').onclick = () => cancelRequest?.abort();

function destination(saved, lang) {
  const id = encodeURIComponent(saved.session_id);
  const query = '?session=' + id + '&lang=' + lang;
  switch (game()) {
    case 'court': return '../studio/?court=' + encodeURIComponent(saved.game_id) + '#play';
    case 'noesis': return '../rpg/noesis/?campaign=' + encodeURIComponent(saved.campaign_id) + '&lang=' + lang;
    case 'chronicle': return '../rpg/chronicle.html' + query;
    case 'lantern': return '../rpg/' + query;
  }
}

form.onsubmit = async event => {
  event.preventDefault();
  if (submitting || loading) return;
  const rows = documentRows();
  const viaModel = !local();
  const settings = Object.fromEntries(['protocol', 'model', 'base', 'key'].map(id => [id, byId(id).value.trim()]));
  const entries = glossary(rows);
  if (!viaModel && entries.length < 4) {
    status(tr('请填入四组“术语：释义”，或点击“填入示例”。', 'Enter at least four term-definition pairs or try the sample.'), true);
    notes.focus({preventScroll: true});
    byId('status').scrollIntoView({block: 'nearest'});
    return;
  }
  const excerpts = selectExcerpts(rows);
  if (!excerpts.length) {
    status(tr('请上传文件或粘贴课程正文。', 'Choose a course file or paste the text first.'), true);
    return;
  }
  const lang = viaModel ? byId('output').value :
    (entries.some(row => /[\u3400-\u9fff]/u.test(row.definition)) ? 'zh' : 'en');
  const title = Object.values(samples).includes(notes.value) && !sources.length
    ? tr('数据结构', 'Data structures')
    : (sources[0]?.name.replace(/\.[^.]+$/, '').slice(0, 85) || tr('我的练习', 'My practice'));
  submitting = true;
  const controls = [...form.elements, byId('language')].filter(control => control !== byId('cancel'));
  controls.forEach(el => { el.disabled = true; });
  byId('key').value = '';
  try {
    let lessons;
    if (viaModel) {
      status(tr('正在向所选平台请求题目…', 'Requesting questions from your provider…'));
      cancelRequest = new AbortController();
      byId('cancel').hidden = false;
      lessons = await generate(excerpts, settings, lang, cancelRequest.signal);
    } else {
      lessons = practice(entries, lang, game());
    }
    byId('cancel').hidden = true;
    status(tr('正在本地校验题目并创建游戏…', 'Checking questions and preparing the game locally…'));
    const saved = await localPost('lessons', {title, game: game(), lessons, language: lang, faction_id: byId('faction').value}, language);
    saveLang(lang);
    location.assign(destination(saved, lang));
  } catch (error) {
    status(error.message || tr('请检查课程内容后重试。', 'Check the course text and try again.'), true);
  } finally {
    settings.key = '';
    byId('cancel').hidden = true;
    cancelRequest = null;
    submitting = false;
    controls.forEach(el => { el.disabled = false; });
    refresh();
  }
};
translate();
