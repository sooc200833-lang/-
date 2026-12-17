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
    건물외관: def("건물외관|건물 외관", 220, [["building", ".+"]]),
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
  const colors = [
    [/빨간|빨강|붉은|적색|레드/, "red", "빨강", "red|darkred|firebrick|#ff0000|#f00"],
    [/파란|파랑|푸른|청색/, "blue", "파랑", "blue|navy|skyblue|#0000ff|#00f"],
    [/흰색|흰|하얀|화이트|백색/, "white", "흰색", "white|#ffffff|#fff"],
    [/검은|검정|검은색|검정색|블랙/, "black", "검정", "black|#000000|#000"],
    [/회색|회빛/, "gray", "회색", "gray|grey|#808080"],
    [/노란|노랑|황색/, "yellow", "노랑", "yellow|#ffff00|#ff0"],
    [/초록|녹색|초록색/, "green", "초록", "green|darkgreen|#008000"],
    [/갈색|밤색/, "brown", "갈색", "brown|#a52a2a"],
  ];
  function appearance(text) {
    const rules = [];
    const add = (tag, label, term, values) =>
      rules.push({tag, label, term, values: values.split("|")});
    for (const [re, en, ko, values] of colors) {
      const match = re.exec(text);
      if (!match) continue;
      const tail = text.slice(match.index + match[0].length).replace(/^색?\s*(?:의\s*)?/, "");
      if (/^(?:기와\s*)?지붕/.test(tail))
        add("roof:colour", "지붕 " + ko, en + " roof", values);
      else if (/^(?:벽돌|콘크리트|유리|목조|나무)?\s*(?:\d+층\s*)?(?:단독\s*)?(?:외벽|벽면|건물|집|주택|빌딩|고층|아파트|벽돌)/.test(tail))
        add("building:colour", "외벽 " + ko, en + " facade", values);
    }
    if (/건물|외벽|빌딩|주택|집|아파트/.test(text)) {
      if (/벽돌/.test(text)) add("building:material","벽돌","brick walls","brick|bricks");
      if (/유리/.test(text)) add("building:material","유리","glass facade","glass");
      if (/목조|나무 외벽/.test(text)) add("building:material","목재","wooden walls","wood|timber");
      if (/콘크리트/.test(text)) add("building:material","콘크리트","concrete walls","concrete");
    }
    if (/박공|삼각형?\s*지붕/.test(text)) add("roof:shape","박공 지붕","gable roof","gabled");
    if (/평지붕|평평한\s*지붕/.test(text)) add("roof:shape","평지붕","flat roof","flat");
    if (/돔형?\s*지붕/.test(text)) add("roof:shape","돔 지붕","domed roof","dome");
    const floors=text.match(/(?:^|[^\d.])(\d{1,3})\s*층(?!\s*(?:이상|이하|미만|초과))/);
    if (floors && Number(floors[1])>0 && /집|주택|건물|빌딩|아파트|학교|상가/.test(text))
      add("building:levels",floors[1]+"층",floors[1]+" story building",floors[1]);
    if (/단독\s*주택/.test(text)) add("building","단독주택","detached house","detached");
    else if (/주택(?!가)/.test(text) && rules.length)
      add("building","주택","residential house","house|detached|terrace|semidetached_house|residential|bungalow");
    if (/아파트/.test(text)) add("building","아파트","apartment building","apartments");
    if (/맨사드/.test(text)) add("roof:shape","맨사드 지붕","mansard roof","mansard");
    if (/우진각|모임지붕/.test(text)) add("roof:shape","우진각 지붕","hipped roof","hipped");
    return rules;
  }
  // Photo-only descriptions don't assert the presence of any OSM tag.
  function photoRules(text) {
    const rules=appearance(text);
    const add=(label,term,alternative)=>rules.push({label,term,alternative});
    if (/덩굴|담쟁이/.test(text)) add("덩굴","ivy covering the walls","bare walls");
    if (/낡은|오래된|노후/.test(text)) add("오래된 외관","weathered exterior","new modern exterior");
    if (/둥근 모서리|곡면|곡선형/.test(text)) add("곡면","curved facade","angular rectangular facade");
    if (/한옥/.test(text)) add("한옥","traditional Korean hanok","modern apartment block");
    if (/고층|마천루/.test(text)) add("고층","high-rise tower","low-rise building");
    if (/학교/.test(text)) add("학교","school building","office tower");
    if (/주택(?!가)/.test(text) && !rules.some(r=>r.tag==="building"))
      add("주택","residential house","office tower");
    return rules;
  }
  function photoPrompts(rules) {
    const alternatives={
      "roof:shape":["gable roof","flat roof","hipped roof","domed roof"],
      "building:material":["brick walls","concrete walls","glass facade","wooden walls"],
      "building:colour":colors.map(c=>c[1]+" facade"),
      "roof:colour":colors.map(c=>c[1]+" roof"),
      "building:levels":["1 story building","2 story building","3 story building","multi-story tower"],
      building:["apartment building","residential house","office building"],
    };
    const prompt=term=>"an exterior photo of a building with "+term;
    const groups=rules.map(r=>({
      label:r.label,positive:prompt(r.term),
      negatives:(alternatives[r.tag] || [r.alternative]).filter(t=>t && t!==r.term).map(prompt)
    }));
    const scene=prompt(rules.map(r=>r.term).join(" and "));
    const other=["a street without a prominent building","an interior room","a different building exterior"];
    return {groups,scene,other,labels:[...new Set([scene,...other,...groups.flatMap(g=>[g.positive,...g.negatives])])]};
  }
  function photoSimilarity(plan,output) {
    const weights=new Map(output.map(x=>[x.label,x.score]));
    const compare=(pos,neg)=>{
      const a=weights.get(pos), b=Math.max(...neg.map(x=>weights.get(x)));
      if (!Number.isFinite(a+b)) throw Error("사진 설명 비교 누락");
      return a+b>0 ? a/(a+b) : 0;
    };
    const parts=plan.groups.map(g=>({label:g.label,value:compare(g.positive,g.negatives)}));
    const scene=compare(plan.scene,plan.other);
    const mean=parts.reduce((n,p)=>n+p.value,0)/parts.length;
    return {score:Math.round(100*(scene*.35+mean*.4+Math.min(...parts.map(p=>p.value))*.25)),parts};
  }
  function facadeMatch(tags, rule) {
    const value = String(tags?.[rule.tag] || "").trim().toLowerCase();
    if (!value || value === "unknown") return null;
    if (rule.tag==="building" && (value==="yes" || (value==="residential" && rule.label!=="주택") || (value==="house" && rule.label==="단독주택"))) return null;
    if (rule.tag==="building:levels" && !/^\d+$/.test(value)) return null;
    if (rule.values.includes(value)) return true;
    if (rule.tag.endsWith("colour") && !colors.some(c => c[3].split("|").includes(value))) return null;
    return false;
  }
  function buildingsByLook(fs, rules, keys, center, radius) {
    if (!rules.length) return [];
    const context=keys.filter(k=>!["건물외관","고층건물"].includes(k));
    const groups=context.map(key=>({key,items:fs.filter(f=>f.categories.includes(key))}));
    const rows=[];
    for (const f of fs) {
      if (!f.categories.includes("건물외관") || f.tags.building==="no" ||
          (keys.includes("고층건물") && !f.categories.includes("고층건물"))) continue;
      const states=rules.map(r=>facadeMatch(f.tags,r));
      if (states.includes(false) || !states.includes(true)) continue;
      const hit=closest(center,f,radius);
      if (!hit || hit.distance>radius) continue;
      const [s,w,n,e]=f.box, point={lat:(s+n)/2,lon:(w+e)/2};
      const matched=rules.filter((_,i)=>states[i]);
      const pending=rules.filter((_,i)=>!states[i]);
      rows.push({f,point,matched,pending,distance:hit.distance,nearby:[]});
    }
    const shortlist=rows.sort((a,b)=>b.matched.length-a.matched.length || a.distance-b.distance).slice(0,100);
    for (const row of shortlist) for (const {key,items} of groups) {
      let best=Infinity;
      for (const item of items) {
        const t=closest(row.point,item,Math.min(best,types[key].radius));
        if (t && t.distance<=types[key].radius) best=Math.min(best,t.distance);
      }
      if (Number.isFinite(best)) row.nearby.push(key+" 약 "+Math.round(best)+"m");
    }
    return shortlist;
  }
  function uniqueBuildings(rows) {
    const seen=new Set();
    return rows.slice().sort((a,b)=>b.matched.length-a.matched.length ||
      b.nearby.length-a.nearby.length || a.distance-b.distance).filter(row=>{
      if (seen.has(row.f.id)) return false;
      seen.add(row.f.id);
      return true;
    });
  }
  function keysFor(text, manual = []) {
    return [
      ...new Set([
        ...manual,
        ...(appearance(text).length ? ["건물외관"] : []),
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
  function exteriorQuery(c,r,text) {
    const rules=appearance(text);
    if (!rules.length || !valid(c) || !Number.isFinite(r) || r<100 || r>25000) return null;
    const dy=r/111320, dx=dy/Math.max(.05,Math.cos(c.lat*R));
    const bbox=[c.lat-dy,c.lon-dx,c.lat+dy,c.lon+dx].map(v=>v.toFixed(6)).join(",");
    // Only fixed tag names and values produced by appearance() enter the query.
    const conditions=rules.map(rule=>{
      const values=rule.values.join("|");
      return '["'+rule.tag+'"~"^('+values+')$",i]';
    });
    const base="way("+bbox+")[building]";
    const exact=base+conditions.join("")+";";
    const parts=conditions.map((cond,i)=>({cond,tag:rules[i].tag}))
      .sort((a,b)=>Number(a.tag.startsWith("building") && !a.tag.includes("colour") && !a.tag.includes("material"))-
        Number(b.tag.startsWith("building") && !b.tag.includes("colour") && !b.tag.includes("material")));
    const partial=parts.length>1 ? parts.map(({cond})=>base+cond+";out geom 65;").join("") : "";
    return "[out:json][timeout:15];"+exact+"out geom 120;"+partial;
  }
  function query(c, r, keys, exterior = []) {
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
        (k === "건물외관" && exterior.length
          ? [...new Set(exterior.map(r => r.tag))]
              .filter(tag => ["building:colour", "building:material", "roof:colour", "roof:shape","building:levels","building"].includes(tag))
               .map(tag => {
                const rule=exterior.find(r=>r.tag===tag);
                if (tag==="building" && exterior.length>1) return "";
                if (tag==="building") return 'way'+around+'["building"~"^(house|detached|apartments)$"];';
                if (tag==="building:levels" && /^\d{1,3}$/.test(rule.values[0]))
                  return 'way'+around+'[building]["building:levels"="'+rule.values[0]+'"];';
                return 'way' + around + '[building]["' + tag + '"];';
              }).join("")
          : types[k].filters.map((f) => selector(f, "nw")).join("")) +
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
    parsed = null,
  ) {
    const fs = parsed || parse(elements),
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
    photoRules, photoPrompts, photoSimilarity, keysFor, exteriorQuery, appearance, facadeMatch, buildingsByLook, uniqueBuildings,
    query,
    parse,
    recommend,
    distance,
    bearing,
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
