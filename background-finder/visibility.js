(function (root) {
  "use strict";
  const S = root.SceneFinder,
    rad = Math.PI / 180;
  const angle = (a, b) => Math.abs(((a - b + 540) % 360) - 180);
  const axisDiff = (a, b) => Math.min(angle(a, b), 180 - angle(a, b));
  function frame(bearings) {
    if (!bearings.length) return null;
    const sorted = [...bearings].sort((a, b) => a - b);
    let gap = -1,
      start;
    sorted.forEach((a, i) => {
      const b = sorted[i + 1] ?? sorted[0] + 360;
      if (b - a > gap) {
        gap = b - a;
        start = b;
      }
    });
    const span = 360 - gap;
    return {
      heading: Math.round(start + span / 2) % 360,
      fov: Math.min(110, Math.max(50, Math.ceil(span + 16))),
      fits: span <= 110,
    };
  }
  function offset(p, heading, m) {
    return {
      lat: p.lat + (Math.cos(heading * rad) * m) / 111320,
      lon:
        p.lon +
        (Math.sin(heading * rad) * m) / (111320 * Math.cos(p.lat * rad)),
    };
  }
  function relations(text) {
    return Object.entries({
      평행: /나란|평행|並行|並走|parallel/i,
      건너편: /건너|너머/,
      둘러쌈: /둘러|에워|囲ま|surrounded/i,
      사이: /사이|양쪽/,
      내려다봄: /내려다|굽어|見下ろ|overlooking/i,
      좁음: /좁|narrow/i,
    })
      .filter(([, r]) => r.test(text))
      .map(([k]) => k);
  }
  function metres(s) {
    return /^\d+(\.\d+)?\s*m?$/.test(s) ? parseFloat(s) : null;
  }
  function height(t) {
    return (
      metres(t.height) ||
      Number(t["building:levels"]) * 3 ||
      (t.building ? 8 : 0)
    );
  }
  // Test the mapped lines themselves, rather than comparing bearings from a single camera.
  function follows(a, b) {
    if (!a || !b || a.axis == null || b.axis == null) return null;
    if (axisDiff(a.axis, b.axis) > 15) return false;
    if (!a.shape || !b.shape) return null;
    const separation = S.distance(a.point, b.point);
    if (separation > 350) return false;
    let length = 0;
    for (const sign of [-1, 1]) {
      for (let m = 30; m <= 120; m += 30) {
        const t = S.closest(offset(b.point, b.axis, m * sign), b.shape, 20);
        if (!t || t.distance > 15 || t.axis == null) break;
        const u = S.closest(t, a.shape, 380);
        if (
          !u ||
          u.axis == null ||
          axisDiff(t.axis, u.axis) > 18 ||
          Math.abs(u.distance - separation) > 35
        )
          break;
        length += 30;
      }
    }
    return length >= 90 ? true : null;
  }
  function crossesWater(bridge, river) {
    if (!bridge?.shape || !river?.shape) return null;
    const edges = river.shape.lines;
    for (const line of bridge.shape.lines)
      for (let i = 1; i < line.length; i++) {
        const a = line[i - 1],
          b = line[i];
        for (const edge of edges)
          for (let j = 1; j < edge.length; j++) {
            if (crossing(a, b, edge[j - 1], edge[j]) != null) return true;
          }
      }
    // Bridge endpoints often end directly on the bank.
    for (const p of S.samples(bridge.shape, 15, 55)) {
      const t = S.closest(p, river.shape, 10);
      if (
        t &&
        t.distance <= 8 &&
        t.axis != null &&
        bridge.axis != null &&
        axisDiff(t.axis, bridge.axis) > 25
      )
        return true;
    }
    return null;
  }
  // Explicit limits refer to the nearest mapped feature from the camera.
  function limits(text, keys) {
    const rules = [];
    const pattern = /([가-힣]+)\s*(\d+(?:\.\d+)?)\s*(km|m|킬로미터|미터|층)\s*(이내|이하|이상|미만|초과)/gi;
    for (const [, noun, n, unit, op] of text.matchAll(pattern)) {
      const word = noun.replace(/(?:까지|에서|은|는)$/, "");
      const metric = /^(도로폭|폭|너비|차도폭)$/.test(word) ? "도로 폭" :
        /^(건물높이|높이|빌딩높이)$/.test(word) ? "건물 높이" :
        unit === "층" && /^(고층건물|빌딩|건물)$/.test(word) ? "층수" : "거리";
      if ((unit === "층") !== (metric === "층수")) continue;
      const matches = S.keysFor(word).filter(k => keys.includes(k));
      const key = metric === "거리" ? (matches.length === 1 ? matches[0] : null) :
        metric === "도로 폭" ? "골목" : "고층건물";
      if (!key || !keys.includes(key)) continue;
      const value = Number(n) * (/^(km|킬로미터)$/i.test(unit) ? 1000 : 1);
      if (!Number.isFinite(value)) continue;
      const suffix = metric === "층수" ? "층" : "m";
      const label = key + " " + metric + " " + value + suffix + " " + op;
      rules.push({ key, metric, value, op, label, suffix });
    }
    return rules;
  }
  function checkLimits(p, rules) {
    for (const r of rules) {
      const e = p.evidence.find(t => t.key === r.key);
      const x = !e ? null : r.metric === "거리" ? S.distance(p, e.point) :
        r.metric === "도로 폭" ? metres(e.tags.width) :
        r.metric === "건물 높이" ? metres(e.tags.height) :
        Number(e.tags["building:levels"]) || null;
      p.tests[r.label] = !Number.isFinite(x) ? null :
        r.op === "미만" ? x < r.value : r.op === "초과" ? x > r.value :
        r.op === "이상" ? x >= r.value : x <= r.value;
      if (Number.isFinite(x))
        p.notes.push(r.key + " " + r.metric + " 약 " + +x.toFixed(1) + r.suffix);
    }
  }
  // Shortlist alternatives locally, then inspect their sight lines before thinning.
  function viewpoints(seed, center, radius) {
    const points = [seed];
    if (seed.kind !== "road" || seed.axis == null) return points;
    for (const m of [-30, -15, 15, 30]) {
      const t = S.closest(offset(seed, seed.axis, m), seed.anchor, 10);
      if (!t || t.distance > 10 || S.distance(center, t) > radius ||
          points.some(q => S.distance(q, t) < 8)) continue;
      points.push({ lat: t.lat, lon: t.lon });
    }
    return points;
  }
  function optionsAt(point, features, key, range) {
    const nearest = [];
    for (const f of features) {
      const bound = nearest.length < 3 ? range : nearest[2].distance;
      const hit = S.closest(point, f, bound);
      if (!hit || hit.distance > bound) continue;
      nearest.push(hit);
      nearest.sort((a, b) => a.distance - b.distance);
      if (nearest.length > 3) nearest.pop();
    }
    return nearest.map(t => ({
      key, shape: t.feature, id: t.feature.id, tags: t.feature.tags,
      name: t.feature.name, axis: t.axis, point: { lat: t.lat, lon: t.lon },
      distance: Math.round(t.distance),
      bearing: Math.round(t.distance) < 4 ? null : Math.round(S.bearing(point, t)),
    }));
  }
  function refine(seeds, features, center, radius, keys, spacing, adjust, riverRange, rules = []) {
    const scale = spacing === "tight" ? 0.6 : spacing === "wide" ? 1.5 : 1;
    const groups = keys.map(key => ({
      nearestOnly: rules.some(r => r.key === key && r.metric === "거리"),
      key, features: features.filter(f => f.categories.includes(key)),
      range: (key === "하천" && riverRange || S.types[key].radius) * scale,
    }));
    return seeds.map((seed, index) => {
      if (index >= 16) return [seed];
      const shots = [];
      for (const point of viewpoints(seed, center, radius)) {
        const choices = groups.map(g => {
          const options = optionsAt(point, g.features, g.key, g.range);
          return g.nearestOnly ? options.slice(0, 1) : options;
        })
          .filter(a => a.length);
        if (choices.length < seed.hits) continue;
        // Nearest set, single replacements and paired replacements. Bound dense scenes.
        const base = choices.map(a => a[0]);
        const sets = [base];
        for (let changes = 1; changes <= 2; changes++) {
          for (let i = 0; i < choices.length && sets.length < 32; i++)
            for (const x of choices[i].slice(1)) {
              const variant = base.slice();
              variant[i] = x;
              if (changes === 1) sets.push(variant);
              else for (let j = i + 1; j < choices.length; j++)
                for (const y of choices[j].slice(1)) {
                  if (sets.length >= 32) break;
                  const pair = variant.slice();
                  pair[j] = y;
                  sets.push(pair);
                }
            }
        }
        for (const set of sets) {
          const evidence = set.map(e => ({ ...e }));
          shots.push({
            lat: point.lat, lon: point.lon, kind: seed.kind, anchor: seed.anchor,
            d: Math.round(S.distance(center, point)), hits: evidence.length, evidence,
            name: seed.anchor.name || evidence.find(e => e.name)?.name ||
              evidence.map(e => e.key).join(" · "),
          });
        }
      }
      adjust(shots, features);
      shots.sort((a, b) => b.score - a.score ||
        (a.camera?.fov ?? 180) - (b.camera?.fov ?? 180));
      const picks = [seed];
      const distinct = t => !picks.some(q => S.distance(q, t) < 8);
      const sameView = t => picks.some(q => S.distance(q, t) < 8 &&
        t.evidence.every(e => q.evidence.some(x => x.key === e.key && x.id === e.id)));
      // Keep the original, best new composition and two different camera positions.
      for (const shot of shots) {
        if (sameView(shot) || (picks.length > 1 && !distinct(shot))) continue;
        picks.push(shot);
        if (picks.length === 4) break;
      }
      if (shots.length) for (const p of picks)
        p.notes.push("구도 " + shots.length + "개 검토 · 시야 검사 " + picks.length + "건");
      return picks;
    });
  }
  function bestView(group, matches = () => false) {
    const seed = group[0];
    const best = [...group].sort((a, b) => Number(matches(b)) - Number(matches(a)) ||
      b.score - a.score ||
      (a.blocked || 0) - (b.blocked || 0) || b.hits - a.hits)[0];
    if (best !== seed) {
      const shift = Math.round(S.distance(seed, best));
      best.notes.push((shift ? "도로 위 약 " + shift + "m 이동" : "같은 위치에서 대상 변경") +
        " · 구도 비교 " + seed.score + "점 → " + best.score + "점");
    }
    return best;
  }
  function prepare(text, keys) {
    const rel = relations(text), rules = limits(text, keys), exterior = S.appearance(text);
    return (places, features) => {
      const mountains = features.filter((f) => f.categories.includes("산")),
        towers = features.filter((f) => f.categories.includes("고층건물"));
      for (const p of places) {
        const get = (k) => p.evidence.find((e) => e.key === k),
          river = get("하천"),
          rail = get("철도"),
          bridge = get("다리"),
          village = get("마을"),
          alley = get("골목");
        p.tests = {};
        p.notes = [];
        checkLimits(p, rules);
        if (keys.includes("건물외관")) {
          const facade = get("건물외관");
          p.exterior = exterior;
          for (const rule of exterior) {
            const value = facade?.tags?.[rule.tag];
            p.tests[rule.label] = S.facadeMatch(facade?.tags, rule);
            if (value) p.notes.push(rule.label + " · 지도 기록 " + value);
          }
          p.tests.외관조망 = facade ? facade.distance >= 6 : null;
          if (keys.includes("고층건물"))
            p.tests.동일건물 = facade && get("고층건물") ? facade.id === get("고층건물").id : null;
        }
        p.keys = keys;
        p.rel = rel;
        const road = p.kind === "road" ? S.closest(p, p.anchor) : null;
        p.axis = road?.axis;
        p.width = metres((alley?.tags || p.anchor.tags).width);
        if (p.width && road) p.notes.push("도로 폭 " + p.width + "m");
        if (rel.includes("좁음"))
          p.tests.좁음 = p.width
            ? p.width <= 5
            : alley?.tags.narrow === "yes" || alley?.tags.service === "alley"
              ? true
              : null;
        if (rel.includes("평행")) {
          const water = river || get("해안");
          const a = water?.axis,
            b = rail?.axis;
          p.tests.평행 = follows(water, rail);
          if (a != null && b != null)
            p.notes.push("두 선 방향차 " + Math.round(axisDiff(a, b)) + "°");
        }
        if (keys.includes("다리")) {
          const onBridge = /(다리|교량)\s*(위|에서)/.test(text);
          if (onBridge) p.tests.교량위 = bridge ? bridge.distance <= 5 : null;
          else
            p.tests.다리조망 = bridge
              ? bridge.distance >= 26 && !p.anchor.tags.bridge
              : null;
          if (keys.includes("하천"))
            p.tests.교량횡단 = crossesWater(bridge, river);
        }
        if (p.tests.평행) p.notes.push("두 선이 약 90m 이상 나란히 이어짐");
        if (rel.includes("건너편"))
          p.tests.건너편 =
            bridge?.bearing != null && village?.bearing != null
              ? bridge.distance < village.distance &&
                angle(bridge.bearing, village.bearing) < 25
              : null;
        if (rel.includes("둘러쌈")) {
          const center = village?.point || p;
          const dirs = mountains
            .map((f) => S.closest(center, f, 3500))
            .filter((t) => t && t.distance < 3500)
            .map((t) => S.bearing(center, t));
          p.tests.둘러쌈 =
            dirs.length >= 3
              ? dirs.every((a) => dirs.some((b) => (b - a + 360) % 360 > 180))
              : null;
        }
        if (rel.includes("사이")) {
          const axis = alley?.axis ?? p.axis;
          const sides = new Set();
          if (axis != null)
            for (const f of towers) {
              const t = S.closest(p, f, 100);
              if (t && t.distance <= 100) {
                const side = Math.sin((S.bearing(p, t) - axis) * rad);
                if (Math.abs(side) > 0.25) sides.add(Math.sign(side));
              }
            }
          p.tests.사이 =
            axis != null && towers.length ? sides.size === 2 : null;
        }
        if (rail && rail.shape) {
          // Do not count a rail underfoot as visible. Sample the same mapped line farther into the scene.
          const other = p.evidence
            .filter((e) => e !== rail && e.bearing != null)
            .map((e) => e.bearing);
          if (rail.distance < 26 || !frame([...other, rail.bearing]).fits) {
            const points = S.samples(rail.shape, 35, 70)
              .map((point) => ({
                point,
                distance: Math.round(S.distance(p, point)),
                bearing: S.bearing(p, point),
              }))
              .filter(
                (x) =>
                  x.distance >= 26 &&
                  x.distance <= 250 &&
                  frame([...other, x.bearing]).fits,
              )
              .sort(
                (a, b) =>
                  frame([...other, a.bearing]).fov -
                    frame([...other, b.bearing]).fov || a.distance - b.distance,
              );
            if (points.length && rail.distance >= 8) {
              Object.assign(rail, points[0]);
              p.notes.push("선로 위 시야 목표점까지의 거리");
            }
          }
          p.tests.철도조망 = rail.distance >= 26;
        }
        if (rel.includes("내려다봄")) p.tests.내려다봄 = null;
        // A road or path underfoot is a foreground axis, not a distant target.
        p.targets = p.evidence.filter((e) => e.bearing != null);
        for (const e of p.evidence)
          if (
            e.bearing == null &&
            ["산", "하천", "해안", "고층건물", "철도", "호수"].includes(e.key)
          )
            p.tests[e.key + "방향"] = null;
        p.camera =
          frame(p.targets.map((t) => t.bearing)) ||
          (p.axis != null ? frame([p.axis]) : null);
        score(p);
      }
    };
  }
  // Fit the elevation angles into a rectilinear landscape frame as well as the horizontal bearings.
  function verticalFrame(cam, targets, aspect = 16 / 9) {
    if (!cam || !targets.length) return;
    const pitches = targets.map((t) => t.pitch);
    if (!pitches.every(Number.isFinite)) return;
    const hi = Math.max(...pitches),
      lo = Math.min(...pitches);
    const required = hi - lo + 8;
    const horizontal =
      required >= 180
        ? 180
        : (2 * Math.atan(Math.tan((required * rad) / 2) * aspect)) / rad;
    cam.pitch = Math.round((hi + lo) / 2);
    cam.fov = Math.min(110, Math.max(cam.fov, Math.ceil(horizontal)));
    cam.fits = cam.fits && horizontal <= 110;
    cam.vertical = Math.round(
      (2 * Math.atan(Math.tan((cam.fov * rad) / 2) / aspect)) / rad,
    );
  }
  function score(p) {
    const tests = Object.values(p.tests),
      ratio = p.hits / p.keys.length;
    let n = 36 * ratio + (p.kind === "road" ? 9 : 0) + (p.camera?.fits ? 9 : 0);
    n += tests.length
      ? (16 * tests.filter(Boolean).length) / tests.length
      : 16 * ratio;
    if (
      ["footway", "pedestrian", "path", "living_street"].includes(
        p.anchor?.tags.highway,
      )
    )
      n += 3;
    if (["primary", "secondary", "trunk"].includes(p.anchor?.tags.highway))
      n -= 6;
    const rays = p.targets.length;
    if (rays) n += (20 * ((p.clear || 0) - (p.blocked || 0))) / rays;
    if (p.blocked) n -= 12;
    if (tests.includes(false)) n -= 8;
    if (p.camera && !p.camera.fits) n -= 12;
    else if (p.camera?.fov > 75) n -= Math.min(8, (p.camera.fov - 75) / 4);
    if (
      p.tests.다리조망 &&
      p.targets.some((t) => t.key === "하천") === false &&
      p.keys.includes("하천")
    )
      n -= 8;
    p.score = Math.min(
      100,
      Math.max(
        0,
        Math.round(
          n +
            (p.photoBonus || 0) +
            (p.visual == null || p.pic?.reason ? 0 : (p.visual - 25) / 15),
        ),
      ),
    );
  }
  const tiles = new Map();
  async function elevation(p) {
    const n = 4096,
      x = ((p.lon + 180) / 360) * n,
      y = ((1 - Math.asinh(Math.tan(p.lat * rad)) / Math.PI) * n) / 2;
    const key = Math.floor(x) + "/" + Math.floor(y);
    if (!tiles.has(key)) {
      if (tiles.size >= 32) tiles.delete(tiles.keys().next().value);
      tiles.set(
        key,
        (async () => {
          const r = await fetch(
            "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/12/" +
              key +
              ".png",
            { signal: AbortSignal.timeout(8500) },
          );
          if (!r.ok) throw Error("DEM");
          const im = await createImageBitmap(await r.blob(), {
            colorSpaceConversion: "none",
          });
          const c = document.createElement("canvas");
          c.width = c.height = 256;
          const ctx = c.getContext("2d");
          ctx.drawImage(im, 0, 0);
          im.close();
          return ctx.getImageData(0, 0, 256, 256).data;
        })().catch(() => {
          tiles.delete(key);
          return null;
        }),
      );
    }
    const data = await tiles.get(key),
      i = ((Math.floor(y * 256) % 256) * 256 + (Math.floor(x * 256) % 256)) * 4;
    return data?.[i + 3]
      ? data[i] * 256 + data[i + 1] + data[i + 2] / 256 - 32768
      : null;
  }
  function crossing(a, b, c, d) {
    const x = b.lon - a.lon,
      y = b.lat - a.lat,
      u = d.lon - c.lon,
      v = d.lat - c.lat,
      det = x * v - y * u;
    if (!det) return null;
    const t = ((c.lon - a.lon) * v - (c.lat - a.lat) * u) / det,
      s = ((c.lon - a.lon) * y - (c.lat - a.lat) * x) / det;
    return s >= 0 && s <= 1 && t > 0 && t < 1 ? t : null;
  }
  async function sight(p, e, buildings, dem = elevation) {
    delete e.obstacle;
    delete e.drop;
    delete e.pitch;
    if (!(e.distance > 0)) return "근거리 · 지형 판정 보류";
    const b = e.point,
      steps = Math.ceil(e.distance / 25),
      samples = [];
    for (let i = 0; i <= steps; i++)
      samples.push({
        lat: p.lat + ((b.lat - p.lat) * i) / steps,
        lon: p.lon + ((b.lon - p.lon) * i) / steps,
      });
    const z = await Promise.all(samples.map(dem));
    if (z.some((h) => !Number.isFinite(h))) return "고도 미확인";
    const eye = z[0] + 1.6,
      end = z.at(-1) + height(e.tags),
      line = (t) => eye + (end - eye) * t;
    e.drop = z[0] - z.at(-1);
    e.pitch = Math.atan2(end - eye, e.distance) / rad;
    for (let i = 1; i < steps; i++)
      if (z[i] > line(i / steps) + 2) {
        e.obstacle = { kind: "지형", distance: e.distance * i / steps };
        break;
      }
    for (const f of buildings || []) {
      if (f.id === e.id) continue;
      for (const l of f.lines)
        for (let j = 1; j < l.length; j++) {
          const t = crossing(p, b, l[j - 1], l[j]);
          if (!t || t * e.distance >= (e.obstacle?.distance ?? Infinity)) continue;
          // Interpolate ground at the facade between DEM samples.
          const x = t * steps, i = Math.min(Math.floor(x), steps - 1);
          const ground = z[i] + (z[i + 1] - z[i]) * (x - i);
          const h = height(f.tags);
          if (ground + h > line(t)) {
            e.obstacle = {
              kind: "건물", distance: t * e.distance, height: h,
              source: metres(f.tags.height) ? "지도 높이" :
                Number(f.tags["building:levels"]) > 0 ? "층수 환산" : "기본값",
            };
          }
        }
    }
    if (e.obstacle) return e.obstacle.kind + " 차폐 추정";
    if (steps < 2) return "근거리 · 지형 판정 보류";
    return buildings ? "차폐 미검출" : "지형 차폐 미검출 · 건물 미확인";
  }
  // Measure relief in 12 sectors around a mapped settlement, independent of named peaks.
  async function relief(p, dem = elevation) {
    const village = p.evidence.find((e) => e.key === "마을");
    if (!village) {
      p.tests.둘러쌈 = null;
      return;
    }
    const center = village.point,
      base = await dem(center);
    if (base == null) return;
    const sectors = await Promise.all(
      Array.from({ length: 12 }, async (_, i) => {
        const pts = [700, 1400, 2300].map((d) => offset(center, i * 30, d));
        const heights = await Promise.all(pts.map(dem));
        if (heights.some((z) => z == null)) return null;
        const high = Math.max(...heights);
        return { rise: high - base, point: pts[heights.indexOf(high)] };
      }),
    );
    if (sectors.includes(null)) return;
    const hills = sectors.filter((s) => s.rise >= 80);
    const sides = [0, 3, 6, 9].filter((i) =>
      sectors.slice(i, i + 3).some((s) => s.rise >= 80),
    );
    p.tests.둘러쌈 = hills.length >= 8 && sides.length === 4;
    p.notes.push("마을 주변 12방향 중 " + hills.length + "곳이 80m 이상 높음");
    if (
      !p.evidence.some((t) => t.key === "산") &&
      p.keys.includes("산") &&
      p.tests.둘러쌈
    ) {
      // Prefer the skyline in the direction of the village. The highest distant peak can be hidden.
      const az = S.bearing(p, center);
      const ordered = hills.sort(
        (a, b) =>
          angle(az, S.bearing(p, a.point)) - angle(az, S.bearing(p, b.point)),
      );
      let point = ordered[0].point;
      const eye = await dem(p);
      if (eye != null) {
        for (const hill of ordered.slice(0, 3)) {
          const b = hill.point,
            steps = Math.ceil(S.distance(p, b) / 25);
          if (steps < 5) continue;
          const samples = Array.from({ length: steps }, (_, i) => ({
            lat: p.lat + ((b.lat - p.lat) * (i + 1)) / steps,
            lon: p.lon + ((b.lon - p.lon) * (i + 1)) / steps,
          }));
          const heights = await Promise.all(samples.map(dem));
          if (heights.some((v) => v == null)) continue;
          let peak = 0;
          for (let j = 1; j < steps; j++)
            if (
              (heights[j] - eye - 1.6) / (j + 1) >
              (heights[peak] - eye - 1.6) / (peak + 1)
            )
              peak = j;
          if (
            heights[peak] - base >= 80 &&
            peak >= 4 &&
            S.distance(p, samples[peak]) > S.distance(p, center)
          ) {
            point = samples[peak];
            break;
          }
        }
      }
      const target = {
        key: "산",
        name: "DEM 능선 추정",
        point,
        tags: {},
        distance: Math.round(S.distance(p, point)),
        bearing: S.bearing(p, point),
      };
      if (target.distance < 5) return;
      p.hits++;
      p.evidence.push(target);
      p.targets.push(target);
      p.camera = frame(p.targets.map((t) => t.bearing));
    }
  }
  async function inspect(p, buildings) {
    if ("둘러쌈" in p.tests) await relief(p);
    p.clear = p.blocked = 0;
    if (buildings)
      p.notes.push(
        "100m 내 건물 " +
          buildings.filter((f) => S.closest(p, f, 100)?.distance <= 100)
            .length +
          "동",
      );
    if (p.keys.includes("언덕길")) p.tests.도로경사 = null;
    if (p.axis != null) {
      const [a, b] = await Promise.all(
        [-50, 50].map((m) => elevation(offset(p, p.axis, m))),
      );
      if (a != null && b != null) {
        const grade = Math.abs(a - b);
        if ("도로경사" in p.tests) p.tests.도로경사 = grade >= 4;
        p.notes.push("도로축 경사 약 " + grade.toFixed(1) + "%");
        if (
          p.keys.includes("언덕길") &&
          grade >= 4 &&
          !p.evidence.some((e) => e.key === "언덕길")
        ) {
          p.evidence.push({
            key: "언덕길",
            name: "DEM 추정",
            distance: 0,
            bearing: null,
          });
          p.hits++;
        }
      }
    }
    await Promise.all(
      p.targets.map(async (e) => {
        e.visibility = await sight(p, e, buildings);
        if (e.visibility.includes("차폐 추정")) p.blocked++;
        if (e.visibility.includes("미검출")) p.clear += buildings ? 1 : 0.55;
      }),
    );
    const coast = p.targets.find((e) =>
      ["해안", "하천", "마을", "호수"].includes(e.key),
    );

    if ("내려다봄" in p.tests && coast) {
      const shots = [coast];
      if (coast.key === "해안" && coast.shape && coast.axis != null) {
        for (const metres of [-55, 55]) {
          const edge = S.closest(offset(coast.point, coast.axis, metres), coast.shape, 35);
          if (!edge || S.distance(edge, coast.point) < 20) continue;
          const sample = {...coast, point:edge, distance:S.distance(p,edge), bearing:S.bearing(p,edge)};
          sample.visibility = await sight(p, sample, buildings);
          shots.push(sample);
        }
      }
      const visible = shots.find(e => e.drop >= 5 && e.visibility.includes("미검출"));
      if (visible && visible !== coast) {
        if (coast.obstacle) p.blocked--;
        if (!coast.visibility.includes("미검출")) p.clear += buildings ? 1 : 0.55;
        delete coast.obstacle;
        Object.assign(coast,visible);
        p.camera = frame(p.targets.map(e=>e.bearing));
      }
      p.tests.내려다봄 = visible ? true : shots.some(e=>e.drop != null) ? false : null;
      if (coast.drop != null) p.notes.push(coast.key + " 대비 " + Math.round(coast.drop) + "m");
    }
    if ("평행" in p.tests && p.tests.평행 === true) {
      const pair = p.targets.filter(e => ["하천","해안","철도"].includes(e.key));
      p.tests.같은화각 = pair.length >= 2 ? frame(pair.map(e=>e.bearing)).fits : null;
      p.tests.동시조망 = pair.length < 2 || pair.some(e=>e.drop == null)
        ? null : p.tests.같은화각 && pair.every(e=>e.visibility.includes("미검출"));
    }
    verticalFrame(p.camera, p.targets);
    score(p);
  }
  function photos(p, list) {
    return list
      .map((x) => {
        const aim = frame(
          (p.targets || [])
            .filter((t) => S.distance(x, t.point) > 4)
            .map((t) => S.bearing(x, t.point)),
        );
        const delta =
          aim && Number.isFinite(x.heading)
            ? angle(x.heading, aim.heading)
            : null;
        const offAxis = (p.targets || []).some(
          (t) =>
            S.distance(x, t.point) <= 4 ||
            (!x.pano &&
              Number.isFinite(x.heading) &&
              angle(S.bearing(x, t.point), x.heading) > 35),
        );
        // A photograph taken across the subject can face the target but lose the requested composition.
        const shifted = !!(
          aim &&
          p.camera &&
          (angle(aim.heading, p.camera.heading) > 35 ||
            p.targets.some(
              (t) =>
                t.bearing != null &&
                angle(S.bearing(x, t.point), t.bearing) > 40,
            ))
        );
        const aligned =
          !shifted &&
          !offAxis &&
          aim?.fits &&
          delta != null &&
          (x.pano || delta <= 30);
        return {
          ...x,
          shifted,
          offAxis,
          aim,
          delta,
          quality:
            (aligned ? 6 : 0) +
            (x.distance <= 80 ? 4 : x.distance <= 200 ? 2 : 0) -
            x.distance / 150,
        };
      })
      .sort((a, b) => b.quality - a.quality);
  }
  // Compare each prompt with the same three controls in one model pass.
  function compareScene(result, query, controls, parts, keys) {
    const weights = new Map(result.map(x => [x.label, x.score]));
    const base = controls.reduce((sum, c) => sum + weights.get(c), 0);
    const relative = label => weights.get(label) / (weights.get(label) + base);
    const scores = parts.map(relative);
    const value = relative(query) * 0.7 + Math.min(...scores) * 0.3;
    if (!Number.isFinite(value)) throw Error("사진 비교값 누락");
    const detail = "사진 속 요소별 상대 점수 · " +
      keys.map((k, i) => k + " " + Math.round(scores[i] * 100)).join(" · ");
    return { value, detail };
  }
  root.ViewEngine = {
    compareScene,
    refine, bestView, viewpoints, limits, checkLimits,
    verticalFrame,
    follows,
    crossesWater,
    relief,
    relations,
    prepare,
    frame,
    offset,
    inspect,
    sight,
    score,
    photos,
  };
})(globalThis);
