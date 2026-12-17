// Public street-image metadata broker. No arbitrary URLs, no paid AI.
const send = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": status === 200 ? "public, max-age=120" : "no-store",
    },
  });
const rad = (x) => (x * Math.PI) / 180;
const distance = (a, b, c, d) =>
  12742000 *
  Math.asin(
    Math.min(
      1,
      Math.sqrt(
        Math.sin(rad(c - a) / 2) ** 2 +
          Math.cos(rad(a)) * Math.cos(rad(c)) * Math.sin(rad(d - b) / 2) ** 2,
      ),
    ),
  );
const safe = (u) => {
  try {
    const x = new URL(u);
    return x.protocol === "https:" ? x.href : null;
  } catch {
    return null;
  }
};
const fetchJSON = async (url, opts = {}) => {
  const r = await fetch(url, { ...opts, signal: AbortSignal.timeout(12000) });
  if (!r.ok) throw Error("HTTP " + r.status);
  return r.json();
};
export async function onRequestGet({ request, env }) {
  const u = new URL(request.url),
    q = u.searchParams;
  if (q.has("status"))
    return send({
      panoramax: true,
      kartaview: true,
      mapillary: !!(env.MAPILLARY_TOKEN && env.ROADVIEW_LIMITER),
      ai: false,
    });
  if (!["lat", "lon", "radius"].every((k) => q.has(k) && q.get(k).trim()))
    return send({ error: "Missing coordinates" }, 400);
  const lat = +q.get("lat"),
    lon = +q.get("lon"),
    r = +q.get("radius");
  if (
    ![lat, lon, r].every(Number.isFinite) ||
    Math.abs(lat) > 85 ||
    Math.abs(lon) > 180 ||
    r < 50 ||
    r > 800
  )
    return send({ error: "Invalid coordinates" }, 400);
  if (env.ROADVIEW_LIMITER) {
    const l = await env.ROADVIEW_LIMITER.limit({
      key: request.headers.get("CF-Connecting-IP") || "unknown",
    });
    if (!l.success) return send({ error: "Rate limited" }, 429);
  }
  const y = r / 111320,
    x = y / Math.cos(rad(lat)),
    bbox = [
      Math.max(-180, lon - x),
      Math.max(-85, lat - y),
      Math.min(180, lon + x),
      Math.min(85, lat + y),
    ].join(",");
  const jobs = [
    [
      "Panoramax",
      async () => {
        const p = new URL("https://api.panoramax.xyz/api/search");
        p.search = new URLSearchParams({ bbox, limit: "30" });
        const data = await fetchJSON(p);
        if (!Array.isArray(data.features)) throw Error();
        return data.features.map((f) => {
          const a = f.assets || {},
            g = f.geometry?.coordinates || [],
            pr = f.properties || {};
          return {
            id: "p-" + f.id,
            provider: "Panoramax",
            lat: g[1],
            lon: g[0],
            image: safe(a.hd?.href || a.sd?.href),
            thumb: safe(a.thumb?.href || a.sd?.href),
            pano:
              pr["geovisio:panorama"] === true ||
              pr["pers:interior_orientation"]?.projection_type ===
                "equirectangular",
            heading: pr["view:azimuth"],
            license: pr.license || f.license || null,
            author: pr["geovisio:producer"] || pr.providers?.find(p=>p.roles?.includes("producer"))?.name || null,
            source:
              safe(f.links?.find((l) => l.rel === "self")?.href) ||
              "https://panoramax.xyz/",
          };
        });
      },
    ],
    [
      "KartaView",
      async () => {
        const p = new URL("https://api.kartaview.org/2.0/photo/");
        p.search = new URLSearchParams({
          lat,
          lng: lon,
          radius: Math.min(500, r),
          itemsPerPage: "30",
        });
        const d = await fetchJSON(p),
          v = d.result?.data ?? d.data ?? d.result ?? [],
          list = Array.isArray(v) ? v : v.photos || [];
        const photoURL = (s) => {
          if (typeof s !== "string" || /sizeprefix/i.test(s)) return null;
          const m = s.match(/^\/?(storage\d+)\/(files\/photo\/.*)$/);
          return safe(m ? "https://" + m[1] + ".openstreetcam.org/" + m[2] : s);
        };
        if (
          d.status?.httpCode >= 400 ||
          !Array.isArray(
            d.result?.data ?? d.data ?? d.result?.photos ?? d.result,
          )
        )
          throw Error();
        return list
          .filter(
            (m) =>
              !m.visibility || String(m.visibility).toLowerCase() === "public",
          )
          .map((m) => ({
            id: "k-" + m.id,
            provider: "KartaView",
            lat: +m.lat,
            lon: +m.lng,
            image: photoURL(m.imageProcUrl) || photoURL(m.fileurlProc),
            thumb: photoURL(
              m.imageLthUrl ||
                m.imageThUrl ||
                m.fileurlLTh ||
                m.fileurlTh ||
                m.fileUrlThumb ||
                m.fileurlProc,
            ),
            pano: false,
            heading: m.heading == null || m.heading === "" ? null : +m.heading,
            license: "CC-BY-SA-4.0",
            author: m.username || m.userName || null,
            source: "https://kartaview.org/details/"+encodeURIComponent(m.sequenceId || "")+"/"+encodeURIComponent(m.sequenceIndex ?? 0),
          }));
      },
    ],
  ];
  if (env.MAPILLARY_TOKEN && env.ROADVIEW_LIMITER)
    jobs.push([
      "Mapillary",
      async () => {
        const p = new URL("https://graph.mapillary.com/images");
        p.search = new URLSearchParams({
          bbox,
          limit: "30",
          fields:
            "id,geometry,computed_geometry,is_pano,compass_angle,thumb_1024_url,thumb_2048_url",
        });
        const d = await fetchJSON(p, {
          headers: { Authorization: "OAuth " + env.MAPILLARY_TOKEN },
        });
        if (!Array.isArray(d.data)) throw Error();
        return d.data.map((m) => {
          const g = (m.computed_geometry || m.geometry)?.coordinates || [];
          return {
            id: "m-" + m.id,
            provider: "Mapillary",
            lat: g[1],
            lon: g[0],
            image: safe(m.thumb_2048_url || m.thumb_1024_url),
            thumb: safe(m.thumb_1024_url),
            pano: !!m.is_pano,
            heading: m.compass_angle,
            license: "CC BY-SA (verify source)",
            source:
              "https://www.mapillary.com/app/?pKey=" + encodeURIComponent(m.id),
          };
        });
      },
    ]);
  const results = await Promise.allSettled(jobs.map((j) => j[1]()));
  const errors = [],
    photos = [];
  results.forEach((v, i) => {
    if (v.status === "rejected") errors.push(jobs[i][0] + ": unavailable");
    else {
      if (v.value.some((p) => !p.image && !p.thumb))
        errors.push(jobs[i][0] + ": 사진 주소 미확인");
      photos.push(...v.value);
    }
  });
  const out = photos
    .filter(
      (p) =>
        Number.isFinite(p.lat) &&
        Number.isFinite(p.lon) &&
        (p.image || p.thumb),
    )
    .map((p) => ({
      ...p,
      distance: Math.round(distance(lat, lon, p.lat, p.lon)),
    }))
    .filter((p) => p.distance <= r)
    .sort((a, b) => a.distance - b.distance)
    .slice(0, 45);
  return send({ photos: out, errors, providers: jobs.map((j) => j[0]) });
}
