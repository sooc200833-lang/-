const V = ViewEngine,
  S = SceneFinder;
const requests = new Map();
async function osm(q) {
  if (requests.has(q) && Date.now() - requests.get(q).time < 600000)
    return requests.get(q).promise;
  const promise = (async () => {
    let error;
    for (const host of ["overpass-api.de", "overpass.private.coffee"]) {
      try {
        const data = await json("https://" + host + "/api/interpreter", {
          method: "POST",
          body: new URLSearchParams({ data: q }),
        });
        if (
          !Array.isArray(data.elements) ||
          (data.remark && !data.elements.length)
        )
          throw Error("지도 조회 중단");
        return data;
      } catch (e) {
        error = e;
        if (e.message.includes("429")) break;
      }
    }
    throw Error("지도 연결 실패 · " + error.message.slice(0, 50));
  })();
  if (requests.size >= 8) requests.delete(requests.keys().next().value);
  requests.set(q, { time: Date.now(), promise });
  try {
    return await promise;
  } catch (e) {
    requests.delete(q);
    throw e;
  }
}
// Centers bound the data request only. Individual results must pass geometry and visibility checks.
const japanSites = [
  ["교토 가모강", 35.0116, 135.7715, /교토|京都|가모강|鴨川/],
  ["교토 아라시야마", 35.0129, 135.6777, /아라시야마|嵐山/],
  ["도쿄 스미다강", 35.71, 139.8, /도쿄|東京|스미다강|隅田川/],
  ["오사카 나카노시마", 34.6937, 135.5023, /오사카|大阪/],
  ["도쿄 신주쿠", 35.691, 139.693, /신주쿠|新宿/],
  ["도쿄 시부야", 35.659, 139.7, /시부야|渋谷/],
  ["요코하마", 35.455, 139.632, /요코하마|横浜/],
  ["오사카 우메다", 34.702, 135.496, /우메다|梅田/],
  ["가마쿠라 에노덴", 35.3067, 139.5017, /가마쿠라|에노덴|鎌倉|江ノ電/],
  ["오노미치", 34.409, 133.199, /오노미치|尾道/],
  ["나가사키", 32.735, 129.87, /나가사키|長崎/],
  ["하코다테", 41.764, 140.71, /하코다테|函館/],
  ["기소 나라이", 35.967, 137.814, /나라이|奈良井/],
  ["기후 게로", 35.806, 137.239, /게로|下呂/],
  ["다카야마", 36.14, 137.252, /다카야마|高山/],
  ["아이즈 미야시타", 37.474, 139.645, /아이즈|会津/],
  ["시라카와고", 36.258, 136.907, /시라카와고|白川郷/],
  ["미야마", 35.313, 135.623, /미야마|美山/],
  ["기소", 35.843, 137.692, /기소|木曽/],
  ["아소", 32.94, 131.08, /아소산|아소 마을|阿蘇/],
];
function japanAreas(keys, text) {
  const matches = japanSites.filter((s) => s[3].test(text));
  if (matches.length) {
    const specific = matches.filter(
      (s) =>
        !["교토 가모강", "도쿄 스미다강", "오사카 나카노시마"].includes(s[0]),
    );
    if (specific.length) return specific.slice(0, 4);
    if (keys.includes("고층건물") && text.match(/도쿄|東京/))
      return japanSites.slice(4, 6);
    return matches;
  }
  const start =
    keys.includes("해안") || keys.includes("항구")
      ? 8
      : keys.includes("철도") && keys.includes("하천")
        ? 12
        : keys.some((k) => ["마을", "산", "논밭"].includes(k))
          ? 16
          : keys.includes("고층건물")
            ? 4
            : 0;
  return japanSites.slice(start, start + 4);
}
function settlementLabels(data, c) {
  // Two verified rural settlements are labelled as quarters in OpenMapTiles.
  const sites = [
    ["荻町", 36.258, 136.907],
    ["美山町北", 35.313, 135.623],
  ];
  const site = sites.find(([, lat, lon]) => S.distance(c, { lat, lon }) < 2000);
  if (!site) return data;
  return {
    ...data,
    elements: data.elements.map((e) =>
      e.tags?.place === "quarter" && e.tags.native === site[0] && e.d < 2000
        ? { ...e, tags: { ...e.tags, place: "village", localSettlement: true } }
        : e,
    ),
  };
}
function countryAt(p) {
  if (
    p.lat >= 33 &&
    p.lat < 38.7 &&
    p.lon >= 124.4 &&
    p.lon <= 129.65 &&
    !(p.lat < 34.75 && p.lon > 128.95)
  )
    return "KR";
  if (p.lat >= 24 && p.lat < 46 && p.lon >= 129 && p.lon < 146) return "JP";
  return "";
}
function localLabel(p, labels) {
  const near = labels
    .map((f) => ({
      name: f.name,
      place: f.tags.place,
      d: S.closest(p, f, 2000)?.distance,
    }))
    .filter((t) => t.name && t.d <= 2000)
    .sort((a, b) => a.d - b.d);
  const road = near.find((t) => !t.place && t.d <= 60),
    town = near.find((t) => t.place);
  return [
    ...new Set(
      [
        !["중심", "확장"].includes(p.region) ? p.region : "",
        town?.name,
        road?.name,
      ].filter(Boolean),
    ),
  ].join(" ");
}
function addMapLink(box, name, url) {
  const a = document.createElement("a");
  a.textContent = name + " ↗";
  a.href = url;
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  box.append(a);
}
function googleViewUrl(p) {
  const q = new URLSearchParams({
    lat: p.lat.toFixed(6),
    lon: p.lon.toFixed(6),
  });
  if (p.camera) {
    q.set("heading", p.camera.heading);
    q.set("pitch", p.camera.pitch ?? 0);
    q.set("fov", p.camera.fov);
  }
  return "/api/google-view?" + q;
}
function mapLinks(box, p) {
  const coords = p.lat.toFixed(6) + "," + p.lon.toFixed(6);
  const line = document.createElement("div");
  line.className = "fallback";
  const address = document.createElement("span");
  address.textContent =
    (p.address
      ? "인근 주소 · " + p.address
      : p.local
        ? "주변 지명 · " + p.local
        : "촬영 좌표") +
    "\n" +
    coords;
  line.append(address);
  if (p.country === "KR") {
    addMapLink(
      line,
      "네이버 지도",
      "https://map.naver.com/p/search/" +
        encodeURIComponent(p.address || p.local || coords),
    );
    addMapLink(
      line,
      "다음·카카오 로드뷰",
      "https://map.kakao.com/link/roadview/" + coords,
    );
  }
  addMapLink(
    line,
    "구글 지도",
    "https://www.google.com/maps/search/?api=1&query=" +
      encodeURIComponent(coords),
  );
  const q = new URLSearchParams({
    api: 1,
    map_action: "pano",
    viewpoint: coords,
  });
  if (p.camera) {
    q.set("heading", p.camera.heading);
    q.set("fov", Math.min(100, p.camera.fov));
    const pitches = p.targets.map((e) => e.pitch).filter(Number.isFinite);
    if (pitches.length)
      q.set(
        "pitch",
        Math.round((Math.min(...pitches) + Math.max(...pitches)) / 2),
      );
  }
  addMapLink(line, "구글 거리뷰", "https://www.google.com/maps/@?" + q);
  if (p.country === "KR" && !p.address) {
    const more = button("인근 주소 조회", async () => {
      more.disabled = true;
      more.textContent = "조회 중…";
      try {
        p.address = await lookupAddress(p);
        const holder = document.createElement("div");
        mapLinks(holder, p);
        line.replaceWith(holder.firstChild);
      } catch {
        more.disabled = false;
        more.textContent = "주소 미확인 · 다시 조회";
      }
    });
    line.append(more);
  }
  box.append(line);
}
// Only on an explicit click. No background or grid reverse-geocoding requests.
const addressCache = new Map();
let lastAddress = Promise.resolve();
// Each column holds one independently searchable center per region. These are not recommendations.
const worldProfiles = {
  shoreRail: [
    ["일본 가마쿠라", 35.3067, 139.5017],
    ["영국 돌리시", 50.5802, -3.464],
    ["미국 샌클레멘테", 33.4197, -117.6193],
    ["남아공 칼크베이", -34.127, 18.45],
    ["이탈리아 몬테로소", 44.146, 9.646],
    ["프랑스 빌프랑슈쉬르메르", 43.708, 7.315],
  ],
  river: [
    ["프랑스 파리", 48.8556, 2.349],
    ["미국 시카고", 41.888, -87.625],
    ["일본 교토", 35.0116, 135.7715],
    ["호주 멜버른", -37.821, 144.966],
    ["영국 런던", 51.505, -0.081],
    ["캐나다 몬트리올", 45.505, -73.55],
  ],
  coast: [
    ["포르투갈 포르투", 41.15, -8.678],
    ["일본 가마쿠라", 35.3067, 139.5017],
    ["미국 샌프란시스코", 37.792, -122.482],
    ["남아공 케이프타운", -33.918, 18.386],
    ["한국 부산", 35.078, 129.045],
    ["브라질 리우데자네이루", -22.986, -43.196],
  ],
  village: [
    ["스위스 라우터브루넨", 46.595, 7.907],
    ["일본 시라카와고", 36.258, 136.907],
    ["프랑스 샤모니", 45.924, 6.87],
    ["오스트리아 할슈타트", 47.562, 13.649],
    ["한국 정선", 37.38, 128.661],
    ["캐나다 밴프", 51.178, -115.57],
  ],
  rail: [
    ["독일 바하라흐", 50.059, 7.77],
    ["일본 게로", 35.806, 137.239],
    ["한국 강촌", 37.819, 127.634],
    ["미국 비컨", 41.508, -73.985],
    ["스위스 툰", 46.754, 7.63],
    ["프랑스 리옹", 45.749, 4.827],
  ],
  urban: [
    ["미국 뉴욕", 40.754, -73.984],
    ["일본 신주쿠", 35.691, 139.693],
    ["호주 시드니", -33.87, 151.207],
    ["캐나다 토론토", 43.648, -79.381],
    ["한국 강남", 37.498, 127.028],
    ["브라질 상파울루", -23.562, -46.655],
  ],
};
function worldAreas(keys) {
  if (keys.includes("해안") && keys.includes("철도"))
    return worldProfiles.shoreRail;
  const profile =
    keys.includes("해안") || keys.includes("항구")
      ? "coast"
      : keys.includes("마을") || keys.includes("산") || keys.includes("논밭")
        ? "village"
        : keys.includes("철도")
          ? "rail"
          : keys.includes("하천") ||
              keys.includes("다리") ||
              keys.includes("호수")
            ? "river"
            : "urban";
  return worldProfiles[profile];
}
async function locateCity() {
  const term = $("cityQuery").value.trim(),
    list = $("cityMatches");
  if (!term) return txt("cityState", "검색할 도시나 마을 이름을 입력하세요.");
  $("locate").disabled = true;
  list.replaceChildren();
  txt("cityState", "지명 확인 중…");
  try {
    const data = await cachedGeocode("city:" + term, () =>
      json(
        "https://nominatim.openstreetmap.org/search?" +
          new URLSearchParams({
            q: term,
            format: "jsonv2",
            featureType: "settlement",
            limit: 8,
            "accept-language": "ko",
            addressdetails: 1,
          }),
      ),
    );
    const preference = (x) =>
      ["city", "town", "village", "hamlet"].includes(x.addresstype) ? 1 : 0;
    for (const x of data
      .sort((a, b) => preference(b) - preference(a))
      .slice(0, 5)) {
      const lat = Number(x.lat),
        lon = Number(x.lon);
      if (
        !Number.isFinite(lat) ||
        !Number.isFinite(lon) ||
        Math.abs(lat) > 85 ||
        Math.abs(lon) > 180
      )
        continue;
      const name = x.display_name;
      list.append(
        button(name, () => {
          setCenter(lat, lon);
          chosenCity = {
            name,
            lat,
            lon,
            country: x.address?.country_code?.toUpperCase(),
          };
          txt("cityState", "검색 중심 · " + name);
          list.replaceChildren();
          $("city").value = "";
        }),
      );
    }
    txt(
      "cityState",
      list.children.length
        ? "동명 지역을 확인하고 검색 중심을 고르세요."
        : "지명을 찾지 못했습니다. 국가 이름도 함께 입력해 보세요.",
    );
  } catch {
    txt(
      "cityState",
      "지명 서버 연결 실패 · 지도에서 직접 중심을 선택할 수 있습니다.",
    );
  } finally {
    $("locate").disabled = false;
  }
}
let chosenCity = null;
function resetCity() {
  chosenCity = null;
  txt("cityState", "");
  $("cityMatches").replaceChildren();
}
function cachedGeocode(key, fn) {
  if (addressCache.has(key)) return addressCache.get(key);
  const task = lastAddress.then(fn);
  lastAddress = task
    .catch(() => addressCache.delete(key))
    .then(() => new Promise((r) => setTimeout(r, 1100)));
  if (addressCache.size >= 80)
    addressCache.delete(addressCache.keys().next().value);
  addressCache.set(key, task);
  return task;
}
function qualifies(p) {
  return (
    !p.missing.length &&
    !p.blocked &&
    p.camera?.fits &&
    p.targets.every((t) => t.visibility?.includes("미검출")) &&
    Object.values(p.tests).every(Boolean)
  );
}
function lookupAddress(p) {
  const key = photoKey(p);
  return cachedGeocode(key, async () => {
    const q = new URLSearchParams({
      format: "jsonv2",
      lat: p.lat,
      lon: p.lon,
      zoom: 18,
      "accept-language": "ko",
      addressdetails: 1,
    });
    const data = await json("https://nominatim.openstreetmap.org/reverse?" + q);
    const a = data.address;
    if (
      a?.country_code !== "kr" ||
      S.distance(p, { lat: Number(data.lat), lon: Number(data.lon) }) > 500
    )
      throw Error();
    const label = [
      ...new Set(
        [
          a.province,
          a.state,
          a.city,
          a.county,
          a.city_district,
          a.borough,
          a.town,
          a.suburb,
          a.village,
          a.neighbourhood,
          a.road,
          a.house_number,
        ].filter(Boolean),
      ),
    ].join(" ");
    if (!label) throw Error();
    return label;
  });
}
const koreanRivers = {
  한강: [
    ["서울 반포", 37.514, 126.996],
    ["서울 뚝섬", 37.529, 127.065],
    ["서울 이촌", 37.519, 126.965],
    ["서울 여의도", 37.531, 126.933],
  ],
  북한강: [
    ["가평", 37.816, 127.527],
    ["춘천 강촌", 37.819, 127.634],
  ],
  남한강: [
    ["양평", 37.485, 127.488],
    ["여주", 37.3, 127.639],
  ],
  낙동강: [
    ["부산 화명", 35.229, 129.002],
    ["구미", 36.105, 128.4],
    ["안동", 36.556, 128.728],
  ],
  금강: [
    ["공주", 36.465, 127.13],
    ["부여", 36.282, 126.899],
  ],
  섬진강: [
    ["구례", 35.192, 127.467],
    ["하동", 35.063, 127.741],
  ],
  청계천: [
    ["서울 청계광장", 37.569, 126.98],
    ["서울 동대문", 37.569, 127.009],
  ],
  태화강: [["울산", 35.546, 129.307]],
};
function riverName(text) {
  return Object.keys(koreanRivers)
    .sort((a, b) => b.length - a.length)
    .find((k) => text.includes(k));
}
function koreaAreas(keys, text, fallback) {
  const river = riverName(text);
  if (river) return koreanRivers[river];
  if (keys.includes("해안")) {
    const coast = [
      ["부산 영도", 35.078, 129.045],
      ["부산 달맞이", 35.156, 129.181],
      ["여수", 34.731, 127.744],
      ["통영", 34.84, 128.415],
      ["강릉", 37.795, 128.915],
      ["제주", 33.511, 126.51],
    ];
    const local = coast.filter(([name]) => text.includes(name.split(" ")[0]));
    return local.length ? local : coast.slice(0, 4);
  }
  if (keys.includes("철도") && keys.includes("하천"))
    return [
      ["양평 양수리", 37.546, 127.326],
      ["춘천 강촌", 37.819, 127.634],
      ["영월", 37.183, 128.479],
      ["단양", 36.985, 128.37],
    ];
  if (keys.includes("하천") && keys.includes("다리") && !keys.includes("마을"))
    return [
      koreanRivers.한강[0],
      koreanRivers.청계천[1],
      koreanRivers.태화강[0],
      koreanRivers.금강[0],
    ];
  if (keys.includes("고층건물"))
    return [
      ["서울 강남", 37.498, 127.028],
      ["서울 을지로", 37.566, 126.989],
      ["부산 해운대", 35.161, 129.145],
      ["인천 송도", 37.392, 126.64],
    ];
  return fallback;
}
const regions = {
  WORLD: [],
  KR: [
    ["서울", 37.5665, 126.978],
    ["부산", 35.158, 129.16],
    ["강릉", 37.795, 128.915],
    ["군산", 35.982, 126.716],
  ],
  JP: [
    ["교토", 35.0116, 135.7681],
    ["도쿄", 35.71, 139.8],
    ["오사카", 34.6937, 135.5023],
    ["가마쿠라", 35.31, 139.536],
  ],
};
function rank(list, diverse = false) {
  const sorted = [...list].sort((a, b) => b.score - a.score);
  const result = [];
  while (sorted.length) {
    const first = sorted[0],
      i = sorted.findIndex(
        (p) =>
          p.score >= first.score - 5 &&
          !result.some(
            (s) =>
              (diverse && s.region === p.region) ||
              S.distance(s, p) < 450 ||
              (s.targets.length &&
                s.targets.every((t) => p.targets.some((e) => e.id === t.id))),
          ),
      );
    result.push(...sorted.splice(Math.max(0, i), 1));
  }
  return result.slice(0, 16);
}
async function scan(c, r, keys, text, spacing, region) {
  const query = S.query(c, r, keys);
  const buildings =
    "way(around:" +
    Math.min(r, 1400) +
    "," +
    c.lat +
    "," +
    c.lon +
    ")[building];out geom 1200;";
  let d;
  if (
    (r <= 2500 &&
      !keys.some((k) =>
        ["골목", "터널", "공장", "성곽", "상점가", "학교"].includes(k),
      )) ||
    !["중심", "확장"].includes(region)
  )
    d = await localTiles(c, r).catch(() => osm(query + buildings));
  else
    try {
      d = await osm(query + buildings);
    } catch (error) {
      txt("status", "지도 서버 지연 · 대체 지도 분석 중…");
      try {
        d = await localTiles(c, r);
      } catch (e) {
        throw Error(error.message + " / " + e.message);
      }
    }
  d = settlementLabels(d, c);
  const labels = S.parse(d.labels || []);
  const named = riverName(text);
  if (named && c.lat > 33 && c.lat < 39 && c.lon > 124 && c.lon < 132) {
    const mapped = d.elements.some(
      ({ tags: t }) =>
        t && (t.waterway || t.water) && (t["name:ko"] || t.name) === named,
    );
    d = {
      ...d,
      elements: d.elements.filter((e) => {
        const t = e.tags || {};
        if (!t.waterway && !t.water) return true;
        const n = t["name:ko"] || t.name;
        return n
          ? n === named
          : !mapped &&
              t.water === "river" &&
              koreanRivers[named].some(
                ([, lat, lon]) => S.distance(c, { lat, lon }) < 1500,
              );
      }),
    };
  }
  const fs = S.parse(d.elements),
    blocks = fs.filter((f) => f.tags.building);
  const result = S.recommend(
    d.elements,
    c,
    r,
    keys,
    false,
    spacing,
    V.prepare(text, keys),
    named ? 800 : 0,
  );
  const limited =
    d.remark ||
    blocks.length >= 1200 ||
    result.roadCount >= 650 ||
    Object.values(result.counts).some((v) => v >= 220);
  txt("status", region + " · 고도와 건물 차폐 분석 중…");
  const places = result.places;
  await Promise.all(
    places.map(async (p) => {
      p.region = region;
      p.country = countryAt(p) || "WORLD";
      if (p.country === "KR") p.local = localLabel(p, labels);
      if (p.evidence.some((e) => e.tags?.localSettlement))
        p.notes.push("현지 취락 지명 기준 · 중심점 추정");
      if (named && p.evidence.some((e) => e.key === "하천" && !e.name)) {
        p.tests.수계명 = null;
        p.notes.push(named + " 주변 · 수계명 미확인");
      }
      p.blocks = blocks;
      if (d.remark) p.notes.push("지도 표본 · 일부 지물 누락 가능");
      await V.inspect(p, blocks);
      if (
        blocks.length >= 1200 ||
        d.remark ||
        [p, ...p.targets.map((t) => t.point)].some(
          (t) => S.distance(c, t) > 1400,
        )
      ) {
        p.notes.push("건물 일부 범위만 분석");
        p.clear *= 0.55;
        V.score(p);
      }
      p.total = keys.length;
      p.missing = keys.filter((k) => !p.evidence.some((e) => e.key === k));
    }),
  );
  return {
    places: places.filter((p) => p.hits && p.kind === "road"),
    info:
      region +
      (d.remark === "벡터 지도 표본" ? " OpenFreeMap 중심 표본 최대 " : " ") +
      (d.remark === "벡터 지도 표본" ? Math.min(r, 2500) : r) / 1000 +
      "km · 도로 " +
      result.roadCount +
      " · 건물 " +
      blocks.length +
      (limited ? " (일부 조회)" : ""),
  };
}
async function searchScenes() {
  const seq = ++searchSeq;
  ++coverageSeq;
  ++photoSeq;
  $("search").disabled = $("coverage").disabled = true;
  txt("clipStatus", "");
  $("mapAlt").replaceChildren();
  rankedPlaces = [];
  renderPlaces();
  $("photos").replaceChildren();
  txt("photoStatus", "추천 지점을 확인 중입니다.");
  try {
    const text = $("desc").value,
      keys = S.keysFor(text, manual),
      r = +$("range").value,
      spacing = $("spacing").value,
      strict = $("strict").checked;
    if (!keys.length) throw Error("장면 설명 또는 장소 조건을 선택하세요.");
    let scope = $("scope").value;
    if (scope && /일본|日本/.test(text) && !text.includes("한국")) scope = "JP";
    if (scope && text.includes("한국")) scope = "KR";
    if (
      scope === "KR" &&
      japanSites.some((s) => s[3].test(text)) &&
      !text.includes("한국")
    )
      scope = "JP";
    $("scope").value = scope;
    const country = regions[scope],
      c = country ? null : center();
    const rural =
      scope === "KR" && keys.some((k) => ["산", "마을", "논밭"].includes(k));
    let areas = rural
      ? [
          ["하회", 36.538, 128.518],
          ["구례", 35.202, 127.462],
          ["정선", 37.38, 128.661],
          ["평창", 37.37, 128.39],
        ]
      : country || [["중심", c.lat, c.lon]];
    if (scope === "WORLD") areas = worldAreas(keys);
    if (scope === "JP") areas = japanAreas(keys, text);
    if (scope === "KR") {
      areas = koreaAreas(keys, text, areas);
      const city = text.match(
        /서울|부산|인천|강릉|제주|여수|통영|춘천|양평|단양|영월|군산|울산|공주|하동|구례|정선|평창|전주|대전/,
      )?.[0];
      if (city) {
        const local = areas.filter(([name]) => name.includes(city));
        const centerOption = [...$("city").options].find(
          (o) => o.textContent === city,
        );
        if (local.length) areas = local;
        else if (centerOption)
          areas = [[city, ...centerOption.value.split(",").map(Number)]];
        else throw Error(city + " 지역은 지도에서 검색 중심을 선택해 주세요.");
      }
    }
    const custom = !scope ? chosenCity : null;
    const notes = [],
      pool = [];
    for (const [name, lat, lon] of areas) {
      txt(
        "status",
        notes.length +
          1 +
          "/" +
          areas.length +
          " · " +
          name +
          " · 지도 조회 중…",
      );
      try {
        const part = await scan(
          { lat, lon },
          country ? Math.min(r, 2500) : r,
          keys,
          text,
          spacing,
          name,
        );
        if (custom)
          for (const p of part.places) {
            p.region = custom.name.split(",").slice(0, 2).join(",");
            p.country = custom.country || p.country;
          }
        pool.push(...part.places);
        notes.push(part.info);
        if (!country && r < 20000 && pool.filter(qualifies).length < 3) {
          txt("status", "후보 부족 · 반경 확장 중…");
          const extra = await scan(
            c,
            Math.min(20000, r * 2),
            keys,
            text,
            spacing,
            "확장",
          );
          for (const p of extra.places)
            if (!pool.some((s) => S.distance(s, p) < 150)) {
              if (custom) {
                p.region = custom.name.split(",").slice(0, 2).join(",");
                p.country = custom.country || p.country;
              }
              pool.push(p);
            }
          notes.push(extra.info);
        }
      } catch (e) {
        notes.push(name + " · " + e.message);
        if (e.message.includes("429")) break;
      }
    }
    const full = pool.filter(qualifies);
    const eligible = strict && full.length ? full : pool;
    rankedPlaces = rank(eligible, scope === "WORLD");
    renderPlaces();
    if (map && rankedPlaces.length)
      map.fitBounds(L.latLngBounds(rankedPlaces.map((p) => [p.lat, p.lon])), {
        padding: [25, 25],
        maxZoom: 15,
      });
    txt(
      "status",
      (scope === "WORLD"
        ? "세계 표본 " +
          areas.length +
          "곳 중 조건 일치 " +
          new Set(full.map((p) => p.region)).size +
          "곳 · "
        : "") +
        rankedPlaces.length +
        "개 후보" +
        (!full.length && pool.length ? " · 부분 일치" : "") +
        "\n" +
        notes.join(" / "),
    );
    txt("photoStatus", "장소를 선택하면 사진을 조회합니다.");
    if (rankedPlaces.length) checkCoverage();
  } catch (e) {
    txt("status", e.message);
  } finally {
    if (seq === searchSeq) $("search").disabled = false;
  }
}
// Share actual image decoding between ranking and the gallery.
const checkedThumbs = new Map();
function canPreview(x) {
  const url = x.thumb || x.image;
  if (!url) return Promise.resolve(false);
  const entry = checkedThumbs.get(url);
  if (entry && Date.now() - entry.at < 120000) return entry.promise;
  const promise = new Promise((resolve) => {
    const im = new Image();
    const timer = setTimeout(() => {
      im.removeAttribute("src");
      resolve(false);
    }, 6500);
    im.onload = () => {
      clearTimeout(timer);
      resolve(im.naturalWidth > 0);
    };
    im.onerror = () => {
      clearTimeout(timer);
      resolve(false);
    };
    im.src = url;
  });
  if (checkedThumbs.size >= 60)
    checkedThumbs.delete(checkedThumbs.keys().next().value);
  checkedThumbs.set(url, { at: Date.now(), promise });
  return promise;
}
async function checkCoverage() {
  const seq = ++coverageSeq;
  $("coverage").disabled = true;
  const top = rankedPlaces.slice(0, 3);
  for (const p of top) {
    try {
      const d = await getPhotos(p);
      if (seq !== coverageSeq) return;
      let pics = V.photos(p, d.photos);
      const count = pics.length;
      // Re-evaluate the best frames at their real capture points.
      await Promise.all(
        pics.slice(0, 4).map(async (x) => {
          const targets = p.targets
            .map((t) => ({ ...t, distance: S.distance(x, t.point) }))
            .filter((t) => t.distance > 4);
          if (!targets.length) {
            x.reason = "방향 미확인";
            x.quality = 0;
            return;
          }
          const checks = await Promise.all(
            targets.map((t) => V.sight(x, t, p.blocks)),
          );
          V.verticalFrame(x.aim, targets);
          x.obstructed = checks.some((s) => s.includes("차폐 추정"));
          x.unverified = checks.some((s) => !s.includes("미검출"));
          x.reason = x.obstructed
            ? "차폐 추정"
            : !x.aim?.fits
              ? "화각 초과"
              : x.delta == null
                ? "방향 미확인"
                : x.shifted
                  ? "추천 구도와 차이"
                  : x.offAxis || (!x.pano && x.delta > 30)
                    ? "방향 불일치"
                    : x.distance > 150
                      ? "촬영 지점에서 멂"
                      : x.unverified
                        ? "시야 미확인"
                        : null;
          if (x.reason) x.quality = -1 - x.distance / 600;
          if (x.aim && !x.aim.fits) x.quality -= 6;
          x.pitch = x.aim?.pitch;
        }),
      );
      if (seq !== coverageSeq) return;
      pics.splice(4);
      const loaded = await Promise.all(pics.map(canPreview));
      if (seq !== coverageSeq) return;
      pics = pics.filter((x, i) => loaded[i]);
      p.frames = pics;
      pics.sort((a, b) => b.quality - a.quality);
      if (p.pic?.id !== pics[0]?.id) p.visual = null;
      p.pic = pics[0];
      p.photoBonus = p.pic ? Math.max(0, Math.round(p.pic.quality)) : 0;
      V.score(p);
      p.coverage = {
        label:
          (pics.length
            ? "미리보기 확인 " + pics.length + "장" + photoLabel(p.pic)
            : count
              ? "촬영 기록 " + count + "건 · 미리보기 연결 실패"
              : d.errors?.length
                ? "사진 미확인"
                : "공개 사진 미발견 (Panoramax 600m · KartaView 500m)") +
          (d.errors?.length ? " · " + d.errors.join(", ") : ""),
      };
    } catch {
      p.coverage = { label: "사진 서버 연결 실패" };
    }
    if (seq !== coverageSeq) return;
    renderPlaces();
  }
  rankedPlaces = rank(rankedPlaces, $("scope").value === "WORLD");
  renderPlaces();
  $("coverage").disabled = false;
  if (
    rankedPlaces[0]?.pic &&
    !$("photos").children.length &&
    $("photoStatus").textContent.startsWith("장소를")
  )
    findPhotos(rankedPlaces[0]);
}
function photoLabel(x) {
  return (
    " · " +
    (x.reason || !x.aim ? "주변 사진 " : "방향 일치 추정 ") +
    x.distance +
    "m · " +
    (x.reason ||
      (x.delta == null
        ? "방향 미확인"
        : x.pano
          ? "360°"
          : "방향차 " + Math.round(x.delta) + "°"))
  );
}
function showView(el, p) {
  if (p.country && p.coverage && (!p.pic || p.pic.reason)) mapLinks(el, p);
  const info = document.createElement("p"),
    cam = p.camera;
  info.className = "viewinfo";
  info.textContent = [
    p.visual == null
      ? "사진 내용 미확인"
      : "사진 CLIP 상대 점수 " + p.visual + "%",
    p.region + " · " + p.lat.toFixed(5) + ", " + p.lon.toFixed(5),
    cam
      ? compass(cam.heading) +
        " " +
        cam.heading +
        "° · 화각 " +
        cam.fov +
        "°" +
        (cam.fits ? "" : " · 한 화면 초과")
      : "방향 미확인",
    cam?.vertical != null
      ? "16:9 기준 · 상하 화각 " +
        cam.vertical +
        "° · 기울기 " +
        cam.pitch +
        "°"
      : "상하 구도 미확인",
    ...Object.entries(p.tests).map(
      ([k, v]) =>
        k + " " + (v == null ? "미확인" : v ? "일치 추정" : "불일치 추정"),
    ),
    ...p.notes,
    ...p.targets.map(
      (t) =>
        t.key +
        " · " +
        t.visibility +
        (t.tags.height ? " · 높이 " + t.tags.height : ""),
    ),
  ].join("\n");
  const details = document.createElement("details"),
    summary = document.createElement("summary");
  summary.textContent =
    "추정 근거 · " +
    (p.blocked ? "차폐 가능" : p.clear ? "시야 분석" : "시야 미확인");
  details.append(summary, info);
  el.append(details);
  const headline = document.createElement("strong");
  headline.className = "aim";
  headline.textContent =
    (p.region === "중심" ? "" : p.region + " · ") +
    (cam
      ? compass(cam.heading) +
        " " +
        cam.heading +
        "° / 화각 " +
        cam.fov +
        "°" +
        (cam.fits ? "" : " · 초과")
      : "방향 미확인");
  el.querySelector("h3").after(headline);
  if (p.pic) {
    const b = button("", () => {
      findPhotos(p);
      load(p.pic);
    });
    const im = new Image();
    im.src = p.pic.thumb || p.pic.image;
    im.alt = p.pic.provider + " 미리보기";
    im.loading = "lazy";
    im.onerror = () => im.replaceWith("미리보기 로딩 실패");
    b.className = "preview";
    b.append(
      im,
      (p.pic.reason || !p.pic.aim ? "주변 사진 · " : "") +
        p.pic.provider +
        " · " +
        (p.pic.license || "조건 확인"),
    );
    el.querySelector("h3").before(b);
  }
  if (map && cam) {
    const pts = [[p.lat, p.lon]];
    for (let i = 0; i <= 12; i++) {
      const q = V.offset(p, cam.heading + cam.fov * (i / 12 - 0.5), 180);
      pts.push([q.lat, q.lon]);
    }
    L.polygon(pts, {
      interactive: false,
      color: cam.fits ? "#167358" : "#b45d31",
      weight: 1,
      fillOpacity: 0.22,
    }).addTo(markers);
  }
}
// OpenMapTiles schema. Only convert the layers and properties needed for scene search.
function vectorTags(layer, t) {
  const k = t.class,
    s = t.subclass;
  switch (layer) {
    case "building":
      return { building: "yes", height: t.render_height };
    case "mountain_peak":
      return { natural: "peak" };
    case "waterway":
      return t.brunnel === "tunnel" ? null : { waterway: k };
    case "water":
      return k === "ocean" ? { natural: "coastline" } : { water: k };
    case "place":
      return { place: k };
    case "landcover":
      return k === "wood"
        ? { natural: "wood" }
        : k === "farmland"
          ? { landuse: k }
          : null;
    case "landuse":
      return { landuse: k };
    case "park":
      return { leisure: "park" };
    case "poi":
      return { amenity: k, tourism: k, railway: s };
    case "transportation_name":
      return { street: true };
    case "transportation": {
      const tags =
        k === "rail" || k === "transit"
          ? { railway: s || "rail" }
          : {
              highway: s || (k === "minor" ? "residential" : k),
              service: t.service,
              access: t.access,
            };
      if (t.brunnel === "tunnel") tags.tunnel = "yes";
      if (t.brunnel === "bridge") tags.bridge = "yes";
      return tags;
    }
  }
}
const vectorCache = new Map();
let tileMeta;
function tileManifest() {
  if (!tileMeta || Date.now() - tileMeta.created > 3600000)
    tileMeta = {
      created: Date.now(),
      request: json("https://tiles.openfreemap.org/planet").catch((e) => {
        tileMeta = null;
        throw e;
      }),
    };
  return tileMeta.request;
}
async function localTiles(c, r) {
  const [{ VectorTile }, { default: Pbf }, meta] = await Promise.all([
    import("https://cdn.jsdelivr.net/npm/@mapbox/vector-tile@2.0.4/+esm"),
    import("https://cdn.jsdelivr.net/npm/pbf@4.0.1/+esm"),
    tileManifest(),
  ]);
  const n = 16384,
    x = ((c.lon + 180) / 360) * n,
    y = ((1 - Math.asinh(Math.tan((c.lat * Math.PI) / 180)) / Math.PI) * n) / 2;
  const radius = Math.min(
    1,
    Math.min(r + 150, 2500) / (2446 * Math.cos((c.lat * Math.PI) / 180)),
  );
  const coords = [];
  for (let i = Math.floor(x - radius); i <= x + radius; i++)
    for (let j = Math.floor(y - radius); j <= y + radius; j++)
      coords.push([i, j]);
  const labels = [];
  const groups = { building: [], transportation: [], other: [] };
  async function read(i, j) {
    const url = meta.tiles[0]
      .replace("{z}", 14)
      .replace("{x}", i)
      .replace("{y}", j);
    if (!url.startsWith("https://tiles.openfreemap.org/"))
      throw Error("벡터 지도 주소 오류");
    if (!vectorCache.has(url)) {
      if (vectorCache.size >= 16)
        vectorCache.delete(vectorCache.keys().next().value);
      vectorCache.set(
        url,
        fetch(url, { signal: AbortSignal.timeout(14000) })
          .then((r) => {
            if (!r.ok) throw Error("벡터 지도 오류");
            return r.arrayBuffer();
          })
          .catch((e) => {
            vectorCache.delete(url);
            throw e;
          }),
      );
    }
    const tile = new VectorTile(
      new Pbf(new Uint8Array(await vectorCache.get(url))),
    );
    for (const [name, layer] of Object.entries(tile.layers)) {
      if (
        ![
          "building",
          "transportation",
          "transportation_name",
          "waterway",
          "water",
          "place",
          "mountain_peak",
          "park",
          "landuse",
          "landcover",
          "poi",
        ].includes(name)
      )
        continue;
      for (let k = 0; k < layer.length; k++) {
        const f = layer.feature(k),
          t = f.properties,
          tags = vectorTags(name, t);
        if (
          !tags ||
          (name === "poi" &&
            !/school|station|viewpoint|university/.test(
              [t.class, t.subclass].join(),
            ))
        )
          continue;
        const lines = f.loadGeometry().map((l) =>
          l.map((pt) => ({
            lon: ((i + pt.x / f.extent) / n) * 360 - 180,
            lat:
              (Math.atan(
                Math.sinh(Math.PI * (1 - (2 * (j + pt.y / f.extent)) / n)),
              ) *
                180) /
              Math.PI,
          })),
        );
        if (tags.natural === "coastline" || tags.water === "river") {
          // Ignore synthetic edges where ocean polygons are clipped to a tile.
          const boundary = f.loadGeometry();
          lines.length = 0;
          for (const line of boundary)
            for (let a = 1; a < line.length; a++) {
              const v = line[a - 1],
                w = line[a];
              if (
                ["x", "y"].some(
                  (key) =>
                    v[key] === w[key] && (v[key] <= 0 || v[key] >= f.extent),
                )
              )
                continue;
              lines.push(
                [v, w].map((pt) => ({
                  lon: ((i + pt.x / f.extent) / n) * 360 - 180,
                  lat:
                    (Math.atan(
                      Math.sinh(
                        Math.PI * (1 - (2 * (j + pt.y / f.extent)) / n),
                      ),
                    ) *
                      180) /
                    Math.PI,
                })),
              );
            }
        }
        if (!lines[0]?.length) continue;
        const d = S.distance(c, lines[0][0]);
        if (d > Math.min(r, 2500) + 350 && name === "building") continue;
        if (
          (name === "transportation_name" || name === "place") &&
          t.name &&
          countryAt(c) === "KR"
        )
          labels.push({
            type: "way",
            id: [name, i, j, k].join("-"),
            tags: { ...tags, name: t["name:ko"] || t.name },
            members: lines.map((geometry) => ({ geometry })),
          });
        if (name === "transportation_name") continue;
        const group = groups[name] || groups.other;
        group.push({
          type: "way",
          id: [name, i, j, k].join("-"),
          tags: { ...tags, native: t.name, name: t["name:ko"] || t.name },
          members: lines.map((geometry) => ({ geometry })),
          d,
        });
      }
    }
  }
  while (coords.length)
    await Promise.all(coords.splice(0, 3).map((a) => read(...a)));
  const nearest = (list, max) => list.sort((a, b) => a.d - b.d).slice(0, max);
  return {
    labels,
    elements: [
      ...nearest(groups.transportation, 1100),
      ...nearest(groups.building, 2400),
      ...nearest(groups.other, 800),
    ],
    remark: "벡터 지도 표본",
  };
}
const labels =
  "mountain|river|bridge|rural village|skyscraper|forest|sea coast|school|railway|farm field|factory|park|lookout|tunnel|narrow alley|shopping street|residential street|lake|train station|harbor|town square|castle|steep street".split(
    "|",
  );
