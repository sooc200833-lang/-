// Reused from dictionary_step_7_5_fast_gemini.html (psd-export). psdWrite consumes layer canvases.
function psdBytes(n,fill){ var b=new ArrayBuffer(n); fill(new DataView(b)); return new Uint8Array(b); }
// PackBits 한 줄
function psdRow(row,n,out,o){ var i=0; while(i<n){ var j=i+1; while(j<n && j-i<128 && row[j]===row[i]) j++;
    if(j-i>=2){ out[o++]=257-(j-i); out[o++]=row[i]; i=j; }
    else { var s=i; i=j; while(i<n && i-s<128 && !(i+1<n && row[i]===row[i+1])) i++; out[o++]=i-s-1; for(var k=s;k<i;k++) out[o++]=row[k]; } }
  return o; }
// RGBA 한 채널의 범위(x0..x1, y0..y1)를 RLE로: [압축 2바이트=1][줄마다 바이트 수 2바이트][자료]
function psdRle(d,W,ch,x0,y0,x1,y1){ var bw=x1-x0, bh=y1-y0, head=2+2*bh, buf=new Uint8Array(head+bh*(bw+Math.ceil(bw/128)+1)), row=new Uint8Array(bw), o=head; buf[1]=1;
  for(var y=0;y<bh;y++){ var p=((y0+y)*W+x0)*4+ch; for(var x=0;x<bw;x++,p+=4) row[x]=d[p]; var s=o; o=psdRow(row,bw,buf,o); buf[2+2*y]=(o-s)>>8; buf[3+2*y]=(o-s)&255; }
  return buf.subarray(0,o); }
// 합친 미리보기(흰 바탕 위에 올린 값, 4채널 전체)를 RLE로: [압축 2바이트][모든 줄 바이트 수 4채널분][채널 자료]
function psdMergedRle(d,W,H){ var head=2+8*H, buf=new Uint8Array(head+4*H*(W+Math.ceil(W/128)+1)), row=new Uint8Array(W), o=head; buf[1]=1;
  for(var ch=0;ch<4;ch++) for(var y=0;y<H;y++){ var p=y*W*4;
    for(var x=0;x<W;x++,p+=4) row[x]=ch===3?d[p+3]:Math.round(255+(d[p+ch]-255)*d[p+3]/255);
    var s=o; o=psdRow(row,W,buf,o); var q=2+2*(ch*H+y); buf[q]=(o-s)>>8; buf[q+1]=(o-s)&255; }
  return buf.subarray(0,o); }
// PSD v1, 8비트 RGB+투명, 층마다 투명하지 않은 범위만 RLE로. layers는 위가 앞: [{name 한글, psdName 영문, canvas, hidden}]. 층 그림판은 압축한 뒤 바로 비운다(메모리)
async function psdWrite(W,H,layers){
  var merged=document.createElement('canvas'); merged.width=W; merged.height=H; var mg=merged.getContext('2d'), records=[], chans=[], total=2, ids=[0,1,2,-1];
  for(var i=layers.length-1;i>=0;i--){ var ly=layers[i], cv=ly.canvas||await ly.make(), d=cv.getContext('2d').getImageData(0,0,W,H).data, x0=W, y0=H, x1=0, y1=0;   // make: 층을 이때 그린다(메모리)
    for(var y=0;y<H;y++){ var b=y*W*4+3, a=0, z=W-1; while(a<W && !d[b+a*4]) a++; if(a===W) continue; while(!d[b+z*4]) z--; if(a<x0) x0=a; if(z+1>x1) x1=z+1; if(y<y0) y0=y; y1=y+1; }
    var empty=x1<=x0; if(empty){ x0=y0=x1=y1=0; }
    var ch=[0,1,2,3].map(function(c){ return empty?new Uint8Array(2):psdRle(d,W,c,x0,y0,x1,y1); });
    if(!ly.hidden){
      mg.globalCompositeOperation=ly.multiply?'multiply':'source-over';
      mg.drawImage(cv,0,0);
    } cv.width=cv.height=0; d=null;
    var name=String(ly.name||'Layer'), ascii=new TextEncoder().encode(String(ly.psdName||'Layer').slice(0,200)), pas=Math.ceil((ascii.length+1)/4)*4;
    var extra=psdBytes(8+pas+12+4+name.length*2,function(v){ v.setUint8(8,ascii.length); ascii.forEach(function(byte,k){ v.setUint8(9+k,byte); }); var at=8+pas;
      v.setUint32(at,0x3842494d); v.setUint32(at+4,0x6c756e69); v.setUint32(at+8,4+name.length*2); v.setUint32(at+12,name.length); for(var k=0;k<name.length;k++) v.setUint16(at+16+k*2,name.charCodeAt(k)); });
    var rec=psdBytes(58,function(v){ v.setInt32(0,y0); v.setInt32(4,x0); v.setInt32(8,y1); v.setInt32(12,x1); v.setUint16(16,4);
      for(var c=0;c<4;c++){ v.setInt16(18+c*6,ids[c]); v.setUint32(20+c*6,ch[c].length); }
      v.setUint32(42,0x3842494d); v.setUint32(46,ly.multiply?0x6d756c20:0x6e6f726d); v.setUint8(50,255); if(ly.hidden) v.setUint8(52,2); v.setUint32(54,extra.length); });
    records.push(rec,extra); total+=rec.length+extra.length; var layerBlob=new Blob(ch); chans.push(layerBlob); total+=layerBlob.size; ch=null;
    await new Promise(function(r){ setTimeout(r,0); }); }
  var pad=new Uint8Array(total%2), md=mg.getImageData(0,0,W,H).data, mrg=psdMergedRle(md,W,H); md=null; merged.width=merged.height=0;
  var head=psdBytes(34,function(v){ v.setUint32(0,0x38425053); v.setUint16(4,1); v.setUint16(12,4); v.setUint32(14,H); v.setUint32(18,W); v.setUint16(22,8); v.setUint16(24,3); }),
    u32=function(n){ return psdBytes(4,function(v){ v.setUint32(0,n); }); };
  return new Blob([head,u32(8+total+pad.length),u32(total+pad.length),psdBytes(2,function(v){ v.setInt16(0,-layers.length); })].concat(records,chans,[pad,u32(0),mrg]),{type:'image/vnd.adobe.photoshop'}); }
