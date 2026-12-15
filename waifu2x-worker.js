// [[MOD:upscale]] Doubles the size of a cut picture with waifu2x, inside the browser.
// waifu2x / unlimited:waifu2x by nagadomi (https://github.com/nagadomi/nunif), MIT License, Copyright (C) 2019-2023 nagadomi.
// The tiled rendering and seam blending below follow nunif's waifu2x/unlimited_waifu2x/public_html/js/runner.js and seam_blending.js.
// Models: the same ONNX exports mirrored at huggingface.co/deepghs/waifu2x_onnx (folder 20250502), pinned to one revision.
// Input [1,3,H,W] RGB 0-1, output "y". The model files are kept in Cache Storage after the first download.
const runtimeUrl = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.23.2/dist/';
const base = 'https://huggingface.co/deepghs/waifu2x_onnx/resolve/333b95cc88a6a9f39abb6426ab580f0d673f1185/20250502/onnx_models/';
const cacheName = 'ct-models-v1';
const MODELS = {
  // swin_unet art: tile_size - 16 must be a multiple of 48 (64, 112, 160, 208, 256, ...)
  swin: {path: 'swin_unet/art/noise0_scale2x.onnx', scale: 2, offset: 16, tile: 256, mb: 17},
  // cunet art: smaller and faster
  cunet: {path: 'cunet/art/noise0_scale2x.onnx', scale: 2, offset: 36, tile: 276, mb: 5}
};
const BLEND = 16;
const sessions = {};
let gpu = !!(self.navigator && navigator.gpu);   // WebGPU when the browser has it (much faster), otherwise wasm

async function bytesOf(url, big) {
  const get = async () => {
    if (big) self.postMessage({stage: 'download'});
    const response = await fetch(url);
    if (!response.ok) throw Error('모델을 받지 못했어요 (' + response.status + ').');
    return response;
  };
  if (self.caches) {
    try {
      const cache = await caches.open(cacheName);
      const hit = await cache.match(url);
      if (hit) return await hit.arrayBuffer();
      const response = await get();
      try { await cache.put(url, response.clone()); } catch (error) { console.debug('Model cache unavailable', error); }
      return await response.arrayBuffer();
    } catch (error) {
      console.debug('Cache Storage failed, downloading directly', error);
    }
  }
  return (await get()).arrayBuffer();
}

async function session(path, big) {
  if (sessions[path]) return sessions[path];
  if (!self.ort) importScripts(runtimeUrl + (gpu ? 'ort.webgpu.min.js' : 'ort.min.js'));
  ort.env.logLevel = 'error';
  ort.env.wasm.numThreads = 1;
  ort.env.wasm.wasmPaths = runtimeUrl;
  const bytes = await bytesOf(base + path, big);
  if (big) self.postMessage({stage: 'load'});
  if (gpu && big) {
    try {
      sessions[path] = await ort.InferenceSession.create(bytes, {executionProviders: ['webgpu']});
      return sessions[path];
    } catch (error) {
      console.debug('waifu2x WebGPU unavailable', error);
    }
  }
  sessions[path] = await ort.InferenceSession.create(bytes, {executionProviders: ['wasm']});
  return sessions[path];
}

const i64 = v => new ort.Tensor('int64', BigInt64Array.from([BigInt(v)]), []);

// nunif/utils/seam_blending.py
function params(H, W, scale, offset, tile) {
  const p = {yh: H * scale, yw: W * scale};
  p.inOffset = Math.ceil(offset / scale);
  p.inBlend = Math.ceil(BLEND / scale);
  p.inStep = tile - (p.inOffset * 2 + p.inBlend);
  p.outStep = p.inStep * scale;
  let hb = 0, wb = 0, ih = 0, iw = 0;
  while (ih < H + p.inOffset * 2) { ih = hb * p.inStep + tile; hb++; }
  while (iw < W + p.inOffset * 2) { iw = wb * p.inStep + tile; wb++; }
  p.hb = hb; p.wb = wb; p.bh = ih * scale; p.bw = iw * scale;
  p.pad = [p.inOffset, iw - (W + p.inOffset), p.inOffset, ih - (H + p.inOffset)];   // left, right, top, bottom
  return p;
}

