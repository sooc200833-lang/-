// Standalone Google view. Never request Static imagery or return the metadata key.
const escapeHtml = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const responseHeaders = {
  "content-type": "text/html; charset=utf-8",
  "cache-control": "private, no-store",
  "referrer-policy": "strict-origin-when-cross-origin",
  "x-content-type-options": "nosniff",
  "content-security-policy":
    "default-src 'none'; style-src 'unsafe-inline'; frame-src https://www.google.com; base-uri 'none'; frame-ancestors 'none'; form-action 'none'",
  "x-robots-tag": "noindex",
};
async function metadata(location, key) {
  if (!key) return { status: "UNCONFIGURED" };
  try {
    const q = new URLSearchParams({ location, key, radius:300 });
    const result = await fetch(
      "https://maps.googleapis.com/maps/api/streetview/metadata?" + q,
      {
        signal: AbortSignal.timeout(6500),
        redirect: "error",
        cache: "no-store",
      },
    );
    if (!result.ok) return { status: "ERROR" };
    const data = await result.json();
    if (data.status === "ZERO_RESULTS") return { status: "EMPTY" };
    if (
      data.status !== "OK" ||
      typeof data.pano_id !== "string" ||
      !data.pano_id ||
      !Number.isFinite(data.location?.lat) ||
      !Number.isFinite(data.location?.lng)
    )
      return { status: "ERROR" };
    return {
      status: "OK",
      id: data.pano_id,
      lat: data.location.lat,
      lon: data.location.lng,
      date: data.date || "",
      credit: data.copyright || "",
    };
  } catch {
    return { status: "ERROR" };
  }
}
import roads from "../../background-finder/roads.mjs";

