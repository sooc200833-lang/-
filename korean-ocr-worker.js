// [[MOD:localread]] Korean line recognition in the browser (no inference API).
// Apache-2.0: PaddleOCR korean_PP-OCRv5_mobile_rec, ONNX conversion by monkt.
// https://huggingface.co/monkt/paddleocr-onnx/tree/7b02d0a30a07ba2b92ad1ff5a8941ae2c633de65/languages/korean
// rec.onnx: 13,401,252 bytes. dict.txt: 11,945 UTF-8 entries, plus CTC blank and space.
const lrModelRoot = 'https://huggingface.co/monkt/paddleocr-onnx/resolve/7b02d0a30a07ba2b92ad1ff5a8941ae2c633de65/languages/korean/';
const lrRuntime = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.23.2/dist/';
let lrSession, lrDictionary;

function lrDecode(values, steps, dictionary) {
  const classes = dictionary.length + 2;
  let previous = 0, text = '', sum = 0, count = 0;
  for (let step = 0; step < steps; step++) {
    const offset = step * classes;
    let best = 0;
    for (let i = 1; i < classes; i++) {
      if (values[offset + i] > values[offset + best]) best = i;
    }
    if (best && best !== previous) {
      text += best === classes - 1 ? ' ' : dictionary[best - 1];
      sum += values[offset + best];
      count++;
    }
    previous = best;
  }
  return {text: text.trim(), confidence: count ? sum / count : 0};
}

function lrSplitLines(rgba, width, height) {
  const total = width * height, gray = new Uint8Array(total), histogram = new Uint32Array(256);
  for (let i = 0; i < total; i++) {
    gray[i] = Math.round(.299 * rgba[i * 4] + .587 * rgba[i * 4 + 1] + .114 * rgba[i * 4 + 2]);
    histogram[gray[i]]++;
  }
  // Determine the majority background and the two contrast tails.
  function percentile(fraction) {
    let count = 0;
    for (let i = 0; i < 256; i++) {
      count += histogram[i];
      if (count >= total * fraction) return i;
    }
    return 255;
  }
  const background = percentile(.5), low = percentile(.015), high = percentile(.985);
  const invert = high - background > background - low;
  const contrast = Math.max(high - background, background - low);
  const threshold = Math.max(20, contrast * .27);
  const ink = new Uint8Array(total);
  for (let i = 0; i < total; i++) {
    gray[i] = invert ? 255 - gray[i] : gray[i];
    ink[i] = (invert ? 255 - background : background) - gray[i] >= threshold ? 1 : 0;
  }
  const queue = new Int32Array(total), projection = new Uint32Array(height);
  const left = new Int32Array(height).fill(width), right = new Int32Array(height);
  const sizes = [];
  for (let start = 0; start < total; start++) {
    if (!ink[start]) continue;
    let end = 1, x0 = width, x1 = 0, y0 = height, y1 = 0;
    queue[0] = start;
    ink[start] = 0;
    for (let at = 0; at < end; at++) {
      const index = queue[at], x = index % width, y = Math.floor(index / width);
      x0 = Math.min(x0, x); x1 = Math.max(x1, x);
      y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const next = index + dy * width + dx;
        if (x + dx < 0 || x + dx >= width || next < 0 || next >= total || !ink[next]) continue;
        ink[next] = 0;
        queue[end++] = next;
      }
    }
    const span = x1 - x0 + 1, tall = y1 - y0 + 1;
    const outline = span >= width * .78 && (tall >= height * .75 && end < span * tall * .27 ||
      tall <= Math.max(2, height * .035) && (y0 < height * .12 || y1 >= height * .88));
    const speck = end < Math.max(2, Math.round(Math.min(width, height) * .045));
    if (outline || speck) {
      for (let at = 0; at < end; at++) gray[queue[at]] = 255;
      continue;
    }
    if (tall >= 4) sizes.push(tall);
    for (let at = 0; at < end; at++) {
      const index = queue[at], y = Math.floor(index / width), x = index % width;
      projection[y]++;
      left[y] = Math.min(left[y], x);
      right[y] = Math.max(right[y], x + 1);
    }
  }
  sizes.sort((a, b) => a - b);
  const glyph = sizes[Math.floor(sizes.length * .65)] || 6;
  const gap = Math.max(1, Math.min(Math.round(glyph * .4), Math.round(height * .08)));
  const groups = [];
  for (let y = 0; y < height; y++) {
    if (!projection[y]) continue;
    const previous = groups.at(-1);
    if (previous && y - previous.bottom <= gap) {
      previous.bottom = y + 1;
      previous.left = Math.min(previous.left, left[y]);
      previous.right = Math.max(previous.right, right[y]);
    } else {
      groups.push({top: y, bottom: y + 1, left: left[y], right: right[y]});
    }
  }
  const lines = groups.filter(line => line.bottom - line.top >= Math.max(3, glyph * .3));
  const vertical = height > width * 1.25 && lines.length > 0 &&
    lines.every(line => line.right - line.left < (line.bottom - line.top) * 1.45);
  const padding = Math.max(2, Math.round(glyph * .11));
  return {gray, vertical, lines: vertical ? [] : lines.map((line, i) => [
    Math.max(0, line.top - padding, lines[i - 1] ? Math.ceil((lines[i - 1].bottom + line.top) / 2) : 0),
    Math.max(0, line.left - padding),
    Math.min(height, line.bottom + padding, lines[i + 1] ? Math.ceil((line.bottom + lines[i + 1].top) / 2) : height),
    Math.min(width, line.right + padding)
  ])};
}

