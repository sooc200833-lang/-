// 로컬 서버 API 자동 시험. 의존성 없음.
// 사용: node local/test-api.mjs [주소(기본 http://127.0.0.1:8765)] [--force]
// 반드시 임시 데이터 폴더로 켠 서버에서만 돌린다:
//   $env:MANCLS_DATA_DIR="$env:TEMP\mancls-test"; $env:MANCLS_PREVIEW_PORT=8767; node local-preview.mjs
// 건드리는 콘티는 `_selftest` 하나뿐이다.
const args = process.argv.slice(2);
const force = args.includes('--force');
const base = (args.find((a, i) => !a.startsWith('--') && args[i - 1] !== '--token') || 'http://127.0.0.1:8765').replace(/\/$/, '');
const ti = args.indexOf('--token'), token = ti >= 0 ? args[ti + 1] : '';   // 토큰을 켠 서버에는 --token 값을 준다
const auth = token ? {Authorization: 'Bearer ' + token} : {};
const H = {'X-Mancls-Preview': '1'};
let fail = 0;
const ok = (cond, name, extra) => { console.log((cond ? '✓ ' : '✗ ') + name + (cond ? '' : '  ' + (extra ?? ''))); if (!cond) fail++; };
const req = async (path, opt = {}) => {
  const r = await fetch(base + path, {...opt, headers: {...(opt.noHeader ? {} : H), ...(opt.noAuth ? {} : auth), ...(opt.headers || {})}});
  const text = await r.text(); let data; try { data = JSON.parse(text); } catch {}
  return {status: r.status, headers: r.headers, text, data};
};
const put = (id, body, headers = {}) => req('/api/boards/' + id, {method: 'PUT', headers: {'Content-Type': 'application/json', ...headers}, body: typeof body === 'string' ? body : JSON.stringify(body)});

const health = await req('/api/health').catch(e => { console.log('✗ 서버에 연결 못 했어요: ' + e.message); process.exit(1); });
const dataDir = String(health.data?.data ?? '').replace(/\\/g, '/');
if (!force && (dataDir === 'local/data' || dataDir === '')) {
  console.log('중단: 이 서버는 실제 데이터 폴더(' + (dataDir || '?') + ')를 쓰고 있어요.');
  console.log('임시 폴더로 서버를 다시 켜 주세요: $env:MANCLS_DATA_DIR="$env:TEMP\\mancls-test"; node local-preview.mjs');
  console.log('(`_selftest` 콘티만 건드리지만, 정말 괜찮으면 --force)');
  process.exit(2);
}
ok(health.status === 200 && health.data?.ok === true, 'health 200', health.status);
ok((await req('/api/health', {noHeader: true})).status === 403, '머리글 없으면 403');
ok((await req('/api/health', {headers: {Origin: 'http://evil.example'}})).status === 403, '다른 Origin이면 403');

const doc = {title: '자체시험', cuts: [{n: 1}, {n: 2}]};
const p1 = await put('_selftest', doc);
ok(p1.status === 200 && p1.data?.ok && p1.data.hash, 'PUT 저장', p1.status + ' ' + p1.text);
const g = await req('/api/boards/_selftest');
ok(g.status === 200 && JSON.stringify(JSON.parse(g.text)) === JSON.stringify(doc), 'GET 내용 일치', g.text);
ok(g.headers.get('x-board-hash') === p1.data?.hash, 'X-Board-Hash = PUT 해시');
const m = await req('/api/boards/_selftest/meta');
ok(m.status === 200 && m.data?.hash === p1.data?.hash && m.data.bytes > 0, 'meta 해시 일치', m.text);
const l = await req('/api/boards');
const item = l.data?.boards?.find(b => b.id === '_selftest');
ok(l.status === 200 && item && item.title === '자체시험' && item.cuts === 2, '목록에 _selftest(제목·컷수)', l.text.slice(0, 200));

const p2 = await put('_selftest', {...doc, title: '둘째'}, {'If-Match': p1.data?.hash});
ok(p2.status === 200, 'If-Match 맞으면 저장', p2.status);
const p3 = await put('_selftest', {...doc, title: '낡은 해시'}, {'If-Match': p1.data?.hash});
ok(p3.status === 409 && p3.data?.hash === p2.data?.hash, 'If-Match 낡으면 409', p3.status);
const g2 = await req('/api/boards/_selftest');
ok(JSON.parse(g2.text).title === '둘째', '409면 파일이 안 바뀜');