const regions = new Map();
roads.forEach(([city], i) => {
  if (!regions.has(city)) regions.set(city, []);
  regions.get(city).push(i);
});
// City-level preferences. Each city still contributes varied road samples.
const scenic = {
  coast: new Set(["부산","인천","강릉","제주","울산","목포","포항","요코하마","고베","나하"]),
  historic: new Set(["전주","경주","교토","나라","가나자와","히로시마"]),
  urban: new Set(["서울","부산","대구","도쿄","오사카","요코하마","나고야","후쿠오카","삿포로","고베"]),
};
const featured = new Set([...scenic.coast,...scenic.historic,"춘천","센다이","시즈오카"]);
const pick = list => list[Math.floor(Math.random()*list.length)];
function draw(recent, used, theme = "") {
  const cities = [...regions.keys()].filter(city => !used.has(city));
  const preferred = cities.filter(city => (scenic[theme] || featured).has(city));
  const city = pick(preferred.length && (theme || Math.random()<0.8) ? preferred : cities);
  const pool = regions.get(city);
  const fresh = pool.filter(id => !recent.includes(id));
  const id = pick(fresh.length ? fresh : pool);
  used.add(city);
  recent.unshift(id);
  return id+"-"+Math.floor(Math.random()*1000);
}
function point(token) {
  const [id, seed] = token.split("-").map(Number);
  const [city,a,b,c,d] = roads[id];
  const t = .1 + seed%500/625;
  const angle = Math.atan2((d-b)*Math.cos(a/1e6*Math.PI/180),c-a)*180/Math.PI;
  return [city, ((a+(c-a)*t)/1e6).toFixed(6), ((b+(d-b)*t)/1e6).toFixed(6),
    (Math.round(angle)+360+(seed>=500?180:0))%360];
}
function galleryHeaders(recent) {
  return {...responseHeaders,"set-cookie":"streetRecent="+recent.slice(0,100).join(".")+"; Path=/api/google-view; Max-Age=604800; Secure; HttpOnly; SameSite=Lax"};
}
const credit = '<small>도로 표본 · <a href="/background-finder/roads.mjs">ODbL</a> © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a> · <a href="https://openfreemap.org">OpenFreeMap</a> · <a href="https://openmaptiles.org">OpenMapTiles</a></small>';
function galleryGrid(env, recent, theme, query) {
  const saved = query.get("saved") === "1";
  const source = (query.get("shots") || "").slice(0,3000);
  const shots = source.split("~").slice(0,80).filter(row => {
    if (!/^-?\d{1,2}\.\d{5,6},-?\d{1,3}\.\d{5,6},\d{1,3}$/.test(row)) return false;
    const [lat,lon,heading] = row.split(",").map(Number);
    return Math.abs(lat)<=85 && Math.abs(lon)<=180 && heading<360;
  });
  let regions = [];
  try {
    const values = JSON.parse((query.get("regions") || "[]").slice(0,2500));
    if (Array.isArray(values)) regions = values.slice(0,80);
  } catch {}
  const labels = (query.get("labels") || "").slice(0,320).split(",");
  const context = escapeHtml(new URLSearchParams({regions:JSON.stringify(regions),labels:labels.join(",")}));
  const embedded = shots.length > 0 && query.get("embedded") === "1";
  const offset = Math.max(0,Math.min(shots.length,parseInt(query.get("offset"),10)||0));
  const nonce = crypto.randomUUID();
  const used = new Set();
  const group = saved ? [] : shots.length ? shots.slice(offset,offset+10) : Array.from({length:10}, () => draw(recent,used,theme));
  const cards = group.map((i, index) => {
    const fromSearch = shots.length > 0;
    const region = regions[Number(labels[offset+index])];
    const [name, lat, lon, heading] = fromSearch ? [typeof region === "string" && region ? region.slice(0,80) : "검색 결과",...i.split(",")] : point(i);
    const url = fromSearch ? "?lat="+lat+"&amp;lon="+lon+"&amp;heading="+heading+"&amp;area="+encodeURIComponent(name === "검색 결과" ? "" : name) : "?gallery=1&amp;spot=" + i + "&amp;theme=" + theme;
    const coords = new URLSearchParams({lat,lon,radius:300});
    const params = new URLSearchParams({key:env.GOOGLE_MAPS_EMBED_KEY || "",location:lat+","+lon,radius:300,heading,fov:90,pitch:0});
    const embedUrl = env.GOOGLE_MAPS_EMBED_KEY ? "https://www.google.com/maps/embed/v1/streetview?"+params : "";
    const tiles = env.STREET_THUMBNAILS === "enabled" && env.GOOGLE_TILES_KEY && env.STREET_USAGE ? heading : "";
    return `<article data-tiles="${tiles}" data-embed="${escapeHtml(embedUrl)}" data-query="${escapeHtml(coords)}" data-road="${(shots.length ? i : i.split("-")[0])}"><button type="button" class="save" aria-label="즐겨찾기 추가" aria-pressed="false" data-shot="${Number(lat).toFixed(6)},${Number(lon).toFixed(6)},${heading}" data-name="${escapeHtml(name)}">☆</button><a class="preview-link" href="${url}" ${embedded ? 'target="_blank" rel="noopener"' : ""} aria-label="${escapeHtml(name)} 로드뷰 열기">로드뷰 열기 ↗</a><div class="sources"></div><div class="address">${name === "검색 결과" ? "주소 정보 없음" : escapeHtml(name)+" 인근"}</div></article>`;

  }).join("");
  return new Response(`<!doctype html><html lang="ko"><meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${saved?"즐겨찾기":"거리뷰 갤러리"} · 나물의 작업실</title>
  <style>
  *{box-sizing:border-box}body{margin:auto;padding:10px;max-width:1380px;background:#f2efe7;color:#252521;font:15px/1.5 system-ui,sans-serif}
  nav,header,article a{display:flex;align-items:center;justify-content:space-between;gap:6px}
  nav{padding:4px;background:#e1e7df;border-radius:14px}
  a{color:#24584b;text-decoration:none;font-weight:700;padding:11px 8px;border-radius:10px}
  nav a{flex:1;text-align:center}header a,nav [aria-current]{background:#24584b;color:white}
  header{margin:16px 0}h1{font-size:21px;margin:0}small,span{color:#526059;font-size:12px}span{white-space:nowrap}
  main{display:grid;gap:12px;grid-template-columns:minmax(0,1fr)}
  @media(min-width:432px){main{grid-template-columns:repeat(2,minmax(200px,1fr))}}
  @media(min-width:900px){main{grid-template-columns:repeat(3,minmax(200px,1fr))}}
  @media(min-width:1200px){main{grid-template-columns:repeat(5,minmax(200px,1fr))}iframe{height:230px}}
  article{background:white;border-radius:0 0 12px 12px}article a{flex-wrap:wrap}article a:hover{background:#e1e7df}
  article{position:relative;overflow:hidden}article a{position:absolute;inset:0;display:block}article a:hover{background:transparent;box-shadow:inset 0 0 0 3px #24584b}article a:focus-visible{outline:3px solid #24584b;outline-offset:-4px}article p{padding-top:38px}
  .themes{display:flex;gap:4px;flex-wrap:wrap}.themes a[aria-current]{background:#24584b;color:white}#more,#galleryEnd{display:block;margin:12px auto;text-align:center}
  iframe{display:block;border:0;width:100%;height:clamp(215px,28vw,345px)}p{padding:10px}
  article .preview-link{position:relative;display:grid;place-items:center;aspect-ratio:4/3;padding:0;background:#e1e7df;border-radius:0}
  article iframe{position:absolute;inset:0;width:100%;height:100%;border:0;pointer-events:none}
  article .preview-link{min-height:215px}
  article img{width:100%;height:100%;position:absolute;inset:0;object-fit:cover}
  #savedMore{margin:16px auto;padding:12px;border:0;background:#24584b;color:white;border-radius:12px}#savedMore:not([hidden]){display:block}
  article .photo-credit{position:static;display:block;font-size:11px;padding:4px 6px;overflow-wrap:anywhere}
  article:has(.google-credit) img{object-fit:contain;background:#202020}
  article .google-credit,article a.report{display:block;position:static;padding:3px 6px;background:#fff;color:#242424;font:12px/1.4 system-ui;text-align:right;overflow-wrap:anywhere}
  article a.report{text-decoration:underline;margin-left:auto;padding-inline:3px}
  .sources details{font-size:12px;color:#242424}
  .sources summary{cursor:pointer;padding:6px 2px;list-style:none;text-decoration:underline}
  .sources summary::-webkit-details-marker{display:none}
  .sources details div{position:absolute;left:4px;right:4px;bottom:100%;padding:8px;color:white;background:#16241bf5;border-radius:6px;overflow-wrap:anywhere}
  .sources{position:relative;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:2px}.sources .google-credit{text-align:left}.sources .report{flex:none;font-size:11px}
  .address{padding:7px 9px 10px;font-weight:650;font-size:14px;text-align:center;overflow-wrap:anywhere}
  .save{position:absolute;right:6px;top:6px;z-index:2;border:0;border-radius:50%;width:42px;height:42px;background:#fffc;color:#183d34;cursor:pointer;font-size:25px}
  .save[aria-pressed=true]{background:#24584b;color:#ffe090}
  nav a{padding-inline:1px;font-size:clamp(12px,3.6vw,15px)}
  body[data-embedded] nav,body[data-embedded] .themes{display:none}
  </style><body ${embedded ? "data-embedded" : ""}>
  <nav aria-label="배경 탐색기" class="modes"><a ${shots.length ? 'data-return' : ''} href="/background-finder/">찾기</a><a ${saved?'':'aria-current="page"'} href="?gallery=1">갤러리</a><a ${saved?'aria-current="page"':''} href="?gallery=1&amp;saved=1">즐겨찾기</a><a href="/background-finder/convert.html">AI 변환</a></nav>
  <p id="saveStatus" role="status" style="margin:0;padding:0"></p>
  <header ${saved?'style="display:none"':''} class="themes" aria-label="풍경 유형">
  <a href="?gallery=1">추천</a><a href="?gallery=1&amp;theme=coast">바닷가</a><a href="?gallery=1&amp;theme=historic">옛 거리</a><a href="?gallery=1&amp;theme=urban">도시 건물</a></header>
  <main>${cards}</main>
  ${saved ? '<button id="savedMore" hidden>더 보기</button>' : !shots.length || offset+10<shots.length ? '<a id="more" href="?gallery=1&amp;'+(shots.length ? "shots="+shots.join("~")+"&amp;"+context+"&amp;offset="+(offset+10)+(embedded ? "&amp;embedded=1" : "") : "theme="+theme+"&amp;prev="+group.join(","))+'">사진 더 보기</a>' : '<p id="galleryEnd" role="status">검색 결과를 모두 봤어요. <a data-return href="/background-finder/">찾기로 돌아가기</a></p>'}
  ${credit}<script nonce="${nonce}">if(typeof AbortSignal!=='undefined' && !AbortSignal.timeout){
  AbortSignal.timeout=function(ms){
    const controller=new AbortController();
    setTimeout(()=>controller.abort(),ms);
    return controller.signal;
  };
}
const more = document.querySelector('#more');
const grid = document.querySelector('main');
const queue = [];
let active = 0;
const MAX_STREET_PREVIEWS = 3;
const visible = new Set();
const playing = new Set();

function refreshStreetViews() {
  for (const card of playing) {
    if (card.dataset.state !== 'street') {
      playing.delete(card);
      continue;
    }
    if (visible.has(card)) continue;
    card.querySelector('.preview-link').replaceChildren('로드뷰 열기 ↗');
    playing.delete(card);
  }
  for (const card of visible) {
    if (playing.size >= MAX_STREET_PREVIEWS) break;
    if (card.dataset.state !== 'street' || !card.dataset.embed || playing.has(card)) continue;
    const frame = document.createElement('iframe');
    frame.title = 'Google 거리뷰 미리보기';
    frame.inert = true;
    frame.tabIndex = -1;
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    frame.src = card.dataset.embed;
    card.querySelector('.preview-link').replaceChildren(frame);
    playing.add(card);
  }
}

const visibleCards = new IntersectionObserver(entries => {
  for (const entry of entries) {
    const card = entry.target;
    if (!entry.isIntersecting) {
      visible.delete(card);
      continue;
    }
    visible.add(card);
    if (!card.dataset.state) {
      card.dataset.state = 'queued';
      queue.push(card);
    }
  }
  refreshStreetViews();
  loadPreviews();
});

function loadPreviews() {
  while (active < 3 && queue.length) {
    const card = queue.shift();
    if (!visible.has(card)) {
      delete card.dataset.state;
      continue;
    }
    if (consecutiveMissing >= 20 && more?.isConnected) {
      queue.unshift(card);
      break;
    }
    active++;
    card.dataset.state = 'loading';
    loadPreview(card).catch(() => false).then(async () => {
      if (card.dataset.state === 'photo') { consecutiveMissing=0; return; }
      if (!visible.has(card)) {
        delete card.dataset.state;
        return;
      }
      if (!await googleThumbnail(card).catch(() => false)) {
        card.dataset.state = 'street';
        if (card.dataset.tiles) card.querySelector('.preview-link').textContent = '미리보기 연결 실패 · 거리뷰 열기 ↗';
      }
    }).finally(() => {
      active--;
      refreshStreetViews();
      loadPreviews();
    });
  }
}

// Compact the grid so the next ranked result (or same gallery theme) fills the gap.
const skippedRoads = new Set();
let consecutiveMissing = 0;
function skipMissing(card) {
  const star = card.querySelector('.save');
  if (savedMore || star.getAttribute('aria-pressed') === 'true') {
    card.dataset.state = 'unavailable';
    card.querySelector('.preview-link').textContent = '300m 내 거리뷰 없음 · 지도 보기 ↗';
    return;
  }
  skippedRoads.add(card.dataset.road);
  visibleCards.unobserve(card);
  visible.delete(card);
  card.remove();
  consecutiveMissing++;
  if (!grid.childElementCount && !more?.isConnected) {
    statusLine.textContent = '검색 후보 300m 안에서 거리뷰를 찾지 못했어요.';
  }
  if (!more?.isConnected) return;
  if (consecutiveMissing >= 20) {
    observer.unobserve(more);
    more.textContent = '다른 후보 더 보기';
    return;
  }
  if (grid.childElementCount < 10) appendPhotos();
}

async function googleThumbnail(card) {
  if (!card.dataset.tiles || !visible.has(card)) return false;
  const response = await fetch('/api/street-thumbnail?'+card.dataset.query+'&heading='+card.dataset.tiles,
    {cache:'no-store', signal:AbortSignal.timeout(12000)});
  if (response.status === 429 || response.status === 403) {
    card.dataset.state = 'street';
    card.querySelector('.preview-link').textContent = response.status === 429
      ? '오늘 미리보기 한도 도달 · 거리뷰 열기 ↗' : '미리보기 차단 · 거리뷰 열기 ↗';
    return true;
  }
  if (response.status === 204) {
    skipMissing(card);
    return true;
  }
  if (response.status !== 200 || !response.headers.has('X-Report')) return false;
  const photo = new Image();
  photo.alt = 'Google 거리뷰';
  const url = URL.createObjectURL(await response.blob());
  try {
    photo.src = url;
    await photo.decode();
  } finally {
    URL.revokeObjectURL(url);
  }
  const report = document.createElement('a');
  report.href = decodeURIComponent(response.headers.get('X-Report'));
  report.className = 'report';
  report.target = '_blank';
  report.rel = 'noopener';
  report.textContent = '문제 신고';
  report.setAttribute('aria-label','이미지 문제 신고');
  const credit = document.createElement('small');
  credit.className = 'google-credit';
  credit.textContent = 'Google Maps';
  const details = document.createElement('details');
  const summary = document.createElement('summary');
  summary.textContent = '출처';
  const copyright = document.createElement('div');
  copyright.textContent = decodeURIComponent(response.headers.get('X-Credit'));
  details.append(summary,copyright);
  card.querySelector('.preview-link').replaceChildren(photo);
  card.querySelector('.sources').append(credit,details,report);
  const address = decodeURIComponent(response.headers.get('X-Address') || '');
  const label = card.querySelector('.address');
  if (address) label.textContent = address;
  const distance = Number(response.headers.get('X-Distance'));
  if (distance > 50) label.textContent += ' · 약 '+distance+'m 인근';
  consecutiveMissing = 0;
  card.dataset.state = 'photo';
  visibleCards.unobserve(card);
  visible.delete(card);
  return true;
}
async function loadPreview(card) {
  const response = await fetch('/api/roadview?'+card.dataset.query,{signal:AbortSignal.timeout(12000)});
  if (!response.ok) return;
  const {photos} = await response.json();
  const eligible = photos.filter(p => p.thumb?.startsWith('https://') &&
    typeof p.author === 'string' && p.author && p.source?.startsWith('https://') &&
    /^(cc[- ]by(?:[- ]sa)?(?:[- ]4[.]0)?|cc0(?:[- ]1[.]0)?)$/i.test(p.license || ''));
  for (const photo of eligible.slice(0,3)) {
    const img = new Image();
    img.alt = '주변 도로 사진';
    img.src = photo.thumb;
    try {
      await img.decode();
    } catch {
      continue;
    }
    card.querySelector('.preview-link').replaceChildren(img);
    const credit = document.createElement('a');
    credit.className = 'photo-credit';
    credit.href = photo.source;
    credit.target = '_blank';
    credit.rel = 'noopener';
    credit.textContent = photo.author+' · '+photo.provider+' · '+photo.license;
    card.querySelector('.sources').append(credit);
    if (/^(cc[- ]by(?:[- ]sa)?[- ]4[.]0|cc0(?:[- ]1[.]0)?)$/i.test(photo.license)) {
      const transfer=document.createElement('a');
      transfer.className='photo-credit';
      transfer.textContent='구도 캡처 · AI 변환';
      transfer.href='/background-finder/convert.html';
      transfer.target='_blank';
      transfer.rel='noopener';
      transfer.onclick=event=>{
        event.preventDefault();
        const key='photo-'+crypto.randomUUID();
        try {
          const {thumb,author,source,provider,license}=photo;
          sessionStorage.setItem(key,JSON.stringify({thumb,author,source,provider,license,time:Date.now()}));
          window.top.location.href=transfer.href+'#'+key;
        } catch { statusLine.textContent='이 브라우저에서는 사진을 넘길 수 없어요.'; }
      };
      card.querySelector('.sources').append(transfer);
    }
    card.dataset.state = 'photo';
    visibleCards.unobserve(card);
    visible.delete(card);
    return;
  }
}
const storageKey = 'namul.street.favorites.v1';
const savedMore = document.querySelector('#savedMore');
const statusLine = document.querySelector('#saveStatus');
function readSaved() {
  try {
    const items = JSON.parse(localStorage.getItem(storageKey) || '[]');
    if (!Array.isArray(items)) throw Error();
    return items.filter(item=>typeof item?.name==='string' && typeof item.shot==='string');
  } catch {
    statusLine.textContent = '이 브라우저에서는 즐겨찾기를 읽을 수 없어요.';
    return null;
  }
}
function mark(button,items) {
  const active = items.some(item=>item.shot===button.dataset.shot);
  button.textContent = active?'★':'☆';
  button.setAttribute('aria-pressed',String(active));
  button.setAttribute('aria-label',active?'즐겨찾기 해제':'즐겨찾기 추가');
}
function describe(items) {
  statusLine.textContent = items.length ? '이 기기에 저장한 장소 '+items.length+'곳' : '찾기나 갤러리에서 ☆을 눌러 저장해 보세요.';
}
grid.addEventListener('click',event=>{
  const button=event.target.closest('.save');
  if (!button) return;
  const items=readSaved();
  if (!items) return;
  const {shot,name}=button.dataset;
  const index=items.findIndex(item=>item.shot===shot);
  if (index<0) items.unshift({shot,name});
  else items.splice(index,1);
  try { localStorage.setItem(storageKey,JSON.stringify(items)); }
  catch { statusLine.textContent='저장 공간이나 브라우저 설정을 확인해 주세요.'; return; }
  mark(button,items);
  if (savedMore) {
    const card=button.closest('article');
    visibleCards.unobserve(card);
    visible.delete(card);
    playing.delete(card);
    card.remove();
    describe(items);
    if (!grid.childElementCount && items.length) showSaved();
  }
});
async function showSaved() {
  const items=readSaved();
  if (!items || savedMore.disabled) return;
  describe(items);
  const loaded=new Set([...grid.querySelectorAll('.save')].map(b=>b.dataset.shot));
  const rest=items.filter(item=>!loaded.has(item.shot));
  const page=rest.slice(0,10);
  savedMore.hidden=rest.length<=10;
  if (!page.length) return;
  savedMore.disabled=true;
  try {
    const query=new URLSearchParams({gallery:'1',shots:page.map(item=>item.shot).join('~'),
      regions:JSON.stringify(page.map(item=>item.name)),labels:page.map((_,i)=>i).join(',')});
    const response=await fetch('?'+query);
    if (!response.ok) throw Error();
    const parsed=new DOMParser().parseFromString(await response.text(),'text/html');
    const cards=parsed.querySelectorAll('main article');
    if (cards.length!==page.length) throw Error();
    grid.append(...cards);
    watchPreviews();
  } catch {
    statusLine.textContent='즐겨찾기를 불러오지 못했어요.';
    savedMore.textContent='다시 시도';
    savedMore.hidden=false;
  } finally { savedMore.disabled=false; }
}
if (savedMore) {
  savedMore.addEventListener('click',showSaved);
  showSaved();
}
function syncStars() {
  if (savedMore) return location.reload();
  const items=readSaved() || [];
  grid.querySelectorAll('.save').forEach(button=>mark(button,items));
}
window.addEventListener('storage',e=>{if(e.key===storageKey) syncStars()});
window.addEventListener('pageshow',e=>{if(e.persisted) syncStars()});
function watchPreviews() {
  const items=readSaved() || [];
  for(const card of grid.querySelectorAll('article:not([data-watched])')) {
    mark(card.querySelector('.save'),items);
    card.dataset.watched = '1';
    visibleCards.observe(card);
  }
}
watchPreviews();

const finder = new URL('/background-finder/', location.origin);
const referrer = document.referrer ? new URL(document.referrer) : null;
if (referrer?.origin === finder.origin && referrer.pathname === finder.pathname && history.length > 1) {
  document.addEventListener('click', event => {
    if (!event.target.closest('[data-return]') || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    history.back();
  });
}
let busy = false;
async function appendPhotos(event) {
  event?.preventDefault();
  if (busy || !more?.isConnected) return;
  if (event) {
    consecutiveMissing = 0;
    loadPreviews();
  }
  if (consecutiveMissing >= 20) return;
  busy = true;
  more.setAttribute('aria-busy','true');
  try {
    const response = await fetch(more.href,{cache:'no-store',signal:AbortSignal.timeout(10000)});
    if (!response.ok) throw Error('gallery');
    const page = new DOMParser().parseFromString(await response.text(),'text/html');
    const batch = page.querySelectorAll('main article');
    const next = page.querySelector('#more');
    if (!batch.length) throw Error('gallery');
    const seen = new Set([...grid.querySelectorAll('[data-road]')].map(card=>card.dataset.road));
    grid.append(...[...batch].filter(card=>!seen.has(card.dataset.road) && !skippedRoads.has(card.dataset.road)));
    watchPreviews();
    if (!next) {
      observer.disconnect();
      const end = page.querySelector('#galleryEnd');
      if (end) more.replaceWith(end);
      else more.remove();
      return;
    }
    more.href = next.getAttribute('href');
    more.textContent = '사진 더 보기';
    observer.unobserve(more);
    observer.observe(more);
  } catch {
    more.textContent = '다시 불러오기';
  } finally {
    busy = false;
    more.removeAttribute('aria-busy');
  }
}
const observer = new IntersectionObserver(entries=>{
  if(entries.some(entry=>entry.isIntersecting)) appendPhotos();
}, {rootMargin:'160px'});
if(more) observer.observe(more);
more?.addEventListener('click',appendPhotos);</script></body></html>`,
  {headers:{...galleryHeaders(recent),"content-security-policy":(embedded ? responseHeaders["content-security-policy"].replace("frame-ancestors 'none'", "frame-ancestors 'self'") : responseHeaders["content-security-policy"])+"; connect-src 'self'; img-src https: blob:; script-src 'nonce-"+nonce+"'"}});

}

