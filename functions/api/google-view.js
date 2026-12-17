// Standalone Google view. Never request Static imagery or return the metadata key.
const escapeHtml = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const responseHeaders = {
  "content-type": "text/html; charset=utf-8",
  "cache-control": "private, no-store",
  "referrer-policy": "strict-origin-when-cross-origin",
  "x-content-type-options": "nosniff",
  "content-security-policy":
    "default-src 'none'; style-src 'unsafe-inline'; frame-src https://www.google.com; base-uri 'none'; frame-ancestors 'none'; form-action 'none'",
  "x-robots-tag": "noindex",
};
async function metadata(location, key) {
  if (!key) return { status: "UNCONFIGURED" };
  try {
    const q = new URLSearchParams({ location, key });
    const result = await fetch(
      "https://maps.googleapis.com/maps/api/streetview/metadata?" + q,
      {
        signal: AbortSignal.timeout(6500),
        redirect: "error",
        cache: "no-store",
      },
    );
    if (!result.ok) return { status: "ERROR" };
    const data = await result.json();
    if (data.status === "ZERO_RESULTS") return { status: "EMPTY" };
    if (
      data.status !== "OK" ||
      typeof data.pano_id !== "string" ||
      !data.pano_id ||
      !Number.isFinite(data.location?.lat) ||
      !Number.isFinite(data.location?.lng)
    )
      return { status: "ERROR" };
    return {
      status: "OK",
      id: data.pano_id,
      lat: data.location.lat,
      lon: data.location.lng,
      date: data.date || "",
      credit: data.copyright || "",
    };
  } catch {
    return { status: "ERROR" };
  }
}
const streets = [
  ["서울 · 청계천", 37.569349, 126.977588, 97],
  ["서울 · 광화문", 37.5751, 126.97685, 2],
  ["서울 · 강남역", 37.49795, 127.02762, 20],
  ["부산 · 광안리", 35.15345, 129.11817, 128],
  ["부산 · 해운대", 35.1608, 129.1604, 183],
  ["제주 · 탑동", 33.5171, 126.5255, 355],
  ["교토 · 산조대교", 35.009052, 135.773294, 269],
  ["도쿄 · 시부야", 35.6595, 139.7005, 320],
  ["도쿄 · 도쿄역", 35.68125, 139.7647, 103],
  ["오사카 · 도톤보리", 34.6687, 135.4998, 90],
  ["삿포로 · 오도리 공원", 43.0602, 141.3525, 92],
  ["요코하마 · 야마시타 공원", 35.4446, 139.649, 40],
];

