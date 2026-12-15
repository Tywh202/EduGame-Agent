// Same-origin Tesseract.js 6.0.1. Own the worker from the moment it starts so
// cancellation also stops downloads and WebAssembly startup, before the first job.
const assets = new URL('../runtime/ocr/', import.meta.url);

function pixels(data) {
  const match = /^data:image\/(?:jpeg|png);base64,([a-z0-9+/]+=*)$/i.exec(data);
  if (!match) return null;
  try {
    return Uint8Array.from(atob(match[1]), char => char.charCodeAt(0));
  } catch {
    return null;
  }
}

function clean(text) {
  return (text || '').replace(/[\u0000-\u0009\u000b-\u001f]/g, ' ')
    .replace(/ +/g, ' ').replace(/(\p{Script=Han}) (?=\p{Script=Han})/gu, '$1')
    .replace(/ *\n+ */g, '\n').trim();
}

export async function recognizeFigures(figures, lang, signal, onProgress) {
  signal?.throwIfAborted();
  if (!figures.length) return [];
  const unavailable = () => new Error(lang === 'en'
    ? 'Local OCR failed to load. Check your connection and try again.'
    : '本机文字识别引擎加载失败，请检查网络后重试。');
  const worker = new Worker(new URL('worker.min.js', assets), {name: 'EduGame OCR'});
  let id = 0;

  // A single request at a time keeps memory bounded for multi-page documents.
  function job(action, payload, transfer = []) {
    signal?.throwIfAborted();
    const jobId = ++id;
    let cleanup;
    return new Promise((resolve, reject) => {
      const abort = () => reject(signal.reason);
      const failed = () => reject(unavailable());
      const timer = setTimeout(failed, 90_000);
      signal?.addEventListener('abort', abort, {once: true});
      worker.onerror = worker.onmessageerror = failed;
      worker.onmessage = ({data}) => {
        if (data.jobId !== jobId || data.status === 'progress') return;
        if (data.status === 'resolve') resolve(data.data);
        else if (action === 'recognize') resolve(null);
        else failed();
      };
      // Clean up listeners even after an aborted or failed job.
      cleanup = () => {
        clearTimeout(timer);
        signal?.removeEventListener('abort', abort);
        worker.onerror = worker.onmessageerror = worker.onmessage = null;
      };
      worker.postMessage({workerId: 'course', jobId, action, payload}, transfer);
    }).finally(() => cleanup?.());
  }

  const langs = lang === 'en' ? ['eng', 'chi_sim'] : ['chi_sim', 'eng'];
  try {
    const options = {corePath: assets.href, langPath: assets.href, lstmOnly: true, cacheMethod: 'none'};
    await job('load', {options});
    await job('loadLanguage', {langs, options});
    await job('initialize', {langs, oem: 1, config: {}});
    // Sparse text segmentation also finds separated labels on charts and slides.
    await job('setParameters', {params: {tessedit_pageseg_mode: '11', user_defined_dpi: '200'}});
    const texts = [];
    for (const figure of figures) {
      signal?.throwIfAborted();
      const image = pixels(figure.data);
      const result = image && await job('recognize', {image, options: {}, output: {text: true}}, [image.buffer]);
      texts.push(clean(result?.text));
      onProgress?.(texts.length, figures.length);
    }
    signal?.throwIfAborted();
    return texts;
  } finally {
    worker.terminate();
  }
}