async function lrModelFile(name, expectedBytes) {
  const url = lrModelRoot + name;
  let cache, hit;
  try {
    cache = await self.caches?.open('ct-models-v1');
    hit = await cache?.match(url);
  } catch (error) {
    console.debug('OCR model cache unavailable', error);
  }
  if (hit) return hit.arrayBuffer();
  self.postMessage({stage: 'download'});
  try {
    const response = await fetch(url);
    if (!response.ok) throw Error(response.status);
    const storing = cache?.put(url, response.clone()).catch(error => {
      console.debug('OCR model cache write failed', error);
    });
    if (!expectedBytes || !response.body) {
      const bytes = await response.arrayBuffer();
      await storing;
      return bytes;
    }
    const bytes = new Uint8Array(expectedBytes), reader = response.body.getReader();
    let loaded = 0, reported = 0;
    while (true) {
      const {done, value} = await reader.read();
      if (done) break;
      bytes.set(value, loaded);
      loaded += value.byteLength;
      const percent = Math.floor(loaded * 100 / expectedBytes);
      if (percent >= reported + 5 || percent === 100) {
        reported = percent;
        self.postMessage({stage: 'download', percent});
      }
    }
    if (loaded !== expectedBytes) throw Error('Unexpected model length');
    await storing;
    return bytes.buffer;
  } catch {
    throw Error('한국어 글자 모델을 받지 못했어요. 인터넷 연결을 확인해 주세요.');
  }
}

async function lrOpenModel() {
  if (lrSession) return;
  const bytes = await lrModelFile('rec.onnx', 13401252);
  const dictionary = new TextDecoder().decode(await lrModelFile('dict.txt')).replace(/\r/g, '').replace(/\n$/, '').split('\n');
  if (dictionary.length !== 11945) throw Error('한국어 글자 목록을 열지 못했어요.');
  self.postMessage({stage: 'load'});
  if (!self.ort) importScripts(lrRuntime + 'ort.min.js');
  ort.env.logLevel = 'error';
  ort.env.wasm.numThreads = 1;
  ort.env.wasm.wasmPaths = lrRuntime;
  lrSession = await ort.InferenceSession.create(bytes, {executionProviders: ['wasm']});
  lrDictionary = dictionary;
}

async function lrRecognize(gray, stride, [top, left, bottom, right]) {
  const height = 48, sourceHeight = bottom - top, sourceWidth = right - left;
  const width = Math.max(4, Math.round(height * sourceWidth / sourceHeight));
  const plane = width * height, input = new Float32Array(plane * 3);
  for (let y = 0; y < height; y++) {
    const sy = Math.max(0, Math.min(sourceHeight - 1, (y + .5) * sourceHeight / height - .5));
    const y0 = Math.floor(sy), y1 = Math.min(sourceHeight - 1, y0 + 1);
    for (let x = 0; x < width; x++) {
      const sx = Math.max(0, Math.min(sourceWidth - 1, (x + .5) * sourceWidth / width - .5));
      const x0 = Math.floor(sx), x1 = Math.min(sourceWidth - 1, x0 + 1);
      const a = (top + y0) * stride + left, b = (top + y1) * stride + left;
      const upper = gray[a + x0] + (gray[a + x1] - gray[a + x0]) * (sx - x0);
      const lower = gray[b + x0] + (gray[b + x1] - gray[b + x0]) * (sx - x0);
      const value = (upper + (lower - upper) * (sy - y0)) / 127.5 - 1;
      const offset = y * width + x;
      input[offset] = input[offset + plane] = input[offset + plane * 2] = value;
    }
  }
  const tensor = new ort.Tensor('float32', input, [1, 3, height, width]);
  let output;
  try {
    ({fetch_name_0: output} = await lrSession.run({x: tensor}));
    return lrDecode(output.data, output.dims[1], lrDictionary);
  } finally {
    tensor.dispose();
    output?.dispose();
  }
}

if (typeof module !== 'undefined') module.exports = {lrSplitLines, lrDecode};
else self.onmessage = async ({data: {id, pixels, width, height}}) => {
  try {
    const {gray, lines, vertical} = lrSplitLines(pixels, width, height);
    const results = [];
    if (lines.length) {
      await lrOpenModel();
      self.postMessage({stage: 'read'});
      for (const line of lines) {
        if ((line[3] - line[1]) / (line[2] - line[0]) > 64) {
          results.push({text: '', confidence: 0});
        } else {
          results.push(await lrRecognize(gray, width, line));
        }
      }
    }
    self.postMessage({id, lines: results, vertical});
  } catch (error) {
    console.debug('Korean OCR failed', error);
    self.postMessage({id, error: /^한국어 글자/.test(error.message) ? error.message :
      '한국어 글자 모델을 열거나 실행하지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요.'});
  }
};
// [[/MOD:localread]]
