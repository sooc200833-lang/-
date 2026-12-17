// Learn a palette from each photo using sampled RGB k-means.
onmessage = ({data:{image,k,ink}}) => {
  const {data:p,width:w,height:h}=image, n=w*h;
  const samples=Math.min(n,12000);
  const palette=Array.from({length:k},(_,j)=>{
    const i=Math.floor((j+.5)*n/k)*4;
    return [p[i],p[i+1],p[i+2]];
  });
  function nearest(i) {
    let min=Infinity,id=0;
    for(let j=0;j<k;j++){
      const c=palette[j];
      const d=(p[i]-c[0])**2+(p[i+1]-c[1])**2+(p[i+2]-c[2])**2;
      if(d<min){min=d;id=j;}
    }
    return id;
  }
  for(let round=0;round<9;round++){
    const sums=palette.map(()=>[0,0,0,0]);
    for(let j=0;j<samples;j++){
      const i=4*Math.floor(j*n/samples), s=sums[nearest(i)];
      s[0]+=p[i];s[1]+=p[i+1];s[2]+=p[i+2];s[3]++;
    }
    sums.forEach(([r,g,b,count],j)=>{
      if(count) palette[j]=[r/count,g/count,b/count];
    });
  }
  const gray=new Float32Array(n);
  for(let j=0;j<n;j++) gray[j]=.299*p[j*4]+.587*p[j*4+1]+.114*p[j*4+2];
  const lut=new Uint8Array(32768);
  for(let j=0;j<n;j++){
    const i=j*4;
    const bin=(p[i]>>3)*1024+(p[i+1]>>3)*32+(p[i+2]>>3);
    if(!lut[bin]) lut[bin]=nearest(i)+1;
    const color=palette[lut[bin]-1];
    const edge=(j<w || j>=n-w || j%w===0 || j%w===w-1) ? 0 :
      Math.abs(gray[j-1]-gray[j+1])+Math.abs(gray[j-w]-gray[j+w]);
    const line=Math.min(1,Math.max(0,(edge-20)/65))*ink/100;
    for(let c=0;c<3;c++){
      const tone=.84*color[c]+.16*p[i+c];
      p[i+c]=(tone*1.1-gray[j]*.16+16)*(1-line)+(22+c*6)*line;
    }
  }
  postMessage(image,[p.buffer]);
};