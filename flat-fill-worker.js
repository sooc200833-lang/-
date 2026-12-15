// [[MOD:flatfill]] Flat colour fill for line art, inside the browser (no model).
// Trapped-ball fill, written here from the idea in FlatMagic (cragl.cs.gmu.edu/flatmagic) and the classic
// "trapped-ball segmentation" for cartoon line art: a ball of radius r cannot pass through a line gap narrower
// than 2r, so the fill is first grown with the ball (pixels farther than r from any line), then widened back by r
// inside the plainly connected area. No FlatMagic code is used (its backend is GPL).
// Messages: init {w,h,lum,th} → ready · fill {id,x,y,r} → {id,mask,n} · auto {id,r,min,filled} → {id,labels,count}
let W = 0, H = 0, N = 0, line = null, dist = null;

// 3-4 chamfer distance (in px * 3) from each pixel to the nearest line pixel
function distance() {
  const big = 65000, d = new Uint16Array(N);
  for (let i = 0; i < N; i++) d[i] = line[i] ? 0 : big;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    let v = d[i];
    if (!v) continue;
    if (x > 0) v = Math.min(v, d[i - 1] + 3);
    if (y > 0) {
      v = Math.min(v, d[i - W] + 3);
      if (x > 0) v = Math.min(v, d[i - W - 1] + 4);
      if (x < W - 1) v = Math.min(v, d[i - W + 1] + 4);
    }
    d[i] = v;
  }
  for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) {
    const i = y * W + x;
    let v = d[i];
    if (!v) continue;
    if (x < W - 1) v = Math.min(v, d[i + 1] + 3);
    if (y < H - 1) {
      v = Math.min(v, d[i + W] + 3);
      if (x < W - 1) v = Math.min(v, d[i + W + 1] + 4);
      if (x > 0) v = Math.min(v, d[i + W - 1] + 4);
    }
    d[i] = v;
  }
  return d;
}

const queue = () => new Int32Array(N);

// 4-connected flood from seeds over pixels where ok(i) is true; marks out[i]=val, returns count
function flood(seeds, ok, out, val) {
  const q = queue();
  let head = 0, tail = 0;
  for (const s of seeds) if (out[s] !== val && ok(s)) { out[s] = val; q[tail++] = s; }
  while (head < tail) {
    const i = q[head++], x = i % W;
    if (x > 0 && out[i - 1] !== val && ok(i - 1)) { out[i - 1] = val; q[tail++] = i - 1; }
    if (x < W - 1 && out[i + 1] !== val && ok(i + 1)) { out[i + 1] = val; q[tail++] = i + 1; }
    if (i >= W && out[i - W] !== val && ok(i - W)) { out[i - W] = val; q[tail++] = i - W; }
    if (i < N - W && out[i + W] !== val && ok(i + W)) { out[i + W] = val; q[tail++] = i + W; }
  }
  return tail;
}

// Grow region `m` (value v) by up to `steps` 4-connected steps into pixels where ok(i)
function grow(m, v, steps, ok) {
  let front = [];
  for (let i = 0; i < N; i++) if (m[i] === v) front.push(i);
  for (let s = 0; s < steps && front.length; s++) {
    const next = [];
    for (const i of front) {
      const x = i % W, nb = [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i >= W ? i - W : -1, i < N - W ? i + W : -1];
      for (const j of nb) if (j >= 0 && m[j] !== v && ok(j)) { m[j] = v; next.push(j); }
    }
    front = next;
  }
}

function nearestOpen(s, rad) {
  const sx = s % W, sy = (s - sx) / W;
  let best = -1, bd = 1e9;
  for (let y = Math.max(0, sy - rad); y <= Math.min(H - 1, sy + rad); y++) for (let x = Math.max(0, sx - rad); x <= Math.min(W - 1, sx + rad); x++) {
    const i = y * W + x, d = (x - sx) * (x - sx) + (y - sy) * (y - sy);
    if (!line[i] && d < bd) { bd = d; best = i; }
  }
  return best;
}

