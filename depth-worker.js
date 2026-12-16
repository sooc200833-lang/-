// [[MOD:depth]] Depth Anything V2 Small (Apache-2.0), onnx-community INT8, 27,258,801 bytes.
// RGB ImageNet CHW, stride 14. Relative inverse depth, white = near.
const model = 'https://huggingface.co/onnx-community/depth-anything-v2-small/resolve/4472b7362082ad9968fee890ca0f1e5aca36b93d/onnx/model_quantized.onnx';
const runtime = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.23.2/dist/';
const size = 27258801;
async function bytes(){
  let cache;
  try {
    cache = await caches.open('ct-models-v1');
    const hit = await cache.match(model);
    if(hit){
      const buf = await hit.arrayBuffer();
      if(buf.byteLength === size) return buf;
    }
  } catch(e){ console.debug(e); }
  const response = await fetch(model);
  if(!response.ok) throw Error('모델 다운로드 실패 ('+response.status+')');
  const reader = response.body.getReader(), data = new Uint8Array(size);
  let offset = 0, last = -1;
  while(true){
    const {value,done} = await reader.read();
    if(done) break;
    data.set(value,offset);
    offset += value.length;
    const pct = Math.floor(offset*100/size);
    if(pct !== last) postMessage({stage:'모델 받는 중 '+pct+'%'});
    last = pct;
  }
  if(offset !== size) throw Error('모델을 끝까지 받지 못했어요.');
  try { await cache?.put(model,new Response(data)); } catch(e){ console.debug(e); }
  return data.buffer;
}
self.onmessage = async ({data:im})=>{
  try {
    if(im.type==='blur'){
      const pixels=dzBlur(im.pixels,im.w,im.h,im.depth,im.set,im.boxes);
      postMessage({pixels},[pixels.buffer]);
      return;
    }
    importScripts(runtime+'ort.min.js');
    ort.env.wasm.numThreads = 1;
    ort.env.wasm.wasmPaths = runtime;
    const buf = await bytes();
    postMessage({stage:'모델 여는 중…'});
    const net = await ort.InferenceSession.create(buf,{executionProviders:['wasm']});
    postMessage({stage:'배경 앞뒤 재는 중…'});
    const scale = 518/Math.sqrt(im.width*im.height);
    const snap = v=>14*Math.max(1,Math.min(256,Math.round(v*scale/14)));
    const w = snap(im.width), h = snap(im.height), n = w*h;
    const ctx = new OffscreenCanvas(w,h).getContext('2d');
    ctx.drawImage(im,0,0,w,h);
    im.close();
    const pixels = ctx.getImageData(0,0,w,h).data, input = new Float32Array(n*3);
    for(let c=0;c<3;c++){
      const mean = [.485,.456,.406][c], std = [.229,.224,.225][c];
      for(let i=0;i<n;i++) input[c*n+i] = (pixels[i*4+c]/255-mean)/std;
    }
    const out = await net.run({pixel_values:new ort.Tensor('float32',input,[1,3,h,w])});
    const raw = out.predicted_depth.data, sorted = raw.slice().sort();
    const lo = sorted[Math.floor(n*.01)], hi = sorted[Math.floor(n*.99)];
    if(!(hi>lo)) throw Error('배경 거리를 구분하지 못했어요.');
    const map = Uint8ClampedArray.from(raw,v=>(v-lo)*255/(hi-lo));
    postMessage({w,h,map},[map.buffer]);
  } catch(e){ postMessage({error:e.message||String(e)}); }
};

