'use strict';

const runtime = new URL('./pyodide/', self.location.href).href;
const network = self.fetch.bind(self);

// Retry only static resources on transient connection or host errors.
async function fetchResource(input, options) {
  for (let attempt = 0; ; attempt++) {
    try {
      const response = await network(input, options);
      if (attempt === 2 || ![408, 429, 500, 502, 503, 504].includes(response.status)) return response;
      await response.body?.cancel();
    } catch (error) {
      if (attempt === 2 || error.name === 'AbortError') throw error;
    }
    await new Promise(resolve => setTimeout(resolve, 500 * (attempt + 1)));
  }
}
const libraries = ["annotated_types-0.7.0-py3-none-any.whl", "anyio-4.9.0-py3-none-any.whl", "distro-1.9.0-py3-none-any.whl", "fastapi-0.116.1-py3-none-any.whl", "httpx-0.28.1-py3-none-any.whl", "jinja2-3.1.6-py3-none-any.whl", "jiter-0.9.0-cp313-cp313-pyodide_2025_0_wasm32.whl", "libopenssl-1.1.1w.zip", "markupsafe-3.0.2-cp313-cp313-pyodide_2025_0_wasm32.whl", "openai-1.68.2-py3-none-any.whl", "pillow-11.3.0-cp313-cp313-pyodide_2025_0_wasm32.whl", "pydantic-2.12.5-py3-none-any.whl", "pydantic_core-2.41.5-cp313-cp313-pyodide_2025_0_wasm32.whl", "python_stdlib.zip", "sniffio-1.3.1-py3-none-any.whl", "sqlite3-1.0.0-cp313-cp313-pyodide_2025_0_wasm32.whl", "ssl-1.0.0-cp313-cp313-pyodide_2025_0_wasm32.whl", "starlette-0.47.2-py3-none-any.whl", "typing_extensions-4.15.0-py3-none-any.whl", "typing_inspection-0.4.2-py3-none-any.whl"];
const pending = new Map();
let loaded = 0;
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
  if (pending.has(href)) {
    const request = pending.get(href);
    pending.delete(href);
    return request.then(response => response ?? decoded(href + '.txt'));
  }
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

async function initialize(port) {
  importScripts(runtime + 'pyodide.js');
  const startPython = loadPyodide({ indexURL: runtime }).then(async engine => {
    await engine.loadPackage(['fastapi', 'openai', 'pillow', 'sqlite3']);
    return engine;
  });
  for (const name of libraries) {
    const url = new URL(name, runtime).href;
    pending.set(url, decoded(url + '.txt').then(response => {
      port.postMessage({loaded: ++loaded, total: libraries.length});
      return response;
    }).catch(() => null));
  }
  const bundle = decoded(new URL('./course.zip.txt?v=3', self.location.href)).then(result => result.arrayBuffer());
  const [engine, files, db] = await Promise.all([startPython, bundle, openStorage().catch(() => null)]);
  pending.clear();
  py = engine;
  storage = db;
  py.unpackArchive(files, 'zip', { extractDir: '/app' });
  py.runPython("import sys; sys.path.insert(0, '/app'); import browser_api");
  api = py.pyimport('browser_api');
  py.FS.writeFile(dbPath, py.FS.readFile('/app/sample.sqlite3'));
}

async function localRequest(req, port) {
  startup ??= initialize(port);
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

// Each document owns its request IDs. Always send a reply to the requesting port.
function connect(port) {
  port.onmessage = ({data}) => {
    queue = queue.then(async () => {
      try {
        port.postMessage({id: data.id, result: await localRequest(data, port)});
      } catch (error) {
        console.error(String(error));
        port.postMessage({id: data.id, failed: true});
      }
    });
  };
}

if ('onconnect' in self) self.onconnect = event => connect(event.ports[0]);
else connect(self);
