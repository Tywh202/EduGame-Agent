(() => {
  const base = new URL('../', document.currentScript.src).pathname.replace(/\/$/, '');
  const fetchResource = window.fetch.bind(window);
  const calls = new Map();
  let worker, sequence = 0, loading, status;
  const requested = new URLSearchParams(location.search).get('lang');
  if (requested === 'zh' || requested === 'en') {
    try { localStorage.setItem('learning2game.locale', requested); } catch {}
  }
  const samples = {"zh.easy": ["g_5fd73fba33d440edb4c9b106ec2cb301", "g_3df4af4aa8944ef79514c9d8eed97480", "g_b4b0f0c6480948eeb795ef5d3620f9ef", "g_e2aa790eb82141e093dcc3877d3b7227", "g_0876ac4c099547a59065bf1b5aed49b5", "g_5cad5dc7528d4c09bb35fe407c09bdb8", "g_b55072914b0d41d6895484c427fa7cc9", "g_111d6b547fbe4f8fb91ecc4c56948083"], "zh.medium": ["g_04084b675f5846d3a254c228515fc2c0", "g_1dca7c6ea5cd43ff816529ed3c26c41f", "g_79c163e00882435ebd0a3c7434253e68", "g_a20908d28f9a492d910a9a44e5ca4560", "g_ef254951a73a4649bea830e2a70f73e3", "g_c15a897f9ced46429c34ab62eeaf0d80", "g_1507f6b751eb4beb826a819e1b1fd54a", "g_984cc750918f4169945679a8750f84f8"], "zh.hard": ["g_520db206aeef4ffb8614ca28b89d9d92", "g_e940c2a1564a4fef91471e6da580bd4e", "g_8ad17d774d3e43dca483979a0ce1d99b", "g_43f2d06a63a046289d52f6ea8dd90b1e", "g_f75ef1775741478ba2476d6e03867915", "g_a08d3498144a4b028348d94b22106bc1", "g_e569380a5962401fa9d97a3078dbe1f6", "g_34e4bdd1ca9941449c744ecc03303a7e"], "en.easy": ["g_aed297fa5e5e4da181748b7a2410fe43", "g_aaf38d48d97b4ef6a9e08a3cf4e64dcf", "g_da6f46b8a56d45129c32c67094ebf88f", "g_09ed7a5779c448fda83f64942cbdc8b3", "g_c2116729158849f986c3aa013ece4ae1", "g_98e95e6df163461e9e15521aa7f26184", "g_0ad35878d81a4b809ff657a9d3c73ee7", "g_749ecb85eaf24f97840db1d1ad095a45"], "en.medium": ["g_19aa24e7f08e442dbcdfb63397b253ab", "g_30a7e1e7446c432495cf74827d3ca79e", "g_185dd7a901ac4f5781e02aedd799188c", "g_0cdeecb4704a4cb0a03ae2b17eb26062", "g_481c19aca1f040f29cdf5a551aac0c67", "g_963e4e54386c4741bda75926e9ffa651", "g_92274159c3a7411484d7ad89c317a3f4", "g_d0d306567b8949b984786e3698c6cde4"], "en.hard": ["g_423fe7fbd2c94a469b2d9b8ac3e6b5b1", "g_3a5fcb6c11ea4cd58c3043d13883cca0", "g_ec93b3dcaf2a49b58437836b07aa359f", "g_b3d594e595ab4d7794027d09da62ab4c", "g_6abda84740e8438eb468152f44647b49", "g_bbf2383702c24a41bcbd065c8039f805", "g_e20e4f28f0b44c338b0bd55ce46db9d1", "g_5b5dd6baa47f42ba8e50236412d59088"]};
  for (const [key, books] of Object.entries(samples)) {
    try { localStorage.setItem('l2g.fieldbook.4.' + key, JSON.stringify(books)); } catch {}
  }
  const lang = () => {
    try { return localStorage.getItem('learning2game.locale') === 'en' ? 'en' : 'zh'; }
    catch { return document.documentElement.lang === 'en' ? 'en' : 'zh'; }
  };
  const text = (zh, en) => lang() === 'en' ? en : zh;

  if (location.pathname.startsWith(base + '/studio/') && new URLSearchParams(location.search).has('court')) {
    document.documentElement.classList.add('opening-court');
    document.addEventListener('DOMContentLoaded', () => {
      document.querySelector('#opening-court strong').textContent = text('投篮配对', 'Basketball Matching');
      document.querySelector('#opening-court a').textContent = text('返回首页', 'Back to home');
    });
  }

  function notify(message, failed = false) {
    if (!document.body) return;
    if (!status) {
      status = document.createElement('div');
      status.setAttribute('role', 'status');
      status.style.cssText = 'position:fixed;z-index:2147483647;left:50%;bottom:5vh;transform:translateX(-50%);padding:12px 22px;color:white;background:#18181bdf;border:1px solid #ffffff2b;border-radius:30px;box-shadow:0 6px 26px #0002;backdrop-filter:blur(14px);font:14px/1.5 var(--ui-type);max-width:86vw;pointer-events:none';
      document.body.append(status);
    }
    status.textContent = message;
    if (failed) setTimeout(() => status?.remove(), 7000);
  }

  function launch() {
    if (worker) return;
    const url = base + '/runtime/worker.js?v=2';
    // Retain a warm interpreter across the Course Studio to game navigation.
    let engine;
    if (typeof SharedWorker !== 'undefined') {
      try { engine = new SharedWorker(url, {name: 'edugame-aie1903-v2', extendedLifetime: true}); }
      catch { /* Restricted browser profile. Use a dedicated worker below. */ }
    }
    engine ??= new Worker(url);
    worker = engine.port ?? engine;
    loading = setTimeout(() => notify(text('正在载入游戏引擎，首次打开需要片刻。',
      'Loading the game engine for the first time…')), 900);
    worker.onmessage = ({data}) => {
      if (data.total) {
        const meter = document.querySelector('#opening-court progress');
        if (meter && data.loaded < data.total) meter.value = data.loaded / data.total;
        else meter?.removeAttribute('value');
        if (status) notify(data.loaded < data.total
          ? text('正在载入游戏资源', 'Loading game files') + '  ' + data.loaded + ' / ' + data.total
          : text('正在启动游戏引擎…', 'Starting the game engine…'));
        return;
      }
      clearTimeout(loading);
      status?.remove();
      status = null;
      const active = calls.get(data.id);
      if (!active) return;
      calls.delete(data.id);
      if (data.failed) {
        const message = text('载入失败，请刷新页面重试。', 'Refresh the page to try again.');
        notify(message, true);
        active.reject(Error(message));
      } else active.resolve(data.result);
    };
    engine.onerror = () => {
      clearTimeout(loading);
      const message = text('游戏引擎载入失败，请刷新页面重试。', 'The engine could not load. Refresh to retry.');
      notify(message, true);
      for (const call of calls.values()) call.reject(Error(message));
      calls.clear();
      if (engine.port) engine.port.close();
      else engine.terminate();
      worker = null;
    };
  }

  const apiRoute = /^\/(?:edugame\/(?:read|lessons)|health|court|materials|jobs|sessions|games|matching-plans|game-recommendations|demo|rpg\/(?:noesis\/(?:catalog|capabilities|ingest|campaigns)|chronicle\/study-review|expedition-catalog|expedition-outline|expeditions|plans|games|sessions|battles))(?:\/|$)/;
  window.fetch = async (input, options = {}) => {
    const request = input instanceof Request ? input : null;
    const url = new URL(request?.url ?? input, location.href);
    const path = url.pathname.startsWith(base + '/') ? url.pathname.slice(base.length) : url.pathname;
    if (url.origin !== location.origin || !apiRoute.test(path)) return fetchResource(input, options);
    const method = (options.method ?? request?.method ?? 'GET').toUpperCase();
    const headers = new Headers(options.headers || request?.headers);
    let body = options.body || '', filename = '';
    if (path === '/edugame/read') {
      const form = body instanceof FormData ? body : await request?.clone().formData();
      const file = form?.get('file');
      if (!(file instanceof File) || file.size === 0 || file.size > 24 * 1024 ** 2) {
        return Response.json({message: text('请上传 24 MiB 以内的非空文件。', 'Choose a file up to 24 MiB.')}, {status: 413});
      }
      filename = file.name;
      body = new Uint8Array(await file.arrayBuffer());
    } else if (request && !body) body = await request.clone().text();
    if (typeof body !== 'string' && !(body instanceof Uint8Array)) body = '';
    const id = ++sequence;
    const language = headers.get('Accept-Language') || '';
    const result = await new Promise((resolve, reject) => {
      launch();
      calls.set(id, {resolve, reject});
      worker.postMessage({id, method, path: path + url.search, body, filename,
        lang: /^(zh|en)$/.test(language) ? language : lang(),
        materialToken: headers.get('X-Material-Token') || '', noesisToken: headers.get('X-Noesis-Token') || ''},
        body instanceof Uint8Array ? [body.buffer] : []);
    });
    const init = {status: result.status};
    return result.status === 204 ? new Response(null, init) : Response.json(result.data, init);
  };

  window.eduGameLocal = true;
  const route = location.pathname.slice(base.length);
  const [game, selector] = route.startsWith('/rpg/noesis/')
    ? ['noesis', 'label[for="onboard-file-input"],label[for="ws-file-input"],#onboard-file-input,#ws-file-input,[data-dock="upload"],[data-ws-switch="upload"]']
    : route === '/rpg/chronicle.html' ? ['chronicle', '#chronicle-upload,#chronicle-files,.desk-file-field']
    : route.startsWith('/rpg/') ? ['lantern', '.lr-file,#lr-files']
    : route.startsWith('/studio/') ? ['court', '#go-upload,label[for="material-file"],#material-file,#sample-button,#new-material']
    : [];
  if (!selector) return;
  function openStudio(event) {
    event.preventDefault();
    event.stopImmediatePropagation();
    location.assign(base + '/course/?game=' + game);
  }
  document.addEventListener('click', event => {
    if (event.target instanceof Element && event.target.closest(selector)) openStudio(event);
  }, true);
  document.addEventListener('drop', event => {
    if (event.target instanceof Element && event.target.closest('#drop-zone,.upload-box')) openStudio(event);
  }, true);
})();
