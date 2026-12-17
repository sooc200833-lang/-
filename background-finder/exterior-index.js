// Static ODbL snapshot, with separately cached detailed records and level-only cells.
(function(root) {
  const pending=new Map();
  async function read(key) {
    if (pending.has(key)) return pending.get(key);
    const request=(async()=>{
      if (!/^(catalog|[A-Za-z]+(?:-\d+-\d+)?)$/.test(key)) throw Error("자료명 오류");
      const response=await fetch("./exterior-data/"+key+(key==="catalog"?".json":".bin")+"?v=20261212",
        {signal:AbortSignal.timeout(10000)});
      if (!response.ok) throw Error("건물 자료 HTTP "+response.status);
      if (key==="catalog") return response.json();
      const body=response.body.pipeThrough(new DecompressionStream("gzip"));
      return new Response(body).json();
    })();
    if (pending.size>=6) pending.delete(pending.keys().next().value);
    pending.set(key,request);
    try {return await request;} catch(e) {pending.delete(key);throw e;}
  }
  function unpack([id,tags,y,x,deltas]) {
    const geometry=[];
    for(let k=0;k<deltas.length;k+=2)
      geometry.push({lat:(y+deltas[k])/1e6,lon:(x+deltas[k+1])/1e6});
    return {id,type:"way",tags,geometry};
  }
  async function lookup(center,radius,rules,load=read) {
    const S=root.SceneFinder;
    const {regions,date}=await load("catalog");
    const {lat,lon}=center;
    const region=regions.find(({bounds:[s,w,n,e]})=>lat>=s&&lat<=n&&lon>=w&&lon<=e);
    if (!region) return null;
    const y=radius/111320,x=y/Math.cos(lat*Math.PI/180);
    const hits=[];
    function collect(rows) {
      for (const row of rows) {
        const [,tags,a,b]=row;
        if(Math.abs(a/1e6-lat)>y+.003 || Math.abs(b/1e6-lon)>x+.004) continue;
        const matches=rules.map(r=>S.facadeMatch(tags,r));
        if(matches.includes(false)||!matches.includes(true)) continue;
        const d=S.distance(center,{lat:a/1e6,lon:b/1e6});
        if(d<=radius+300) hits.push({row,d,n:matches.filter(Boolean).length});
      }
    }
    collect(await load(region.name));
    const cells=region.files.filter(({b:[s,w,n,e],levels})=>levels &&
      s<=lat+y&&n>=lat-y&&w<=lon+x&&e>=lon-x).sort((a,b)=>{
        const dist=f=>Math.hypot((f.b[0]+f.b[2])/2-lat,(f.b[1]+f.b[3])/2-lon);
        return dist(a)-dist(b);
      });
    const needLevels=rules.every(r=>["building:levels","building"].includes(r.tag));
    if(needLevels) for (const cell of cells.slice(0,4)) collect(await load(cell.key));
    hits.sort((a,b)=>b.n-a.n||a.d-b.d);
    const [s,w,n,e]=region.bounds;
    return {name:region.name,date,partial:(needLevels && cells.length>4)||hits.length>300||
      lat-y<s||lat+y>n||lon-x<w||lon+x>e,
      elements:hits.slice(0,300).map(t=>unpack(t.row))};
  }
  root.ExteriorIndex={lookup,unpack};
})(globalThis);