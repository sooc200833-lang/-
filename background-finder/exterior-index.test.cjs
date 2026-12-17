const assert=require('node:assert/strict');
const fs=require("node:fs"),zlib=require("node:zlib");
require("./scene-finder.js");
require("./exterior-index.js");
const path=__dirname+"/exterior-data/";
function load(key) {
  if(key==="catalog")return JSON.parse(fs.readFileSync(path+"catalog.json"));
  return JSON.parse(zlib.gunzipSync(fs.readFileSync(path+key+".bin")));
}
(async()=>{
  const S=SceneFinder;
  const catalog=load("catalog");
  for(const city of catalog.regions){
    const ids=new Set();
    const detail=load(city.name);
    assert.equal(detail.length,city.detail);
    for(const [id] of detail)ids.add(id);
    for(const file of city.files) {
      if (!file.levels)continue;
      const rows=load(file.key);
      assert.equal(rows.length,file.levels);
      for(const [id,tags,y,x,d] of rows){
        assert.ok(tags["building:levels"]);
        assert.ok(Number.isFinite(x+y) && d.length%2===0 && d.length>=8);
        ids.add(id);
      }
    }
    assert.equal(ids.size,city.files.reduce((a,f)=>a+f.n,0));
    console.log(city.name,ids.size,detail.length);
  }
  for(const [lat,lon,text] of [[37.5665,126.978,"2층 건물"],[35.6762,139.6503,"박공 지붕"]]){
    const center={lat,lon}, rules=S.appearance(text);
    const found=await ExteriorIndex.lookup(center,1000,rules,load);
    const rows=S.buildingsByLook(S.parse(found.elements),rules,["건물외관"],center,1000);
    assert.ok(rows.length && rows.every(row=>row.pending.length===0 && row.distance<=1000));
    console.log(text,rows.length);
  }
  assert.equal(await ExteriorIndex.lookup({lat:35.01,lon:135.77},1000,S.appearance("2층 건물"),load),null);
})().catch(e=>{console.error(e);process.exitCode=1;});