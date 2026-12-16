/* Run with node background-finder/scene-finder.test.cjs */
require("./scene-finder.js");
const S=globalThis.SceneFinder, assert=require("node:assert/strict");
const c={lat:35,lon:126};
const way=(id,tags,geometry)=>({type:"way",id,tags,geometry});
const node=(id,tags,lat,lon)=>({type:"node",id,tags,lat,lon});
const features=[
 way(1,{waterway:"river",name:"긴 강"},[{lat:35,lon:125.97},{lat:35,lon:126.1}]),
 way(2,{highway:"residential",bridge:"yes",name:"다리 A"},[{lat:34.999,lon:126},{lat:35.001,lon:126}]),
 node(3,{place:"village",name:"마을 A"},35.002,126.001),
 way(4,{highway:"residential",access:"private"},[{lat:35,lon:125.999},{lat:35,lon:126.002}]),
 node(5,{place:"village",name:"멀리 있는 마을"},35.035,126.02),
 node(6,{building:"yes",height:"40"},35.003,126.001),
 node(7,{building:"yes","building:levels":"3"},35.003,126.002)
];
const k=S.keysFor("하천 옆 다리가 있는 시골 마을");
assert.deepEqual(k,["하천","다리","마을"]);
const full=S.recommend(features,c,5000,k,true);
assert.ok(full.places.length);
assert.ok(full.places.every(p=>p.hits===3));
assert.equal(full.places[0].kind,"road");
assert.ok(full.places[0].evidence.find(x=>x.key==="하천").distance<30,"distance to river geometry, not centroid");
assert.ok(!S.parse(features).find(f=>f.id==="way/4").isRoad);
assert.ok(S.parse(features).find(f=>f.id==="node/6").categories.includes("고층건물"));
assert.ok(!S.parse(features).find(f=>f.id==="node/7").categories.includes("고층건물"));
assert.equal(S.recommend(features,c,5000,["하천","성곽"],true).places.length,0);
assert.ok(S.recommend(features,c,5000,["하천","성곽"],false).places.every(p=>p.hits===1));
assert.ok(S.query(c,5000,k).includes(".roads out geom 650;"));
assert.throws(()=>S.query({lat:100,lon:126},5000,k));
assert.throws(()=>S.query(c,5000,["invalid"]));
assert.equal(S.recommend([],c,5000,k).places.length,0);
console.log("Scene finder: 14 assertions passed");
