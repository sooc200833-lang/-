const assert=require("node:assert/strict");
require("./facade.js");
const labels=new Uint8Array(10000), rgba=new Uint8Array(40000);
function fill(a,b,label,rgb) {
  for (let y=10;y<90;y++) for (let x=a;x<b;x++) {
    const i=y*100+x;
    labels[i]=label;
    rgba.set([...rgb,255],i*4);
  }
}
const run=()=>Facade.measure(labels,rgba,100,100);
fill(0,100,3,[0,0,255]);
assert.match(run().reason,/부족/);
fill(10,15,2,[210,30,30]);
assert.match(run().reason,/부족/);
fill(10,45,2,[210,30,30]);
assert.equal(run().name,"빨강");
assert.equal(run().area,28);
assert.equal(run().portion,100);
fill(55,90,26,[240,240,240]);
assert.match(run().reason,/여러/);
fill(0,100,26,[240,240,240]);
assert.equal(run().name,"흰색");
fill(0,50,2,[20,30,170]);
assert.equal(run().name,null);
assert.rejects(Facade.analyze({provider:"Google"}),/provider/);
assert.rejects(Facade.analyze({provider:"Panoramax",pano:true}),/provider/);
console.log("Facade checks passed");
require("./scene-finder.js");
const camera={lat:35,lon:135,heading:0};
function rectangle(id,x,y,width) {
  const pt=(a,b)=>({lat:35+b/111320,lon:135+a/(111320*Math.cos(35*Math.PI/180))});
  return {type:"way",id,tags:{building:"yes"},geometry:[
    pt(x-width,y),pt(x+width,y),pt(x+width,y+6),pt(x-width,y+6),pt(x-width,y)
  ]};
}
const [front,other,side,inside]=SceneFinder.parse([
  rectangle(1,0,40,15),rectangle(2,0,20,8),
  rectangle(3,36,40,10),rectangle(4,0,-2,3)
]);
const mask=new Uint8Array(10000);
for(let i=0;i<10000;i++) mask[i]=+(i%100>=40 && i%100<60);
const project=(photo,blocks,target=front)=>Facade.locate(photo,{mask,width:100},
  {shape:target,id:target.id},blocks);
assert.equal(project(camera,[front]).matched,true);
assert.equal(project({...camera,heading:359},[front]).matched,true);
assert.equal(project({...camera,heading:180},[front]).matched,false);
assert.equal(project({...camera,heading:null},[front]).matched,false);
assert.match(project(camera,[front,other]).reason,/겹침/);
assert.match(project(camera,[front,inside]).reason,/내부/);
assert.equal(project(camera,[side],side).matched,false);
assert.equal(project({...camera,reason:"차폐 추정"},[front]).matched,false);
assert.equal(project({...camera,unverified:true},[front]).matched,false);
assert.match(project(camera,[other]).reason,/누락/);
console.log("Facade projection checks passed");
const trace=(blocks,photo=camera)=>Facade.trace(photo,{mask,width:100},blocks);
assert.equal(trace([front,other]).candidate.id,other.id);
assert.equal(trace([other,front]).candidate.id,other.id);
assert.equal(trace([front,side]).candidate.id,front.id);
assert.equal(trace([front],{...camera,heading:180}).candidate,undefined);
assert.equal(trace([front],{...camera,heading:null}).candidate,undefined);
assert.equal(trace([inside,front]).candidate,undefined);
assert.equal(trace([front,{...front,id:"duplicate"}]).candidate,undefined);
assert.equal(trace([{...front,lines:[front.lines[0].slice(0,3)]}]).candidate,undefined);
console.log("Reverse projection checks passed");
