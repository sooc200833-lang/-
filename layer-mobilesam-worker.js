// Browser model exports from https://github.com/akbartus/MobileSAM-in-the-Browser
const runtime = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.23.2/dist/';
const models = [
  'https://huggingface.co/spaces/Akbartus/projects/resolve/main/mobilesam.encoder.onnx',
  'https://raw.githubusercontent.com/akbartus/MobileSAM-in-the-Browser/main/models/mobilesam.decoder.quant.onnx'
];
const width = 1024, height = 684;
let sessions;

async function loadModels() {
  if (sessions) return sessions;
  importScripts(runtime + 'ort.min.js');
  ort.env.wasm.numThreads = 1;
  ort.env.wasm.wasmPaths = runtime;
  const buffers = await Promise.all(models.map(async url => {
    const response = await fetch(url);
    if (!response.ok) throw Error('MobileSAM model download failed: ' + response.status);
    return response.arrayBuffer();
  }));
  const options = {executionProviders: ['wasm']};
  const encoder = await ort.InferenceSession.create(buffers[0], options);
  try {
    sessions = [encoder, await ort.InferenceSession.create(buffers[1], options)];
  } catch (error) {
    await encoder.release();
    throw error;
  }
  return sessions;
}

function tensor(values, dims) {
  return new ort.Tensor('float32', new Float32Array(values), dims);
}

self.onmessage = async ({data: {bitmap, boxes}}) => {
  let embedding;
  try {
    const [encoder, decoder] = await loadModels();
    self.postMessage({stage: 'segment'});
    const ctx = new OffscreenCanvas(width, height).getContext('2d');
    ctx.drawImage(bitmap, 0, 0, width, height);
    const rgba = ctx.getImageData(0, 0, width, height).data;
    const rgb = new Float32Array(width * height * 3);
    for (let i = 0; i < width * height; i++) {
      rgb.set(rgba.subarray(i * 4, i * 4 + 3), i * 3);
    }
    const input = new ort.Tensor('float32', rgb, [height, width, 3]);
    try {
      const encoded = await encoder.run({[encoder.inputNames[0]]: input});
      embedding = encoded.image_embeddings;
    } finally {
      input.dispose();
    }
    const mask = new Uint8Array(width * height);
    for (const [left, top, right, bottom] of boxes) {
      const feeds = {
        point_coords: tensor([left * width / 1000, top * height / 1000, right * width / 1000, bottom * height / 1000], [1, 2, 2]),
        point_labels: tensor([2, 3], [1, 2]),
        mask_input: tensor(256 * 256, [1, 1, 256, 256]),
        has_mask_input: tensor([0], [1]),
        orig_im_size: tensor([height, width], [2])
      };
      let outputs;
      try {
        outputs = await decoder.run({...feeds, image_embeddings: embedding});
        const masks = outputs.masks, scores = outputs.iou_predictions?.data;
        const [, count, h, w] = masks.dims;
        if (w !== width || h !== height || !count) throw Error('Unexpected MobileSAM mask size');
        let best = 0;
        for (let j = 1; j < count; j++) if (scores?.[j] > scores?.[best]) best = j;
        const pixels = masks.data, offset = best * width * height;
        for (let i = 0; i < mask.length; i++) if (pixels[offset + i] > 0) mask[i] = 1;
      } finally {
        Object.values(feeds).forEach(value => value.dispose());
        if (outputs) Object.values(outputs).forEach(value => value.dispose());
      }
    }
    self.postMessage({mask, width, height}, [mask.buffer]);
  } catch (error) {
    self.postMessage({error: error.message});
  } finally {
    embedding?.dispose();
    bitmap.close();
  }
};