// Bilinear depth followed by a short luminance-guided neighbourhood average.
function dzDepth(src,w,h,{map,w:mw,h:mh}){
  const a=new Float32Array(w*h), l=new Uint8Array(w*h), out=new Float32Array(w*h);
  for(let y=0,i=0;y<h;y++) for(let x=0;x<w;x++,i++){
    const u=Math.max(0,(x+.5)*mw/w-.5), v=Math.max(0,(y+.5)*mh/h-.5);
    const X=Math.floor(u), Y=Math.floor(v), dx=u-X, dy=v-Y;
    const p=Y*mw+X,q=p+(X+1<mw?1:0),r=Y+1<mh?mw:0;
    a[i]=(map[p]*(1-dx)+map[q]*dx)*(1-dy)+(map[p+r]*(1-dx)+map[q+r]*dx)*dy;
    l[i]=(src[4*i]*3+src[4*i+1]*6+src[4*i+2])/10;
  }
  const step=Math.max(1,Math.round(Math.max(w,h)/600));
  for(let y=0,i=0;y<h;y++) for(let x=0;x<w;x++,i++){
    let sum=0,total=0;
    for(let j=-step;j<=step;j+=step) for(let k=-step;k<=step;k+=step){
      if(x+k<0||x+k>=w||y+j<0||y+j>=h) continue;
      const p=i+j*w+k, d=(l[p]-l[i])/25, t=1/(1+d*d);
      sum+=a[p]*t; total+=t;
    }
    out[i]=sum/total;
  }
  return out;
}
// Sliding sums with clipped windows. The same scale cancels in RGB / weight.
function dzBox(a,tmp,w,h,r){
  for(let pass=0;pass<3;pass++){
    for(let y=0;y<h;y++){
      let sum=0, base=y*w;
      for(let x=-r;x<w;x++){
        if(x+r<w) sum+=a[base+x+r];
        if(x>r) sum-=a[base+x-r-1];
        if(x>=0) tmp[base+x]=sum/(2*r+1);
      }
    }
    for(let x=0;x<w;x++){
      let sum=0;
      for(let y=-r;y<h;y++){
        if(y+r<h) sum+=tmp[x+(y+r)*w];
        if(y>r) sum-=tmp[x+(y-r-1)*w];
        if(y>=0) a[x+y*w]=sum/(2*r+1);
      }
    }
  }
}
// 말풍선은 네모가 아니라 모양(꼬리·테두리 포함)대로 지킨다: 가운데에서 풍선 바탕색을 따라 채우고 → 글자 구멍을 메우고 → 테두리 두께만큼 넓힌다.
// 바탕이 네모 밖으로 새면(테두리가 끊긴 풍선) false를 돌려 네모로 지킨다.
function dzBubble(src,w,h,[a,b,c,d],pad,level){
  const ex=(c-a)*w*.08+3*pad, ey=(d-b)*h*.2+3*pad;
  const x0=Math.max(0,Math.floor(a*w-ex)), y0=Math.max(0,Math.floor(b*h-ey)), x1=Math.min(w,Math.ceil(c*w+ex)), y1=Math.min(h,Math.ceil(d*h+ey));
  const W=x1-x0, H=y1-y0, n=W*H, lum=new Uint8Array(n), hist=new Uint32Array(32), mask=new Uint8Array(n), stack=new Int32Array(n);
  const cx0=(a+(c-a)*.2)*w-x0, cx1=(a+(c-a)*.8)*w-x0, cy0=(b+(d-b)*.2)*h-y0, cy1=(b+(d-b)*.8)*h-y0;
  const core=(x,y)=>x>=cx0&&x<=cx1&&y>=cy0&&y<=cy1;
  for(let y=0,i=0;y<H;y++) for(let x=0;x<W;x++,i++){
    const p=4*((y+y0)*w+x+x0); lum[i]=(src[p]*3+src[p+1]*6+src[p+2])/10;
    if(core(x,y)) hist[lum[i]>>3]++;
  }
  const paper=hist.indexOf(Math.max(...hist))*8+4;
  function flood(from,to,open){   // from: 시작 칸, to: 표시 값
    let top=0;
    for(let i=0;i<n;i++) if(from(i)&&!mask[i]&&open(i)){ mask[i]=to; stack[top++]=i; }
    while(top){
      const i=stack[--top], x=i%W;
      for(const j of [x?i-1:-1, x<W-1?i+1:-1, i-W, i+W]) if(j>=0&&j<n&&!mask[j]&&open(j)){ mask[j]=to; stack[top++]=j; }
    }
  }
  flood(i=>core(i%W,Math.floor(i/W)),1,i=>Math.abs(lum[i]-paper)<26);
  const rim=i=>{ const x=i%W; return !x||x===W-1||i<W||i>=n-W; };
  let leak=0,area=0;
  for(let i=0;i<n;i++) if(mask[i]){ area++; if(rim(i)) leak++; }
  if(leak>(W+H)*.1||area<(c-a)*w*(d-b)*h*.35) return false;
  flood(rim,2,()=>true);   // 바깥에서 못 닿는 곳 = 글자
  // 바깥(2)까지의 거리로 테두리만큼 넓히고 끝을 부드럽게
  const grow=Math.max(2,pad*.9), far=1e6, dist=new Float32Array(n);
  for(let i=0;i<n;i++) dist[i]=mask[i]===2?far:0;
  const near=(i,j,s)=>{ if(dist[j]+s<dist[i]) dist[i]=dist[j]+s; };
  for(let y=0,i=0;y<H;y++) for(let x=0;x<W;x++,i++){ if(x) near(i,i-1,1); if(y){ near(i,i-W,1); if(x) near(i,i-W-1,1.414); if(x<W-1) near(i,i-W+1,1.414); } }
  for(let i=n-1;i>=0;i--){ const x=i%W; if(x<W-1) near(i,i+1,1); if(i+W<n){ near(i,i+W,1); if(x) near(i,i+W-1,1.414); if(x<W-1) near(i,i+W+1,1.414); } }
  for(let i=0;i<n;i++) if(dist[i]<2*grow) level[(Math.floor(i/W)+y0)*w+i%W+x0]*=Math.max(0,Math.min(1,dist[i]/grow-1));
  return true;
}
function dzBlur(src,w,h,depth,set,boxes){
  const n=w*h, side=Math.max(w,h), out=src.slice(), z=dzDepth(src,w,h,depth);
  const level=new Float32Array(n), weight=new Float32Array(n), tmp=new Float32Array(n);
  const den=new Float32Array(n), channel=new Float32Array(n), focus=255-set.dist;
  for(let i=0;i<n;i++){
    level[i]=3*Math.min(1,Math.max(0,Math.abs(z[i]-focus)-set.range)/130)*set.power/100;
  }
  if(set.text) for(const {b:[a,b,c,d],bubble} of boxes){
    const pad=side*.008;
    if(bubble&&dzBubble(src,w,h,[a,b,c,d],pad,level)) continue;
    for(let y=Math.max(0,Math.floor(b*h-2*pad));y<Math.min(h,d*h+2*pad);y++)
      for(let x=Math.max(0,Math.floor(a*w-2*pad));x<Math.min(w,c*w+2*pad);x++){
        const gap=Math.max(a*w-x,x-c*w,b*h-y,y-d*h);
        level[y*w+x]*=Math.max(0,Math.min(1,gap/pad-1));
      }
  }
  // Exclude in-focus subjects and protected lettering even from wide kernels.
  for(let i=0;i<n;i++) weight[i]=Math.min(1,level[i]*4)*src[4*i+3]/255;
  for(let k=1;k<=3;k++){
    const radius=Math.max(1,Math.round(side*.006*k));
    den.set(weight); dzBox(den,tmp,w,h,radius);
    for(let j=0;j<3;j++){
      for(let i=0;i<n;i++) channel[i]=weight[i]*src[4*i+j];
      dzBox(channel,tmp,w,h,radius);
      for(let i=0;i<n;i++){
        const t=level[i]-k+1;
        if(t<=0||den[i]<1e-6) continue;
        const p=4*i+j, mix=Math.min(1,t);
        out[p]=out[p]*(1-mix)+channel[i]/den[i]*mix;
      }
    }
  }
  return out;
}
// [[/MOD:depth]]
