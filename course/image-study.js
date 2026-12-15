// Image data lives only in this tab. Only selected evidence becomes part of a course.
const el = id => document.getElementById(id);

function recommended(items, limit) {
  // Round-robin across handouts so one large deck cannot crowd out the others.
  const groups = new Map();
  for (const img of items) {
    if (!groups.has(img.file)) groups.set(img.file, []);
    groups.get(img.file).push(img);
  }
  const quotas = new Map(Array.from(groups.keys(), id => [id, 0]));
  let total = 0;
  while (total < Math.min(items.length, limit)) {
    for (const [id, group] of groups) {
      if (total < limit && quotas.get(id) < group.length) {
        quotas.set(id, quotas.get(id) + 1);
        total++;
      }
    }
  }
  const result = new Set();
  for (const [id, group] of groups) {
    const count = quotas.get(id);
    for (let i = 0; i < count; ++i) {
      const segment = group.slice(Math.floor(i * group.length / count), Math.floor((i + 1) * group.length / count));
      result.add(segment.reduce((a, b) => b.score > a.score ? b : a));
    }
  }
  return result;
}

export function imageStudy(tr, changed) {
  let all = [], selected = new Set(), mode, counts, busy = false;
  let fallback = false;
  const choices = () => all.filter(img => selected.has(img));
  const pending = () => choices().filter(img => !img.text);
  const ocrName = () => tr('本机 OCR', 'Local OCR');
  const method = img => img.method === 'ocr' ? ocrName() : tr('模型识图', 'Vision');
  const notice = message => {
    el('recognition').hidden = !message;
    el('recognition').textContent = message;
  };
  const preview = img => {
    el('figure-ref').textContent = img.ref;
    el('figure-zoom').src = img.data;
    el('figure-context').textContent = img.context || '';
    el('figure-description').textContent = img.text || '';
    el('figure-dialog').showModal();
  };
  el('close-figure').onclick = () => el('figure-dialog').close();
  el('figure-dialog').onclose = () => el('figure-zoom').removeAttribute('src');

  function toggle() {
    notice('');
    changed();
  }
  el('select-figures').onclick = () => {
    selected = selected.size ? new Set() : recommended(all, mode.limit);
    toggle();
  };
  function tile(img) {
    const box = document.createElement('div');
    const label = document.createElement('label');
    const input = document.createElement('input');
    input.type = 'checkbox';
    const caption = document.createElement('span');
    caption.textContent = img.ref;
    caption.title = img.ref;
    label.append(input, caption);
    const open = document.createElement('button');
    open.type = 'button';
    const picture = new Image();
    picture.loading = 'lazy';
    picture.alt = img.ref;
    picture.src = img.data;
    open.append(picture);
    open.onclick = () => preview(img);
    input.onchange = () => {
      if (input.checked && selected.size < mode.limit) selected.add(img);
      else selected.delete(img);
      toggle();
    };
    box.append(open, label);
    img.ui = {input, caption, open};
    return box;
  }
  function load(sources) {
    all = [];
    counts = {detected: 0, filtered: 0, skipped: 0, failed: 0};
    sources.forEach(({visuals}, file) => {
      if (!visuals) return;
      for (const key of Object.keys(counts)) counts[key] += visuals[key] || 0;
      for (const img of visuals.figures) all.push({...img, file});
    });
    el('gallery').replaceChildren(...all.map(tile));
    mode = null;
    fallback = false;
    notice('');
  }
  function sync(next) {
    if (!counts) load([]);
    next.limit = next.developer ? 6 : 24;
    if (!mode) selected = recommended(all, next.limit);
    else if (selected.size > next.limit) selected = recommended(choices(), next.limit);
    if (mode && mode.id !== next.id) {
      for (const img of all) delete img.text;
      fallback = false;
      notice('');
    }
    mode = next;
    el('visuals').hidden = !(all.length || counts.detected || counts.failed || counts.skipped);
    if (el('visuals').hidden) return;
    const n = selected.size;
    el('gallery').hidden = el('select-figures').hidden = !all.length;
    el('select-figures').textContent = n ? tr('取消全选', 'Deselect all') : tr('选择推荐图像', 'Select recommended');
    const parts = [tr('发现 ' + counts.detected + ' 张', counts.detected + ' detected')];
    if (counts.filtered) parts.push(tr('过滤 ' + counts.filtered + ' 张', counts.filtered + ' filtered'));
    if (counts.skipped) parts.push(tr('跳过 ' + counts.skipped + ' 张', counts.skipped + ' skipped'));
    if (counts.failed) parts.push(tr('有 ' + counts.failed + ' 份文件的图像读取失败', 'Image extraction failed for ' + counts.failed + ' file(s)'));
    if (all.length) parts.push(tr('已选 ' + n + ' 张，最多 ' + mode.limit + ' 张', n + ' selected, limit ' + mode.limit));
    el('figure-count').textContent = parts.join(' / ');
    for (const img of all) {
      const {input, caption, open} = img.ui;
      open.setAttribute('aria-label', tr('放大查看 ', 'Inspect ') + img.ref);
      input.checked = selected.has(img);
      input.disabled = busy || (!input.checked && n >= mode.limit);
      caption.textContent = (img.text ? method(img) + ' / ' : '') + img.ref;
    }
    const onlyText = mode.kind === 'ocr';
    el('figure-privacy').textContent = !n ? tr('仅使用正文出题。', 'Only document text will be used.')
      : mode.local ? tr('图像在本机识别。可用“术语：释义”格式生成练习。', 'Local OCR reads images on this device. Use term-definition pairs for practice.')
      : onlyText ? tr('本机 OCR 读取中英文。出题时仅发送文字，图表关系请核对原图。', 'Local OCR reads English and Chinese. Only text is sent for questions. Check diagram details against the image.')
      : tr('识图时会把勾选的图像及相关文字发给', 'Selected images and nearby text go to ')
        + (mode.developer ? ' DeepSeek' : tr('所选平台', 'your provider'))
        + tr('。点击缩略图查看内容。', '. Select a thumbnail to review it.');
    const done = choices().filter(img => img.text);
    if (!busy && done.length) {
      const ocr = done.filter(img => img.method === 'ocr').length;
      const via = [];
      if (fallback && ocr) via.push(tr('已转用本机 OCR', 'Switched to local OCR'));
      if (done.length > ocr) via.push(tr('模型读图 ' + (done.length - ocr) + ' 张', 'Vision read ' + (done.length - ocr)));
      if (ocr) via.push(tr('OCR 提取 ' + ocr + ' 张', 'OCR read ' + ocr));
      if (done.length < n) via.push(tr('待识别 ' + (n - done.length) + ' 张', (n - done.length) + ' pending'));
      notice(via.join(' / '));
    } else if (!busy) notice('');
    el('recognize').hidden = !pending().length;
    el('recognize').textContent = onlyText ? tr('在本机识别文字', 'Run OCR locally')
      : tr('先识图，核对结果', 'Read images for review');
  }

  async function analyze(settings, language, signal, file, progress) {
    const list = pending();
    if (!list.length) return;
    const tell = msg => { notice(msg); progress(msg); };
    const native = mode.kind !== 'ocr';
    let unsupported = false;
    if (native) {
      const {describeFigures, batchLimit} = await import('../runtime/course-vision.js?v=1');
      for (let i = 0; i < list.length; i += batchLimit) {
        signal.throwIfAborted();
        const batch = list.slice(i, i + batchLimit);
        const range = (i + 1) + (batch.length > 1 ? '–' + (i + batch.length) : '') + ' / ' + list.length;
        tell(tr('模型正在读图 ', 'Reading images ') + range);
        let result;
        try {
          result = await describeFigures(batch, settings, language, signal, file);
        } catch (error) {
          signal.throwIfAborted();
          if (mode.kind === 'auto' && ['unsupported', 'bad_response'].includes(error.code)) {
            unsupported = true;
            break;
          }
          const errors = {
            auth: tr('请检查密钥和模型访问权限。', 'Check your API key and model access.'),
            rate: tr('识图请求过于频繁，请稍后重试。', 'Too many image requests. Try again later.'),
            timeout: tr('识图超时，请减少勾选数量后重试。', 'Image processing timed out. Try fewer images.'),
            invalid: tr('请核对模型、接口地址和图像格式。', 'Check the model, endpoint and image format.'),
            unsupported: tr('该接口拒绝图像输入，请选择自动检测或本机 OCR。', 'This provider rejected the images. Choose auto-detect or local OCR.'),
          };
          throw Error(errors[error.code] || tr('识图请求失败，请检查网络或稍后重试。', 'Image request failed. Check the connection or try again later.'));
        }
        batch.forEach((img, j) => {
          if (result[j]) Object.assign(img, {method: 'vision', text: result[j]});
        });
      }
    }

    const missing = pending();
    if (missing.length && mode.kind !== 'vision') {
      signal.throwIfAborted();
      fallback = native;
      const message = unsupported ? tr('模型未返回可用图像信息，正在启动本机 OCR…', 'Starting local OCR after an unavailable vision result…')
        : tr('正在载入中英文 OCR…', 'Loading English and Chinese OCR…');
      tell(message);
      const {recognizeFigures} = await import('./ocr.js?v=1');
      const texts = await recognizeFigures(missing, language, signal, (i, n) =>
        tell(tr('本机 OCR 正在读图 ', 'Local OCR ') + i + ' / ' + n));
      missing.forEach((img, j) => {
        if (texts[j]?.trim()) Object.assign(img, {method: 'ocr', text: texts[j].trim()});
      });
    }
    signal.throwIfAborted();
    const unreadable = pending();
    if (unreadable.length) {
      const n = unreadable.length;
      for (const img of unreadable) selected.delete(img);
      throw Error(tr('有 ' + n + ' 张图像未读出内容，已取消勾选。请核对其余内容后再生成。',
        n + ' image(s) had no readable content and were deselected. Review the remaining material before generating.'));
    }
    tell(tr('已读完 ' + list.length + ' 张图像', 'Finished reading ' + list.length + ' image(s)'));
  }

  return {
    load, sync, analyze,
    setBusy: value => { busy = value; },
    pending: () => pending().length,
    rows: () => choices().filter(img => img.text).map(img => ({
      text: img.text, ref: img.ref.slice(0, 450) + ' / ' + method(img), visual: true,
    })),
  };
}
