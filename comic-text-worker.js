// [[MOD:textfind]] Finds speech bubbles and stray text in a finished cut picture, inside the browser.
// Model: https://huggingface.co/ogkalu/comic-text-and-bubble-detector (Apache-2.0), RT-DETR-v2 export
// detector-v4-s_int8.onnx (11.1 MB). Checked 2026-12-15 with onnxruntime-web 1.23.2:
//   inputs  images [N,3,640,640] float32 RGB 0-1 (stretched, no mean/std), orig_target_sizes [N,2] int64 (width, height)
//   outputs labels [1,300] int64 (0 bubble, 1 text_bubble, 2 text_free), boxes [1,300,4] x1,y1,x2,y2 in original pixels, scores [1,300]
// The model file is kept in Cache Storage after the first download, so later visits do not fetch it again.
const modelUrl = 'https://huggingface.co/ogkalu/comic-text-and-bubble-detector/resolve/main/detector-v4-s_int8.onnx';
const runtimeUrl = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.23.2/dist/';
const cacheName = 'ct-models-v1';
const size = 640;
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

self.onmessage = async ({data: {id, bitmap, w, h}}) => {
  let images, sizes, outputs;
  try {
    const net = await loadSession();
    self.postMessage({stage: 'detect', id});
    const context = new OffscreenCanvas(size, size).getContext('2d', {willReadFrequently: true});
    context.drawImage(bitmap, 0, 0, size, size);
    const rgba = context.getImageData(0, 0, size, size).data, plane = size * size;
    const rgb = new Float32Array(3 * plane);
    for (let i = 0; i < plane; i++) {
      rgb[i] = rgba[i * 4] / 255;
      rgb[i + plane] = rgba[i * 4 + 1] / 255;
      rgb[i + 2 * plane] = rgba[i * 4 + 2] / 255;
    }
    const width = w || bitmap.width, height = h || bitmap.height;
    images = new ort.Tensor('float32', rgb, [1, 3, size, size]);
    sizes = new ort.Tensor('int64', BigInt64Array.from([BigInt(width), BigInt(height)]), [1, 2]);
    outputs = await net.run({images, orig_target_sizes: sizes});
    const labels = outputs.labels.data, boxes = outputs.boxes.data, scores = outputs.scores.data, found = [];
    const clip = value => Math.max(0, Math.min(1, value));
    for (let i = 0; i < scores.length; i++) {
      if (!(scores[i] >= .25)) continue;
      found.push({
        l: Number(labels[i]),
        s: Math.round(scores[i] * 1000) / 1000,
        b: [clip(boxes[i * 4] / width), clip(boxes[i * 4 + 1] / height), clip(boxes[i * 4 + 2] / width), clip(boxes[i * 4 + 3] / height)]
      });
    }
    found.sort((a, b) => b.s - a.s);
    self.postMessage({id, found: found.slice(0, 60)});
  } catch (error) {
    self.postMessage({id, error: error && error.message || String(error)});
  } finally {
    if (images) images.dispose();
    if (sizes) sizes.dispose();
    if (outputs) Object.values(outputs).forEach(output => output.dispose());
    if (bitmap && bitmap.close) bitmap.close();
  }
};