export async function onRequestGet({ request, env }) {
  const u = new URL(request.url),
    q = u.searchParams;
  let street, next;
  const recent = (request.headers.get("cookie")?.match(/(?:^|; *)streetRecent=([0-9.]+)/)?.[1] || "")
    .split(".").filter(Boolean).slice(0,100).map(Number).filter(i=>roads[i]);
  if (q.get("gallery") === "1") {
    const value = q.get("theme");
    const theme = Object.hasOwn(scenic,value) ? value : "";
    if (!q.has("spot")) {
      const previous = (q.get("prev") || "").slice(0,160).split(",")
        .filter(token => /^\d{1,5}-\d{1,3}$/.test(token))
        .map(token => Number(token.split("-")[0])).filter(id => roads[id]);
      return galleryGrid(env, [...new Set([...previous,...recent])], theme, q);
    }
    const raw = q.get("spot");
    const valid = /^\d{1,5}-\d{1,3}$/.test(raw) && roads[Number(raw.split("-")[0])];
    const token = valid ? raw : draw(recent,new Set());
    if(valid) recent.unshift(Number(raw.split("-")[0]));
    street = point(token);
    next = draw([...recent],new Set([street[0]]),theme);
    ["lat","lon","heading","pitch","fov"].forEach((key,i) =>
      q.set(key, [street[1],street[2],street[3],0,90][i]));
  }
  const num = (k, min, max, fallback) => {
    const s = q.get(k);
    if (s === null) return fallback;
    return s.trim() && Number.isFinite(+s) && +s >= min && +s <= max ? +s : NaN;
  };
  const lat = num("lat", -85, 85, NaN),
    lon = num("lon", -180, 180, NaN),
    heading = num("heading", 0, 360, null),
    pitch = num("pitch", -90, 90, 0),
    fov = num("fov", 10, 110, 90);
  if ([lat, lon, heading, pitch, fov].some(Number.isNaN))
    return new Response("촬영 위치 또는 방향을 확인하세요.", {
      status: 400,
      headers: responseHeaders,
    });
  const location = lat.toFixed(6) + "," + lon.toFixed(6);
  const settings = { pitch, fov: Math.min(fov, 100) };
  if (heading !== null) settings.heading = heading;
  const external =
    "https://www.google.com/maps/@?" +
    new URLSearchParams({
      api: 1,
      map_action: "pano",
      viewpoint: location,
      ...settings,
    });
  const map =
    "https://www.google.com/maps/search/?" +
    new URLSearchParams({ api: 1, query: location });
  const korea = lat >= 33 && lat <= 39 && lon >= 124 && lon <= 132;
  const nearby = korea ? '<a href="https://map.kakao.com/link/roadview/'+location+'" target="_blank" rel="noopener">카카오 로드뷰 ↗</a><a href="https://map.naver.com/p/search/'+encodeURIComponent(location)+'" target="_blank" rel="noopener">네이버 지도 ↗</a>' : "";
  const embed = env.GOOGLE_MAPS_EMBED_KEY;
  const m = embed
    ? await metadata(location, env.GOOGLE_STREETVIEW_METADATA_KEY)
    : { status: "UNCONFIGURED" };
  let message = "Google 촬영 여부를 확인하지 못했습니다. 화면이 비면 다른 지도에서 주변 도로를 확인하세요.",
    frame = "";
  if (!embed)
    message =
      "사이트 내 뷰어 연결 전입니다. Google 지도에서 거리뷰를 열어 확인하세요.";
  else if (m.status === "EMPTY")
    message =
      "이 지점 근처에서 Google 거리뷰를 찾지 못했습니다. 지도에서 인근 도로를 확인하세요.";
  else {
    const params = new URLSearchParams({ key: embed, location, radius:300, ...settings });
    if (m.status === "OK") {
      params.set("pano", m.id);
      const meters = Math.round(
        Math.hypot(
          (m.lat - lat) * 111320,
          (m.lon - lon) * 111320 * Math.cos((lat * Math.PI) / 180),
        ),
      );
      message =
        "Google 거리뷰 확인 · 추천 지점에서 약 " +
        meters +
        "m" +
        (m.date ? " · 촬영 " + m.date : "") +
        (m.credit ? " · " + m.credit : "");
    } else if (m.status === "ERROR")
      message = "촬영 정보 조회 실패 · 아래 뷰어에서 직접 확인하세요.";
    const src = "https://www.google.com/maps/embed/v1/streetview?" + params;
    frame =
      '<iframe title="Google 스트리트 뷰" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" src="' +
      escapeHtml(src) +
      '"></iframe>';
  }
  if (street) return new Response(
    `<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <title>거리뷰 갤러리 · 나물의 작업실</title>
    <style>*{box-sizing:border-box}body{margin:auto;padding:12px;max-width:1280px;background:#f2efe7;color:#252521;font:15px/1.5 system-ui,sans-serif}
    .modes{display:flex;gap:5px;padding:4px;background:#e1e7df;border-radius:14px;margin:12px 0}
.modes a{flex:1;text-align:center;font-weight:700;padding:11px 4px;border-radius:11px;text-decoration:none;color:#24584b;background:transparent}
.modes a[aria-current]{background:#24584b;color:white}
    header{display:flex;align-items:center;justify-content:space-between;gap:6px;margin:12px 0}
    h1{font-size:clamp(17px,4vw,26px);margin:0}small{color:#526059}
    header a{background:#24584b;color:white;padding:12px;border-radius:12px;white-space:nowrap;text-decoration:none;font-weight:bold}
    iframe{display:block;width:100%;height:68vh;height:calc(100dvh - 225px);min-height:275px;border:0}
    footer{padding:10px 0}footer a{color:#24584b}</style>
    <body><nav class="modes" aria-label="배경 탐색기"><a href="/background-finder/">찾기</a><a aria-current="page" href="/api/google-view?gallery=1">갤러리</a></nav>
    <header><div><small><a href="?gallery=1" style="background:none;color:#24584b;padding:0">← 격자 보기</a></small><h1>${street[0]}</h1></div>
    <a href="?gallery=1&amp;spot=${next}">다음 장소 →</a></header>
    ${frame || '<p>'+escapeHtml(message)+'</p>'}
    <footer>${nearby}<a href="${escapeHtml(external)}" target="_blank" rel="noopener">Google 거리뷰 열기 ↗</a>
    <br><small>${frame && m.status !== "UNCONFIGURED" ? escapeHtml(message) : "가까운 도로가 표시될 수 있어요. 화면이 비면 다음 장소를 눌러 주세요."}</small></footer>${credit}</body></html>`,
    { headers: galleryHeaders(recent) },
  );
  return new Response(
    `<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>거리뷰 · 나물의 작업실</title>
 <style>*{box-sizing:border-box}body{margin:auto;padding:16px;max-width:1440px;background:#f2efe7;color:#252521;font:15px/1.6 system-ui,sans-serif}h1{margin:8px 0;font-size:23px}small{display:block;color:#505850}p{margin:10px 0}iframe{display:block;width:100%;height:65vh;min-height:260px;border:0;border-radius:10px;background:white}nav{display:flex;flex-wrap:wrap;gap:10px;margin:14px 0}a{color:white;background:#24584b;text-decoration:none;padding:10px 14px;border-radius:8px}a+a{color:#24584b;background:white}</style>
 <body><small>나물의 작업실 · 촬영 지점</small><h1>${escapeHtml(q.get("area")?.trim().slice(0,80) || "Google 스트리트 뷰")}</h1>
 <small>${location}${heading === null ? "" : " · 방향 " + heading + "°"} · 화각 ${settings.fov}°</small>
 <p>${escapeHtml(message)}</p>
 <nav>${nearby}<a href="${escapeHtml(external)}">Google 거리뷰 열기 ↗</a><a href="${escapeHtml(map)}">Google 지도에서 위치 보기 ↗</a></nav>${frame}
 <small>실제 촬영 위치와 방향은 추천 구도와 다를 수 있습니다. 이 탭을 닫으면 검색 결과로 돌아갑니다.</small></body></html>`,
    { headers: responseHeaders },
  );
}
