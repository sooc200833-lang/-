// Model and inference format: https://github.com/ksasao/anime-character-detector
const modelUrl = 'https://raw.githubusercontent.com/ksasao/anime-character-detector/815aeced8ed86081f251e7383d2a50a5a6d29b54/docs/character.onnx';
const runtimeUrl = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.23.2/dist/';
const size = 640;
let session;

async function loadSession() {
  if (session) return session;
  if (!self.ort) importScripts(runtimeUrl + 'ort.webgpu.min.js');
  ort.env.wasm.numThreads = 1;
  ort.env.wasm.wasmPaths = runtimeUrl;
  const response = await fetch(modelUrl);
  if (!response.ok) throw Error('모델을 다운로드하지 못했어요.');
  const bytes = await response.arrayBuffer();
  if (navigator.gpu) {
    try {
      session = await ort.InferenceSession.create(bytes, {executionProviders: ['webgpu', 'wasm']});
      return session;
    } catch (error) {
      console.debug('Character detector WebGPU unavailable', error);
    }
  }
  session = await ort.InferenceSession.create(bytes, {executionProviders: ['wasm']});
  return session;
}

function intersectionRatio(a, b) {
  const overlap = Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) *
    Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
  const area = box => (box[2] - box[0]) * (box[3] - box[1]);
  return overlap / (area(a) + area(b) - overlap);
}

function readBoxes(output, width, height) {
  if (output.dims.join(',') !== '1,8400,6') throw Error('모델의 인물 좌표 형식이 달라요.');
  const candidates = [], values = output.data;
  const clip = (coordinate, extent) => Math.max(0, Math.min(1000, coordinate / extent * 1000));
  let index = 0;
  for (const stride of [8, 16, 32]) {
    for (let y = 0; y < size / stride; y++) for (let x = 0; x < size / stride; x++, index += 6) {
      const score = values[index + 4] * values[index + 5];
      if (!(score >= .35)) continue;
      const cx = (values[index] + x) * stride, cy = (values[index + 1] + y) * stride;
      const dx = Math.exp(values[index + 2]) * stride / 2, dy = Math.exp(values[index + 3]) * stride / 2;
      const box = [clip(cx - dx, width), clip(cy - dy, height), clip(cx + dx, width), clip(cy + dy, height)];
      if (box[2] - box[0] >= 12 && box[3] - box[1] >= 12) candidates.push({box, score});
    }
  }
  candidates.sort((a, b) => b.score - a.score);
  const people = [];
  for (const {box, score} of candidates) {
    if (people.some(person => intersectionRatio(person.box, box) > .5)) continue;
    people.push({box, score, inside: [], outside: []});
    if (people.length === 12) break;
  }
  return people;
}

self.onmessage = async ({data: {bitmap}}) => {
  try {
    const net = await loadSession();
    self.postMessage({stage: 'detect'});
    const ratio = size / Math.max(bitmap.width, bitmap.height);
    const width = Math.round(bitmap.width * ratio), height = Math.round(bitmap.height * ratio);
    const context = new OffscreenCanvas(size, size).getContext('2d', {willReadFrequently: true});
    context.fillStyle = '#727272';
    context.fillRect(0, 0, size, size);
    context.drawImage(bitmap, 0, 0, width, height);
    const rgba = context.getImageData(0, 0, size, size).data, plane = size * size;
    const rgb = new Float32Array(3 * plane);
    for (let i = 0; i < plane; i++) {
      rgb[i] = rgba[i * 4];
      rgb[i + plane] = rgba[i * 4 + 1];
      rgb[i + 2 * plane] = rgba[i * 4 + 2];
    }
    const tensor = new ort.Tensor('float32', rgb, [1, 3, size, size]);
    let outputs;
    try {
      outputs = await net.run({[net.inputNames[0]]: tensor});
      self.postMessage({people: readBoxes(outputs[net.outputNames[0]], width, height)});
    } finally {
      tensor.dispose();
      if (outputs) Object.values(outputs).forEach(output => output.dispose());
    }
  } catch (error) {
    self.postMessage({error: error.message});
  } finally {
    bitmap.close();
  }
};
