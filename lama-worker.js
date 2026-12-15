// [[MOD:erase]] Fills a 512x512 patch of a picture where the mask is set (LaMa inpainting), inside the browser.
// Model: Carve/LaMa-ONNX lama_fp32.onnx (Apache-2.0, LaMa by Samsung AI / advimman), 208 MB, pinned to one revision.
// Same pre- and post-processing as Carve's demo app: image [1,3,512,512] float RGB 0-1, mask [1,1,512,512] float 1 = fill,
// output [1,3,512,512] RGB already 0-255. The model file is kept in Cache Storage after the first download.
// Messages: {id, rgba: Uint8ClampedArray 512*512*4, mask: Uint8Array 512*512, noGpu} -> {stage...} then {id, rgba, ms, gpu}
const modelUrl = 'https://huggingface.co/Carve/LaMa-ONNX/resolve/c3c0c9e468934d62e79c329e35d82dd09ff8c444/lama_fp32.onnx';
const runtimeUrl = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.23.2/dist/';
const cacheName = 'ct-models-v1';
const size = 512, plane = size * size;
let gpu = !!(self.navigator && navigator.gpu);   // WebGPU when the browser has it (much faster), otherwise wasm
let session = null, opening = null, onGpu = false;

async function download() {
  self.postMessage({stage: 'download', loaded: 0, total: 0});
  const response = await fetch(modelUrl);
  if (!response.ok || !response.body) throw Error('모델을 받지 못했어요 (' + response.status + ').');
  const total = +response.headers.get('content-length') || 0, reader = response.body.getReader(), parts = [];
  let loaded = 0, told = 0;
  for (;;) {
    const {done, value} = await reader.read();
    if (done) break;
    parts.push(value);
    loaded += value.length;
    if (loaded - told > 4e6) { told = loaded; self.postMessage({stage: 'download', loaded, total}); }
  }
  const out = new Uint8Array(loaded);
  let at = 0;
  for (const part of parts) { out.set(part, at); at += part.length; }
  if (total && loaded !== total) throw Error('모델을 끝까지 받지 못했어요. 다시 눌러 주세요.');
  return out.buffer;
}

async function modelBytes() {
  if (self.caches) {
    try {
      const cache = await caches.open(cacheName);
      const hit = await cache.match(modelUrl);
      if (hit) return await hit.arrayBuffer();
      const got = await download();
      try { await cache.put(modelUrl, new Response(got, {headers: {'content-type': 'application/octet-stream'}})); } catch (error) { console.debug('Model cache unavailable', error); }
      return got;
    } catch (error) {
      console.debug('Cache Storage failed, downloading directly', error);
    }
  }
  return download();
}

async function open(useGpu) {
  if (!self.ort) importScripts(runtimeUrl + (gpu ? 'ort.webgpu.min.js' : 'ort.min.js'));
  ort.env.logLevel = 'error';
  ort.env.wasm.numThreads = 1;
  ort.env.wasm.wasmPaths = runtimeUrl;
  const bytes = await modelBytes();   // from Cache Storage after the first time
  self.postMessage({stage: 'load'});
  if (useGpu) {
    try {
      session = await ort.InferenceSession.create(bytes, {executionProviders: ['webgpu']});
      onGpu = true;
      return session;
    } catch (error) {
      console.debug('LaMa WebGPU unavailable', error);
    }
  }
  session = await ort.InferenceSession.create(bytes, {executionProviders: ['wasm']});
  onGpu = false;
  return session;
}

function getSession(useGpu) {
  if (!opening) opening = open(useGpu).finally(() => { opening = null; });
  return opening;
}

async function infer(net, image, mask) {
  let outputs;
  try {
    outputs = await net.run({image, mask});
    const out = outputs[net.outputNames[0]], v = out.data, rgba = new Uint8ClampedArray(plane * 4);
    if (out.dims[2] !== size || out.dims[3] !== size) throw Error('모델 결과 크기가 달라요.');
    let bad = 0;
    for (let i = 0; i < plane; i++) {
      const r = v[i], g = v[i + plane], b = v[i + 2 * plane];
      if (!(r === r && g === g && b === b)) bad++;
      rgba[i * 4] = r; rgba[i * 4 + 1] = g; rgba[i * 4 + 2] = b; rgba[i * 4 + 3] = 255;   // Uint8ClampedArray clamps and rounds
    }
    if (bad) throw Error('NaN');
    return rgba;
  } finally {
    if (outputs) Object.values(outputs).forEach(output => output.dispose());
  }
}

self.onmessage = async ({data: {id, rgba, mask, noGpu}}) => {
  let image, hole;
  try {
    if (noGpu && !self.ort) gpu = false;
    const net = session || await getSession(gpu);
    const usingGpu = onGpu;
    self.postMessage({stage: 'run', id, gpu: onGpu});
    const rgb = new Float32Array(3 * plane), m = new Float32Array(plane);
    for (let i = 0; i < plane; i++) {
      rgb[i] = rgba[i * 4] / 255;
      rgb[i + plane] = rgba[i * 4 + 1] / 255;
      rgb[i + 2 * plane] = rgba[i * 4 + 2] / 255;
      m[i] = mask[i] ? 1 : 0;
    }
    image = new ort.Tensor('float32', rgb, [1, 3, size, size]);
    hole = new ort.Tensor('float32', m, [1, 1, size, size]);
    const started = Date.now();
    let out;
    try {
      out = await infer(net, image, hole);
    } catch (error) {
      if (!usingGpu) throw error;
      if (session === net && !opening) {
        console.debug('LaMa WebGPU run failed, using wasm', error);
        session = null;
        opening = (async () => {
          try { await net.release(); } catch (e) { /* ignore */ }
          return open(false);
        })().finally(() => { opening = null; });
      }
      out = await infer(session || await getSession(false), image, hole);
    }
    self.postMessage({id, rgba: out, ms: Date.now() - started, gpu: onGpu}, [out.buffer]);
  } catch (error) {
    self.postMessage({id, error: error && error.message || String(error)});
  } finally {
    if (image) image.dispose();
    if (hole) hole.dispose();
  }
};