function crop(x, left, top, size) {
  const [, C, H, W] = x.dims, out = new Float32Array(C * size * size);
  let k = 0;
  for (let c = 0; c < C; c++) for (let y = top; y < top + size; y++) {
    const row = c * H * W + y * W;
    for (let i = left; i < left + size; i++) out[k++] = x.data[row + i];
  }
  return new ort.Tensor('float32', out, [1, C, size, size]);
}

function singleColor(t) {
  const d = t.data, n = d.length / 3, r = d[0], g = d[n], b = d[2 * n];
  for (let i = 0; i < n; i++) if (d[i] !== r || d[i + n] !== g || d[i + 2 * n] !== b) return null;
  return [r, g, b];
}

self.onmessage = async ({data: {id, bitmap, model, noGpu}}) => {
  try {
    if (noGpu && !self.ort) gpu = false;
    const M = MODELS[model] || MODELS.swin;
    const net = await session(M.path, true);
    const padNet = await session('utils/replication_pad.onnx');
    const filterNet = await session('utils/create_seam_blending_filter.onnx');
    self.postMessage({stage: 'run', id});
    const started = Date.now(), W = bitmap.width, H = bitmap.height;
    const ctx = new OffscreenCanvas(W, H).getContext('2d', {willReadFrequently: true});
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, W, H);
    ctx.drawImage(bitmap, 0, 0);
    const rgba = ctx.getImageData(0, 0, W, H).data, plane = W * H, rgb = new Float32Array(3 * plane);
    for (let i = 0; i < plane; i++) {
      rgb[i] = rgba[i * 4] / 255;
      rgb[i + plane] = rgba[i * 4 + 1] / 255;
      rgb[i + 2 * plane] = rgba[i * 4 + 2] / 255;
    }
    const p = params(H, W, M.scale, M.offset, M.tile);
    const padded = (await padNet.run({x: new ort.Tensor('float32', rgb, [1, 3, H, W]), left: i64(p.pad[0]), right: i64(p.pad[1]), top: i64(p.pad[2]), bottom: i64(p.pad[3])})).y;
    const filter = (await filterNet.run({scale: i64(M.scale), offset: i64(M.offset), tile_size: i64(M.tile)})).y;
    const [, FH, FW] = filter.dims, FHW = FH * FW, F = filter.data;
    const bhw = p.bh * p.bw, pixels = new Float32Array(3 * bhw), weights = new Float32Array(3 * bhw);
    const out = new Uint8ClampedArray(p.yw * p.yh * 4).fill(255);
    const total = p.hb * p.wb;
    let done = 0;
    for (let hi = 0; hi < p.hb; hi++) for (let wi = 0; wi < p.wb; wi++) {
      const tile = crop(padded, wi * p.inStep, hi * p.inStep, M.tile);
      const flat = singleColor(tile);
      let y;
      if (flat) {
        y = new Float32Array(3 * FHW);
        for (let c = 0; c < 3; c++) y.fill(flat[c], c * FHW, (c + 1) * FHW);
      } else {
        const result = await net.run({x: tile});
        y = result.y.data;
        if (result.y.dims[2] !== FH || result.y.dims[3] !== FW) throw Error('모델 결과 크기가 달라요.');
      }
      // Cumulative seam blending, then copy the blended tile into the picture
      const oy = hi * p.outStep, ox = wi * p.outStep;
      for (let c = 0; c < 3; c++) for (let i = 0; i < FH; i++) {
        const by = oy + i, inside = by < p.yh;
        for (let j = 0; j < FW; j++) {
          const t = c * FHW + i * FW + j, b = c * bhw + by * p.bw + ox + j;
          const old = weights[b], next = old + F[t], keep = old / next;
          pixels[b] = pixels[b] * keep + y[t] * (1 - keep);
          weights[b] = next;
          if (inside && ox + j < p.yw) out[(by * p.yw + ox + j) * 4 + c] = pixels[b] * 255 + 0.49999;
        }
      }
      done++;
      self.postMessage({stage: 'tile', id, done, total});
    }
    const canvas = new OffscreenCanvas(p.yw, p.yh);
    canvas.getContext('2d').putImageData(new ImageData(out, p.yw, p.yh), 0, 0);
    const blob = await canvas.convertToBlob({type: 'image/png'});
    self.postMessage({id, blob, width: p.yw, height: p.yh, ms: Date.now() - started});
  } catch (error) {
    self.postMessage({id, error: error && error.message || String(error)});
  } finally {
    if (bitmap && bitmap.close) bitmap.close();
  }
};
