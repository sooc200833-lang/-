// DeepLab ADE20K (TensorFlow.js), building=2, house=26.
// Analyze the dominant connected facade region, never a Google map image.
(function (root) {
  const palette = ["검정","회색","흰색","빨강","갈색","노랑","초록","파랑","기타"];
  function color(r,g,b) {
    const hi = Math.max(r,g,b), lo = Math.min(r,g,b), d = hi-lo;
    if (hi < 48) return 0;
    if (d < 20 || d / hi < .14) return hi > 196 ? 2 : 1;
    const h = (360 + 60 * (hi===r ? (g-b)/d : hi===g ? 2+(b-r)/d : 4+(r-g)/d)) % 360;
    if (h < 15 || h >= 345) return 3;
    if (h < 42) return hi < 195 ? 4 : 8;
    if (h < 68) return 5;
    if (h < 169) return 6;
    return h < 255 ? 7 : 8;
  }
  function measure(labels, rgba, w, h) {
    const size = w*h, visited = new Uint8Array(size), queue = new Int32Array(size);
    const building = i => labels[i]===2 || labels[i]===26;
    let largest = [], second = 0;
    for (let start=0; start<size; start++) {
      if (visited[start] || !building(start)) continue;
      let n = 0;
      function add(i) {
        if (!visited[i] && building(i)) { visited[i]=1; queue[n++]=i; }
      }
      add(start);
      for (let i=0; i<n; i++) {
        const j=queue[i];
        if (j%w) add(j-1);
        if (j%w!==w-1) add(j+1);
        if (j>=w) add(j-w);
        if (j<size-w) add(j+w);
      }
      if (n>largest.length) { second=largest.length; largest=queue.slice(0,n); }
      else second=Math.max(second,n);
    }
    if (largest.length < size*.06) return { reason:"건물 영역 부족" };
    if (second > largest.length*.6) return { reason:"비슷한 크기의 건물 여러 개" };
    const mask=new Uint8Array(size), counts=palette.map(()=>0);
    for (const j of largest) mask[j]=1;
    let total=0;
    for (const j of largest) {
      if (!mask[j-w] || !mask[j+w] || !mask[j-1] || !mask[j+1] || ! (j%w) || j%w===w-1) continue;
      const k=j*4;
      counts[color(rgba[k],rgba[k+1],rgba[k+2])]++;
      total++;
    }
    if (total<size*.04) return { reason:"분석 가능한 내부 영역 부족" };
    const max=Math.max(...counts), index=counts.indexOf(max);
    const main=max/total>=.38 && index!==8 && counts.filter(x=>x>=max*.8).length===1;
    return { mask, width:w, name: main ? palette[index] : null,
      portion: Math.round(max/total*100), area: Math.round(largest.length/size*100) };
  }
  let ready;
  async function load() {
    if (!root.tf) await new Promise((resolve,reject)=>{
      const script=document.createElement("script");
      script.src="https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.22.0/dist/tf.min.js";
      script.onload=resolve; script.onerror=reject;
      document.head.append(script);
    });
    const tf=root.tf;
    await tf.ready();
    const model=await tf.loadGraphModel("https://tfhub.dev/tensorflow/tfjs-model/deeplab/ade20k/1/default/1",{fromTFHub:true});
    return {tf,model};
  }
  async function analyze(photo) {
    const commons=photo.provider==="Wikimedia Commons" &&
      /^https:\/\/(?:upload|thumb)\.wikimedia\.org\//.test(photo.thumb);
    if ((!commons && !["KartaView","Panoramax"].includes(photo.provider)) || photo.pano) throw Error("provider");
    const image=new Image();
    image.crossOrigin="anonymous";
    image.src=photo.thumb || photo.image;
    await image.decode();
    const {tf,model}=await (ready ??= load().catch(e=>{ ready=null; throw e; }));
    const canvas=document.createElement("canvas"), ctx=canvas.getContext("2d");
    const scale=513/Math.max(image.naturalWidth,image.naturalHeight);
    const w=canvas.width=Math.round(image.naturalWidth*scale);
    const h=canvas.height=Math.round(image.naturalHeight*scale);
    ctx.drawImage(image,0,0,w,h);
    const prediction=tf.tidy(()=>model.execute(tf.browser.fromPixels(canvas).expandDims(0)).squeeze());
    try {
      const pixels=ctx.getImageData(0,0,w,h);
      if (prediction.size!==w*h) throw Error("mask dimensions");
      const result=measure(await prediction.data(),pixels.data,w,h);
      if (!result.mask) return result;
      for (let i=0;i<w*h;i++) if (!result.mask[i]) {
        for (let c=0;c<3;c++) pixels.data[4*i+c]*=.23;
      }
      ctx.putImageData(pixels,0,0);
      return { ...result,canvas };
    } finally { prediction.dispose(); }
  }
  // Cast rays through the horizontal distribution of segmented pixels.
  // Footprints are 2D. An intervening building triggers abstention.
  function locate(photo, result, target, blocks, reverse=false) {
    const hold = reason => ({matched:false, reason});
    if (!reverse && !target) return hold("지도상 비교할 건물 없음");
    if (!result.mask) return hold("사진 영역 부족");
    if (![photo.lat,photo.lon,photo.heading].every(Number.isFinite) ||
        photo.heading<0 || photo.heading>360) return hold("촬영 좌표·방향 미확인");
    if ((!reverse && !target.shape) || !blocks?.length) return hold("건물 윤곽 미확인");
    const S=root.SceneFinder, rad=Math.PI/180;
    const near=reverse ? null : S.closest(photo,target.shape);
    if (!reverse && (!near || near.distance<5 || near.distance>250)) return hold("건물 거리 판정 범위 밖");
    const range=reverse ? 250 : near.distance+100;
    const sx=111320*Math.cos(photo.lat*rad), sy=111320;
    const edges=[];
    for (const f of blocks) {
      const hit=S.closest(photo,f,range);
      if (!hit || hit.distance>range) continue;
      for (const line of f.lines) {
        let inside=false;
        for (let i=1;i<line.length;i++) {
          const a=line[i-1],b=line[i];
          const x=(a.lon-photo.lon)*sx, y=(a.lat-photo.lat)*sy;
          const u=(b.lon-a.lon)*sx, v=(b.lat-a.lat)*sy;
          if ((y>0)!==(y+v>0) && x-y*u/v>0) inside=!inside;
          edges.push({x,y,u,v,id:f.id});
        }
        if (inside && S.distance(line[0],line.at(-1))<1) return hold("촬영 좌표가 건물 내부로 표시됨");
      }
    }
    if (!reverse && !edges.some(e=>e.id===target.id)) return hold("대상 윤곽 누락");
    const w=result.width, columns=new Uint32Array(w);
    let count=0;
    for (let i=0;i<result.mask.length;i++)
      if (result.mask[i]) { columns[i%w]++; count++; }
    if (!count || !w) return hold("사진 영역 부족");
    const samples=[];
    for (let x=0,n=0;x<w;x++) {
      n+=columns[x];
      while (samples.length<21 && n>(samples.length+.5)*count/21)
        samples.push(2*(x+.5)/w-1);
    }
    // No target is supplied in reverse mode. Require the same first
    // footprint across all nine projections, including rays with no hit.
    const votes=[];
    let worst=1, best=0, obstructed=0;
    for (const fov of [60,75,90]) for (const shift of [-5,0,5]) {
      let hits=0, blocked=0;
      const row=new Map();
      if (reverse) votes.push(row);
      for (const px of samples) {
        const angle=(photo.heading+shift)*rad+Math.atan(px*Math.tan(fov*rad/2));
        const dx=Math.sin(angle),dy=Math.cos(angle);
        let wanted=Infinity, other=Infinity, first;
        for (const {x,y,u,v,id} of edges) {
          const det=dx*v-dy*u;
          if (Math.abs(det)<1e-8) continue;
          const t=(x*v-y*u)/det, s=(x*dy-y*dx)/det;
          if (t<=0 || s<0 || s>1) continue;
          if (reverse) {
            if (t<wanted) { wanted=t; first=id; }
            continue;
          }
          if (id===target.id) wanted=Math.min(wanted,t);
          else other=Math.min(other,t);
        }
        if (reverse) {
          if (first!=null && wanted>=5 && wanted<=250)
            row.set(first,(row.get(first)||0)+1);
          continue;
        }
        if (!Number.isFinite(wanted)) continue;
        if (other<=wanted+1) blocked++;
        else hits++;
      }
      worst=Math.min(worst,hits/21);
      best=Math.max(best,hits/21);
      obstructed=Math.max(obstructed,blocked);
    }
    if (reverse) {
      for (const [id,n] of votes[0]) {
        if (n<15 || !votes.every(r=>(r.get(id)||0)>=15)) continue;
        const shape=blocks.find(f=>f.id===id);
        if (!shape.lines.some(line=>line.length>=4 && S.distance(line[0],line.at(-1))<1))
          return hold("불완전한 건물 윤곽");
        const point=S.closest(photo,shape);
        // Apply the same foreground/near-tie checks as the forward pass.
        const candidate={id,shape,point,tags:shape.tags,distance:point.distance};
        const check=locate({ ...photo,reason:null,obstructed:false,unverified:false },
          result,candidate,blocks);
        if (check.matched) return {candidate,stats:check.stats,worst:check.worst};
      }
      return hold("공통 윤곽 없음");
    }
    const stats="건물까지 약 "+Math.round(near.distance)+"m · 윤곽 방향 일치 "+
      Math.round(worst*100)+"~"+Math.round(best*100)+"% (화각 60~90°·방향 ±5° 가정)";
    const reason=obstructed>=3 ? "다른 건물과 겹침" :
      best<.35 ? "사진과 지도 방향 불일치" : worst<.7 ? "구도에 따라 판정 변동" :
      photo.reason || (photo.obstructed || photo.unverified ? "시야 미확인" : null);
    return {matched:!reason,reason:reason || "동일 건물 후보",stats,worst,best};
  }
  function trace(photo,result,blocks) {
    return locate(photo,result,null,blocks,true);
  }
  root.Facade = {measure,analyze,locate,trace};
})(globalThis);