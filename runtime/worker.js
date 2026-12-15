'use strict';

const runtime = new URL('./pyodide/', self.location.href).href;
const fetchResource = self.fetch.bind(self);
const storeName = 'edugame-agent-aie1903-v1';
const dbPath = '/data/edugame.sqlite3';
let py, api, storage, startup;
let queue = Promise.resolve();
let checked = false;

async function decoded(url) {
  const response = await fetchResource(url);
  if (!response.ok) throw Error('Resource unavailable: ' + new URL(url).pathname);
  const encoded = await response.text();
  const bytes = Uint8Array.fromBase64
    ? Uint8Array.fromBase64(encoded)
    : Uint8Array.from(atob(encoded), char => char.charCodeAt(0));
  return new Response(bytes);
}

// Text transport gives the same response on hosts that filter archive extensions.
self.fetch = (request, options) => {
  const href = new URL(request instanceof Request ? request.url : request, runtime).href;
  if (href.startsWith(runtime) && /\.(zip|whl)$/.test(href)) return decoded(href + '.txt');
  return fetchResource(request, options);
};

function openStorage() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(storeName, 1);
    request.onupgradeneeded = () => request.result.createObjectStore('snapshots');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function snapshot(data) {
  return new Promise((resolve, reject) => {
    const tx = storage.transaction('snapshots', data ? 'readwrite' : 'readonly');
    const store = tx.objectStore('snapshots');
    const operation = data ? store.put(data, 'database') : store.get('database');
    tx.oncomplete = () => resolve(operation.result);
    tx.onabort = tx.onerror = () => reject(tx.error);
  });
}

async function initialize() {
  importScripts(runtime + 'pyodide.js');
  const startPython = loadPyodide({ indexURL: runtime }).then(async engine => {
    await engine.loadPackage(['fastapi', 'openai', 'pillow', 'sqlite3']);
    return engine;
  });
  const bundle = decoded(new URL('./course.zip.txt', self.location.href)).then(result => result.arrayBuffer());
  const [engine, files, db] = await Promise.all([startPython, bundle, openStorage().catch(() => null)]);
  py = engine;
  storage = db;
  py.unpackArchive(files, 'zip', { extractDir: '/app' });
  py.runPython("import sys; sys.path.insert(0, '/app'); import browser_api");
  api = py.pyimport('browser_api');
  py.FS.writeFile(dbPath, py.FS.readFile('/app/sample.sqlite3'));
}

async function localRequest(req) {
  startup ??= initialize();
  await startup;
  const run = async () => {
    if (storage) {
      const saved = await snapshot();
      if (saved) {
        py.FS.writeFile(dbPath, saved);
        if (!checked && api.merge_samples()) await snapshot(py.FS.readFile(dbPath));
      }
      checked = true;
    }
    const serialized = await api.handle(req.method, req.path, req.body, req.lang, req.filename,
      req.materialToken, req.noesisToken);
    if (storage && req.method !== 'GET' && req.path !== '/edugame/read') {
      await snapshot(py.FS.readFile(dbPath));
    }
    return JSON.parse(serialized);
  };
  return navigator.locks ? navigator.locks.request(storeName, run) : run();
}

self.onmessage = ({data}) => {
  queue = queue.then(async () => {
    try {
      self.postMessage({id: data.id, result: await localRequest(data)});
    } catch (error) {
      console.error(String(error));
      self.postMessage({id: data.id, failed: true});
    }
  });
};

