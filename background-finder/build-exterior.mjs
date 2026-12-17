import {gzipSync} from "node:zlib";
// Offline importer. The parser is a build tool only, never shipped to the browser.
// node build-exterior.mjs <snapshot-date> Seoul.osm.pbf Tokyo.osm.pbf
import fs from "node:fs";
import path from "node:path";
import {pathToFileURL} from "node:url";
const {createOSMStream}=await import(process.env.OSM_PARSER ?
  pathToFileURL(process.env.OSM_PARSER).href : "osm-pbf-parser-node");
const [date,...inputs]=process.argv.slice(2);
if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !inputs.length) throw Error("Missing date or PBF files");
const out="exterior-data";
fs.mkdirSync(out,{recursive:true});
const catalog={date,license:"© OpenStreetMap contributors · ODbL 1.0",regions:[]};
const attrs=["building:colour","building:material","roof:colour","roof:shape","building:levels"];
const fields=[...attrs,"building","height","name","name:ko","wikimedia_commons"];
for (const input of inputs) {
  const name=path.basename(input,".osm.pbf");
  if (!/^[a-z]+$/i.test(name)) throw Error("City filename required");
  let bounds;
  const ways=[],points=new Map();
  for await (const e of createOSMStream(input)) {
    if (e.bbox) bounds=[e.bbox.bottom,e.bbox.left,e.bbox.top,e.bbox.right].map(v=>Number(v)/1e9);
    if (e.type!=="way" || !e.tags?.building || e.tags.building==="no" ||
        !attrs.some(k=>e.tags[k]) || e.refs.length<4 || e.refs[0]!==e.refs.at(-1)) continue;
    const tags=Object.fromEntries(fields.filter(k=>e.tags[k]).map(k=>[k,e.tags[k]]));
    ways.push([e.id,tags,e.refs]);
    for(const id of e.refs) points.set(id,null);
  }
  console.log(name,ways.length,points.size,bounds);
  for await (const e of createOSMStream(input))
    if (e.type==="node" && points.has(e.id)) points.set(e.id,[Math.round(e.lat*1e6),Math.round(e.lon*1e6)]);
  const cells=new Map();
  const counts=Object.fromEntries(attrs.map(k=>[k,0]));
  for (const [id,tags,refs] of ways) {
    const line=refs.map(n=>points.get(n));
    if (line.includes(null)) continue;
    for(const k of attrs) if(tags[k]) counts[k]++;
    const [y,x]=line[0], key=name+"-"+Math.floor(y/50000)+"-"+Math.floor(x/50000);
    if(!cells.has(key))cells.set(key,{key,b:[90,180,-90,-180],rows:[]});
    const {b,rows}=cells.get(key);
    const geometry=[];
    for(const [a,o] of line) {
      b[0]=Math.min(b[0],a/1e6); b[1]=Math.min(b[1],o/1e6);
      b[2]=Math.max(b[2],a/1e6); b[3]=Math.max(b[3],o/1e6);
      geometry.push(a-y,o-x);
    }
    rows.push([id,tags,y,x,geometry]);
  }
  const files=[], detail=[];
  for(const {key,b,rows} of cells.values()) {
    const levels=[];
    for(const row of rows) {
      if(attrs.slice(0,4).some(k=>row[1][k])) detail.push(row);
      else levels.push(row);
    }
    if(levels.length) write(key,levels);
    files.push({key,b,n:rows.length,levels:levels.length});
  }
  if (!files.length || !bounds) throw Error("Empty city or missing bounds");
  write(name,detail);
  catalog.regions.push({name,bounds,counts,files,source:"https://download.bbbike.org/osm/bbbike/"+name+"/",detail:detail.length});
}
fs.writeFileSync(out+"/catalog.json",JSON.stringify(catalog));
function write(name,rows) {
  fs.writeFileSync(path.join(out,name+".bin"),gzipSync(JSON.stringify(rows),{level:6}));
}