ok((await put('bad.id', doc)).status === 400, '잘못된 아이디(점) 400');
ok((await put('a'.repeat(61), doc)).status === 400, '아이디 61자 400');
ok((await req('/api/boards/..%2Fconfig')).status === 400, '아이디에 경로(..) 400');
ok((await put('_selftest', '{깨진')).status === 400, '깨진 JSON 400');
ok((await put('_selftest', [1, 2])).status === 400, '배열 본문 400');
const pt = await req('/api/boards/_selftest', {method: 'PUT', headers: {'Content-Type': 'text/plain'}, body: '{}'});
ok(pt.status === 415, 'Content-Type이 JSON 아니면 415', pt.status);
ok(JSON.parse((await req('/api/boards/_selftest')).text).title === '둘째', '잘못된 요청 뒤에도 파일 그대로');

ok((await req('/local/config.json')).status === 404, '/local/config.json 404');
ok((await req('/local/data/boards/_selftest.json')).status === 404, '/local/data/... 정적 404');
ok((await req('/api/boards/_selftest', {method: 'DELETE'})).status === 405, 'DELETE 405');
ok((await req('/api/nothing')).status === 404, '없는 API 404');

// ───── 토큰 (서버가 토큰을 켰을 때만 --token 값으로 확인)
ok(health.data?.tokenRequired === !!token, 'health tokenRequired = ' + !!token, health.text);
if (token) {
  ok((await req('/api/boards', {noAuth: true})).status === 401, '토큰 없으면 401');
  ok((await req('/api/boards', {noAuth: true, headers: {Authorization: 'Bearer ' + token + 'x'}})).status === 401, '틀린 토큰 401');
  ok((await req('/api/boards', {noAuth: true, headers: {Cookie: 'mancls_t=' + token}})).status === 200, '쿠키 토큰 200');
  ok((await req('/api/boards', {noAuth: true, headers: {Authorization: 'Bearer ' + token}})).status === 200, 'Bearer 토큰 200');
  const pg = await fetch(base + '/dictionary_step_7_5_fast_gemini.html', {method: 'HEAD'});
  ok(/mancls_t=.*HttpOnly.*SameSite=Strict/i.test(pg.headers.get('set-cookie') || ''), 'HTML이 토큰 쿠키를 심음');
} else ok((await req('/api/boards', {noAuth: true})).status === 200, '토큰 꺼짐: 인증 없이 200');

// ───── 그림 /api/art
const png = Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex');
const aput = (id, body, type = 'image/png', headers = {}) => req('/api/art/' + id, {method: 'PUT', headers: {'Content-Type': type, ...headers}, body});
const a1 = await aput('_selftest.png', png);
ok(a1.status === 200 && a1.data?.ok && a1.data.bytes === png.length, 'art PUT', a1.text);
const ag = await fetch(base + '/api/art/_selftest.png', {headers: {...H, ...auth}});
ok(ag.status === 200 && ag.headers.get('content-type') === 'image/png' && Buffer.from(await ag.arrayBuffer()).equals(png), 'art GET 바이트·타입 일치');
const am = await req('/api/art/_selftest.png/meta');
ok(am.status === 200 && am.data?.type === 'image/png' && am.data.bytes === png.length, 'art meta', am.text);
const al = await req('/api/art');
ok(al.status === 200 && al.data?.art?.some(a => a.id === '_selftest.png' && a.type === 'image/png') && !al.data.art.some(a => a.id.endsWith('.type')), 'art 목록', al.text.slice(0, 200));
ok((await aput('_selftest.png', png, 'image/png', {'If-None-Match': '*'})).status === 409, 'art If-None-Match * 이미 있으면 409');
ok((await aput('_selftest.png', png, 'text/html')).status === 415, 'art 허용 안 된 타입 415');
ok((await aput('.hidden', png)).status === 400, 'art 점으로 시작 400');
ok((await aput('a..b', png)).status === 400, 'art .. 포함 400');
ok((await aput('x.type', png)).status === 400, 'art .type 이름 400');
ok((await aput('a'.repeat(81), png)).status === 400, 'art 81자 400');
ok((await req('/api/art/..%2Fconfig')).status === 400, 'art 경로 400');
ok((await req('/api/art/_selftest_none')).status === 404, 'art 없는 것 404');
ok((await req('/api/art/_selftest.png', {method: 'DELETE'})).status === 405, 'art DELETE 405');
let big; try { big = await aput('_selftest_big', Buffer.alloc(41 * 1024 * 1024), 'application/octet-stream'); } catch (e) { big = {status: /reset|EPIPE|terminated|fetch failed/i.test(e.message + (e.cause?.code || '')) ? 413 : 0, text: e.message}; }
ok(big.status === 413, 'art 41MB 413', big.status + ' ' + big.text);
ok((await req('/api/art/_selftest_big')).status === 404, '413이면 파일 안 생김');