export async function onRequestGet({ request, env }) {
  const u = new URL(request.url),
    q = u.searchParams;
  let street, next;
  if (q.get("gallery") === "1") {
    const id = Number(q.get("spot") ?? -1);
    const index = Number.isInteger(id) && streets[id] ? id : Math.floor(Math.random() * streets.length);
    street = streets[index];
    next = (index + 1 + Math.floor(Math.random() * (streets.length - 1))) % streets.length;
    ["lat","lon","heading","pitch","fov"].forEach((key,i) =>
      q.set(key, [street[1],street[2],street[3],0,90][i]));
  }
  const num = (k, min, max, fallback) => {
    const s = q.get(k);
    if (s === null) return fallback;
    return s.trim() && Number.isFinite(+s) && +s >= min && +s <= max ? +s : NaN;
  };
  const lat = num("lat", -85, 85, NaN),
    lon = num("lon", -180, 180, NaN),
    heading = num("heading", 0, 360, null),
    pitch = num("pitch", -90, 90, 0),
    fov = num("fov", 10, 110, 90);
  if ([lat, lon, heading, pitch, fov].some(Number.isNaN))
    return new Response("촬영 위치 또는 방향을 확인하세요.", {
      status: 400,
      headers: responseHeaders,
    });
  const location = lat.toFixed(6) + "," + lon.toFixed(6);
  const settings = { pitch, fov: Math.min(fov, 100) };
  if (heading !== null) settings.heading = heading;
  const external =
    "https://www.google.com/maps/@?" +
    new URLSearchParams({
      api: 1,
      map_action: "pano",
      viewpoint: location,
      ...settings,
    });
  const map =
    "https://www.google.com/maps/search/?" +
    new URLSearchParams({ api: 1, query: location });
  const embed = env.GOOGLE_MAPS_EMBED_KEY;
  const m = embed
    ? await metadata(location, env.GOOGLE_STREETVIEW_METADATA_KEY)
    : { status: "UNCONFIGURED" };
  let message = "이 위치의 촬영 여부는 미확인입니다.",
    frame = "";
  if (!embed)
    message =
      "사이트 내 뷰어 연결 전입니다. Google 지도에서 거리뷰를 열어 확인하세요.";
  else if (m.status === "EMPTY")
    message =
      "이 지점 근처에서 Google 거리뷰를 찾지 못했습니다. 지도에서 인근 도로를 확인하세요.";
  else {
    const params = new URLSearchParams({ key: embed, location, ...settings });
    if (m.status === "OK") {
      params.set("pano", m.id);
      const meters = Math.round(
        Math.hypot(
          (m.lat - lat) * 111320,
          (m.lon - lon) * 111320 * Math.cos((lat * Math.PI) / 180),
        ),
      );
      message =
        "Google 거리뷰 확인 · 추천 지점에서 약 " +
        meters +
        "m" +
        (m.date ? " · 촬영 " + m.date : "") +
        (m.credit ? " · " + m.credit : "");
    } else if (m.status === "ERROR")
      message = "촬영 정보 조회 실패 · 아래 뷰어에서 직접 확인하세요.";
    const src = "https://www.google.com/maps/embed/v1/streetview?" + params;
    frame =
      '<iframe title="Google 스트리트 뷰" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" src="' +
      escapeHtml(src) +
      '"></iframe>';
  }
  if (street) return new Response(
    `<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <title>거리뷰 갤러리 · 나물의 작업실</title>
    <style>*{box-sizing:border-box}body{margin:auto;padding:12px;max-width:1280px;background:#f2efe7;color:#252521;font:15px/1.5 system-ui,sans-serif}
    .modes{display:flex;gap:5px;padding:4px;background:#e1e7df;border-radius:14px;margin:12px 0}
.modes a{flex:1;text-align:center;font-weight:700;padding:11px 4px;border-radius:11px;text-decoration:none;color:#24584b;background:transparent}
.modes a[aria-current]{background:#24584b;color:white}
    header{display:flex;align-items:center;justify-content:space-between;gap:6px;margin:12px 0}
    h1{font-size:clamp(17px,4vw,26px);margin:0}small{color:#526059}
    header a{background:#24584b;color:white;padding:12px;border-radius:12px;white-space:nowrap;text-decoration:none;font-weight:bold}
    iframe{display:block;width:100%;height:68vh;height:calc(100dvh - 225px);min-height:275px;border:0}
    footer{padding:10px 0}footer a{color:#24584b}</style>
    <body><nav class="modes" aria-label="배경 탐색기"><a href="/background-finder/">찾기</a><a aria-current="page" href="/api/google-view?gallery=1">갤러리</a></nav>
    <header><div><small>한국 · 일본 무작위 거리뷰</small><h1>${street[0]}</h1></div>
    <a href="?gallery=1&amp;spot=${next}">다음 장소 →</a></header>
    ${frame || '<p>'+escapeHtml(message)+'</p>'}
    <footer><a href="${escapeHtml(external)}" target="_blank" rel="noopener">Google 거리뷰 열기 ↗</a>
    <br><small>${frame && m.status !== "UNCONFIGURED" ? escapeHtml(message) : "가까운 도로가 표시될 수 있어요. 화면이 비면 다음 장소를 눌러 주세요."}</small></footer></body></html>`,
    { headers: responseHeaders },
  );
  return new Response(
    `<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>거리뷰 · 나물의 작업실</title>
 <style>*{box-sizing:border-box}body{margin:auto;padding:16px;max-width:1440px;background:#f2efe7;color:#252521;font:15px/1.6 system-ui,sans-serif}h1{margin:8px 0;font-size:23px}small{display:block;color:#505850}p{margin:10px 0}iframe{display:block;width:100%;height:65vh;min-height:260px;border:0;border-radius:10px;background:white}nav{display:flex;flex-wrap:wrap;gap:10px;margin:14px 0}a{color:white;background:#24584b;text-decoration:none;padding:10px 14px;border-radius:8px}a+a{color:#24584b;background:white}</style>
 <body><small>나물의 작업실 · 촬영 지점</small><h1>Google 스트리트 뷰</h1>
 <small>${location}${heading === null ? "" : " · 방향 " + heading + "°"} · 화각 ${settings.fov}°</small>
 <p>${escapeHtml(message)}</p>${frame}
 <nav><a href="${escapeHtml(external)}">Google 거리뷰 열기 ↗</a><a href="${escapeHtml(map)}">Google 지도에서 위치 보기 ↗</a></nav>
 <small>실제 촬영 위치와 방향은 추천 구도와 다를 수 있습니다. 이 탭을 닫으면 검색 결과로 돌아갑니다.</small></body></html>`,
    { headers: responseHeaders },
  );
}
