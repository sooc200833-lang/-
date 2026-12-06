// 로컬 서버를 부르는 한 줄 도구. 의존성 없음.
//   node local/mancls.mjs status
//   node local/mancls.mjs export [--which both|t|n] [--out 폴더]
//   node local/mancls.mjs export --layers [--border] [--no-originals] [--part n] [--out 폴더]   (레이어 PSD)
//   node local/mancls.mjs make "스토리" [--cuts 12] [--model haiku|sonnet] [--provider claude|codex] [--headless] [--out 폴더]
//   node local/mancls.mjs idea "스토리" | cast | conti [--from n] [--export] | show | cut rewrite|set|insert|delete | bgs [검색어]  (자세한 건 인자 없이 실행)
// 서버 주소: MANCLS_URL (기본 http://127.0.0.1:8765). 토큰: MANCLS_TOKEN 또는 local/config.json 의 token.
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const base = (process.env.MANCLS_URL || 'http://127.0.0.1:8765').replace(/\/$/, '');
let token = String(process.env.MANCLS_TOKEN || '');
if (!token) { try { token = String(JSON.parse(await fs.readFile(path.join(root, 'local', 'config.json'), 'utf8')).token || ''); } catch {} }
const headers = {'X-Mancls-Preview': '1', ...(token ? {Authorization: 'Bearer ' + token} : {})};

