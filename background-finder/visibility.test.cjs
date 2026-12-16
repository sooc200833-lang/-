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
