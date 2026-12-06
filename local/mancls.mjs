// 로컬 서버를 부르는 한 줄 도구. 의존성 없음.
//   node local/mancls.mjs status
//   node local/mancls.mjs export [--which both|t|n] [--out 폴더]
//   node local/mancls.mjs make "스토리" [--cuts 12] [--model haiku|sonnet] [--provider claude|codex] [--headless] [--out 폴더]
// 서버 주소: MANCLS_URL (기본 http://127.0.0.1:8765). 토큰: MANCLS_TOKEN 또는 local/config.json 의 token.
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const base = (process.env.MANCLS_URL || 'http://127.0.0.1:8765').replace(/\/$/, '');
let token = String(process.env.MANCLS_TOKEN || '');
if (!token) { try { token = String(JSON.parse(await fs.readFile(path.join(root, 'local', 'config.json'), 'utf8')).token || ''); } catch {} }
const headers = {'X-Mancls-Preview': '1', ...(token ? {Authorization: 'Bearer ' + token} : {})};

const argv = process.argv.slice(2);
const cmd = argv[0];
const flags = {}, rest = [];
for (let i = 1; i < argv.length; i++) {
  const a = argv[i];
  if (a === '--headless') flags.headless = true;
  else if (a.startsWith('--')) flags[a.slice(2)] = argv[++i];
  else rest.push(a);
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
  console.log(saved.length ? '저장한 파일 ' + saved.length + '개 → ' + dir : '저장한 파일이 없어요.');
  for (const f of saved) console.log('  ' + f);
}

if (cmd === 'status') {
  showHealth(await apiJson('/api/health'));
  const list = (await apiJson('/api/jobs')).jobs.slice(0, 5);
  if (list.length) { console.log('최근 작업:'); for (const j of list) console.log('  ' + j.id + '  ' + j.type + '  ' + j.status); }
} else if (cmd === 'export') {
  const which = flags.which || 'both';
  if (!['both', 't', 'n'].includes(which)) die('--which 는 both, t, n 중 하나예요.');
  const {job, id} = await runJob('export-strips', {which}, !!flags.headless);
  const {dir, saved} = await saveFiles(id, job.result, flags.out);
  report(job.result, dir, saved);
} else if (cmd === 'make') {
  const story = rest.join(' ').trim();
  if (!story) die('스토리를 따옴표로 묶어 주세요. 예: node local/mancls.mjs make "용사가 길을 잃는다" --cuts 12');
  if (story.length > 8000) die('스토리는 8000자까지예요.');
  const cuts = flags.cuts == null ? 12 : Number(flags.cuts);
  if (!Number.isInteger(cuts) || cuts < 8 || cuts > 150) die('--cuts 는 8~150 사이 정수예요.');
  const provider = flags.provider || 'claude';
  if (!['claude', 'codex'].includes(provider)) die('--provider 는 claude 또는 codex예요.');
  const model = String(flags.model || 'haiku').toLowerCase();
  if (/opus/.test(model)) die('opus는 한도를 많이 써서 쓸 수 없어요. sonnet 또는 haiku를 골라 주세요.');
  if (provider === 'claude' && !['sonnet', 'haiku'].includes(model)) die('--model 은 sonnet 또는 haiku 만 쓸 수 있어요.');
  const {job, id} = await runJob('build-conti', {story, cuts, provider, model, export: true}, !!flags.headless);
  const {dir, saved} = await saveFiles(id, job.result, flags.out);
  report(job.result, dir, saved);
} else {
  console.log('사용법:\n  node local/mancls.mjs status\n  node local/mancls.mjs export [--which both|t|n] [--out 폴더] [--headless]\n  node local/mancls.mjs make "스토리" [--cuts 12] [--model sonnet|haiku] [--provider claude|codex] [--headless] [--out 폴더]');
  process.exitCode = cmd ? 1 : 0;
}
