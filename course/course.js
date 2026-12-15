import {developerLimit, generate, generateSponsored, glossary, localPost, paragraphs, practice, samples, selectExcerpts} from '../runtime/course-import.js?v=3';

const byId = id => document.getElementById(id);
const form = byId('editor');
const notes = byId('notes');
const fileInput = byId('file');
const developerToggle = byId('developer-toggle');
const developerDialog = byId('developer-dialog');
const extensions = new Set(['pdf', 'pptx', 'docx', 'txt', 'md', 'markdown']);
let developerConfirmed = false;
const localeKey = 'learning2game.locale';
const game = () => form.elements.game.value;
const local = () => form.elements.mode.value === 'local';
const sponsored = () => developerConfirmed && !local();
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
function status(message = '', failed = false, atFile = false) {
  const box = byId('status');
  byId(atFile ? 'files' : 'start').after(box);
  box.hidden = !message;
  box.classList.toggle('error', failed);
  box.textContent = message;
}
function documentRows() {
  const rows = sources.flatMap(file => file.sections.flatMap(section =>
    section.text.split(/\r?\n/).filter(line => line.trim()).map(text => ({text, ref: section.ref}))));
  return sponsored() ? rows : rows.concat(paragraphs(notes.value, language));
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
  const developer = sponsored();
  byId('provider').disabled = byId('provider').hidden = local();
  byId('personal').disabled = byId('personal').hidden = local() || developer;
  byId('developer-privacy').hidden = byId('developer-active').hidden = !developer;
  byId('developer-limit').hidden = byId('excerpt-label').hidden = !developer;
  byId('file-limit').hidden = byId('notes-label').hidden = byId('sample').hidden = developer;
  notes.disabled = notes.hidden = developer;
  fileInput.multiple = !developer;
  if (local() || developer) byId('key').value = '';
  byId('help').textContent = (local()
    ? tr('每行一组“术语：释义”，至少四组。普通讲义可切换到 AI 出题。', 'Use at least four lines of “term: definition”. For prose, choose AI questions.')
    : count ? tr('发送前请核对下方的正文摘录。', 'Review the excerpts below before sending.')
      : tr('在浏览器内提取最多 36 段正文，发送前可逐段核对。', 'Your browser selects up to 36 excerpts for your review.'))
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
  fileInput.disabled = developerToggle.disabled = byId('remove').disabled = loading || submitting;
  byId('sample').disabled = loading || submitting || developer;
  for (const mode of form.elements.mode) mode.disabled = loading || submitting;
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
  if (sponsored() || loading || submitting) return;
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
function resetDeveloper() {
  developerConfirmed = developerToggle.checked = false;
  byId('developer-options').open = false;
  if (developerDialog.open) developerDialog.close();
}
window.addEventListener('pagehide', () => {
  byId('key').value = '';
  cancelRequest?.abort();
  resetDeveloper();
});
window.addEventListener('pageshow', event => {
  // Browsers may restore checkbox state on back navigation, even without a saved setting.
  if (event.persisted || (developerToggle.checked && !developerConfirmed && !developerDialog.open)) {
    resetDeveloper();
    if (event.persisted) status();
    refresh();
  }
});
function sponsoredFile(files) {
  return files.length === 1 && files[0].size > 0 && files[0].size <= developerLimit
    && extensions.has(files[0].extension);
}
function rejectFiles(atFile = false) {
  clearFiles();
  status(sponsored()
    ? tr('请选 1 个非空文件，最大 10 MB（10,485,760 字节）。', 'Choose one nonempty file of up to 10 MB (10,485,760 bytes).')
    : tr('一次可选 1 至 4 个文件，每份最大 24 MiB，请移除空文件。', 'Choose 1–4 nonempty files of up to 24 MiB each.'), true, atFile);
  refresh();
}
developerToggle.onchange = () => {
  if (loading || submitting || local()) {
    developerToggle.checked = sponsored();
    return;
  }
  status();
  if (developerToggle.checked) {
    developerDialog.showModal();
  } else {
    developerConfirmed = false;
    refresh();
  }
};
function declineDeveloper() {
  developerConfirmed = developerToggle.checked = false;
  developerDialog.close();
  refresh();
}
byId('developer-cancel').onclick = declineDeveloper;
developerDialog.oncancel = event => { event.preventDefault(); declineDeveloper(); };
byId('developer-confirm').onclick = () => {
  if (!developerDialog.open || !developerToggle.checked || loading || submitting || local()) return;
  developerConfirmed = true;
  developerDialog.close();
  if (sources.length && !sponsoredFile(sources)) rejectFiles();
  else refresh();
};
for (const radio of form.querySelectorAll('input[type="radio"]')) {
  radio.onchange = () => {
    if (radio.name === 'mode') resetDeveloper();
    status();
    refresh();
  };
}
notes.oninput = () => { status(); refresh(); };

async function read(files) {
  if (!files.length || submitting || loading || developerDialog.open) return;
  const metadata = files.map(file => ({size: file.size, extension: file.name.match(/\.([^.]+)$/)?.[1].toLowerCase()}));
  clearFiles();
  if (metadata.some(file => !extensions.has(file.extension))) {
    status(tr('请选择 PDF、PPTX、DOCX、TXT 或 Markdown 文件。', 'Choose a PDF, PPTX, DOCX, TXT or Markdown file.'), true, true);
    refresh();
    return;
  }
  if (sponsored() ? !sponsoredFile(metadata) : files.length > 4 || files.some(f => !f.size || f.size > 24 * 1024 ** 2)) {
    return rejectFiles(true);
  }
  loading = true;
  refresh();
  try {
    const next = [];
    for (const [index, file] of files.entries()) {
      status(tr('正在本地读取 ', 'Reading locally: ') + file.name, false, true);
      const data = new FormData();
      data.set('file', file);
      const parsed = await localPost('read', data, language);
      if (sponsored() && !sponsoredFile(metadata)) return rejectFiles(true);
      next.push({...parsed, ...metadata[index]});
    }
    sources = next;
    status();
  } catch (error) { status(error.message, true, true); }
  finally {
    loading = false;
    fileInput.value = '';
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
  if (submitting || loading || developerDialog.open) return;
  const developer = sponsored();
  if (developer && !sponsoredFile(sources)) return rejectFiles();
  const rows = documentRows();
  const viaModel = !local();
  const settings = viaModel && !developer
    ? Object.fromEntries(['protocol', 'model', 'base', 'key'].map(id => [id, byId(id).value.trim()])) : null;
  const entries = viaModel ? [] : glossary(rows);
  if (!viaModel && entries.length < 4) {
    status(tr('请填入四组“术语：释义”，或点击“填入示例”。', 'Enter at least four term-definition pairs or try the sample.'), true);
    notes.focus({preventScroll: true});
    byId('status').scrollIntoView({block: 'nearest'});
    return;
  }
  const excerpts = selectExcerpts(rows);
  if (!excerpts.length) {
    status(developer ? tr('请上传包含正文的课件。', 'Choose a file containing course text.')
      : tr('请上传文件或粘贴课程正文。', 'Choose a course file or paste the text first.'), true);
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
      status(developer ? tr('正在使用 deepseek-flash 出题…', 'Generating questions with deepseek-flash…')
        : tr('正在向所选平台请求题目…', 'Requesting questions from your provider…'));
      cancelRequest = new AbortController();
      byId('cancel').hidden = false;
      if (developer) {
        const {size, extension} = sources[0];
        lessons = await generateSponsored(excerpts, {size, extension}, lang, cancelRequest.signal);
      } else {
        lessons = await generate(excerpts, settings, lang, cancelRequest.signal);
      }
      if (cancelRequest.signal.aborted) throw Error(tr('已取消请求。', 'Request canceled.'));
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
    if (settings) settings.key = '';
    byId('cancel').hidden = true;
    cancelRequest = null;
    submitting = false;
    controls.forEach(el => { el.disabled = false; });
    refresh();
  }
};
form.elements.mode.value = 'ai';
resetDeveloper();
translate();