const BOOL = new Set(['headless','json','replace','no-export','export','scr','glasses','layers','border','no-originals']);
const MULTI = new Set(['char']);
const argv = process.argv.slice(2);
const cmd = argv[0];
const flags = {}, rest = [];
for (let i = 1; i < argv.length; i++) {
  const a = argv[i];
  if (a.startsWith('--')) {
    const k = a.slice(2);
    if (BOOL.has(k)) flags[k] = true;
    else if (MULTI.has(k)) (flags[k] ||= []).push(argv[++i] ?? '');
    else flags[k] = argv[++i];
  } else rest.push(a);
}
const die = (msg, code = 1) => { console.error(msg); process.exit(code); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function api(p, opt = {}) {
  let r;
  try { r = await fetch(base + p, {...opt, headers: {...headers, ...(opt.body ? {'Content-Type': 'application/json'} : {}), ...(opt.headers || {})}}); }
  catch { die('서버에 연결하지 못했어요(' + base + '). 먼저 node local-preview.mjs 로 서버를 켜 주세요.'); }
  return r;
}
async function apiJson(p, opt) {
  const r = await api(p, opt);
  const text = await r.text(); let data; try { data = JSON.parse(text); } catch {}
  if (r.status === 401) die('토큰이 필요해요. MANCLS_TOKEN 환경변수나 local/config.json 의 token 을 확인해 주세요.');
  if (!r.ok) die('오류 ' + r.status + ': ' + (data?.error || text.slice(0, 200)));
  return data;
}
const post = (p, body) => apiJson(p, {method: 'POST', body: JSON.stringify(body ?? {})});

function showHealth(h) {
  const v = h.viewers || {};
  console.log('서버: ' + base + '  데이터: ' + h.data);
  console.log('열린 화면 ' + (v.count ?? 0) + '개 (보이는 것 ' + (v.visible ?? 0) + ', 작업용 ' + (v.worker ?? 0) + ', 콘티 탭 ' + (v.contiShown ?? 0) + ')'
    + (v.lastSeen ? ', 마지막 소식 ' + Math.round((Date.now() - v.lastSeen) / 1000) + '초 전' : ''));
  console.log('헤드리스 작업 화면: ' + (h.worker?.running ? '실행 중(pid ' + h.worker.pid + ')' : '꺼져 있음'));
}

async function runJob(type, args, headless, attempt = 0) {
  let h = await apiJson('/api/health');
  if (!h.viewers?.count) {
    if (headless) {
      console.log('열린 화면이 없어 헤드리스 작업 화면을 켜는 중...');
      const w = await post('/api/worker/start');
      console.log(w.already ? '이미 켜져 있어요.' : '켰어요(pid ' + w.worker.pid + ').');
      for (let i = 0; i < 40 && !h.viewers?.count; i++) { await sleep(1000); h = await apiJson('/api/health'); }
      if (!h.viewers?.count) console.log('아직 화면 소식이 없어요. 일단 작업을 등록하고 기다려요.');
    } else console.log('열린 사전 화면이 없어요. node local-preview.mjs --open 으로 화면을 열거나 --headless 를 붙여 다시 실행해 주세요. 일단 등록하고 기다려요.');
  }
  const job = await post('/api/jobs', {type, args});
  if (job.notice && !headless) console.log(job.notice);
  console.log('작업 ' + job.id + ' 등록 (' + type + ')');
  let lastProgress = '', status = job.status, misses = 0;
  const started = Date.now();
  while (Date.now() - started < 30 * 60 * 1000) {
    const r = await api('/api/jobs/' + job.id + '?wait=55').catch(() => null);
    if (!r || !r.ok) { if (++misses > 3) die('작업 상태를 읽지 못했어요.'); await sleep(2000); continue; }
    misses = 0;
    const j = await r.json();
    if (j.progress && j.progress !== lastProgress) { lastProgress = j.progress; console.log('  ' + j.progress); }
    if (j.status !== status) { status = j.status; if (status === 'running') console.log('  화면이 작업을 시작했어요.'); }
    if (j.status === 'done') return {job: j, id: job.id};
    if (j.status === 'error') {
      if (attempt < 1 && /Failed to fetch|NetworkError|Load failed/i.test(String(j.error || ''))) { console.log('  화면 쪽 연결이 잠깐 끊겼어요(' + j.error + '). 한 번 다시 시도해요.'); await sleep(3000); return runJob(type, args, headless, attempt + 1); }
      die('작업 실패: ' + (j.error || '알 수 없는 오류'));
    }
  }
  die('30분이 지나도 끝나지 않아 기다리기를 그만뒀어요. 작업 번호: ' + job.id);
}

async function saveFiles(id, result, outOpt) {
  const files = Array.isArray(result?.files) ? result.files : [];
  const dir = path.resolve(outOpt || path.resolve(root, String((await apiJson('/api/health')).data || 'local/data'), 'out', id));
  await fs.mkdir(dir, {recursive: true});
  const saved = [];
  for (const f of files) {
    if (typeof f !== 'string' || !/^[A-Za-z0-9_.-]{1,80}$/.test(f) || f.startsWith('.') || f.includes('..')) { console.log('건너뜀(이름이 이상해요): ' + f); continue; }
    const r = await api('/api/art/' + encodeURIComponent(f));
    if (!r.ok) { console.log('가져오지 못함: ' + f + ' (' + r.status + ')'); continue; }
    const file = path.join(dir, f);
    await fs.writeFile(file, Buffer.from(await r.arrayBuffer()));
    saved.push(file);
  }
  return {dir, saved};
}

function report(result, dir, saved) {
  if (result?.cuts != null) console.log('컷 ' + result.cuts + '개' + (result.parts != null ? ', 조각 ' + result.parts + '개' : ''));
  if (result?.boardHash) console.log('콘티 해시: ' + result.boardHash + '  (파일: local/data/boards/current.json)');
  for (const w of result?.warn || []) console.log('주의: ' + w);
  console.log(saved.length ? '저장한 파일 ' + saved.length + '개 → ' + dir : '저장한 파일이 없어요.');
  for (const f of saved) console.log('  ' + f);
}

const checkModel = provider => {
  const model = String(flags.model || 'haiku').toLowerCase();
  if (/opus/.test(model)) die('opus는 한도를 많이 써서 쓸 수 없어요. sonnet 또는 haiku를 골라 주세요.');
  if (provider === 'claude' && !['sonnet', 'haiku'].includes(model)) die('--model 은 sonnet 또는 haiku 만 쓸 수 있어요.');
  return model;
};
const getProvider = () => {
  const provider = flags.provider || 'claude';
  if (!['claude', 'codex'].includes(provider)) die('--provider 는 claude 또는 codex예요.');
  return provider;
};
const intArg = (v, name, min, max) => {
  const n = Number(v);
  if (v == null || v === '' || !Number.isInteger(n) || n < min || n > max) die(name + ' 는 ' + min + '~' + max + ' 사이 정수예요.');
  return n;
};
async function readJsonFile(p, what) {
  try { return JSON.parse(await fs.readFile(path.resolve(p), 'utf8')); } catch (e) { die(what + ' 파일을 읽지 못했어요(' + p + '): ' + e.message); }
}
// "민지:hair=단발,outfit=교복,glasses" -> {name, hair, outfit, glasses:true}
function parseChar(spec) {
  const i = spec.indexOf(':');
  const name = (i < 0 ? spec : spec.slice(0, i)).trim();
  if (!name) die('--char 는 "이름:hair=단발,outfit=교복,glasses" 모양이에요.');
  const p = {name};
  if (i >= 0) for (const part of spec.slice(i + 1).split(',')) {
    const t = part.trim(); if (!t) continue;
    const j = t.indexOf('=');
    const k = (j < 0 ? t : t.slice(0, j)).trim(), v = j < 0 ? '' : t.slice(j + 1).trim();
    if (['glasses', 'dark'].includes(k)) p[k] = !/^(0|false|no|아니|꺼)/i.test(v);
    else if (['role', 'hair', 'color', 'outfit', 'build'].includes(k)) p[k] = v;
    else die('--char 에서 모르는 항목이에요: ' + k + ' (role hair color outfit build glasses dark)');
  }
  return p;
}
async function getCast() {
  let cast;
  if (flags.cast) { cast = await readJsonFile(flags.cast, 'cast'); if (!Array.isArray(cast)) die('cast 파일은 배열이어야 해요.'); }
  if (flags.char) cast = [...(cast || []), ...flags.char.map(parseChar)];
  if (cast && cast.length > 12) die('인물은 12명까지예요.');
  return cast;
}
function getBg() {
  const v = flags.bg;
  if (v == null) return undefined;
  if (v === 'auto') return 'auto';
  if (/^[A-Za-z0-9_-]{1,40}$/.test(v)) return {'1': v};   // 한 장면짜리 지정: 1번 장면
  die('--bg 는 auto 또는 배경 아이디(예: s004)예요. 장면별 지정은 --spec 파일을 쓰세요.');
}
function storyArg() {
  const story = rest.join(' ').trim();
  if (!story) die('스토리를 따옴표로 묶어 주세요. 예: node local/mancls.mjs ' + cmd + ' "용사가 길을 잃는다" --cuts 12');
  if (story.length > 8000) die('스토리는 8000자까지예요.');
  return story;
}
function printResult(result) {
  if (flags.json) { console.log(JSON.stringify(result ?? {}, null, 2)); return; }
  if (result?.cuts != null) console.log('컷 ' + result.cuts + '개' + (result.parts != null ? ', 조각 ' + result.parts + '개' : ''));
  if (result?.changed?.length) console.log('바뀐 컷: ' + result.changed.join(', '));
  if (result?.cast?.length) console.log('인물: ' + result.cast.join(', '));
  if (Array.isArray(result?.scenes)) for (const [i, s] of result.scenes.entries()) console.log('  장면 ' + (i + 1) + ': ' + s.a + '~' + s.b + '컷 ' + (s.sum || '') + (s.place ? ' [' + s.place + ']' : '') + (s.set ? ' 배경 ' + s.set : ''));
  for (const w of result?.warn || []) console.log('주의: ' + w);
  if (result?.boardHash) console.log('콘티 해시: ' + result.boardHash + '  (파일: local/data/boards/current.json)');
}
// 콘티를 바꾸는 작업: 실행하고 결과를 보여 준다. 그림이 있으면 저장.
async function simpleJob(type, args) {
  const {job, id} = await runJob(type, args, !!flags.headless);
  printResult(job.result);
  if (job.result?.files?.length) { const {dir, saved} = await saveFiles(id, job.result, flags.out); if (!flags.json) report({}, dir, saved); }
}
const clip = (v, n) => { const t = String(v ?? '').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1) + '…' : t; };

