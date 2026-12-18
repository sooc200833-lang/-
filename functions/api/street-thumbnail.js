// Reserve a request before contacting Google. A missing or unavailable ledger fails closed.
const reservation = `INSERT INTO street_usage(day, used) VALUES (?, 1)
  ON CONFLICT(day) DO UPDATE SET used = used + 1 WHERE used < 1500
  RETURNING used`;
const headers = {
  "Cache-Control": "private, no-store",
  "Cross-Origin-Resource-Policy": "same-origin",
  "X-Content-Type-Options": "nosniff",
};
const empty = (status, stage = "configuration") => new Response(null, {status, headers:{...headers,"X-Preview-Stage":stage}});
const endpoint = "https://tile.googleapis.com/v1/";
function shortAddress(parts) {
  if (!Array.isArray(parts)) return "";
  const names = [];
  for (const type of ["administrative_area_level_1","locality","sublocality_level_1","sublocality","neighborhood","route"]) {
    const part = parts.find(p=>Array.isArray(p?.types) && p.types.includes(type));
    const value = part?.longName || part?.shortName;
    if (typeof value !== "string" || !value.trim()) continue;
    const name = value.trim().replace(/특별시$|광역시$/,"");
    if (!names.some(n=>n.includes(name))) names.push(name);
  }
  return (names.length>3 ? [names[0],...names.slice(-2)] : names).join(" ").slice(0,80);
}
let currentSession;

async function session(key, signal) {
  if (currentSession?.key === key && currentSession.until > Date.now())
    return currentSession.value;
  const result = await fetch(endpoint + "createSession?" + new URLSearchParams({key}), {
    method:"POST", headers:{"Content-Type":"application/json"},
    body:JSON.stringify({mapType:"streetview",language:"ko-KR",region:"KR"}),
    signal, redirect:"manual"
  });
  if (!result.ok) return {status:result.status};
  const data = await result.json();
  if (!data.session) return {status:"missing-token"};
  currentSession = {key, value:data.session, until:Number(data.expiry)*1000-60000};
  return data.session;
}

export async function onRequestGet({request,env}) {
  const key = env.GOOGLE_TILES_KEY;
  if (!key || !env.STREET_USAGE || env.STREET_THUMBNAILS !== "enabled") return empty(503);
  if (request.headers.get("Sec-Fetch-Site") !== "same-origin") return empty(403);
  const q = new URL(request.url).searchParams;
  const values = ["lat","lon","heading"].map(k => q.get(k)?.trim() || "invalid");
  const [lat,lng,yaw] = values.map(Number);
  if (![lat,lng,yaw].every(Number.isFinite) || Math.abs(lat)>85 || Math.abs(lng)>180 ||
      yaw<0 || yaw>360) return empty(400);
  let stage = "budget";
  try {
    const day = new Date().toISOString().slice(0,10);
    const reserved = await env.STREET_USAGE.prepare(reservation).bind(day).first();
    if (!reserved) return empty(429);
    const signal = AbortSignal.timeout(9500);
    stage = "session";
    const token = await session(key,signal);
    if (typeof token !== "string") return empty(502, "session-"+token.status);
    const auth = {key,session:token};
    stage = "metadata";
    const get = (path,params) => fetch(endpoint+"streetview/"+path+"?"+
      new URLSearchParams({...auth,...params}), {signal,redirect:"manual"});
    const metadata = await get("metadata",{lat,lng,radius:300});
    if (metadata.status === 404) return empty(204);
    if (!metadata.ok) return empty(502,"metadata-"+metadata.status);
    const {panoId,copyright,reportProblemLink,addressComponents,lat:photoLat,lng:photoLng} = await metadata.json();
    if (!panoId) return empty(204);
    const report = new URL(reportProblemLink);
    if (!copyright || report.protocol !== "https:" ||
        ![".googleapis.com",".google.com"].some(suffix=>report.hostname.endsWith(suffix)))
      return empty(502);
    stage = "thumbnail";
    const image = await get("thumbnail",{panoId,width:400,height:250,pitch:0,yaw,fov:90});
    const type = image.headers.get("Content-Type")?.split(";")[0];
    if (!image.ok || !["image/jpeg","image/png","image/webp"].includes(type)) return empty(502,"thumbnail-"+image.status);
    return new Response(image.body,{headers:{...headers,"Content-Type":type,
      ...(Number.isFinite(photoLat) && Number.isFinite(photoLng) ? {
        "X-Distance":String(Math.round(111320*Math.hypot(photoLat-lat,(photoLng-lng)*Math.cos(lat*Math.PI/180))))
      } : {}),
      "X-Address":encodeURIComponent(shortAddress(addressComponents)),
      "X-Credit":encodeURIComponent(copyright),"X-Report":encodeURIComponent(report.href)}});
  } catch (e) {
    const reason = e instanceof TypeError ? "type" : e instanceof SyntaxError ? "json" : e.name === "TimeoutError" ? "timeout" : "unavailable";
    return empty(503,stage+"-"+reason);
  }
}