function fillAt(x, y, r, blocked) {
  let s = y * W + x;
  const free = i => !line[i] && !(blocked && blocked[i]);
  if (!free(s)) s = nearestOpen(s, 4);
  const mask = new Uint8Array(N);
  if (s < 0 || !free(s)) return {mask, n: 0};
  const plain = new Uint8Array(N);
  flood([s], free, plain, 1);
  // Shrink the ball until it fits near the tap (thin straps, hair strands)
  const sx = s % W, sy = (s - sx) / W;
  let rr = r, seed = s;
  while (rr > 0) {
    const need = rr * 3, win = rr * 2 + 2;
    seed = -1;
    let bestD = need;
    for (let yy = Math.max(0, sy - win); yy <= Math.min(H - 1, sy + win); yy++) for (let xx = Math.max(0, sx - win); xx <= Math.min(W - 1, sx + win); xx++) {
      const i = yy * W + xx;
      if (plain[i] && dist[i] > bestD) { bestD = dist[i]; seed = i; }
    }
    if (seed >= 0) break;
    rr--;
  }
  if (rr <= 0) {
    for (let i = 0; i < N; i++) mask[i] = plain[i];
  } else {
    const need = rr * 3;
    flood([seed], i => plain[i] && dist[i] > need, mask, 1);
    grow(mask, 1, rr + 1, i => plain[i] === 1);
  }
  // Colour slightly under the lines so no white seam shows between fill and line
  grow(mask, 1, 2, i => line[i] === 1 && !(blocked && blocked[i]));
  let n = 0;
  for (let i = 0; i < N; i++) n += mask[i];
  return {mask, n};
}

function auto(r, min, filled) {
  // Each core pixel is visited once (seen), so tiny cores between hatching lines stay cheap
  const labels = new Int32Array(N), need = r * 3, seen = new Uint8Array(N), q = queue();
  const open = i => !line[i] && !filled[i] && !labels[i];
  let count = 0;
  for (let s = 0; s < N; s++) {
    if (seen[s] || !open(s) || dist[s] <= need) continue;
    let head = 0, tail = 0;
    const okCore = i => !seen[i] && open(i) && dist[i] > need;
    seen[s] = 1; q[tail++] = s;
    while (head < tail) {
      const i = q[head++], x = i % W;
      if (x > 0 && okCore(i - 1)) { seen[i - 1] = 1; q[tail++] = i - 1; }
      if (x < W - 1 && okCore(i + 1)) { seen[i + 1] = 1; q[tail++] = i + 1; }
      if (i >= W && okCore(i - W)) { seen[i - W] = 1; q[tail++] = i - W; }
      if (i < N - W && okCore(i + W)) { seen[i + W] = 1; q[tail++] = i + W; }
    }
    if (tail < min) continue;
    count++;
    for (let k = 0; k < tail; k++) labels[q[k]] = count;
    // Widen the core back by r+1 steps through open pixels (stays inside the plainly connected area)
    let front = Array.from(q.subarray(0, tail));
    for (let step = 0; step <= r && front.length; step++) {
      const next = [];
      for (const i of front) {
        const x = i % W, nb = [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i >= W ? i - W : -1, i < N - W ? i + W : -1];
        for (const j of nb) if (j >= 0 && open(j)) { labels[j] = count; next.push(j); }
      }
      front = next;
    }
  }
  // Every other unfilled pixel (slivers, thin parts, the lines themselves) joins the nearest region
  let head = 0, tail = 0;
  for (let i = 0; i < N; i++) if (labels[i]) q[tail++] = i;
  while (head < tail) {
    const i = q[head++], x = i % W, v = labels[i];
    const nb = [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i >= W ? i - W : -1, i < N - W ? i + W : -1];
    for (const j of nb) if (j >= 0 && !labels[j] && !filled[j]) { labels[j] = v; q[tail++] = j; }
  }
  return {labels, count};
}

self.onmessage = ({data}) => {
  try {
    if (data.t === 'init') {
      W = data.w; H = data.h; N = W * H;
      line = new Uint8Array(N);
      const th = data.th || 200;
      for (let i = 0; i < N; i++) line[i] = data.lum[i] < th ? 1 : 0;
      dist = distance();
      self.postMessage({t: 'ready'});
    } else if (data.t === 'fill') {
      const {mask, n} = fillAt(data.x, data.y, data.r, null);
      self.postMessage({id: data.id, mask, n}, [mask.buffer]);
    } else if (data.t === 'auto') {
      const {labels, count} = auto(data.r, data.min, data.filled);
      self.postMessage({id: data.id, labels, count}, [labels.buffer]);
    }
  } catch (error) {
    self.postMessage({id: data.id, error: error && error.message || String(error)});
  }
};