if (cmd === 'status') {
  showHealth(await apiJson('/api/health'));
  const list = (await apiJson('/api/jobs')).jobs.slice(0, 5);
  if (list.length) { console.log('최근 작업:'); for (const j of list) console.log('  ' + j.id + '  ' + j.type + '  ' + j.status); }
} else if (cmd === 'export') {
  if (flags.layers) {
    if (flags.which != null) die('--layers 와 --which 는 함께 쓸 수 없어요.');
    const args = {border: !!flags.border, originals: !flags['no-originals']};
    if (flags.part != null) args.part = intArg(flags.part, '--part', 1, 50);
    const {job, id} = await runJob('export-psd', args, !!flags.headless);
    const {dir, saved} = await saveFiles(id, job.result, flags.out);
    report(job.result, dir, saved);
  } else {
    const which = flags.which || 'both';
    if (!['both', 't', 'n'].includes(which)) die('--which 는 both, t, n 중 하나예요.');
    const {job, id} = await runJob('export-strips', {which}, !!flags.headless);
    const {dir, saved} = await saveFiles(id, job.result, flags.out);
    report(job.result, dir, saved);
  }
} else if (cmd === 'make') {
  const story = storyArg();
  const cuts = flags.cuts == null ? 12 : Number(flags.cuts);
  if (!Number.isInteger(cuts) || cuts < 8 || cuts > 150) die('--cuts 는 8~150 사이 정수예요.');
  const provider = getProvider(), model = checkModel(provider);
  const args = {story, cuts, provider, model, export: !flags['no-export']};
  const cast = await getCast(); if (cast) args.cast = cast;
  const bg = getBg(); if (bg !== undefined) args.bg = bg;
  if (flags.spec) Object.assign(args, await readJsonFile(flags.spec, 'spec'), {story, cuts, provider, model, export: args.export});   // spec 파일은 bg 등 추가 값만, 핵심 값은 명령줄이 이긴다
  const {job, id} = await runJob('build-conti', args, !!flags.headless);
  printResult(job.result);
  const {dir, saved} = await saveFiles(id, job.result, flags.out);
  if (!flags.json) report({}, dir, saved);
} else if (cmd === 'idea') {
  const story = storyArg();
  const cuts = flags.cuts == null ? 12 : Number(flags.cuts);
  if (!Number.isInteger(cuts) || cuts < 8 || cuts > 150) die('--cuts 는 8~150 사이 정수예요.');
  const provider = getProvider(), model = checkModel(provider);
  const args = {story, cuts, provider, model}; const bg = getBg(); if (bg !== undefined) args.bg = bg;
  await simpleJob('conti-idea', args);
} else if (cmd === 'cast') {
  const cast = await getCast();
  if (!cast || !cast.length) die('인물을 --char "민지:hair=단발,glasses" 또는 --cast cast.json 으로 알려 주세요.');
  await simpleJob('conti-cast', {cast, replace: !!flags.replace});
} else if (cmd === 'conti') {
  const provider = getProvider(), model = checkModel(provider);
  const args = {provider, model, export: !!flags.export};
  if (flags.from != null) args.from = intArg(flags.from, '--from', 1, 150);
  await simpleJob('conti-write', args);
} else if (cmd === 'show') {
  const id = flags.board || 'current';
  if (!/^[A-Za-z0-9_-]{1,60}$/.test(id)) die('--board 아이디 형식이 아니에요.');
  const board = await apiJson('/api/boards/' + id);
  const cuts = Array.isArray(board?.cuts) ? board.cuts : [];
  if (flags.cut != null) {
    const n = intArg(flags.cut, '--cut', 1, 150);
    const c = cuts.find((x, i) => (x.n ?? i + 1) === n);
    if (!c) die(n + '번 컷이 없어요(컷 ' + cuts.length + '개).');
    console.log(JSON.stringify(c, null, 2));
  } else if (flags.json) console.log(JSON.stringify(board, null, 2));
  else {
    console.log('콘티 ' + id + ': ' + cuts.length + '컷' + (board.title ? ' · ' + board.title : ''));
    cuts.forEach((c, i) => console.log([c.n ?? i + 1, c.k || c.ang || '', (Array.isArray(c.who) ? c.who.join(',') : c.who) || '', clip(c.scr, 40), clip(c.line || c.nar, 30), c.set || ''].join('|')));
  }
} else if (cmd === 'cut') {
  const sub = rest[0];
  if (sub === 'rewrite') {
    const n = intArg(rest[1], '컷 번호', 1, 150), note = rest.slice(2).join(' ').trim();
    if (note.length > 1000) die('메모는 1000자까지예요.');
    const provider = getProvider(), model = checkModel(provider);
    await simpleJob('cut-rewrite', {n, note, provider, model});
  } else if (sub === 'set') {
    const n = intArg(rest[1], '컷 번호', 1, 150), fields = {};
    const ALLOW = ['k', 'ang', 'scr', 'line', 'nar', 'who', 'wp', 'set', 'size', 'focus', 'flash', 'silent', 'hook', 's3lock'];
    for (const kv of rest.slice(2)) {
      const j = kv.indexOf('=');
      if (j < 1) die('k=값 모양으로 써 주세요: ' + kv);
      const k = kv.slice(0, j), v = kv.slice(j + 1);
      if (!ALLOW.includes(k)) die('고칠 수 없는 필드예요: ' + k + ' (' + ALLOW.join(' ') + ')');
      if (k === 'who') { fields.who = v.split(',').map(x => x.trim()).filter(Boolean); if (fields.who.length > 3) die('who는 3명까지예요.'); }
      else if (['flash', 'silent', 'hook', 's3lock'].includes(k)) fields[k] = !/^(0|false|no|꺼)?$/i.test(v);
      else fields[k] = v;
    }
    if (!Object.keys(fields).length) die('고칠 값을 k=값 으로 알려 주세요. 예: cut set 3 line="안녕" k=cu');
    await simpleJob('cut-set', {n, fields});
  } else if (sub === 'insert') {
    const at = intArg(rest[1], 'AT', 0, 150), args = {at};
    if (flags.count != null) args.count = intArg(flags.count, '--count', 1, 10);
    const spec = flags.spec ? await readJsonFile(flags.spec, 'spec') : {};
    if (flags.scr) spec.scr = rest.slice(2).join(' ').trim() || spec.scr;
    if (Object.keys(spec).length) args.spec = spec;
    await simpleJob('cut-insert', args);
  } else if (sub === 'delete') {
    await simpleJob('cut-delete', {n: intArg(rest[1], '컷 번호', 1, 150)});
  } else die('cut 하위 명령: rewrite N "메모" | set N k=v… | insert AT [--count n] [--scr 화면글] | delete N');
} else if (cmd === 'bgs') {
  const file = path.join(root, 'dictionary_step_7_5_fast_gemini.html');
  let html; try { html = await fs.readFile(file, 'utf8'); } catch { die('사전 파일을 읽지 못했어요: ' + file); }
  const grab = name => { const m = html.match(new RegExp('var ' + name + '=(\\[.*\\]);')); if (!m) return []; try { return JSON.parse(m[1].replace(/'/g, '"')); } catch { return []; } };
  const q = rest.join(' ').trim().toLowerCase();
  const rows = [...grab('D3_SETS').map(r => [r[0], r[1], '기본 배경']), ...grab('D3_PACK').map(r => [r[0], r[1], r[2]])]
    .filter(r => !q || r.join(' ').toLowerCase().includes(q));
  if (!rows.length) console.log('맞는 배경이 없어요.');
  for (const r of rows) console.log(r[0] + '  ' + r[1] + '  (' + r[2] + ')');
  console.log('(배경 없음은 none, 자동은 auto)');
} else {
  console.log(`사용법:
  node local/mancls.mjs status
  node local/mancls.mjs export [--which both|t|n] [--out 폴더] [--headless]
  node local/mancls.mjs export --layers [--border] [--no-originals] [--part 1~50] [--out 폴더] [--headless]   (레이어 PSD, --which와 함께 불가)
  node local/mancls.mjs make "스토리" [--cuts 12] [--char "민지:hair=단발,outfit=교복,glasses"]... [--cast cast.json] [--bg auto|s004] [--spec spec.json] [--no-export] [--model sonnet|haiku] [--provider claude|codex] [--headless] [--json] [--out 폴더]
  node local/mancls.mjs idea "스토리" [--cuts 12] [--bg auto]      (장면 뼈대만)
  node local/mancls.mjs cast --char "이름:..." [--cast cast.json] [--replace]
  node local/mancls.mjs conti [--from n] [--export]                (컷 글 쓰기)
  node local/mancls.mjs show [--board current] [--cut n] [--json]
  node local/mancls.mjs cut rewrite N "메모" | cut set N k=값… | cut insert AT [--count n] [--scr 화면글] | cut delete N
  node local/mancls.mjs bgs [검색어]
  (AI 작업 모델은 기본 haiku, opus는 거절)`);
  process.exitCode = cmd ? 1 : 0;
}
