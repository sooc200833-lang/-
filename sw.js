// [[MOD:pwa]]
'use strict';
const pwPage = new URL('./dictionary_step_7_5_fast_gemini.html', self.location.href);
const pwPrefix = 'dict-app-';
const pwCore = pwPrefix + 'v1';
const pwRuntime = pwCore + '-runtime';
const pwFonts = pwCore + '-fonts';   // 한글 글꼴은 조각 파일이 많아 따로 둔다
const pwStore = key => key === pwPage.href || pwFiles.includes(key) ? pwCore : /^https:\/\/fonts\./.test(key) ? pwFonts : pwRuntime;
const pwFiles = ['illustration_workspace.js', ...[
  'anime-face','anime-seg','comic-text','depth','flat-fill','korean-ocr','lama','layer-character','layer-mobilesam','waifu2x'
].map(name => name + '-worker.js')].map(path => new URL(path, pwPage).href);
const pwLimit = 8 * 1024 * 1024;   // 본문·워커
const pwAssetLimit = 3 * 1024 * 1024;   // 쓰면서 담는 그림·3D 파일
let pwDisabled = false;
let pwWrites = Promise.resolve();
let pwSequence = 0;
let pwLastSaved = 0;

async function pwClean(all) {
  for (const key of await caches.keys()) {
    if (key.startsWith(pwPrefix) && (all || ![pwCore,pwRuntime,pwFonts].includes(key))) await caches.delete(key);
  }
}

// 10초 안에 머리글이 안 오면 저장본으로 넘어간다. 저장본이 없으면 느려도 끝까지 기다린다.
async function pwNetwork(request, cached, cache = 'no-cache') {
  const controller = new AbortController();
  const timer = cached && setTimeout(async () => { if (await cached()) controller.abort(); }, 10000);
  try {
    return await fetch(request, {cache, signal:controller.signal});
  } finally { clearTimeout(timer); }
}

async function pwSave(key, response, sequence) {
  const html = key === pwPage.href, limit = html || pwFiles.includes(key) ? pwLimit : pwAssetLimit;
  // Opaque bodies cannot be checked for size or HTTP errors.
  if (pwDisabled || response.status !== 200 || response.redirected ||
      +response.headers.get('content-length') > limit ||
      (html && !/^text\/html\b/i.test(response.headers.get('content-type') || ''))) return;
  const reader = response.body?.getReader();
  if (!reader) return;
  const chunks = [];
  let size = 0;
  for (;;) {
    const {done,value} = await reader.read();
    if (done) break;
    size += value.length;
    if (size > limit) { reader.cancel().catch(()=>{}); return; }
    chunks.push(value);
  }
  if (!size) return;
  const body = new Blob(chunks);
  const headers = new Headers(response.headers);
  headers.delete('content-encoding');
  headers.delete('content-length');
  let content = body;
  if (html) {
    const source = await body.text();
    if (!/<html\b/i.test(source) || !/<\/html>\s*$/i.test(source)) return;
    // Only the offline copy carries this timestamp. Keep the doctype first.
    content = source.replace(/<html\b/i, '<html data-pw-saved="' + Date.now() + '"');
  }
  const store = pwStore(key);
  pwWrites = pwWrites.then(async () => {
    if (pwDisabled || (html && sequence < pwLastSaved)) return;
    const cache = await caches.open(store);
    if (store !== pwCore) {
      const keys = await cache.keys();
      if (keys.length >= (store === pwFonts ? 300 : 64) && !keys.some(k => k.url === key)) await cache.delete(keys[0]);
    }
    await cache.put(key, new Response(content,{headers}));
    if (html) pwLastSaved = sequence;
  }).catch(()=>{});
  await pwWrites;
}

self.addEventListener('install', event => {
  event.waitUntil(Promise.allSettled([pwPage.href,...pwFiles].map(async key => {
    const sequence = ++pwSequence;
    await pwSave(key, await pwNetwork(key), sequence);
  })).then(()=>self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(pwClean(false).catch(()=>{}).then(()=>self.clients.claim()));
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (pwDisabled || req.method !== 'GET' || req.headers.has('range')) return;
  const url = new URL(req.url);
  if (!/^https?:$/.test(url.protocol)) return;
  const local = url.origin === pwPage.origin;
  const html = local && url.pathname === pwPage.pathname;
  if (html && url.searchParams.get('nosw') === '1') {
    pwDisabled = true;
    event.waitUntil(Promise.allSettled([self.registration.unregister(), pwWrites.then(()=>pwClean(true))]));
    event.respondWith(fetch(req,{cache:'no-cache'}));
    return;
  }
  const path = url.pathname;
  const css = url.origin === 'https://fonts.googleapis.com' && /^\/css2?$/.test(path);
  const cdn = css || (url.origin === 'https://fonts.gstatic.com' && path.endsWith('.woff2')) ||
    (url.origin === 'https://cdn.jsdelivr.net' && /@\d+\.\d+\.\d+\//.test(path));
  if (!html && !cdn && !(local && (path.endsWith('.js') || path.startsWith(new URL('./assets/',pwPage).pathname)))) return;

  const key = html ? pwPage.href : url.href;
  const sequence = ++pwSequence;
  const cached = () => caches.match(key,{cacheName:pwStore(key)}).catch(()=>undefined);
  // Extend the event through the write without delaying the network response.
  let finish;
  event.waitUntil(new Promise(resolve => { finish = resolve; }));
  event.respondWith((async () => {
    let work;
    try {
      const hit = cdn && await cached();
      if (hit) {
        if (css) work = pwNetwork(req).then(res=>pwSave(key,res));
        return hit;
      }
      let res;
      // 그림·3D 파일은 평소의 브라우저 캐시를 그대로 쓴다(매번 다시 묻지 않게).
      try { res = await pwNetwork(req, !cdn && cached, html || path.endsWith('.js') ? 'no-cache' : 'default'); }
      catch (err) {
        const fallback = !cdn && await cached();
        if (fallback) return fallback;
        return fetch(req);   // 위 옵션을 못 받는 브라우저에서도 평소처럼 열리게
      }
      if (!cdn && res.status >= 500) return (await cached()) || res;
      if (res.status === 200) work = pwSave(key,res.clone(),sequence);
      return res;
    } finally { Promise.resolve(work).then(finish,finish); }
  })());
});
// [[/MOD:pwa]]
