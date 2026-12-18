const $=s=>document.querySelector(s);
const canvas=$('canvas'), ctx=canvas.getContext('2d',{willReadFrequently:true});
const statusLine=$('[role=status]'), save=$('#download'), compare=$('#compare');
let original, result, worker, timer, version=0;
function stop(){
  version++;
  clearTimeout(timer);
  worker?.terminate();
  if(save.href) URL.revokeObjectURL(save.href);
  save.removeAttribute('href');
  save.hidden=compare.hidden=true;
  compare.textContent='원본 보기';
}
function convert(){
  stop();
  const id=version;
  statusLine.textContent='색과 윤곽을 정리하는 중…';
  timer=setTimeout(()=>{
    const fail=()=>{if(id!==version)return;statusLine.textContent='변환하지 못했어요. 다른 사진을 선택해 주세요.'};
    try {
      worker=new Worker('./palette-worker.js');
      worker.onerror=fail;
      worker.onmessage=({data})=>{
        if(id!==version)return;
        worker.terminate();
        result=data;
        ctx.putImageData(result,0,0);
        canvas.toBlob(blob=>{
          if(id!==version)return;
          if(!blob)return fail();
          save.href=URL.createObjectURL(blob);
          save.hidden=compare.hidden=false;
          statusLine.textContent='완료 · '+canvas.width+' × '+canvas.height;
        });
      };
      worker.postMessage({image:original,k:+$('#colors').value,ink:+$('#lines').value});
    } catch {fail()}
  },120);
}
$('#photoInput').onchange=$('#camera').onchange=e=>{
  const file=e.target.files[0];
  e.target.value='';
  if(file) openPhoto(file);
};
async function openPhoto(file){
  stop();
  const id=version;
  resetCapture();
  canvas.hidden=$('#controls').hidden=true;
  statusLine.textContent='사진을 여는 중…';
  const url=URL.createObjectURL(file);
  try{
    const img=new Image();
    img.src=url;
    await img.decode();
    if(id!==version)return;
    const scale=Math.min(1,1600/Math.max(img.naturalWidth,img.naturalHeight));
    canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));
    canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
    ctx.fillStyle='white';
    ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.drawImage(img,0,0,canvas.width,canvas.height);
    original=ctx.getImageData(0,0,canvas.width,canvas.height);
    prepareCapture(img);
    canvas.hidden=$('#controls').hidden=false;
    convert();
  }catch{
    if(id===version)statusLine.textContent='사진을 열지 못했어요. JPG, PNG 또는 WebP를 선택하세요.';
  }finally{URL.revokeObjectURL(url)}
};
compare.onclick=()=>{
  const show=compare.textContent==='원본 보기';
  ctx.putImageData(show?original:result,0,0);
  compare.textContent=show?'변환본 보기':'원본 보기';
};
document.querySelectorAll('#controls input[type=range]').forEach(input=>{
  input.oninput=()=>{
    input.nextElementSibling.value=input.value;
    convert();
  };
});