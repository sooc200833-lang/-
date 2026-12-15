// [[MOD:facebub]] Finds anime faces in a finished cut picture, inside the browser, so automatic speech bubbles can avoid them.
// Model: https://huggingface.co/deepghs/anime_face_detection (MIT), face_detect_v1.4_n/model.onnx (12.1 MB, YOLOv8, label "face",
// threshold.json 0.278). Checked 2026-12-15 with onnxruntime-web 1.23.2:
//   input  images [1,3,H,W] float32 RGB 0-1 — here 640x640 letterboxed with grey 114 padding
//   output output0 [1,5,8400] = cx, cy, w, h (pixels of the 640 input), score
// The model file is kept in Cache Storage after the first download, so later visits do not fetch it again.
const modelUrl = 'https://huggingface.co/deepghs/anime_face_detection/resolve/main/face_detect_v1.4_n/model.onnx';
const runtimeUrl = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.23.2/dist/';
const cacheName = 'ct-models-v1';
const size = 640, minScore = .3;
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

function iou(a, b) {
  const w = Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])), h = Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
  const o = w * h, area = r => (r[2] - r[0]) * (r[3] - r[1]);
  return o / Math.max(1e-6, area(a) + area(b) - o);
}

self.onmessage = async ({data: {id, bitmap}}) => {
  let images, outputs;
  try {
    const net = await loadSession();
    self.postMessage({stage: 'detect', id});
    const W = bitmap.width, H = bitmap.height, k = size / Math.max(W, H), dw = Math.round(W * k), dh = Math.round(H * k);
    const ox = Math.floor((size - dw) / 2), oy = Math.floor((size - dh) / 2);
    const context = new OffscreenCanvas(size, size).getContext('2d', {willReadFrequently: true});
    context.fillStyle = 'rgb(114,114,114)';
    context.fillRect(0, 0, size, size);
    context.drawImage(bitmap, ox, oy, dw, dh);
    const rgba = context.getImageData(0, 0, size, size).data, plane = size * size;
    const rgb = new Float32Array(3 * plane);
    for (let i = 0; i < plane; i++) {
      rgb[i] = rgba[i * 4] / 255;
      rgb[i + plane] = rgba[i * 4 + 1] / 255;
      rgb[i + 2 * plane] = rgba[i * 4 + 2] / 255;
    }
    images = new ort.Tensor('float32', rgb, [1, 3, size, size]);
    outputs = await net.run({[net.inputNames[0]]: images});
    const out = outputs[net.outputNames[0]], v = out.data, n = out.dims[2];
    if (out.dims[1] !== 5) throw Error('모델의 얼굴 좌표 형식이 달라요.');
    const cand = [];
    for (let i = 0; i < n; i++) {
      const s = v[4 * n + i];
      if (!(s >= minScore)) continue;
      const cx = v[i], cy = v[n + i], w = v[2 * n + i], h = v[3 * n + i];
      const clip = (value, max) => Math.max(0, Math.min(1, value / max));
      cand.push({s, b: [clip((cx - w / 2 - ox) / k, W), clip((cy - h / 2 - oy) / k, H), clip((cx + w / 2 - ox) / k, W), clip((cy + h / 2 - oy) / k, H)]});
    }
    cand.sort((a, b) => b.s - a.s);
    const faces = [];
    for (const f of cand) {
      if (faces.some(g => iou(g.b, f.b) > .45)) continue;
      if (f.b[2] - f.b[0] < .005 || f.b[3] - f.b[1] < .005) continue;
      faces.push(f);
      if (faces.length === 12) break;
    }
    self.postMessage({id, faces: faces.map(f => f.b.map(x => Math.round(x * 1000) / 1000).concat([Math.round(f.s * 100) / 100]))});
  } catch (error) {
    self.postMessage({id, error: error && error.message || String(error)});
  } finally {
    if (images) images.dispose();
    if (outputs) Object.values(outputs).forEach(output => output.dispose());
    if (bitmap && bitmap.close) bitmap.close();
  }
};
