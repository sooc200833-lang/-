import { spawn } from 'node:child_process';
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
const administrator = '<ADMIN_EMAIL>';
const mime = new Map(Object.entries({'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'application/javascript; charset=utf-8','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.glb':'model/gltf-binary','.gltf':'model/gltf+json','.bin':'application/octet-stream','.woff2':'font/woff2','.md':'text/plain; charset=utf-8'}));
const errors = {
  login: 'Codex에서 관리자 ChatGPT 계정으로 로그인해 주세요.',
  forbidden: '이 로컬 기능은 지정된 관리자 ChatGPT 계정만 사용할 수 있어요.',
  unavailable: '로컬 Codex에 연결할 수 없어요.',
  timeout: 'Codex 응답이 늦어요. 다시 시도해 주세요.',
  response: 'Codex가 답변을 완료하지 못했어요. 모델 또는 계정 사용 한도를 확인해 주세요.'
};

async function codexRequest(operation, signal) {
  const workdir = await fs.mkdtemp(path.join(tmpdir(), 'mancls-text-'));
  try {
    return await new Promise((resolve, reject) => {
      const child = spawn(process.platform === 'win32' ? 'codex.exe' : 'codex', [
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
      const timer = setTimeout(() => finish(new Error(errors.timeout)), 120000);
      signal?.addEventListener('abort', cancel, {once:true});
      child.on('error', cancel);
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
    let expected;
    const response = new Promise(resolve => {
      listeners.add(message => {
        const params = message.params || {};
        if (params.threadId !== thread.id) return;
        if (message.method === 'item/completed' && params.item?.type === 'agentMessage' &&
            (!params.item.phase || params.item.phase === 'final_answer')) {
          finals.set(params.turnId, params.item.text);
        }
        if (message.method === 'turn/completed') {
          turns.set(params.turn.id, params.turn.status);
          if (expected === params.turn.id) resolve(params.turn.status);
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
    const status = turns.get(turn.id) || await response;
    const text = finals.get(turn.id)?.trim();
    if (status !== 'completed' || !text) throw new Error(errors.response);
    return {text};
  }, signal);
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
let queued = 0;
createServer(async (req, res) => {
  if (req.headers.host !== '127.0.0.1:' + port) return json(res,403,{error:'로컬 미리보기 주소를 사용해 주세요.'});
  const url = new URL(req.url, origin);
  if (url.pathname.startsWith('/__local-codex/')) {
    if (req.headers['x-mancls-preview'] !== '1' || (req.headers.origin && req.headers.origin !== origin) ||
        (req.headers['sec-fetch-site'] && req.headers['sec-fetch-site'] !== 'same-origin')) return json(res,403,{error:'미리보기에서 열어 주세요.'});
    const modelRequest = req.method === 'GET' && url.pathname === '/__local-codex/models';
    const askRequest = req.method === 'POST' && url.pathname === '/__local-codex/ask' &&
      req.headers['content-type']?.split(';')[0] === 'application/json';
    if (!modelRequest && !askRequest) return json(res,404,{error:'지원하지 않는 요청이에요.'});
    if (queued >= 2) return json(res,429,{error:'Codex 응답을 기다린 뒤 다시 시도해 주세요.'});
    const controller = new AbortController();
    res.on('close', () => controller.abort());
    queued++;
    try {
      const result = modelRequest ? await readModels(controller.signal) : await ask(await readBody(req),controller.signal);
      json(res,200,result);
    } catch (error) {
      if (!res.destroyed) json(res,[errors.login,errors.forbidden].includes(error.message)?403:502,{error:error instanceof SyntaxError?'요청 형식을 확인해 주세요.':error.message});
    } finally { queued--; }
    return;
  }
  if (!['GET','HEAD'].includes(req.method)) return json(res,405,{error:'지원하지 않는 요청이에요.'});
  try {
    const relative = decodeURIComponent(url.pathname).slice(1) || page;
    if (relative.includes('\\') || relative.includes(':') || relative.split('/').some(part => part.startsWith('.'))) throw new Error();
    const file = await fs.realpath(path.join(root, relative));
    const inside = path.relative(root,file);
    const contentType = mime.get(path.extname(file).toLowerCase());
    if (inside.startsWith('..') || path.isAbsolute(inside) || !contentType || !(await fs.stat(file)).isFile()) throw new Error();
    res.writeHead(200,{'Content-Type':contentType,'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'});
    if(req.method==='HEAD') res.end();
    else createReadStream(file).on('error',()=>res.destroy()).pipe(res);
  } catch { json(res,404,{error:'파일을 찾을 수 없어요.'}); }
}).listen(port,'127.0.0.1',()=>{
  const link=origin+'/'+page+'#ai';
  if(process.argv.includes('--open')&&process.platform==='win32'){
    const browser=spawn('explorer.exe',[link],{stdio:'ignore',windowsHide:true});
    browser.on('error',()=>console.log('Local preview: '+link));
    console.log('Local preview: '+link);
  }else console.log('Local preview: '+link);
});
