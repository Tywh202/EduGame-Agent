import {developerLimit, generate, generateSponsored, glossary, localPost, paragraphs, practice, samples, selectExcerpts} from '../runtime/course-import.js?v=5';
import {imageStudy} from './image-study.js?v=1';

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
const pictures = imageStudy(tr, () => { status(); refresh(); });
const visionMode = () => local() ? 'ocr' : sponsored() ? 'auto' : byId('vision-mode').value;
function syncPictures() {
  const provider = sponsored() ? 'dev' : local() ? 'local'
    : ['protocol', 'base', 'model'].map(id => byId(id).value).join('/');
  pictures.sync({kind: visionMode(), local: local(), developer: sponsored(),
    id: JSON.stringify([provider, visionMode(), byId('output').value])});
}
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
  for (const image of pictures.rows()) {
    if (local()) rows.push(...image.text.split(/\r?\n/).map(text => ({text, ref: image.ref})));
    else rows.push(image);
  }
  return sponsored() ? rows : rows.concat(paragraphs(notes.value, language));
}
function refresh() {
  syncPictures();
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
    : pictures.pending() ? tr('请先核对已选图像。可以先识图检查结果，也可以直接出题。',
      'Check the image selection. You can review the extraction first or generate questions directly.')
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
    if (item.visual) {
      const source = document.createElement('strong');
      source.textContent = item.ref;
      li.append(source);
    }
    li.append(local() ? item.quote : item.text);
    return li;
  }));
  byId('start').disabled = loading || submitting;
  byId('start').textContent = local() ? tr('生成并进入游戏', 'Create and play')
    : pictures.pending() ? tr('识图并生成游戏', 'Read images and play') : tr('发送给模型并生成', 'Send to model and play');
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
  pictures.load([]);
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
  refresh();
};
byId('base').oninput = () => { byId('key').value = ''; refresh(); };
byId('model').oninput = refresh;
byId('output').onchange = byId('vision-mode').onchange = () => { status(); refresh(); };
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
      let parsed;
      try {
        parsed = await localPost('read', data, language);
      } catch (error) {
        // A damaged text layer can still be readable as page images.
        if (metadata[index].extension !== 'pdf') throw error;
        parsed = {name: file.name, sections: []};
      }
      if (sponsored() && !sponsoredFile(metadata)) return rejectFiles(true);
      let visuals;
      if (['pdf', 'docx', 'pptx'].includes(metadata[index].extension)) {
        try {
          const {extractFigures} = await import('./figures.js?v=1');
          visuals = await extractFigures(file, parsed, language, (done, total) =>
            status(tr('正在检查图像 ', 'Checking images ') + done + ' / ' + total, false, true));
        } catch {
          visuals = {figures: [], failed: 1};
        }
        if (!parsed.sections.length && !visuals.figures.length) {
          throw Error(tr('没有读到正文或清晰图像，请换用清晰的课件。', 'No readable text or images found. Try a clearer file.'));
        }
      }
      next.push({...parsed, visuals, ...metadata[index]});
    }
    sources = next;
    pictures.load(sources);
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

async function createCourse(reviewOnly) {
  if (submitting || loading || developerDialog.open) return;
  const developer = sponsored();
  if (developer && !sponsoredFile(sources)) return rejectFiles();
  const viaModel = !local();
  const needsProvider = viaModel && (!reviewOnly || visionMode() !== 'ocr');
  if (needsProvider && !form.reportValidity()) return;
  const settings = needsProvider && !developer
    ? Object.fromEntries(['protocol', 'model', 'base', 'key'].map(id => [id, byId(id).value.trim()])) : null;
  const lang = viaModel ? byId('output').value : language;
  const file = developer ? {extension: sources[0].extension, size: sources[0].size} : null;
  submitting = true;
  const controls = [...form.elements, byId('language')].filter(control => control !== byId('cancel'));
  controls.forEach(el => { el.disabled = true; });
  if (!reviewOnly) byId('key').value = '';
  pictures.setBusy(true);
  cancelRequest = new AbortController();
  const signal = cancelRequest.signal;
  byId('cancel').hidden = false;
  try {
    if (pictures.pending()) {
      await pictures.analyze(settings, lang, signal, file, status);
      signal.throwIfAborted();
      if (reviewOnly) {
        status();
        byId('preview').open = true;
        byId('preview').scrollIntoView({block: 'nearest'});
        return;
      }
    }
    const rows = documentRows();
    const entries = viaModel ? [] : glossary(rows);
    if (!viaModel && entries.length < 4) {
      status(tr('请填入四组“术语：释义”，或点击“填入示例”。', 'Enter at least four term-definition pairs or try the sample.'), true);
      byId('status').scrollIntoView({block: 'nearest'});
      return;
    }
    const excerpts = selectExcerpts(rows);
    if (!excerpts.length) {
      status(developer ? tr('请上传含正文或可识别图像的课件。', 'Choose a file with text or images.')
        : tr('请上传文件或粘贴课程正文。', 'Choose a course file or paste the text first.'), true);
      return;
    }
    const output = viaModel ? lang :
      (entries.some(row => /[\u3400-\u9fff]/u.test(row.definition)) ? 'zh' : 'en');
    const title = Object.values(samples).includes(notes.value) && !sources.length
      ? tr('数据结构', 'Data structures')
      : (sources[0]?.name.replace(/\.[^.]+$/, '').slice(0, 85) || tr('我的练习', 'My practice'));
    let lessons;
    if (viaModel) {
      status(developer ? tr('正在使用 deepseek-flash 出题…', 'Generating questions with deepseek-flash…')
        : tr('正在向所选平台请求题目…', 'Requesting questions from your provider…'));
      lessons = developer ? await generateSponsored(excerpts, file, output, signal)
        : await generate(excerpts, settings, output, signal);
      signal.throwIfAborted();
    } else {
      lessons = practice(entries, output, game());
    }
    byId('cancel').hidden = true;
    status(tr('正在本地校验题目并创建游戏…', 'Checking questions and preparing the game locally…'));
    const saved = await localPost('lessons', {title, game: game(), lessons, language: output, faction_id: byId('faction').value}, language);
    saveLang(output);
    location.assign(destination(saved, output));
  } catch (error) {
    const msg = signal.aborted ? tr('已取消请求。', 'Request canceled.')
      : error.message || tr('请检查课程内容后重试。', 'Check the course text and try again.');
    status(msg, true, reviewOnly);
  } finally {
    if (settings) settings.key = '';
    byId('cancel').hidden = true;
    cancelRequest = null;
    submitting = false;
    controls.forEach(el => { el.disabled = false; });
    pictures.setBusy(false);
    refresh();
  }
}
form.onsubmit = event => { event.preventDefault(); createCourse(false); };
byId('recognize').onclick = () => createCourse(true);
form.elements.mode.value = 'ai';
resetDeveloper();
translate();