let classifier;
async function verifyPictures() {
  const seq = searchSeq,
    picks = rankedPlaces.filter((p) => p.pic && !p.pic.pano).slice(0, 3);
  if (!picks.length) {
    txt("clipStatus", "상위 후보의 일반 사진이 필요합니다.");
    return;
  }
  $("verify").disabled = true;
  try {
    txt("clipStatus", "기기에서 CLIP 준비 중 · 첫 실행은 모델을 내려받습니다.");
    const { pipeline, env } =
      await import("https://cdn.jsdelivr.net/npm/@xenova/transformers@2.17.2");
    env.allowLocalModels = false;
    env.backends.onnx.wasm.numThreads = 1;
    classifier ??= await pipeline(
      "zero-shot-image-classification",
      "Xenova/clip-vit-base-patch32",
      { quantized: true },
    );
    let count = 0;
    for (const p of picks) {
      if (seq !== searchSeq) return;
      const options = p.frames.filter((x) => !x.pano).slice(0, 3);
      let best = null;
      const query = p.keys
        .map((k) => labels[Object.keys(S.types).indexOf(k)])
        .join(" and ");
      for (const photo of options)
        try {
          const result = await classifier(photo.thumb || photo.image, [
            query,
            "an ordinary road without the requested scenery",
            "a closeup of an object or a sign",
            "an indoor scene",
          ]);
          if (seq !== searchSeq) return;
          const value = result.find((x) => x.label === query).score;
          const combined = photo.quality + (value * 100 - 25) / 15;
          if (!best || combined > best.combined)
            best = { photo, value, combined };
          count++;
        } catch {}
      if (best) {
        p.coverage.label = p.coverage.label.replace(
          photoLabel(p.pic),
          photoLabel(best.photo),
        );
        p.pic = best.photo;
        p.visual = Math.round(best.value * 100);
        p.photoBonus = Math.max(0, Math.round(p.pic.quality));
        V.score(p);
      }
    }
    rankedPlaces = rank(rankedPlaces);
    renderPlaces();
    txt(
      "clipStatus",
      count +
        "장 비교 · 4개 설명 중 상대 점수입니다. 방향·공간 관계는 확인할 수 없습니다." +
        (count < picks.length ? " 일부 이미지 접근 실패" : ""),
    );
  } catch (e) {
    txt("clipStatus", "모델을 불러오지 못했습니다. 지도 점수를 유지합니다.");
    console.warn(e.message);
  } finally {
    $("verify").disabled = false;
  }
}
