/* Geometry-aware OSM scene recommender. No AI key or inferred visual claims. */
(function (root) {
  "use strict";
  const def = (words, radius, filters) => ({
    words: new RegExp(words, "i"),
    radius,
    filters,
  });
  const types = {
    산: def(
      "山に囲ま|산속|산골|산에|산들|산길|산맥|산자락|산봉우리|산이|산과|산으로|산 근처|산 옆|(^|\\s)산($|\\s|,)|mountain|mountains|peak",
      3500,
      [["natural", "peak|hill"]],
    ),
    하천: def(
      "가모강|스미다강|시냇가|강둑|川沿い|河川|한강|낙동강|금강|섬진강|청계천|태화강|강둑|강물|강줄기|강과|강 너머|하천|강변|강가|개울|시냇물|수로|강을|강이|(^|\\s)강($|\\s|,)|river|stream|canal",
      350,
      [
        ["waterway", "river|stream|canal"],
        ["water", "river|canal"],
      ],
    ),
    다리: def("다리|橋|교량|철교|돌다리|bridge", 350, [
      [
        "bridge",
        "yes|viaduct|suspension|arch|beam|covered|movable|cantilever|truss",
      ],
      ["man_made", "bridge"],
    ]),
    마을: def("集落|山村|마을|시골|촌락|농촌|village|hamlet", 900, [
      ["place", "village|hamlet|isolated_dwelling|town"],
    ]),
    고층건물: def("고층|빌딩|마천루|높은 건물|skyscraper|high.rise", 450, [
      ["building:levels", "[1-9][0-9]+"],
      [
        "height",
        "[3-9][0-9]([.][0-9]+)?|[1-9][0-9]{2,}([.][0-9]+)?",
        "building",
      ],
    ]),
    숲: def("숲|산림|수목|forest|woodland", 400, [
      ["natural", "wood"],
      ["landuse", "forest"],
    ]),
    해안: def(
      "海岸|海辺|바닷가|바닷길|바닷물|바다|해안|해변|해수욕장|coast|beach|seaside",
      500,
      [
        ["natural", "coastline|beach"],
        ["leisure", "beach_resort"],
      ],
    ),
    학교: def("학교|교정|school", 300, [
      ["amenity", "school|college|university"],
    ]),
    철도: def(
      "에노덴|鉄道|線路|선로|기차길|철도|철길|기찻길|railway|railroad",
      250,
      [["railway", "rail|light_rail|narrow_gauge"]],
    ),
    논밭: def(
      "논과|논밭|농촌|논길|논이|밭이|들판|농경지|farmland|rice field",
      350,
      [["landuse", "farmland|meadow|orchard"]],
    ),
    공장: def("공장|산업단지|factory|industrial", 350, [
      ["landuse", "industrial"],
      ["building", "industrial|factory"],
    ]),
    공원: def("공원|park", 250, [["leisure", "park|garden"]]),
    전망대: def("전망대|전망 포인트|viewpoint|lookout", 300, [
      ["tourism", "viewpoint"],
    ]),
    터널: def("터널|tunnel", 250, [["tunnel", "yes|building_passage"]]),
    골목: def("골목|좁은 길|좁은 도로|alley|backstreet", 180, [
      ["highway", "living_street"],
      ["highway", "residential|service", "narrow=yes"],
      ["highway", "residential|service", "width"],
      ["service", "alley"],
    ]),
    상점가: def(
      "상점가|상가|쇼핑거리|번화가|시장거리|shopping street|market",
      300,
      [
        ["landuse", "retail|commercial"],
        ["amenity", "marketplace"],
        ["shop", "supermarket|department_store|mall"],
      ],
    ),
    주택가: def("주택가|주거지|단독주택|residential", 400, [
      ["landuse", "residential"],
    ]),
    호수: def("호수|저수지|연못|lake|reservoir|pond", 400, [
      ["water", "lake|reservoir|pond"],
      ["landuse", "reservoir"],
    ]),
    역: def("기차역|지하철역|철도역|정거장|역 앞|station", 350, [
      ["railway", "station|halt"],
    ]),
    항구: def("항구|부두|선착장|port|harbou?r|pier", 500, [
      ["landuse", "port"],
      ["man_made", "pier"],
      ["harbour", "yes"],
    ]),
    광장: def("광장|square|plaza", 250, [
      ["place", "square"],
      ["highway", "pedestrian", "area=yes"],
    ]),
    성곽: def("성곽|성벽|고성|성터|castle|fortress", 500, [
      ["historic", "castle|fort|citywalls"],
    ]),
    언덕길: def("언덕|경사로|오르막|내리막|slope|hill road", 250, [
      ["incline", "up|down|[-+]?[0-9]+([.][0-9]+)?%", "highway"],
    ]),
  };
  const road = def("", 200, [
    [
      "highway",
      "primary|secondary|tertiary|unclassified|residential|living_street|pedestrian|footway|path|cycleway|service|track",
    ],
  ]);
  const R = Math.PI / 180,
    clamp = (v, a, b) => Math.min(b, Math.max(a, v)),
    valid = (p) => p && Number.isFinite(p.lat) && Number.isFinite(p.lon);
  function distance(a, b) {
    return (
      12742000 *
      Math.asin(
        Math.min(
          1,
          Math.sqrt(
            Math.sin(((b.lat - a.lat) * R) / 2) ** 2 +
              Math.cos(a.lat * R) *
                Math.cos(b.lat * R) *
                Math.sin(((b.lon - a.lon) * R) / 2) ** 2,
          ),
        ),
      )
    );
  }
  function bearing(a, b) {
    const d = (b.lon - a.lon) * R;
    return (
      (Math.atan2(
        Math.sin(d) * Math.cos(b.lat * R),
        Math.cos(a.lat * R) * Math.sin(b.lat * R) -
          Math.sin(a.lat * R) * Math.cos(b.lat * R) * Math.cos(d),
      ) /
        R +
        360) %
      360
    );
  }
  const norm = (v) => String(v || "").toLowerCase();
  function matches(tags, f) {
    const [k, v, extra] = f;
    return (
      new RegExp("^(?:" + v + ")$", "i").test(norm(tags[k])) &&
      (!extra ||
        (extra.includes("=")
          ? norm(tags[extra.split("=")[0]]) === extra.split("=")[1]
          : Object.hasOwn(tags, extra)))
    );
  }
  function keysFor(text, manual = []) {
    return [
      ...new Set([
        ...manual,
        ...Object.keys(types).filter((k) =>
          types[k].words.test(
            text.replace(
              /부산|울산|군산|익산|일산|용산|마산|안산|양산|아산|오산|경산|서산/g,
              " ",
            ),
          ),
        ),
      ]),
    ].filter((k) => types[k]);
  }
  function query(c, r, keys) {
    if (
      !valid(c) ||
      Math.abs(c.lat) > 85 ||
      Math.abs(c.lon) > 180 ||
      !Number.isFinite(r) ||
      r < 100 ||
      r > 25000 ||
      !keys.length ||
      keys.length > 8 ||
      keys.some((k) => !types[k])
    )
      throw Error("검색 조건을 확인하세요 (최대 8개).");
    const around = "(around:" + r + "," + c.lat + "," + c.lon + ")";
    const selector = ([k, v, extra], kind) =>
      kind +
      around +
      '["' +
      k +
      '"~"^(' +
      v +
      ')$"]' +
      (extra
        ? extra.includes("=")
          ? '["' + extra.split("=")[0] + '"="' + extra.split("=")[1] + '"]'
          : '["' + extra + '"]'
        : "") +
      ";";
    const parts = keys.map(
      (k, i) =>
        "(" +
        types[k].filters.map((f) => selector(f, "nw")).join("") +
        ")->.g" +
        i +
        ";.g" +
        i +
        " out geom 220;",
    );
    return (
      "[out:json][timeout:28];" +
      parts.join("") +
      "(" +
      road.filters.map((f) => selector(f, "way")).join("") +
      ")->.roads;.roads out geom 650;"
    );
  }
  function parse(elements) {
    const dedup = new Map();
    for (const e of elements || []) {
      const id = e.type + "/" + e.id;
      if (dedup.has(id)) continue;
      const tags = e.tags || {},
        lines = [];
      if (Array.isArray(e.geometry)) lines.push(e.geometry.filter(valid));
      for (const m of e.members || [])
        if (Array.isArray(m.geometry)) lines.push(m.geometry.filter(valid));
      if (valid(e)) lines.push([{ lat: e.lat, lon: e.lon }]);
      else if (!lines.some((x) => x.length) && valid(e.center))
        lines.push([e.center]);
      const clean = lines
        .filter((x) => x.length)
        .map((x) =>
          x.length > 240
            ? x.filter(
                (_, i) =>
                  i === x.length - 1 || i % Math.ceil(x.length / 240) === 0,
              )
            : x,
        );
      if (!clean.length) continue;
      const pts = clean.flat(),
        box = pts.reduce(
          (b, p) => [
            Math.min(b[0], p.lat),
            Math.min(b[1], p.lon),
            Math.max(b[2], p.lat),
            Math.max(b[3], p.lon),
          ],
          [Infinity, Infinity, -Infinity, -Infinity],
        );
      const categories = Object.keys(types).filter(
        (k) =>
          !(
            ["하천", "철도", "골목"].includes(k) &&
            ((tags.tunnel && tags.tunnel !== "no") ||
              tags.location === "underground" ||
              Number(tags.layer) < 0)
          ) && types[k].filters.some((f) => matches(tags, f)),
      );
      if (
        categories.includes("골목") &&
        tags.width &&
        parseFloat(tags.width) > 5
      )
        categories.splice(categories.indexOf("골목"), 1);
      if (
        categories.includes("고층건물") &&
        !(
          Number(tags["building:levels"]) >= 10 || parseFloat(tags.height) >= 30
        )
      )
        categories.splice(categories.indexOf("고층건물"), 1);
      const isRoad =
        road.filters.some((f) => matches(tags, f)) &&
        !["private", "no"].includes(norm(tags.access)) &&
        !["private", "no"].includes(norm(tags.foot)) &&
        tags.area !== "yes" &&
        (!tags.tunnel || tags.tunnel === "no") &&
        tags.location !== "underground";
      dedup.set(id, {
        id,
        tags,
        lines: clean,
        box,
        categories,
        isRoad,
        name: tags["name:ko"] || tags.name || tags["name:en"] || tags.ref || "",
      });
    }
    return [...dedup.values()];
  }
  function closest(p, f, limit = Infinity) {
    const [s, w, n, e] = f.box,
      dy = (p.lat - clamp(p.lat, s, n)) * 111320,
      dx = (p.lon - clamp(p.lon, w, e)) * 111320 * Math.cos(p.lat * R);
    if (Math.hypot(dx, dy) > limit * 1.02) return null;
    let best = null;
    const sx = 111320 * Math.cos(p.lat * R),
      sy = 111320;
    for (const line of f.lines) {
      for (let i = 0; i < line.length; i++) {
        const a = line[i],
          b = line[Math.min(i + 1, line.length - 1)],
          ax = (a.lon - p.lon) * sx,
          ay = (a.lat - p.lat) * sy,
          bx = (b.lon - a.lon) * sx,
          by = (b.lat - a.lat) * sy,
          t = clamp(-(ax * bx + ay * by) / (bx * bx + by * by || 1), 0, 1),
          d = Math.hypot(ax + t * bx, ay + t * by);
        if (!best || d < best.distance)
          best = {
            distance: d,
            lat: a.lat + t * (b.lat - a.lat),
            lon: a.lon + t * (b.lon - a.lon),
            feature: f,
            axis: distance(a, b) > 1 ? bearing(a, b) : null,
          };
      }
    }
    return best;
  }
  function samples(f, step, max) {
    const a = [];
    for (const l of f.lines) {
      if (!l.length) continue;
      a.push(l[0]);
      let walked = 0;
      for (let i = 1; i < l.length; i++) {
        const p = l[i - 1],
          q = l[i],
          d = distance(p, q);
        if (d <= 0) continue;
        for (let t = step - walked; t < d; t += step) {
          a.push({
            lat: p.lat + ((q.lat - p.lat) * t) / d,
            lon: p.lon + ((q.lon - p.lon) * t) / d,
          });
          if (a.length >= max) return a;
        }
        walked = (walked + d) % step;
      }
      a.push(l[l.length - 1]);
      if (a.length >= max) return a.slice(0, max);
    }
    return a;
  }
  function recommend(
    elements,
    c,
    r,
    keys,
    strict = false,
    spacing = "normal",
    adjust,
    riverRange = 0,
  ) {
    const fs = parse(elements),
      roads = fs.filter((f) => f.isRoad),
      groups = Object.fromEntries(
        keys.map((k) => [k, fs.filter((f) => f.categories.includes(k))]),
      ),
      grid = new Map(),
      close = spacing === "tight" ? 0.6 : spacing === "wide" ? 1.5 : 1;
    function add(p, anchor, kind) {
      if (!valid(p) || distance(c, p) > r) return;
      const k =
        Math.round(((p.lat - c.lat) * 111320) / 85) +
        ":" +
        Math.round(((p.lon - c.lon) * 111320 * Math.cos(c.lat * R)) / 85);
      if (!grid.has(k) || (kind === "road" && grid.get(k).kind !== "road"))
        grid.set(k, { lat: p.lat, lon: p.lon, anchor, kind });
    }
    // Seed from scene features, then snap to nearby mapped public-access roads/paths.
    for (const key of keys) {
      const features = [...groups[key]]
        .sort(
          (a, b) =>
            (closest(c, a)?.distance ?? Infinity) -
            (closest(c, b)?.distance ?? Infinity),
        )
        .slice(0, 160);
      for (const f of features) {
        for (const p of samples(f, Math.max(100, types[key].radius / 3), 8)) {
          let nearest = null;
          for (const road of roads) {
            const t = closest(
              p,
              road,
              nearest?.distance ?? Math.min(700, types[key].radius * close),
            );
            if (t && (!nearest || t.distance < nearest.distance)) nearest = t;
          }
          if (
            nearest &&
            nearest.distance <= Math.min(700, types[key].radius * close)
          )
            add(nearest, nearest.feature, "road");
          else add(p, f, "feature");
        }
      }
    }
    // Also consider distributed actual road points, including places between several elements.
    for (const f of roads) {
      for (const p of samples(f, 220, 6)) add(p, f, "road");
    }
    const candidates = [...grid.values()];
    const roadC = candidates
        .filter((p) => p.kind === "road")
        .sort((a, b) => distance(c, a) - distance(c, b)),
      featureC = candidates
        .filter((p) => p.kind !== "road")
        .sort((a, b) => distance(c, a) - distance(c, b));
    const ranked = [];
    for (const p of [...roadC.slice(0, 1700), ...featureC.slice(0, 550)]) {
      const evidence = [];
      let score = 0;
      for (const k of keys) {
        const threshold =
          (k === "하천" && riverRange ? riverRange : types[k].radius) * close;
        let best = null;
        for (const f of groups[k]) {
          const t = closest(
            p,
            f,
            best ? Math.min(threshold, best.distance) : threshold,
          );
          if (
            t &&
            t.distance <= threshold &&
            (!best || t.distance < best.distance)
          )
            best = t;
        }
        if (best) {
          const d = Math.round(best.distance);
          evidence.push({
            key: k,
            point: { lat: best.lat, lon: best.lon },
            axis: best.axis,
            shape: best.feature,
            tags: best.feature.tags,
            distance: d,
            name: best.feature.name,
            id: best.feature.id,
            bearing: d < 4 ? null : Math.round(bearing(p, best)),
          });
          score += 0.65 + 0.35 * (1 - best.distance / threshold);
        }
      }
      if (
        (!evidence.length &&
          !(adjust && keys.includes("언덕길") && p.kind === "road")) ||
        (strict && evidence.length !== keys.length)
      )
        continue;
      const d = distance(c, p),
        quality =
          (score / keys.length) * 80 +
          (p.kind === "road" ? 15 : 0) +
          5 * (1 - d / r);
      ranked.push({
        ...p,
        score: Math.round(quality),
        hits: evidence.length,
        evidence,
        d: Math.round(d),
        name:
          p.anchor.name ||
          evidence.find((e) => e.name)?.name ||
          evidence.map((e) => e.key).join(" · "),
      });
    }
    if (adjust) adjust(ranked, fs);
    ranked.sort((a, b) =>
      adjust
        ? b.score - a.score
        : b.hits - a.hits || b.score - a.score || a.d - b.d,
    );
    const selected = [];
    for (const p of ranked) {
      if (selected.length === (adjust ? 40 : 16)) break;
      if (
        !selected.some(
          (s) => distance(s, p) < (adjust ? 90 : keys.length === 1 ? 240 : 180),
        )
      )
        selected.push(p);
    }
    return {
      places: selected,
      counts: Object.fromEntries(keys.map((k) => [k, groups[k].length])),
      roadCount: roads.length,
      candidateCount: candidates.length,
    };
  }
  root.SceneFinder = {
    closest,
    samples,
    types,
    keysFor,
    query,
    parse,
    recommend,
    distance,
    bearing,
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