// ───── 키-값 /api/kv
const kput = (key, v, headers = {}) => req('/api/kv/' + key, {method: 'PUT', headers: {'Content-Type': 'application/json', ...headers}, body: JSON.stringify(v)});
const k1 = await kput('_selftest_kv', ['가', {n: 1}]);
ok(k1.status === 200 && k1.data?.hash, 'kv PUT(배열)', k1.text);
const kg = await req('/api/kv/_selftest_kv');
ok(kg.status === 200 && kg.text === JSON.stringify(['가', {n: 1}]) && kg.headers.get('x-board-hash') === k1.data?.hash, 'kv GET 일치·해시');
ok((await kput('_selftest_kv', 'text')).status === 200, 'kv 문자열 값 허용');
ok((await kput('_selftest_kv', 1, {'If-Match': k1.data?.hash})).status === 409, 'kv If-Match 낡으면 409');
const km = await req('/api/kv/_selftest_kv/meta');
ok(km.status === 200 && km.data?.hash && km.data.bytes > 0, 'kv meta', km.text);
ok((await req('/api/kv')).data?.keys?.some(k => k.key === '_selftest_kv'), 'kv 목록');
for (const bad of ['gmKey', 'apiToken', 'mySecret', 'x_auth', 'Password1']) ok((await kput(bad, 'x')).status === 400, 'kv 비밀 이름 거절: ' + bad);
ok((await req('/api/kv/gmKey')).status === 400, 'kv gmKey 읽기도 400');
ok((await req('/api/kv')).data?.keys?.every(k => !/key|token|secret|auth|password/i.test(k.key)), 'kv 목록에 비밀 이름 없음');
ok((await kput('bad.key', 1)).status === 400, 'kv 점 포함 400');
ok((await req('/api/kv/_selftest_kv', {method: 'PUT', headers: {'Content-Type': 'application/json'}, body: '{깨짐'})).status === 400, 'kv 깨진 JSON 400');

// ───── 작업 /api/jobs
const jpost = (body, p = '/api/jobs') => req(p, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body)});
const j1 = await jpost({type: '_selftest_job', args: {a: 1}});
ok(j1.status === 200 && /^[a-f0-9]{12}$/.test(j1.data?.id) && j1.data.status === 'queued', 'job POST', j1.text);
ok((await jpost({type: 'x'.repeat(41), args: {}})).status === 400, 'job type 41자 400');
ok((await jpost({args: {}})).status === 400, 'job type 없으면 400');
ok((await req('/api/jobs/next?types=_other')).status === 204, 'job next 다른 종류면 204');
const [n1, n2] = await Promise.all([req('/api/jobs/next?types=_selftest_job'), req('/api/jobs/next?types=_selftest_job')]);
ok([n1.status, n2.status].sort().join() === '200,204' && (n1.data || n2.data).id === j1.data.id, 'next 동시 두 번이면 한 번만 가져감', n1.status + ',' + n2.status);
const gj = await req('/api/jobs/' + j1.data.id);
ok(gj.data?.status === 'running' && gj.data.args?.a === 1 && gj.data.startedAt, 'job running', gj.text);
const rr = await jpost({ok: true, result: {done: 1}}, '/api/jobs/' + j1.data.id + '/result');
ok(rr.status === 200, 'job result', rr.text);
const gj2 = await req('/api/jobs/' + j1.data.id);
ok(gj2.data?.status === 'done' && gj2.data.result?.done === 1 && gj2.data.doneAt, 'job done+result', gj2.text);
const j2 = await jpost({type: '_selftest_job'}); await req('/api/jobs/next?types=_selftest_job');
await jpost({ok: false, error: '실패'}, '/api/jobs/' + j2.data.id + '/result');
ok((await req('/api/jobs/' + j2.data.id)).data?.status === 'error', 'job error 상태');
ok((await jpost({ok: 'x'}, '/api/jobs/' + j2.data.id + '/result')).status === 400, 'job result 형식 400');
ok((await req('/api/jobs')).data?.jobs?.some(j => j.id === j1.data.id), 'job 목록');
ok((await req('/api/jobs/abc')).status === 400, 'job 잘못된 번호 400');
ok((await req('/api/jobs/aaaaaaaaaaaa')).status === 404, 'job 없는 번호 404');

console.log(fail ?'\n실패 ' + fail + '건' : '\n모두 통과');
process.exitCode = fail ? 1 : 0;   // process.exit를 쓰면 Windows Node가 끝날 때 오류 메시지를 낸다
