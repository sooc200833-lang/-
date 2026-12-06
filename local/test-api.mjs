// 로컬 서버 API 자동 시험. 의존성 없음.
// 사용: node local/test-api.mjs [주소(기본 http://127.0.0.1:8765)] [--force]
// 반드시 임시 데이터 폴더로 켠 서버에서만 돌린다:
//   $env:MANCLS_DATA_DIR="$env:TEMP\mancls-test"; $env:MANCLS_PREVIEW_PORT=8767; node local-preview.mjs
// 건드리는 콘티는 `_selftest` 하나뿐이다.
const args = process.argv.slice(2);
const force = args.includes('--force');
const base = (args.find(a => !a.startsWith('--')) || 'http://127.0.0.1:8765').replace(/\/$/, '');
const H = {'X-Mancls-Preview': '1'};
let fail = 0;
const ok = (cond, name, extra) => { console.log((cond ? '✓ ' : '✗ ') + name + (cond ? '' : '  ' + (extra ?? ''))); if (!cond) fail++; };
const req = async (path, opt = {}) => {
  const r = await fetch(base + path, {...opt, headers: {...(opt.noHeader ? {} : H), ...(opt.headers || {})}});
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

console.log(fail ? '\n실패 ' + fail + '건' : '\n모두 통과');
process.exitCode = fail ? 1 : 0;   // process.exit를 쓰면 Windows Node가 끝날 때 오류 메시지를 낸다
