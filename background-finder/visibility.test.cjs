const assert = require("node:assert/strict");
require("./scene-finder.js");
require("./visibility.js");
const S = SceneFinder,
  V = ViewEngine;
const p = { lat: 35, lon: 135 },
  b = V.offset(p, 90, 200);
const e = { id: "target", point: b, distance: 200, tags: {} };
const wall = {
  id: "block",
  tags: { height: "12" },
  lines: [[-10, 10].map((d) => V.offset(V.offset(p, 90, 100), 0, d))],
};
async function main() {
  assert.equal(V.frame([350, 10]).heading, 0);
  assert.equal(V.frame([5, 175]).fits, false);
  assert.equal(V.frame([]), null);
  assert.deepEqual(V.relations("산으로 둘러싸인 마을"), ["둘러쌈"]);
  assert.deepEqual(S.keysFor("높은 건물 사이로 보이는 좁은 골목"), [
    "고층건물",
    "골목",
  ]);
  assert.deepEqual(S.keysFor("바다를 내려다보는 언덕길"), ["해안", "언덕길"]);
  assert.equal(await V.sight(p, e, [], () => 0), "차폐 미검출");
  assert.equal(await V.sight(p, e, [wall], () => 0), "건물 차폐 추정");
  const near = {
    id: "near", tags: { building: "yes", "building:levels": "2" },
    lines: [[-10, 10].map((d) => V.offset(V.offset(p, 90, 40), 0, d))],
  };
  for (const list of [[wall, near], [near, wall]]) {
    await V.sight(p, e, list, (a) => a.lon > wall.lines[0][0].lon ? 5 : 0);
    assert.equal(Math.round(e.obstacle.distance), 40);
    assert.equal(e.obstacle.height, 6);
    assert.equal(e.obstacle.source, "층수 환산");
  }
  assert.equal(await V.sight(p, e, [], () => NaN), "고도 미확인");
  assert.equal(e.obstacle, undefined);
  assert.equal(e.pitch, undefined);
  assert.equal(
    await V.sight(p, e, [], (a) =>
      Math.abs(S.distance(p, a) - 100) < 5 ? 20 : 0,
    ),
    "지형 차폐 추정",
  );
  assert.equal(await V.sight(p, e, [], () => null), "고도 미확인");
  assert.equal(
    await V.sight(p, { ...e, tags: { height: "50" } }, [wall], () => 0),
    "차폐 미검출",
  );
  const photo = { ...p, distance: 20, heading: 270 };
  assert.equal(
    V.photos({ targets: [e] }, [photo, { ...photo, heading: 90 }])[0].heading,
    90,
  );
  const a = {
    ...p,
    kind: "road",
    anchor: { box: [35, 135, 35, 135], lines: [[p]], tags: {} },
    hits: 2,
    evidence: [
      { ...e, key: "하천", bearing: 90, axis: 179 },
      { ...e, key: "철도", bearing: 85, axis: 1 },
    ],
  };
  V.prepare("하천과 철도 평행", ["하천", "철도"])([a], []);
  assert.equal(a.tests.평행, null);
  const line = (id, pt, angle) =>
    S.parse([
      {
        type: "way",
        id,
        geometry: [V.offset(pt, angle, -150), V.offset(pt, angle, 150)],
      },
    ])[0];
  const water = line(1, b, 0),
    track = line(2, V.offset(b, 90, 25), 0);
  a.evidence[0].shape = water;
  a.evidence[1].shape = track;
  a.evidence[1].point = V.offset(b, 90, 25);
  V.prepare("철길과 강이 평행", ["하천", "철도"])([a], []);
  assert.equal(a.tests.평행, true);
  assert.equal(
    V.crossesWater({ shape: line(3, b, 90), axis: 90 }, a.evidence[0]),
    true,
  );
  assert.equal(V.crossesWater({ shape: track, axis: 0 }, a.evidence[0]), null);
  assert.deepEqual(S.keysFor("부산에서 바닷가가 보이는 언덕길"), [
    "해안",
    "언덕길",
  ]);
  assert.deepEqual(S.keysFor("한강 다리"), ["하천", "다리"]);
  a.evidence[1].axis = 90;
  V.prepare("평행", ["하천", "철도"])([a], []);
  assert.equal(a.tests.평행, false);
  assert.deepEqual(S.keysFor("가마쿠라 바다와 철길"), ["해안", "철도"]);
  assert.deepEqual(S.keysFor("山に囲まれた集落"), ["산", "마을"]);
  const normal = V.frame([5, 355]);
  V.verticalFrame(normal, [{ pitch: 0 }, { pitch: 42 }]);
  assert.ok(normal.fits && normal.fov > 50 && normal.pitch === 21);
  const wide = V.frame([0, 5]);
  V.verticalFrame(wide, [{ pitch: -50 }, { pitch: 55 }]);
  assert.equal(wide.fits, false);
  const moved = V.photos(
    { camera: { heading: 190 }, targets: [{ point: b, bearing: 190 }] },
    [{ ...p, distance: 60, heading: 90 }],
  )[0];
  assert.equal(moved.delta, 0);
  assert.equal(moved.shifted, true);
  const village = {
    keys: ["산", "마을"],
    hits: 1,
    targets: [],
    notes: [],
    tests: {},
    ...p,
    evidence: [{ key: "마을", point: p }],
  };
  await V.relief(village, (t) => (t === p ? 0 : 120));
  assert.equal(village.tests.둘러쌈, true);
  assert.equal(village.hits, 2);
  assert.equal(
    S.parse([
      { id: 1, type: "node", ...p, tags: { railway: "rail", tunnel: "yes" } },
    ])[0].categories.includes("철도"),
    false,
  );
  const { onRequestGet } = await import("../functions/api/roadview.js");
  const run = (q) =>
    onRequestGet({
      request: new Request("https://example.org/?" + q),
      env: {},
    });
  assert.equal((await run("lat=95&lon=135&radius=600")).status, 400);
  const original = global.fetch;
  try {
    global.fetch = async () =>
      Response.json({ features: [], result: { data: [] } });
    const empty = await (await run("lat=35&lon=135&radius=600")).json();
    assert.deepEqual(empty.errors, []);
    global.fetch = async () =>
      Response.json({ status: { httpCode: 400 }, result: { data: [] } });
    const bad = await (await run("lat=35&lon=135&radius=600")).json();
    assert.equal(bad.errors.length, 2);
  } finally {
    global.fetch = original;
  }
  console.log("Visibility and photo checks passed");
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
{
  const keys = ["다리", "하천", "골목", "고층건물"];
  const rules = V.limits("하천 0.1km 이내, 다리 50m 이상, 골목 폭 4m 이하, 고층건물 높이 40m 이상, 빌딩 15층 이상", keys);
  assert.equal(rules.length, 5);
  const site = { ...p, tests: {}, notes: [], evidence: [
    {key:"다리", point:b}, {key:"하천", point:b},
    {key:"골목", tags:{width:"4 m"}},
    {key:"고층건물", tags:{"building:levels":"15"}},
  ]};
  V.checkLimits(site, rules);
  assert.deepEqual(Object.values(site.tests), [false,true,true,null,true]);
  assert.equal(V.limits("하천과 다리 반경 100m 이내", keys).length, 0);
  const compare = score => V.compareScene(
    [4,1,1,1,3,score].map((score,i) => ({label:String(i),score})),
    "0", ["1","2","3"], ["4","5"], ["하천","다리"]);
  assert.ok(compare(3).value > compare(0).value);
  assert.match(compare(3).detail, /다리 50/);
}
{
  const origin = { lat:35, lon:135 };
  const pt = (x,y) => V.offset(V.offset(origin,90,x),0,y);
  const line = (id,tags,a,b) => ({id,type:"way",tags,geometry:[a,b]});
  const fs = S.parse([
    line(101,{highway:"residential"},pt(-60,0),pt(60,0)),
    line(102,{waterway:"river"},pt(-200,100),pt(200,100)),
    line(103,{bridge:"yes",highway:"residential"},pt(-5,45),pt(5,45)),
    line(104,{bridge:"yes",highway:"residential"},pt(20,85),pt(20,115)),
  ]);
  const keys = ["하천","다리"];
  const seed = {...origin,kind:"road",anchor:fs[0],hits:2,evidence:fs.slice(1,3).map((shape,i)=>{
    const t = S.closest(origin,shape);
    return {key:keys[i],shape,id:shape.id,point:t,distance:Math.round(t.distance),
      tags:shape.tags,axis:t.axis,bearing:S.bearing(origin,t)};
  })};
  const adjust = V.prepare("하천과 다리",keys);
  adjust([seed],fs);
  assert.equal(seed.tests.교량횡단,null);
  assert.equal(V.viewpoints(seed,origin,100).length,5);
  assert.equal(V.viewpoints(seed,origin,10).length,1);
  const group = V.refine([seed],fs,origin,100,keys,"normal",adjust,0)[0];
  assert.equal(group.length,4);
  assert.equal(V.bestView(group).tests.교량횡단,true);
  assert.ok(group.every(t=>S.closest(t,seed.anchor).distance<0.01));
  const text = "하천과 다리 70m 이상";
  const fixed = V.refine([seed],fs,origin,100,keys,"normal",V.prepare(text,keys),0,V.limits(text,keys))[0];
  assert.ok(fixed.every(t=>t.evidence[1].id===fs[2].id));
  assert.equal(V.bestView(group,t=>t===seed),seed);
}
{
  const text = "파란 지붕 흰색 주택";
  const rules = S.appearance(text);
  assert.deepEqual(S.keysFor(text), ["건물외관"]);
  assert.deepEqual(rules.map(r=>r.tag), ["roof:colour","building:colour","building"]);
  const tags = {building:"house","roof:colour":"blue","building:colour":"#FFF"};
  assert.ok(rules.every(r => S.facadeMatch(tags,r)));
  assert.equal(S.facadeMatch({"roof:colour":"red"},rules[0]),false);
  assert.equal(S.facadeMatch({"building:colour":"white"},rules[0]),null);
  assert.equal(S.facadeMatch({"building:colour":"#fffcef"},rules[1]),null);
  const brick = S.appearance("빨간 벽돌 건물");
  assert.deepEqual(brick.map(r=>r.tag),["building:colour","building:material"]);
  assert.equal(S.facadeMatch({"building:material":"brick"},brick[1]),true);
  assert.ok(S.query(p,1000,["건물외관"],brick).includes('["building:material"]'));
  assert.deepEqual(S.appearance("빨간 다리와 하천"),[]);
  const target = {key:"건물외관",tags,distance:35,bearing:90};
  const shot = {...p,kind:"feature",anchor:{tags},hits:1,evidence:[target]};
  V.prepare(text,["건물외관"])([shot],[]);
  assert.equal(shot.tests["지붕 파랑"],true);
  assert.equal(shot.tests["외벽 흰색"],true);
  assert.equal(shot.tests.외관조망,true);
}
{
  const shot = {kind:"road",keys:["건물외관"],hits:1,tests:{},targets:[],pic:{reason:"방향 미확인"}};
  V.score(shot);
  const base = shot.score;
  shot.visual = 100;
  V.score(shot);
  assert.equal(shot.score,base);
  shot.pic.reason = null;
  V.score(shot);
  assert.ok(shot.score>base);
}
{
  const text = "파란 지붕 흰색 2층 주택";
  const rules = S.appearance(text);
  assert.deepEqual(rules.map(r=>r.label),["지붕 파랑","외벽 흰색","2층","주택"]);
  const b=(id,tags)=>({type:"way",id,tags:{building:"yes",...tags},
    geometry:[p,V.offset(p,90,12),V.offset(p,0,14),p]});
  const fs=S.parse([b(1,{"roof:colour":"blue","building:colour":"white","building:levels":"2",building:"house"}),
    b(2,{"building:levels":"2"}),b(3,{"building:levels":"3","roof:colour":"blue"}),b(4,{})]);
  const rows=S.buildingsByLook(fs,rules,S.keysFor(text),p,1000);
  assert.equal(rows.length,2);
  assert.equal(rows[0].matched.length,4);
  assert.equal(rows[1].pending.length,3);
  assert.equal(S.uniqueBuildings([...rows,...rows]).length,2);
  assert.equal(S.exteriorQuery(p,1000,"하천 다리"),null);
  assert.ok(S.exteriorQuery(p,1000,text).includes("roof:colour"));
  assert.equal(S.appearance("15층 이상 고층건물").length,0);
}
