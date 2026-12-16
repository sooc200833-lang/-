import { spawn, spawnSync } from 'node:child_process';
import fsSync from 'node:fs';
import { createReadStream, promises as fs } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.MANCLS_PREVIEW_PORT || 8765);
const origin = 'http://127.0.0.1:' + port;
const page = 'dictionary_step_7_5_fast_gemini.html';
const localDir = path.join(root, 'local');
let config = {};
try { config = JSON.parse(await fs.readFile(path.join(localDir, 'config.json'), 'utf8')); } catch {}
const administrator = String(process.env.MANCLS_ADMIN_EMAIL || config.administrator || '').trim().toLowerCase();   // 비어 있으면 Codex·Claude 연결은 거절된다
const dataDir = process.env.MANCLS_DATA_DIR ? path.resolve(process.env.MANCLS_DATA_DIR) : path.join(localDir, 'data');   // 시험할 때는 MANCLS_DATA_DIR로 다른 폴더를 쓴다
const boardsDir = path.join(dataDir, 'boards');
const mime = new Map(Object.entries({'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'application/javascript; charset=utf-8','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.glb':'model/gltf-binary','.gltf':'model/gltf+json','.bin':'application/octet-stream','.woff2':'font/woff2','.md':'text/plain; charset=utf-8'}));
const errors = {
  login: 'Codex에서 관리자 ChatGPT 계정으로 로그인해 주세요.',
  forbidden: '이 로컬 기능은 지정된 관리자 ChatGPT 계정만 사용할 수 있어요.',
  missing: '이 PC에서 Codex를 찾지 못했어요. Codex 앱을 설치하고 로그인해 주세요.',
  unavailable: '로컬 Codex에 연결할 수 없어요.',
  usageLimit: 'ChatGPT 구독 사용 한도에 닿았어요. 한도가 풀린 뒤 다시 해 주세요.',
  timeout: 'Codex 응답이 늦어요. 다시 시도해 주세요.',
  response: 'Codex가 답변을 완료하지 못했어요. 모델 또는 계정 사용 한도를 확인해 주세요.'
};

function findCodex() {
  if (process.env.MANCLS_CODEX_PATH) return process.env.MANCLS_CODEX_PATH;
  if (process.platform !== 'win32') return 'codex';
  if (!process.env.LOCALAPPDATA) return 'codex.exe';
  const base = path.join(process.env.LOCALAPPDATA, 'OpenAI', 'Codex', 'bin');
  let versions;
  try { versions = fsSync.readdirSync(base); } catch { return 'codex.exe'; }
  let newest = 'codex.exe', newestTime = -Infinity;
  for (const version of versions) {
    const exe = path.join(base, version, 'codex.exe');
    try {
      const stat = fsSync.statSync(exe);
      if (stat.isFile() && stat.mtimeMs > newestTime) {
        newest = exe;
        newestTime = stat.mtimeMs;
      }
    } catch {} // 업데이트 중 사라진 실행 파일은 건너뛴다.
  }
  return newest;
}

async function codexRequest(operation, signal, ms = 120000) {
  const workdir = await fs.mkdtemp(path.join(tmpdir(), 'mancls-text-'));
  try {
    return await new Promise((resolve, reject) => {
      const child = spawn(findCodex(), [
        'app-server', '--listen', 'stdio://', '--disable', 'hooks', '--disable', 'shell_tool',
        '--disable', 'plugins', '-c', 'web_search="disabled"', '-c', 'mcp_servers={}'
      ], { cwd: workdir, windowsHide: true });
      const lines = createInterface({input:child.stdout});
      child.stderr.resume();
      let settled = false;
      let nextId = 0;
      const pending = new Map();
      const listeners = new Set();
      const send = message => child.stdin.write(JSON.stringify(message) + '\n');
      function finish(error, value) {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        signal?.removeEventListener('abort', cancel);
        lines.close();
        child.stdin.end();
        child.kill();
        if (error) reject(error);
        else resolve(value);
      }
      const cancel = () => finish(new Error(errors.unavailable));
      const timer = setTimeout(() => finish(new Error(errors.timeout)), ms);
      signal?.addEventListener('abort', cancel, {once:true});
      child.on('error', error => finish(new Error(error.code === 'ENOENT' ? errors.missing : errors.unavailable)));
      child.on('close', cancel);
      child.stdin.on('error', cancel);
      function request(method, params) {
        return new Promise((ok, fail) => {
          const id = ++nextId;
          pending.set(id, {ok, fail});
          send({id, method, params});
        });
      }
      lines.on('line', line => {
        let message;
        try { message = JSON.parse(line); } catch { return; }
        if (message.method && message.id != null) {
          send({id:message.id,error:{code:-32601,message:'Text responses only'}});
          return;
        }
        if (pending.has(message.id)) {
          const {ok, fail} = pending.get(message.id);
          pending.delete(message.id);
          if (message.error) fail(new Error(errors.response));
          else ok(message.result);
          return;
        }
        for (const listener of listeners) listener(message);
      });
      if (signal?.aborted) return cancel();
      request('initialize', {clientInfo:{name:'mancls_local_preview',title:'만화 클리셰 미리보기',version:'1.0'}})
        .then(async () => {
          send({method:'initialized'});
          const info = await request('account/read', {refreshToken:false});
          if (info?.account?.type !== 'chatgpt') throw new Error(errors.login);
          if (info.account.email?.trim().toLowerCase() !== administrator) throw new Error(errors.forbidden);
          return operation(request, listeners);
        })
        .then(value => finish(null, value), error => finish(error));
    });
  } finally {
    await fs.rmdir(workdir).catch(() => {});
  }
}

// ───── Claude Code (이 PC에 로그인한 Claude 구독으로 텍스트 답을 받는다. API 키는 쓰지 않는다)
const claudeErrors = {
  login: 'Claude Code에서 먼저 로그인해 주세요. PowerShell에서 「claude auth login」을 한 번 실행하면 돼요.',
  forbidden: '이 로컬 기능은 지정된 관리자 Claude 계정만 사용할 수 있어요.',
  unavailable: '이 PC에서 Claude Code를 찾지 못했어요.',
  timeout: 'Claude 응답이 늦어요. 다시 시도해 주세요.',
  response: 'Claude가 답변을 완료하지 못했어요. 계정 사용 한도를 확인해 주세요.'
};
const claudeModels = [
  {id:'sonnet', name:'Claude Sonnet (기본)', default:true},
  {id:'haiku', name:'Claude Haiku (가볍고 빠름)'},
  {id:'opus', name:'Claude Opus (한도를 많이 써요)'}
];
function findClaude() {
  if (process.env.MANCLS_CLAUDE_PATH) return process.env.MANCLS_CLAUDE_PATH;
  try {
    const base = path.join(process.env.APPDATA || '', 'Claude', 'claude-code');
    const versions = fsSync.readdirSync(base).sort((a, b) => b.localeCompare(a, undefined, {numeric:true}));
    for (const version of versions) for (const sub of fsSync.readdirSync(path.join(base, version))) {
      const exe = path.join(base, version, sub, process.platform === 'win32' ? 'claude.exe' : 'claude');
      if (fsSync.existsSync(exe)) return exe;
    }
  } catch {}
  return process.platform === 'win32' ? 'claude.exe' : 'claude';
}
function claudeRun(args, input, signal, ms) {
  return new Promise((resolve, reject) => {
    const env = {...process.env};
    delete env.ANTHROPIC_API_KEY; delete env.ANTHROPIC_AUTH_TOKEN;   // API 요금이 나가지 않게
    fs.mkdtemp(path.join(tmpdir(), 'mancls-claude-')).then(workdir => {
      const child = spawn(findClaude(), args, {cwd:workdir, env, windowsHide:true});
      let out = '', done = false;
      const end = (error, value) => {
        if (done) return; done = true; clearTimeout(timer); signal?.removeEventListener('abort', abort);
        child.kill(); fs.rm(workdir, {recursive:true, force:true}).catch(() => {});
        if (error) reject(error); else resolve(value);
      };
      const abort = () => end(new Error(claudeErrors.unavailable));
      const timer = setTimeout(() => end(new Error(claudeErrors.timeout)), ms || 150000);
      signal?.addEventListener('abort', abort, {once:true});
      child.stdout.setEncoding('utf8'); child.stdout.on('data', chunk => { out += chunk; if (out.length > 4e6) end(new Error(claudeErrors.response)); });
      child.stderr.resume();
      child.on('error', () => end(new Error(claudeErrors.unavailable)));
      child.on('close', () => end(null, out));
      child.stdin.on('error', () => {});
      child.stdin.end(input || '');
    }, () => reject(new Error(claudeErrors.unavailable)));
  });
}
function findEmail(value, depth = 0) {
  if (depth > 4 || value == null) return '';
  if (typeof value === 'string') return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()) ? value.trim().toLowerCase() : '';
  if (typeof value === 'object') for (const item of Object.values(value)) { const found = findEmail(item, depth + 1); if (found) return found; }
  return '';
}
async function claudeCheck(signal) {
  let data;
  try { data = JSON.parse(await claudeRun(['auth', 'status'], '', signal, 30000)); } catch (error) { throw error.message.startsWith('Claude') || error.message.startsWith('이 PC') ? error : new Error(claudeErrors.login); }
  if (!data?.loggedIn) throw new Error(claudeErrors.login);
  const email = findEmail(data);
  if (email !== administrator) throw new Error(claudeErrors.forbidden);
}
async function claudeAsk(body, signal) {
  if (!claudeModels.some(model => model.id === body.model)) throw new Error('목록에서 사용 가능한 모델을 골라 주세요.');
  await claudeCheck(signal);
  const prompt = [
    'Task instructions:\n' + body.system,
    body.history ? 'Previous conversation:\n' + body.history : '',
    'Current request:\n' + body.user,
    body.json ? 'Return only valid JSON without Markdown.' : '',
    body.schema ? 'Follow this JSON schema:\n' + JSON.stringify(body.schema) : '',
    body.maxTokens ? 'Keep the answer within approximately ' + body.maxTokens + ' output tokens.' : ''
  ].filter(Boolean).join('\n\n');
  const out = await claudeRun(['-p', '--tools', '', '--no-session-persistence', '--output-format', 'json', '--model', body.model,
    '--disable-slash-commands', '--strict-mcp-config', '--setting-sources', 'local',
    '--append-system-prompt', 'You provide plain text or JSON for a comic creation application. Return the requested answer directly. Never use tools, run commands, browse, or read or modify files.'], prompt, signal, 170000);
  let result;
  try { result = JSON.parse(out); } catch { throw new Error(claudeErrors.response); }
  if (result.is_error) throw new Error(/authenticate|login|OAuth/i.test(String(result.result)) ? claudeErrors.login : claudeErrors.response);
  const text = String(result.result || '').trim();
  if (!text) throw new Error(claudeErrors.response);
  return {text};
}

let catalog = [];
async function readModels(signal) {
  return codexRequest(async request => {
    const result = await request('model/list',{includeHidden:false,limit:100});
    catalog = (result.data||[]).filter(model => model.model && !model.hidden && model.inputModalities?.includes('text') !== false)
      .map(model => ({id:model.model,name:model.displayName||model.model,default:!!model.isDefault}));
    if (!catalog.length) throw new Error(errors.unavailable);
    return {models:catalog};
  }, signal);
}
async function ask(body, signal) {
  if (!catalog.length) await readModels(signal);
  if (!catalog.some(model => model.id === body.model)) throw new Error('목록에서 사용 가능한 모델을 골라 주세요.');
  return codexRequest(async (request, listeners) => {
    const {thread} = await request('thread/start', {
      model:body.model, modelProvider:'openai', approvalPolicy:'never', sandbox:'read-only', ephemeral:true,
      developerInstructions:'You provide plain text or JSON for a comic creation application. Return the requested answer directly. Never use tools, run commands, browse, or read or modify files.'
    });
    const turns = new Map();
    const finals = new Map();
    let expected, total, limitReached = false;
    const isUsageLimit = message => /usage limit/i.test(message || '');
    const response = new Promise(resolve => {
      listeners.add(message => {
        const params = message.params || {};
        if (params.threadId !== thread.id) return;
        if (message.method === 'item/completed' && params.item?.type === 'agentMessage' &&
            (!params.item.phase || params.item.phase === 'final_answer')) {
          finals.set(params.turnId, params.item.text);
        }
        if (message.method === 'thread/tokenUsage/updated' && params.tokenUsage?.total) {
          total = params.tokenUsage.total;
        }
        if (message.method === 'error' && isUsageLimit(params.error?.message)) {
          limitReached = true;
          if (!params.willRetry) resolve({status:'failed'});
        }
        if (message.method === 'turn/completed') {
          turns.set(params.turn.id, params.turn);
          if (expected === params.turn.id) resolve(params.turn);
        }
      });
      expected = null;
    });
    const prompt = [
      'Task instructions:\n'+body.system,
      body.history ? 'Previous conversation:\n'+body.history : '',
      'Current request:\n'+body.user,
      body.json ? 'Return only valid JSON without Markdown.' : '',
      body.schema ? 'Follow this JSON schema:\n'+JSON.stringify(body.schema) : '',
      body.maxTokens ? 'Keep the answer within approximately '+body.maxTokens+' output tokens.' : ''
    ].filter(Boolean).join('\n\n');
    const {turn} = await request('turn/start',{threadId:thread.id,input:[{type:'text',text:prompt}]});
    expected = turn.id;
    const completed = turns.get(turn.id) || await response;
    const text = finals.get(turn.id)?.trim();
    if (completed.status !== 'completed' || !text) {
      throw new Error(limitReached || isUsageLimit(completed.error?.message) ? errors.usageLimit : errors.response);
    }
    const result = {text};
    if (total) result.usage = {
      input:Number(total.inputTokens) || 0,
      cached:Number(total.cachedInputTokens) || 0,
      output:Number(total.outputTokens) || 0,
      reasoning:Number(total.reasoningOutputTokens) || 0
    };
    return result;
  }, signal, 300000);   // 컷이 많은 콘티는 2분을 넘길 수 있다
}

function json(res, status, data) {
  res.writeHead(status, {'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});
  res.end(JSON.stringify(data));
}
async function readBody(req) {
  let body = '';
  for await (const chunk of req.setEncoding('utf8')) {
    body += chunk;
    if (body.length > 180000) throw new Error('요청이 너무 길어요.');
  }
  const value = JSON.parse(body);
  if (typeof value?.system !== 'string' || typeof value.user !== 'string' || typeof value.model !== 'string' ||
      (value.history != null && typeof value.history !== 'string') ||
      (value.maxTokens != null && !Number.isSafeInteger(value.maxTokens))) throw new Error('요청 형식을 확인해 주세요.');
  return value;
}
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
const boardId = /^[A-Za-z0-9_-]{1,60}(.prev)?$/;   // 「.prev」는 덮어쓰기 전에 남긴 한 단계 보관본(읽기 전용)
const maxBoardBytes = 25 * 1024 * 1024;
async function readRaw(req, max) {
  const chunks = []; let size = 0;
  for await (const chunk of req) { size += chunk.length; if (size > max) { const tooBig = new Error('요청이 너무 커요.'); tooBig.status = 413; throw tooBig; } chunks.push(chunk); }
  return Buffer.concat(chunks);
}
const sha = buffer => createHash('sha1').update(buffer).digest('hex').slice(0, 16);
async function boardFile(id) { return path.join(boardsDir, id + '.json'); }
async function apiBoards(req, res, url) {
  const parts = url.pathname.split('/').filter(Boolean);   // ['api','boards',id?,'meta'?]
  if (parts.length === 2) {
    if (req.method !== 'GET') return json(res,405,{error:'지원하지 않는 요청이에요.'});
    await fs.mkdir(boardsDir, {recursive:true});
    const list = [];
    for (const name of await fs.readdir(boardsDir)) {
      if (!name.endsWith('.json')) continue;
      const file = path.join(boardsDir, name), stat = await fs.stat(file); let title = '', cuts = 0;
      try { const data = JSON.parse(await fs.readFile(file, 'utf8')); title = String(data.title || data.name || '').slice(0, 60); cuts = Array.isArray(data.cuts) ? data.cuts.length : 0; } catch {}
      list.push({id:name.slice(0, -5), bytes:stat.size, at:stat.mtimeMs, title, cuts});
    }
    return json(res,200,{boards:list.sort((a, b) => b.at - a.at)});
  }
  const id = parts[2];
  if (!boardId.test(id || '')) return json(res,400,{error:'콘티 이름은 영문·숫자·밑줄·붙임표 60자까지예요.'});
  const file = await boardFile(id), meta = parts[3] === 'meta';
  if (parts.length > 4 || (parts.length === 4 && !meta)) return json(res,404,{error:'지원하지 않는 요청이에요.'});
  if (req.method === 'GET') {
    let buffer; try { buffer = await fs.readFile(file); } catch { return json(res,404,{error:'그 콘티가 없어요.'}); }
    const stat = await fs.stat(file);
    if (meta) return json(res,200,{id, hash:sha(buffer), bytes:buffer.length, at:stat.mtimeMs});
    res.writeHead(200,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Board-Hash':sha(buffer)});
    return res.end(buffer);
  }
  if (req.method === 'PUT' && !meta) {
    if (id.endsWith('.prev')) return json(res,400,{error:'.prev는 읽기 전용 보관본이에요.'});
    if (req.headers['content-type']?.split(';')[0] !== 'application/json') return json(res,415,{error:'JSON으로 보내 주세요.'});
    const buffer = await readRaw(req, maxBoardBytes);
    let data; try { data = JSON.parse(buffer.toString('utf8')); } catch { return json(res,400,{error:'JSON 형식이 아니에요.'}); }
    if (!data || typeof data !== 'object' || Array.isArray(data)) return json(res,400,{error:'콘티는 JSON 객체여야 해요.'});
    await fs.mkdir(boardsDir, {recursive:true});
    const previous = await fs.readFile(file).catch(() => null);
    if (previous && req.headers['if-match'] && req.headers['if-match'] !== sha(previous)) return json(res,409,{error:'그사이 파일이 바뀌었어요. 다시 읽어 주세요.',hash:sha(previous)});
    if (previous && id === 'current') await fs.writeFile(path.join(boardsDir, 'current.prev.json'), previous).catch(() => {});   // 덮어쓰기 전 한 단계 보관(새 파일을 쓰기 전에)
    const temp = file + '.' + randomBytes(4).toString('hex') + '.tmp';
    await fs.writeFile(temp, buffer); await fs.rename(temp, file);
    return json(res,200,{ok:true,id,hash:sha(buffer),bytes:buffer.length,at:Date.now()});
  }
  return json(res,405,{error:'지원하지 않는 요청이에요.'});
}
async function apiAi(req, res, signal) {
  if (req.method !== 'POST' || req.headers['content-type']?.split(';')[0] !== 'application/json') return json(res,415,{error:'JSON으로 보내 주세요.'});
  const body = await readBody(req);
  const provider = new URL(req.url, origin).searchParams.get('provider') || 'claude';
  if (provider === 'claude') return json(res,200,await claudeAsk(body, signal));
  if (provider === 'codex') return json(res,200,await ask(body, signal));
  return json(res,400,{error:'provider는 claude 또는 codex예요.'});
}
// ───── 선택 토큰 (local/config.json "token" 또는 환경변수 MANCLS_TOKEN, 16자 이상)
const tokenRaw = String(process.env.MANCLS_TOKEN || config.token || '');
const apiToken = tokenRaw.length >= 16 ? tokenRaw : '';
function sameToken(given) {
  if (!apiToken || typeof given !== 'string') return false;
  const a = createHash('sha256').update(given).digest(), b = createHash('sha256').update(apiToken).digest();
  return timingSafeEqual(a, b);
}
function tokenOk(req) {
  if (!apiToken) return true;
  const auth = String(req.headers.authorization || '');
  if (/^Bearer /i.test(auth) && sameToken(auth.slice(7).trim())) return true;
  const m = /(?:^|;\s*)mancls_t=([^;]*)/.exec(String(req.headers.cookie || ''));
  return !!(m && sameToken(m[1]));
}

// ───── 그림 파일 (/api/art)
const artDir = path.join(dataDir, 'art'), kvDir = path.join(dataDir, 'kv'), jobsDir = path.join(dataDir, 'jobs');
const artId = /^[A-Za-z0-9_.-]{1,80}$/;
const artTypes = ['image/png', 'image/jpeg', 'image/webp', 'application/zip', 'application/octet-stream'];
const maxArtBytes = 40 * 1024 * 1024, maxPsdBytes = 200 * 1024 * 1024;   // .psd(레이어 내보내기)만 200MB
const artMax = id => /\.psd$/i.test(id) ? maxPsdBytes : maxArtBytes;
const badArtName = id => !artId.test(id || '') || id.startsWith('.') || id.includes('..') || /\.(type|tmp)$/i.test(id);
async function writeAtomic(file, data) {
  const temp = file + '.' + randomBytes(4).toString('hex') + '.tmp';
  await fs.writeFile(temp, data); await fs.rename(temp, file);
}
async function apiArt(req, res, url) {
  const parts = url.pathname.split('/').filter(Boolean);   // ['api','art',id?,'meta'?]
  if (parts.length === 2) {
    if (req.method !== 'GET') return json(res,405,{error:'지원하지 않는 요청이에요.'});
    await fs.mkdir(artDir, {recursive:true});
    const list = [];
    for (const name of await fs.readdir(artDir)) {
      if (badArtName(name)) continue;
      const stat = await fs.stat(path.join(artDir, name)).catch(() => null); if (!stat?.isFile()) continue;
      const type = await fs.readFile(path.join(artDir, name + '.type'), 'utf8').catch(() => 'application/octet-stream');
      list.push({id:name, bytes:stat.size, at:stat.mtimeMs, type});
    }
    return json(res,200,{art:list.sort((a, b) => b.at - a.at)});
  }
  const id = parts[2], meta = parts[3] === 'meta';
  if (badArtName(id)) return json(res,400,{error:'그림 이름은 영문·숫자·밑줄·점·붙임표 80자까지예요(점으로 시작 불가).'});
  if (parts.length > 4 || (parts.length === 4 && !meta)) return json(res,404,{error:'지원하지 않는 요청이에요.'});
  const file = path.join(artDir, id);
  if (req.method === 'GET') {
    const stat = await fs.stat(file).catch(() => null);
    if (!stat?.isFile()) return json(res,404,{error:'그 그림이 없어요.'});
    const type = (await fs.readFile(file + '.type', 'utf8').catch(() => '')).trim() || 'application/octet-stream';
    if (meta) return json(res,200,{id, bytes:stat.size, at:stat.mtimeMs, type});
    res.writeHead(200,{'Content-Type':type,'Content-Length':stat.size,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
    return createReadStream(file).on('error',()=>res.destroy()).pipe(res);
  }
  if (req.method === 'PUT' && !meta) {
    const type = String(req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
    if (!artTypes.includes(type)) return json(res,415,{error:'png·jpeg·webp·zip·octet-stream만 올릴 수 있어요.'});
    const limit = artMax(id);
    if (Number(req.headers['content-length']) > limit) return json(res,413,{error:'그림이 너무 커요(' + (limit >> 20) + 'MB까지).'});
    const buffer = await readRaw(req, limit);
    await fs.mkdir(artDir, {recursive:true});
    if (req.headers['if-none-match'] === '*' && await fs.stat(file).then(() => true, () => false)) return json(res,409,{error:'이미 있는 그림이에요.'});
    await writeAtomic(file + '.type', type); await writeAtomic(file, buffer);
    return json(res,200,{ok:true,id,bytes:buffer.length,at:Date.now(),type});
  }
  return json(res,405,{error:'지원하지 않는 요청이에요.'});
}

// ───── 그 밖의 localStorage 거울 (/api/kv)
const kvKey = /^[A-Za-z0-9_-]{1,60}$/, kvSecret = /key|token|secret|auth|password/i;
const maxKvBytes = 10 * 1024 * 1024;
async function apiKv(req, res, url) {
  const parts = url.pathname.split('/').filter(Boolean);   // ['api','kv',key?,'meta'?]
  if (parts.length === 2) {
    if (req.method !== 'GET') return json(res,405,{error:'지원하지 않는 요청이에요.'});
    await fs.mkdir(kvDir, {recursive:true});
    const list = [];
    for (const name of await fs.readdir(kvDir)) {
      if (!name.endsWith('.json')) continue;
      const stat = await fs.stat(path.join(kvDir, name)).catch(() => null); if (!stat) continue;
      list.push({key:name.slice(0, -5), bytes:stat.size, at:stat.mtimeMs});
    }
    return json(res,200,{keys:list.sort((a, b) => b.at - a.at)});
  }
  const key = parts[2], meta = parts[3] === 'meta';
  if (!kvKey.test(key || '')) return json(res,400,{error:'키 이름은 영문·숫자·밑줄·붙임표 60자까지예요.'});
  if (kvSecret.test(key)) return json(res,400,{error:'비밀값(key·token·secret·auth·password가 들어간 이름)은 파일로 저장하지 않아요.'});
  if (parts.length > 4 || (parts.length === 4 && !meta)) return json(res,404,{error:'지원하지 않는 요청이에요.'});
  const file = path.join(kvDir, key + '.json');
  if (req.method === 'GET') {
    let buffer; try { buffer = await fs.readFile(file); } catch { return json(res,404,{error:'그 키가 없어요.'}); }
    const stat = await fs.stat(file);
    if (meta) return json(res,200,{key, hash:sha(buffer), bytes:buffer.length, at:stat.mtimeMs});
    res.writeHead(200,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Board-Hash':sha(buffer)});
    return res.end(buffer);
  }
  if (req.method === 'PUT' && !meta) {
    if (req.headers['content-type']?.split(';')[0] !== 'application/json') return json(res,415,{error:'JSON으로 보내 주세요.'});
    const buffer = await readRaw(req, maxKvBytes);
    try { JSON.parse(buffer.toString('utf8')); } catch { return json(res,400,{error:'JSON 형식이 아니에요.'}); }
    await fs.mkdir(kvDir, {recursive:true});
    const previous = await fs.readFile(file).catch(() => null);
    if (previous && req.headers['if-match'] && req.headers['if-match'] !== sha(previous)) return json(res,409,{error:'그사이 파일이 바뀌었어요. 다시 읽어 주세요.',hash:sha(previous)});
    await writeAtomic(file, buffer);
    return json(res,200,{ok:true,key,hash:sha(buffer),bytes:buffer.length,at:Date.now()});
  }
  return json(res,405,{error:'지원하지 않는 요청이에요.'});
}

// ───── 열린 화면(하트비트)과 헤드리스 작업 화면
const viewerTtl = (Number(process.env.MANCLS_VIEWER_TTL) > 0 ? Number(process.env.MANCLS_VIEWER_TTL) : 20) * 1000;
const viewers = new Map();   // 메모리에만 둔다
const viewerId = /^[a-f0-9]{8,16}$/i;
function viewerStats() {
  const now = Date.now(), s = {count:0, visible:0, worker:0, contiShown:0, lastSeen:null};
  for (const [id, v] of viewers) {
    if (now - v.at > viewerTtl) { viewers.delete(id); continue; }
    s.count++; if (v.visible) s.visible++; if (v.worker) s.worker++; if (v.contiShown) s.contiShown++;
    if (s.lastSeen == null || v.at > s.lastSeen) s.lastSeen = v.at;
  }
  return s;
}
async function apiViewer(req, res) {
  if (req.method !== 'POST') return json(res,405,{error:'지원하지 않는 요청이에요.'});
  if (req.headers['content-type']?.split(';')[0] !== 'application/json') return json(res,415,{error:'JSON으로 보내 주세요.'});
  const b = await readJson(req, 4096);
  if (!b || typeof b !== 'object' || Array.isArray(b) || typeof b.id !== 'string' || !viewerId.test(b.id)) return json(res,400,{error:'id는 16진수 8~16자로 보내 주세요.'});
  viewers.set(b.id.toLowerCase(), {at:Date.now(), visible:!!b.visible, contiShown:!!b.contiShown, dirty:!!b.dirty, boardHash:typeof b.boardHash === 'string' ? b.boardHash.slice(0, 40) : '', worker:!!b.worker});
  if (viewers.size > 200) viewerStats();
  return json(res,200,{ok:true});
}
const jobWaiters = new Map();
function wakeJob(id) { const set = jobWaiters.get(id); if (set) { jobWaiters.delete(id); for (const f of [...set]) f(); } }
let lastWork = Date.now(), worker = null;
const touchWork = () => { lastWork = Date.now(); };
const workerIdleMs = 10 * 60 * 1000;
function findBrowser() {
  if (process.env.MANCLS_BROWSER) return fsSync.existsSync(process.env.MANCLS_BROWSER) ? process.env.MANCLS_BROWSER : '';
  const bases = [process.env.ProgramFiles, process.env['ProgramFiles(x86)'], process.env.LOCALAPPDATA].filter(Boolean);
  if (process.platform === 'win32') for (const r of ['Microsoft\\Edge\\Application\\msedge.exe', 'Google\\Chrome\\Application\\chrome.exe']) for (const base of bases) { const f = path.join(base, r); if (fsSync.existsSync(f)) return f; }
  for (const f of ['/usr/bin/microsoft-edge', '/usr/bin/google-chrome', '/usr/bin/chromium', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome']) if (fsSync.existsSync(f)) return f;
  return '';
}
function stopWorker() {
  const w = worker; worker = null;
  if (!w) return;
  try { if (process.platform === 'win32') spawnSync('taskkill', ['/PID', String(w.pid), '/T', '/F'], {windowsHide:true, stdio:'ignore'}); } catch {}
  try { w.kill(); } catch {}
}
const workerInfo = () => ({running:!!worker, pid:worker ? worker.pid : null});
async function apiWorker(req, res, url) {
  if (req.method !== 'POST') return json(res,405,{error:'지원하지 않는 요청이에요.'});
  if (url.pathname === '/api/worker/stop') { stopWorker(); return json(res,200,{ok:true,worker:workerInfo()}); }
  if (url.pathname !== '/api/worker/start') return json(res,404,{error:'지원하지 않는 요청이에요.'});
  if (worker) { touchWork(); return json(res,200,{ok:true,already:true,worker:workerInfo()}); }
  const exe = findBrowser();
  if (!exe) return json(res,503,{error:'헤드리스로 띄울 Edge 또는 Chrome을 찾지 못했어요. 환경변수 MANCLS_BROWSER에 브라우저 실행 파일 경로를 넣어 주세요.'});
  const profile = path.join(dataDir, 'worker-profile');
  await fs.mkdir(profile, {recursive:true});
  const child = spawn(exe, ['--headless=new', '--user-data-dir=' + profile, '--no-first-run', '--disable-extensions', origin + '/' + page + '?worker=1#conti'], {stdio:'ignore', windowsHide:true});
  child.on('error', () => { if (worker === child) worker = null; });
  child.on('exit', () => { if (worker === child) worker = null; });
  worker = child; touchWork();
  await new Promise(r => setTimeout(r, 400));   // 바로 죽는 경우를 알아챈다
  if (worker !== child) return json(res,503,{error:'작업 화면 브라우저가 바로 꺼졌어요. MANCLS_BROWSER 경로를 확인해 주세요.'});
  return json(res,200,{ok:true,already:false,worker:workerInfo()});
}
setInterval(() => {   // 대기 작업 없이 10분이면 헤드리스 화면을 닫는다
  if (!worker) return;
  const busy = [...jobs.values()].some(j => j.status === 'queued' || j.status === 'running');
  if (busy) touchWork(); else if (Date.now() - lastWork > workerIdleMs) stopWorker();
}, 30000).unref();
process.on('exit', stopWorker);
for (const sig of ['SIGINT', 'SIGTERM', 'SIGBREAK']) process.on(sig, () => process.exit(0));

// ───── 작업 대기열 (/api/jobs):CLI가 부탁하고 열린 화면이 가져가 처리한다
const jobs = new Map();   // 들어온 순서 유지
const jobIdRe = /^[a-f0-9]{12}$/, maxJobBytes = 1024 * 1024, jobStale = 15 * 60 * 1000;
try {
  await fs.mkdir(jobsDir, {recursive:true});
  const loaded = [];
  for (const name of await fs.readdir(jobsDir)) if (/^[a-f0-9]{12}\.json$/.test(name)) { try { loaded.push(JSON.parse(await fs.readFile(path.join(jobsDir, name), 'utf8'))); } catch {} }
  for (const job of loaded.sort((a, b) => a.at - b.at)) if (job?.id) jobs.set(job.id, job);
} catch {}
const saveJob = job => fs.mkdir(jobsDir, {recursive:true}).then(() => writeAtomic(path.join(jobsDir, job.id + '.json'), JSON.stringify(job))).catch(() => {});
async function trimJobs() {
  while (jobs.size > 200) {
    const oldest = jobs.keys().next().value; jobs.delete(oldest);
    await fs.rm(path.join(jobsDir, oldest + '.json'), {force:true}).catch(() => {});
  }
}
async function readJson(req, max) {
  const buffer = await readRaw(req, max);
  try { return JSON.parse(buffer.toString('utf8')); } catch { return undefined; }
}
// 작업 종류별 값 검사. 모르는 종류는 검사하지 않는다(서버는 args를 해석하지 않음).
const CUT_FIELDS = new Set(['k','ang','scr','line','nar','who','wp','set','size','focus','flash','silent','hook','s3lock']);
const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
const checkStory = a => {
  if (typeof a.story !== 'string' || !a.story.trim() || a.story.length > 8000) return 'story는 1~8000자 문자로 보내 주세요.';
  if (!Number.isSafeInteger(a.cuts) || a.cuts < 8 || a.cuts > 150) return 'cuts는 8~150 사이 정수로 보내 주세요.';
  return '';
};
const checkCast = c => {
  if (!Array.isArray(c) || c.length > 12) return 'cast는 12명까지 배열로 보내 주세요.';
  for (const p of c) {
    if (!isObj(p) || typeof p.name !== 'string' || !p.name.trim()) return 'cast 각 사람은 name(문자)이 있는 객체여야 해요.';
    for (const k of ['name','role','hair','color','outfit','build']) if (p[k] != null && (typeof p[k] !== 'string' || p[k].length > 40)) return 'cast의 ' + k + '는 40자 이하 문자로 보내 주세요.';
    for (const k of ['glasses','dark']) if (p[k] != null && typeof p[k] !== 'boolean') return 'cast의 ' + k + '는 true/false로 보내 주세요.';
  }
  return '';
};
const checkN = a => (!Number.isSafeInteger(a.n) || a.n < 1 || a.n > 150) ? 'n은 1~150 사이 정수로 보내 주세요.' : '';
const checkBg = bg => {
  if (bg == null || bg === 'auto') return '';
  if (!isObj(bg) || Object.keys(bg).length > 150) return 'bg는 "auto" 또는 {장면순번:배경id}로 보내 주세요.';
  for (const [k, v] of Object.entries(bg)) if (!/^d{1,3}$/.test(k) || typeof v !== 'string' || !/^[A-Za-z0-9_-]{1,40}$/.test(v)) return 'bg는 {장면순번:배경id} 모양이어야 해요.';
  return '';
};
const JOB_RULES = {
  'build-conti': a => checkStory(a) || (a.provider != null && !['claude','codex'].includes(a.provider) ? 'provider는 claude 또는 codex예요.' : '') || (a.cast != null ? checkCast(a.cast) : '') || checkBg(a.bg),
  'conti-idea': a => checkStory(a) || (a.provider != null && !['claude','codex'].includes(a.provider) ? 'provider는 claude 또는 codex예요.' : '') || checkBg(a.bg),
  'conti-cast': a => checkCast(a.cast),
  'conti-write': a => (a.provider != null && !['claude','codex'].includes(a.provider) ? 'provider는 claude 또는 codex예요.' : '') || (a.from != null && (!Number.isSafeInteger(a.from) || a.from < 1 || a.from > 150) ? 'from은 1~150 사이 정수로 보내 주세요.' : ''),
  'cut-rewrite': a => checkN(a) || (typeof a.note !== 'string' || a.note.length > 1000 ? 'note는 1000자 이하 문자로 보내 주세요.' : ''),
  'cut-set': a => {
    const e = checkN(a); if (e) return e;
    if (!isObj(a.fields)) return 'fields는 객체로 보내 주세요.';
    for (const k of Object.keys(a.fields)) if (!CUT_FIELDS.has(k)) return '고칠 수 없는 필드예요: ' + k.slice(0, 20);
    if (Array.isArray(a.fields.who) && a.fields.who.length > 3) return 'who는 3명까지예요.';
    return '';
  },
  'cut-insert': a => (!Number.isSafeInteger(a.at) || a.at < 0 || a.at > 150 ? 'at은 0~150 사이 정수로 보내 주세요.' : '') ||
    (a.count != null && (!Number.isSafeInteger(a.count) || a.count < 1 || a.count > 10) ? 'count는 1~10 사이 정수로 보내 주세요.' : '') ||
    (a.spec != null && !isObj(a.spec) ? 'spec은 객체로 보내 주세요.' : ''),
  'cut-delete': checkN,
  'export-psd': a => (a.border != null && typeof a.border !== 'boolean' ? 'border는 true/false로 보내 주세요.' : '') ||
    (a.originals != null && typeof a.originals !== 'boolean' ? 'originals는 true/false로 보내 주세요.' : '') ||
    (a.part != null && (!Number.isSafeInteger(a.part) || a.part < 1 || a.part > 50) ? 'part는 1~50 사이 정수로 보내 주세요.' : ''),
};
function checkJobArgs(type, a) {
  if (typeof a.model === 'string' && /opus/i.test(a.model)) return 'Opus는 한도를 많이 써서 쓸 수 없어요. sonnet 또는 haiku를 골라 주세요.';
  const rule = JOB_RULES[type];
  return rule ? rule(a) : '';
}
async function apiJobs(req, res, url) {
  const parts = url.pathname.split('/').filter(Boolean);   // ['api','jobs',id?,'result'?]
  if (parts.length === 2) {
    if (req.method === 'GET') return json(res,200,{jobs:[...jobs.values()].slice(-50).reverse().map(j => ({id:j.id,type:j.type,status:j.status,at:j.at}))});
    if (req.method !== 'POST') return json(res,405,{error:'지원하지 않는 요청이에요.'});
    if (req.headers['content-type']?.split(';')[0] !== 'application/json') return json(res,415,{error:'JSON으로 보내 주세요.'});
    const body = await readJson(req, maxJobBytes);
    if (!body || typeof body !== 'object' || Array.isArray(body) || typeof body.type !== 'string' || !body.type || body.type.length > 40 ||
        (body.args != null && (typeof body.args !== 'object' || Array.isArray(body.args)))) return json(res,400,{error:'{type:문자(40자 이내), args:객체} 형식으로 보내 주세요.'});
    const bad = checkJobArgs(body.type, body.args || {});
    if (bad) return json(res,400,{error:bad});
    const job = {id:randomBytes(6).toString('hex'), type:body.type, args:body.args || {}, status:'queued', result:null, error:null, progress:null, at:Date.now(), startedAt:null, doneAt:null};
    jobs.set(job.id, job); await saveJob(job); await trimJobs(); touchWork();
    const viewers = viewerStats();
    const out = {id:job.id,status:'queued',viewers};
    if (!viewers.count) out.notice = '열린 사전 화면이 없어 대기 중이에요. node local-preview.mjs --open 으로 화면을 열거나 mancls.mjs 의 --headless 를 쓰세요.';
    return json(res,200,out);
  }
  if (parts[2] === 'next' && parts.length === 3) {
    if (req.method !== 'GET') return json(res,405,{error:'지원하지 않는 요청이에요.'});
    const types = (url.searchParams.get('types') || '').split(',').map(s => s.trim()).filter(Boolean);
    const now = Date.now();
    for (const j of jobs.values()) if (j.status === 'running' && now - j.startedAt > jobStale) { j.status = 'queued'; j.startedAt = null; saveJob(j); }
    const job = [...jobs.values()].find(j => j.status === 'queued' && (!types.length || types.includes(j.type)));
    if (!job) { res.writeHead(204,{'Cache-Control':'no-store'}); return res.end(); }
    job.status = 'running'; job.startedAt = now; touchWork(); wakeJob(job.id); await saveJob(job);   // 동기 구간이라 같은 일을 두 번 가져가지 않는다
    return json(res,200,job);
  }
  const id = parts[2];
  if (!jobIdRe.test(id || '')) return json(res,400,{error:'작업 번호 형식이 아니에요.'});
  const job = jobs.get(id);
  if (parts.length === 3) {
    if (req.method !== 'GET') return json(res,405,{error:'지원하지 않는 요청이에요.'});
    if (!job) return json(res,404,{error:'그 작업이 없어요.'});
    const waitSec = Math.min(60, Math.max(0, Number(url.searchParams.get('wait')) || 0));
    if (waitSec && !['done','error'].includes(job.status)) {   // 상태나 진행 글이 바뀌면 바로, 아니면 최대 waitSec초 뒤 응답
      await new Promise(resolve => {
        let set = jobWaiters.get(id); if (!set) jobWaiters.set(id, set = new Set());
        const done = () => { clearTimeout(timer); set.delete(done); resolve(); };
        const timer = setTimeout(done, waitSec * 1000);
        set.add(done); res.on('close', done);
      });
      if (res.destroyed) return;
    }
    return json(res,200,job);
  }
  if (parts.length === 4 && parts[3] === 'progress') {
    if (req.method !== 'POST') return json(res,405,{error:'지원하지 않는 요청이에요.'});
    if (!job) return json(res,404,{error:'그 작업이 없어요.'});
    if (req.headers['content-type']?.split(';')[0] !== 'application/json') return json(res,415,{error:'JSON으로 보내 주세요.'});
    const body = await readJson(req, maxJobBytes);
    if (!body || typeof body !== 'object' || typeof body.text !== 'string' || body.text.length > 200) return json(res,400,{error:'{text:문자(200자 이내)} 형식으로 보내 주세요.'});
    job.progress = body.text; if (job.status === 'running') job.startedAt = Date.now(); touchWork();   // 활동이 있으면 15분 시계를 다시 시작(긴 작업이 두 번 돌지 않게)
    await saveJob(job); wakeJob(id);
    return json(res,200,{ok:true,id});
  }
  if (parts.length === 4 && parts[3] === 'result') {
    if (req.method !== 'POST') return json(res,405,{error:'지원하지 않는 요청이에요.'});
    if (!job) return json(res,404,{error:'그 작업이 없어요.'});
    if (req.headers['content-type']?.split(';')[0] !== 'application/json') return json(res,415,{error:'JSON으로 보내 주세요.'});
    const body = await readJson(req, maxJobBytes);
    if (!body || typeof body !== 'object' || typeof body.ok !== 'boolean') return json(res,400,{error:'{ok:true|false, result?, error?} 형식으로 보내 주세요.'});
    job.status = body.ok ? 'done' : 'error'; job.doneAt = Date.now();
    job.result = body.ok && body.result != null ? body.result : null;
    job.error = body.ok ? null : String(body.error || '실패').slice(0, 2000);
    await saveJob(job); touchWork(); wakeJob(id);
    return json(res,200,{ok:true,id,status:job.status});
  }
  return json(res,404,{error:'지원하지 않는 요청이에요.'});
}
let queued = 0;
createServer(async (req, res) => {
  if (req.headers.host !== '127.0.0.1:' + port) return json(res,403,{error:'로컬 미리보기 주소를 사용해 주세요.'});
  const url = new URL(req.url, origin);
  if (url.pathname.startsWith('/__local-codex/') || url.pathname.startsWith('/__local-claude/')) {
    const claude = url.pathname.startsWith('/__local-claude/'), prefix = claude ? '/__local-claude/' : '/__local-codex/';
    if (req.headers['x-mancls-preview'] !== '1' || (req.headers.origin && req.headers.origin !== origin) ||
        (req.headers['sec-fetch-site'] && req.headers['sec-fetch-site'] !== 'same-origin')) return json(res,403,{error:'미리보기에서 열어 주세요.'});
    const modelRequest = req.method === 'GET' && url.pathname === prefix + 'models';
    const askRequest = req.method === 'POST' && url.pathname === prefix + 'ask' &&
      req.headers['content-type']?.split(';')[0] === 'application/json';
    if (!modelRequest && !askRequest) return json(res,404,{error:'지원하지 않는 요청이에요.'});
    if (queued >= 2) return json(res,429,{error:'AI 응답을 기다린 뒤 다시 시도해 주세요.'});
    const controller = new AbortController();
    res.on('close', () => controller.abort());
    queued++;
    try {
      const result = claude
        ? (modelRequest ? (await claudeCheck(controller.signal), {models:claudeModels}) : await claudeAsk(await readBody(req),controller.signal))
        : (modelRequest ? await readModels(controller.signal) : await ask(await readBody(req),controller.signal));
      json(res,200,result);
    } catch (error) {
      if (!res.destroyed) json(res,[errors.login,errors.forbidden,claudeErrors.login,claudeErrors.forbidden].includes(error.message)?403:502,{error:error instanceof SyntaxError?'요청 형식을 확인해 주세요.':error.message});
    } finally { queued--; }
    return;
  }
  if (url.pathname.startsWith('/api/')) {
    if (req.headers['x-mancls-preview'] !== '1' || (req.headers.origin && req.headers.origin !== origin) ||
        (req.headers['sec-fetch-site'] && !['same-origin','none'].includes(req.headers['sec-fetch-site']))) return json(res,403,{error:'미리보기에서 열거나 X-Mancls-Preview: 1 머리글을 붙여 주세요.'});
    if (!tokenOk(req)) return json(res,401,{error:'토큰이 필요해요. Authorization: Bearer 토큰 또는 페이지를 서버 주소로 여세요.'});
    const controller = new AbortController(); res.on('close', () => controller.abort());
    try {
      if (url.pathname === '/api/health') return json(res,200,{ok:true,administrator:!!administrator,time:Date.now(),data:path.relative(root, dataDir),tokenRequired:!!apiToken,viewers:viewerStats(),worker:workerInfo()});
      if (url.pathname === '/api/viewer') return await apiViewer(req, res);
      if (url.pathname.startsWith('/api/worker/')) return await apiWorker(req, res, url);
      if (url.pathname === '/api/art' || url.pathname.startsWith('/api/art/')) return await apiArt(req, res, url);
      if (url.pathname === '/api/kv' || url.pathname.startsWith('/api/kv/')) return await apiKv(req, res, url);
      if (url.pathname === '/api/jobs' || url.pathname.startsWith('/api/jobs/')) return await apiJobs(req, res, url);
      if (url.pathname === '/api/boards' || url.pathname.startsWith('/api/boards/')) return await apiBoards(req, res, url);
      if (url.pathname === '/api/ai') {
        if (queued >= 2) return json(res,429,{error:'AI 응답을 기다린 뒤 다시 시도해 주세요.'});
        queued++; try { return await apiAi(req, res, controller.signal); } finally { queued--; }
      }
      return json(res,404,{error:'지원하지 않는 요청이에요.'});
    } catch (error) {
      if (!res.destroyed) json(res,error.status||([errors.login,errors.forbidden,claudeErrors.login,claudeErrors.forbidden].includes(error.message)?403:502),{error:error instanceof SyntaxError?'요청 형식을 확인해 주세요.':error.message});
      return;
    }
  }
  if (!['GET','HEAD'].includes(req.method)) return json(res,405,{error:'지원하지 않는 요청이에요.'});
  try {
    const relative = decodeURIComponent(url.pathname).slice(1) || page;
    if (relative.includes('\\') || relative.includes(':') || relative.split('/').some(part => part.startsWith('.')) || relative.split('/')[0] === 'local') throw new Error();
    const file = await fs.realpath(path.join(root, relative));
    const inside = path.relative(root,file);
    const contentType = mime.get(path.extname(file).toLowerCase());
    if (inside.startsWith('..') || path.isAbsolute(inside) || !contentType || !(await fs.stat(file)).isFile()) throw new Error();
    const headers = {'Content-Type':contentType,'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'};
    if (apiToken && path.extname(file).toLowerCase() === '.html') headers['Set-Cookie'] = 'mancls_t=' + apiToken + '; HttpOnly; SameSite=Strict; Path=/';
    res.writeHead(200,headers);
    if(req.method==='HEAD') res.end();
    else createReadStream(file).on('error',()=>res.destroy()).pipe(res);
  } catch { json(res,404,{error:'파일을 찾을 수 없어요.'}); }
}).listen(port,'127.0.0.1',()=>{
  const link=origin+'/'+page+'#ai';
  if(process.argv.includes('--open')&&process.platform==='win32'){
    const browser=spawn('explorer.exe',[link],{stdio:'ignore',windowsHide:true});
    browser.on('error',()=>console.log('Local preview: '+link));
    console.log('Local preview: '+link);
  }else if(process.argv.includes('--open')){
    spawn(process.platform==='darwin'?'open':'xdg-open',[link],{stdio:'ignore'}).on('error',()=>{});
    console.log('Local preview: '+link);
  }else console.log('Local preview: '+link);
});
