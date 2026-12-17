// NODE_PATH with @mapbox/vector-tile@2 and pbf@4. Run from repository root with Node 24.
const {VectorTile}=require('@mapbox/vector-tile'), Pbf=require('pbf').default;
const cities=[
["서울",37.57,126.98],["부산",35.16,129.06],["인천",37.46,126.7],["대전",36.35,127.38],["대구",35.87,128.59],["광주",35.15,126.91],["수원",37.27,127.02],["전주",35.82,127.14],["강릉",37.75,128.89],["제주",33.5,126.52],["춘천",37.88,127.73],["울산",35.54,129.31],["목포",34.8,126.39],["청주",36.64,127.49],["포항",36.03,129.36],["경주",35.84,129.21],
["도쿄",35.69,139.72],["교토",35.01,135.76],["오사카",34.68,135.5],["삿포로",43.06,141.35],["후쿠오카",33.59,130.4],["요코하마",35.45,139.63],["고베",34.69,135.19],["나고야",35.17,136.91],["히로시마",34.39,132.46],["나하",26.21,127.68],["센다이",38.26,140.87],["가나자와",36.56,136.65],["나라",34.68,135.81],["구마모토",32.8,130.71],["니가타",37.92,139.04],["시즈오카",34.97,138.38]];
(async()=>{
const base=(await (await fetch("https://tiles.openfreemap.org/planet")).json()).tiles[0];
const roads=[];
for(const [city,lat,lon] of cities){
const z=12,x=Math.floor((lon+180)/360*4096),y=Math.floor((1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)*2048);
const url=base.replace("{z}",z).replace("{x}",x).replace("{y}",y);
const res=await fetch(url,{signal:AbortSignal.timeout(15000)});
if(!res.ok) throw Error(city+res.status);
const layer=new VectorTile(new Pbf(new Uint8Array(await res.arrayBuffer()))).layers.transportation;
const cells=new Map();
for(let i=0;i<layer.length;i++){
const f=layer.feature(i),p=f.properties;
if(!['primary','secondary','tertiary','minor'].includes(p.class)||p.brunnel||p.access==='private'||p.ramp)continue;
const g=f.toGeoJSON(x,y,z).geometry;
for(const line of g.type==='LineString'?[g.coordinates]:g.type==='MultiLineString'?g.coordinates:[]){
for(let j=1;j<line.length;j++){
const [a,b]=line[j-1],[c,d]=line[j];
if(Math.hypot((a-c)*.8,b-d)<.00045||Math.hypot((a-lon)*.8,b-lat)>.05)continue;
const key=Math.floor((a+c)*100)+','+Math.floor((b+d)*100);
const row=[city,...[b,a,d,c].map(v=>Math.round(v*1e6))];
if(!cells.has(key))cells.set(key,row);
}
}}
console.log(city,cells.size);
roads.push(...cells.values());
}
if(roads.length<500)throw Error('Insufficient roads');
require('fs').writeFileSync('background-finder/roads.mjs','// © OpenStreetMap contributors ODbL 1.0 via OpenFreeMap / OpenMapTiles '+base+'\nexport default [\n'+roads.map(r=>JSON.stringify(r)).join(',\n')+'\n];\n');
})();