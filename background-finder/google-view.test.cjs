const assert = require("node:assert/strict");
(async () => {
  const { onRequestGet } = await import("../functions/api/google-view.js");
  const path = "https://test.invalid/api/google-view?";
  const query = "lat=35.3&lon=139.5&heading=359&pitch=-5&fov=110";
  const env = {
    GOOGLE_MAPS_EMBED_KEY: "test-embed",
    GOOGLE_STREETVIEW_METADATA_KEY: "test-secret",
  };
  const get = (vars = env, args = query) =>
    onRequestGet({ request: new Request(path + args), env: vars });
  const seen=new Set();
  let cookie="";
  for(let round=0;round<10;round++){
    const response=await onRequestGet({request:new Request(path+"gallery=1",{headers:{cookie}}),env});
    cookie=response.headers.get("set-cookie").split(";")[0];
    const grid=await response.text();
    assert.doesNotMatch(grid,/<iframe /);
    assert.equal(grid.match(/data-embed="https:/g).length,10);
    assert.equal(grid.match(/class="preview-link"/g).length,10);
    assert.doesNotMatch(grid,/test-secret/);
    const tokens=[...grid.matchAll(/amp;spot=(\d+-\d+)/g)].map(m=>m[1]);
    assert.equal(tokens.length,10);
    for(const token of tokens)seen.add(token.split("-")[0]);
    const body=await (await get({GOOGLE_MAPS_EMBED_KEY:"test"},"gallery=1&spot="+tokens[0])).text();
    assert.match(body, /location=/);
  }
  assert.equal(seen.size,100);
  assert.doesNotMatch(await (await get({},"gallery=1")).text(), /<iframe/);
  const shots=Array.from({length:12},(_,i)=>"37."+String(50000+i)+",127.01000,90").join("~");
  const first=await (await get(env,"gallery=1&shots="+shots)).text();
  const last=await (await get(env,"gallery=1&shots="+shots+"&offset=10")).text();
  assert.equal(first.match(/<article/g).length,10);
  assert.equal(last.match(/<article/g).length,2);
  assert.doesNotMatch(last,/id="more"/);
  assert.match(last,/lat=37\.50010/);
  const saved=await (await get(env,"gallery=1&saved=1")).text();
  assert.doesNotMatch(saved,/<article/);
  assert.match(saved,/id="savedMore"/);
  new Function(saved.split(/<script nonce="[^"]+">/)[1].split("</script>")[0]);
  const single=await (await get(env,"gallery=1&shots=37.500001,127.000000,0&labels=0&regions="+encodeURIComponent('["<주소>"]'))).text();
  assert.match(single,/&lt;주소&gt; 인근/);
  assert.match(single,/data-shot="37.500001,127.000000,0"/);
  const original = global.fetch;
  let calls = 0;
  let payload = {
    status: "OK",
    pano_id: "demo",
    location: { lat: 35.3003, lng: 139.5 },
    copyright: "<script>",
    date: "2024-01",
  };
  try {
    global.fetch = async (url) => {
      calls++;
      const u = new URL(url);
      if (
        u.origin + u.pathname !==
          "https://maps.googleapis.com/maps/api/streetview/metadata" ||
        u.searchParams.get("key") !== "test-secret"
      )
        throw Error();
      return Response.json(payload);
    };
    for (const bad of [
      "lat=91&lon=2",
      "lat=&lon=1",
      "lat=0",
      "lat=0&lon=1&heading=abc",
    ])
      assert.equal((await get(env, bad)).status, 400);
    const unconfigured = await (await get({})).text();
    assert.doesNotMatch(unconfigured, /<iframe/);
    assert.match(unconfigured, /map_action=pano/);
    const embed = await (
      await get({ GOOGLE_MAPS_EMBED_KEY: "test-embed" })
    ).text();
    assert.match(embed, /embed\/v1\/streetview/);
    assert.equal(calls, 0);
    const res = await get();
    assert.match(res.headers.get("cache-control"), /no-store/);
    const html = await res.text();
    assert.match(html, /pano=demo/);
    assert.match(html, /fov=100/);
    assert.match(html, /heading=359/);
    assert.doesNotMatch(html, /test-secret|<script>/);
    payload = { status: "ZERO_RESULTS" };
    assert.doesNotMatch(await (await get()).text(), /<iframe/);
    payload = { status: "REQUEST_DENIED" };
    assert.match(await (await get()).text(), /조회 실패/);
    assert.equal(calls, 3);
    console.log("Google view tests passed");
  } finally {
    global.fetch = original;
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
