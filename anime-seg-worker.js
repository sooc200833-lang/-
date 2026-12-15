// [[MOD:animeseg]] Cuts every anime character out of a cut picture, inside the browser.
// Model: skytnt/anime-seg (Apache-2.0) IS-Net "isnetis", 8-bit quantized ONNX from onnx-community/anime-seg-ONNX (onnx/model_quantized.onnx, 44.2 MB).
// Same pre- and post-processing as skytnt's app.py: RGB 0-1 without mean/std, longer side scaled to 1024 and centered on black,
// input img [1,3,1024,1024] float32, output [1,1,1024,1024] 0-1 (sigmoid already applied).
// The model file is kept in Cache Storage after the first download.
const modelUrl = 'https://huggingface.co/onnx-community/anime-seg-ONNX/resolve/main/onnx/model_quantized.onnx';
const runtimeUrl = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.23.2/dist/';
const cacheName = 'ct-models-v1';
const size = 1024;
let session;

async function download() {
  self.postMessage({stage: 'download'});
  const response = await fetch(modelUrl);
  if (!response.ok) throw Error('모델을 받지 못했어요 (' + response.status + ').');
  return response;
}

async function modelBytes() {
  if (self.caches) {
    try {
      const cache = await caches.open(cacheName);
      const hit = await cache.match(modelUrl);
      if (hit) return await hit.arrayBuffer();
      const response = await download();
      try { await cache.put(modelUrl, response.clone()); } catch (error) { console.debug('Model cache unavailable', error); }
      return await response.arrayBuffer();
    } catch (error) {
      console.debug('Cache Storage failed, downloading directly', error);
    }
  }
  return (await download()).arrayBuffer();
}

async function loadSession() {
  if (session) return session;
  if (!self.ort) importScripts(runtimeUrl + 'ort.min.js');
  ort.env.logLevel = 'error';
  ort.env.wasm.numThreads = 1;
  ort.env.wasm.wasmPaths = runtimeUrl;
  const bytes = await modelBytes();
  self.postMessage({stage: 'load'});
  session = await ort.InferenceSession.create(bytes, {executionProviders: ['wasm']});
  return session;
}

self.onmessage = async ({data: {id, bitmap}}) => {
  let input, outputs;
  try {
    const net = await loadSession();
    self.postMessage({stage: 'segment', id});
    const W = bitmap.width, H = bitmap.height, k = size / Math.max(W, H), w = Math.max(1, Math.round(W * k)), h = Math.max(1, Math.round(H * k));
    const ox = Math.floor((size - w) / 2), oy = Math.floor((size - h) / 2);
    const context = new OffscreenCanvas(size, size).getContext('2d', {willReadFrequently: true});
    context.fillStyle = '#000';
    context.fillRect(0, 0, size, size);
    context.drawImage(bitmap, ox, oy, w, h);
    const rgba = context.getImageData(0, 0, size, size).data, plane = size * size, rgb = new Float32Array(3 * plane);
    for (let i = 0; i < plane; i++) {
      rgb[i] = rgba[i * 4] / 255;
      rgb[i + plane] = rgba[i * 4 + 1] / 255;
      rgb[i + 2 * plane] = rgba[i * 4 + 2] / 255;
    }
    input = new ort.Tensor('float32', rgb, [1, 3, size, size]);
    const started = Date.now();
    outputs = await net.run({[net.inputNames[0]]: input});
    const out = outputs[net.outputNames[0]], v = out.data;
    if (out.dims[out.dims.length - 1] !== size || out.dims[out.dims.length - 2] !== size) throw Error('모델 결과 크기가 달라요.');
    const alpha = new Uint8Array(w * h);   // 그림 비율 그대로(긴 변 1024), 0~255
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) alpha[y * w + x] = Math.max(0, Math.min(255, Math.round(v[(y + oy) * size + x + ox] * 255)));
    self.postMessage({id, alpha, width: w, height: h, ms: Date.now() - started}, [alpha.buffer]);
  } catch (error) {
    self.postMessage({id, error: error && error.message || String(error)});
  } finally {
    if (input) input.dispose();
    if (outputs) Object.values(outputs).forEach(output => output.dispose());
    if (bitmap && bitmap.close) bitmap.close();
  }
};
