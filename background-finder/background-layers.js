'use strict';
const photo=$('#inputPhoto'), crop=$('#cropArea'), selection=$('#selection');
const reference=$('#reference'), requestText=$('#request'), heightInput=$('#height');
let rect, start, captureId=0;
function revoke(link){
  if(link.href.startsWith('blob:')) URL.revokeObjectURL(link.href);
  link.removeAttribute('href');
}
function clearCrop(){
  captureId++;
  revoke(reference);
  reference.hidden=selection.hidden=true;
  start=rect=null;
  $('#cropStatus').textContent='';
  refreshRequest();
}
function resetCapture(){
  clearCrop();
  $('#attribution').hidden=true;
  $('#captureBox').hidden=true;
}
function prepareCapture(img){
  photo.width=canvas.width;
  photo.height=canvas.height;
  photo.getContext('2d').drawImage(img,0,0,photo.width,photo.height);
  crop.style.width=photo.width+'px';
  $('#captureBox').hidden=false;
  clearCrop();
}
function pointInPhoto(event){
  const box=crop.getBoundingClientRect();
  return [Math.max(0,Math.min(1,(event.clientX-box.left)/box.width)),
    Math.max(0,Math.min(1,(event.clientY-box.top)/box.height))];
}
crop.onpointerdown=e=>{
  if(!e.isPrimary || e.button!==0)return;
  clearCrop();
  start=pointInPhoto(e);
  crop.setPointerCapture(e.pointerId);
};
crop.onpointermove=e=>{
  if(!start || !e.isPrimary)return;
  const [a,b]=start,[x,y]=pointInPhoto(e);
  const left=Math.min(x,a),top=Math.min(y,b),w=Math.abs(x-a),h=Math.abs(y-b);
  selection.hidden=false;
  Object.assign(selection.style,{left:left*100+'%',top:top*100+'%',width:w*100+'%',height:h*100+'%'});
  rect=[Math.round(left*photo.width),Math.round(top*photo.height),Math.round(w*photo.width),Math.round(h*photo.height)];
};
crop.onpointerup=e=>{
  if(!start || !e.isPrimary)return;
  start=null;
  if(!rect || rect[2]<8 || rect[3]<8)clearCrop();
  refreshRequest();
};
crop.onpointercancel=clearCrop;
$('#resetCrop').onclick=clearCrop;
function sheet(w,h){
  const c=document.createElement('canvas');
  c.width=w;c.height=h;
  return c;
}
$('#capture').onclick=()=>{
  const id=++captureId;
  const [x,y,w,h]=rect || [0,0,photo.width,photo.height];
  const c=sheet(w,h);
  c.getContext('2d').drawImage(photo,x,y,w,h,0,0,w,h);
  c.toBlob(blob=>{
    if(id!==captureId)return;
    if(!blob){$('#cropStatus').textContent='캡처 실패. 다시 시도하세요.';return}
    revoke(reference);
    reference.href=URL.createObjectURL(blob);
    reference.hidden=false;
    $('#cropStatus').textContent=w+' × '+h+' 참고 이미지 준비 완료. PNG를 저장해 GPT에 첨부하세요.';
  });
};
let requestRevision=0;
const defaultCopyNote=$('#copyStatus').textContent;
const initialStatus=statusLine.textContent;
function refreshRequest(){
  requestRevision++;
  $('#copyStatus').textContent=defaultCopyNote;
  const h=heightInput.valueAsNumber;
  const ok=heightInput.checkValidity() && Number.isFinite(h);
  $('#copyRequest').disabled=!ok;
  const size=rect?.slice(2) || [photo.width,photo.height];
  const ratio=$('#captureBox').hidden?'참고 사진과 같은':size.join(' × ')+' 비율의';
  const relative=$('#basis').value==='relative';
  syncHeight(h,relative,ok);
  const level=relative ? (h===0?'현재 위치':h<0?'아래로 이동':'위로 이동')
    : h<0.3?'지면 가까이':h<0.8?'무릎 높이':h<1.4?'낮은 시점':h<=1.8?'사람 눈높이':h<3?'눈높이 위':h<8?'높은 시점':'높은 곳에서 본 시점';
  const invalid='높이를 '+heightInput.min+'~30m 범위에서 0.1m 단위로 입력하세요.';
  const distance=Math.abs(h)+'m';
  const move=relative ? (h===0?'현재 사진의 촬영 위치 유지':'현재 사진보다 '+distance+' 더 '+(h>0?'위':'아래')+'에서 보는 시점')
    : (h===0?'지면 높이에서 보는 시점':'거리 지면 기준 '+(h<0?'아래 ':'위 ')+distance+'에서 보는 시점');
  $('#heightTitle').textContent=ok?level:'높이 확인';
  $('#heightHint').textContent=ok?move+' · GPT 추정':invalid;
  const angle=$('#angle').value;
  const high=relative?h>0:h>1.8;
  const low=relative?h<0:h<1.4;
  const aim=angle!=='auto'?angle:high?'원래 화면 중심에 있던 대상을 향해 아래로 시선을 조정해 줘':low?'낮은 위치에서 원래 화면 중심에 있던 대상을 올려다봐 줘':'원래 시선 방향을 유지해 줘';
  const depth=high?'가까운 난간이나 담장 너머의 가려졌던 공간, 도로와 차량 윗면, 카메라보다 낮은 지붕이 높이에 맞게 더 보이게 해 줘.':low?'지면에 가까운 시점에서 도로 표면은 멀어질수록 빠르게 좁아지고 가까운 턱, 차량, 담장은 뒤쪽을 더 많이 가리게 해 줘. 건물과 차량의 윗면은 덜 보이고 처마나 발코니의 아랫면은 더 보이도록 해 줘.':'기준 높이에 맞는 원근을 유지해 줘.';
  requestText.value=ok?[
    '가장 중요한 조건은 '+move+'이야. 첨부 사진 속 같은 장소를 그 시점에서 다시 촬영한 것처럼 한국 웹툰 배경으로 그려 줘.',
    relative?'':'사람 눈높이를 1.6m로 가정해. '+(h===1.6?'사람의 눈으로 서서 보는 자연스러운 높이로 그려 줘.':'눈높이보다 '+Math.abs(h-1.6).toFixed(1)+'m '+(h<1.6?'낮은':'높은')+' 카메라 위치로 그려 줘.'),
    relative && h!==0 ? '원본 카메라를 기준으로 좌우·앞뒤 위치와 렌즈 화각은 유지하고 카메라 자체를 수직으로 '+distance+(h>0?' 올려 줘.':' 내려 줘.') : '',
    '카메라 방향은 다음과 같이 설정해 줘. '+aim+'.',
    relative && h===0 ? '원본의 촬영 높이를 유지해 줘.' : '원본의 평면 구도를 고정하지 마. 화면 전체를 새 카메라 위치에서 다시 투영해 줘. 가까운 전경은 먼 배경보다 크게 이동하고, 건물 외벽과 창문, 도로 경계, 수평선과 소실점은 모두 새 시선 방향에 맞춰 일관되게 그려 줘. 단순한 확대·축소나 기울이기로 대신하지 마. '+depth,
    '건물과 길의 실제 배치는 유지하고, 사진에 가려졌던 부분은 주변 구조를 참고해 자연스럽게 추정해 줘.',
    $('#wish').value.trim(),
    '출력은 '+ratio+' 고해상도 투명 PNG 한 장. 정확히 같은 크기의 2행 2열로 빈틈없이 분할해 줘. 여백, 경계선, 칸 번호, 글자, 체크무늬 금지.',
    '위에서 정한 시점으로 완성본을 먼저 그린 뒤, 그 완성본을 기준으로만 레이어를 분리해. 네 칸 사이에는 카메라와 윤곽의 위치, 크기, 좌표를 똑같이 맞춰 줘.',
    '왼쪽 위 원본 변환 — 선화·채색·명암을 합친 완성 배경.',
    '오른쪽 위 선화 — 네가 직접 정리한 정교하고 끊김 없는 검은 펜선만. 색과 그림자 없이 나머지 알파 0.',
    '왼쪽 아래 명암 — 곱하기용 회색 그림자만. 밝은 부분은 투명하게 두고, 빛의 강도는 그림자의 농도로 조절해 줘.',
    '오른쪽 아래 채색 — 선과 그림자가 없는 평평한 밑색. 하늘과 배경을 포함하고 밝은 하이라이트는 이 칸에 표현해 줘.',
    '원본 변환은 보통 모드의 비교용으로 따로 두고, 아래에서부터 채색, 명암, 선화를 모두 곱하기로 겹쳤을 때 완성본과 같아야 해.',
    '투명 배경을 표현할 수 없다면 선화와 명암 바탕만 순백색으로 하고 명암은 검정 농도로 표현해 줘.'
  ].filter(Boolean).join('\n'):invalid;
}
const slider=$('#heightRange');
// Spend more track width near eye level. The numeric field retains every 10cm step.
function meters(position,relative){
  const t=Math.abs(position)/100;
  if(!relative && position<0)return Math.round(16*(1-t))/10;
  const base=relative?0:1.6;
  const delta=t<=.6 ? 3*t : 1.8+(30-base-1.8)*(t-.6)/.4;
  return Math.round((base+Math.sign(position)*delta)*10)/10;
}
function syncHeight(h,relative,ok){
  $('#lowMark').textContent=relative?'−30m':'지면';
  $('#midMark').textContent=relative?'현재 위치':'눈높이 1.6m';
  if(!ok)return;
  if(document.activeElement!==slider || syncFromKeyboard){
    let best=0;
    for(let n=-100;n<=100;n++){
      if(Math.abs(meters(n,relative)-h)<Math.abs(meters(best,relative)-h))best=n;
    }
    slider.value=best;
  }
  slider.setAttribute('aria-valuetext',relative?(h===0?'현재 위치':Math.abs(h)+'m '+(h<0?'아래':'위')):'지면에서 '+h+'m');
}
slider.oninput=()=>{
  heightInput.value=meters(+slider.value,$('#basis').value==='relative').toFixed(1);
  refreshRequest();
};
slider.onkeydown=e=>{
  if(!['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'].includes(e.key))return;
  e.preventDefault();
  const rel=$('#basis').value==='relative';
  const delta=['ArrowUp','ArrowRight'].includes(e.key)?1:-1;
  const h=Number.isFinite(heightInput.valueAsNumber)?heightInput.valueAsNumber:meters(+slider.value,rel);
  heightInput.value=(Math.max(rel?-300:0,Math.min(300,Math.round(h*10)+delta))/10).toFixed(1);
  syncFromKeyboard=true;
  refreshRequest();
  syncFromKeyboard=false;
};
let syncFromKeyboard=false;
$('#basis').onchange=()=>{
  const rel=$('#basis').value==='relative';
  heightInput.min=rel?'-30':'0';
  heightInput.value=rel?'0':'1.6';
  refreshRequest();
};
for(const input of [heightInput,$('#wish'),$('#angle')])input.oninput=refreshRequest;
$('#copyRequest').onclick=async()=>{
  refreshRequest();
  const revision=requestRevision;
  try{
    await navigator.clipboard.writeText(requestText.value);
    if(revision!==requestRevision)return;
    $('#copyStatus').textContent='복사했어요. ChatGPT에 참고 PNG와 요청문을 함께 보내세요.';
  }catch{
    if(revision!==requestRevision)return;
    requestText.closest('details').open=true;
    requestText.select();
    $('#copyStatus').textContent='선택된 요청문을 직접 복사해 주세요.';
  }
};
refreshRequest();

const titles=['원본 변환','선화','명암','채색'], english=['Reference','Line art','Shading','Color'];
let sourceGrid, tiles=[], shift=[], enabled=[], gridId=0, renderId=0;
const notice=$('#gridStatus');
let exportRevision=0;
function releaseTiles(){
  clearZip();
  renderId++;
  $('#tiles').querySelectorAll('a').forEach(revoke);
  $('#tiles').replaceChildren();
  tiles=[];
}
function composite(){
  const merged=$('#merged');
  merged.width=tiles[0].width;merged.height=tiles[0].height;
  const ctx=merged.getContext('2d');
  for(const i of [0,3,2,1]) if(enabled[i]){
    ctx.globalCompositeOperation=i===0?'source-over':'multiply';
    ctx.drawImage(tiles[i],...shift[i]);
  }
}
function offsetControl(index,axis){
  const input=document.createElement('input');
  input.type='number';input.value=0;input.min=-512;input.max=512;
  const label=document.createElement('label');
  label.append(titles[index]+' '+(axis?'Y':'X'),input);
  input.oninput=()=>{
    clearZip();
    shift[index][axis]=Math.max(-512,Math.min(512,Math.round(input.valueAsNumber||0)));
    composite();
  };
  $('#offsets').append(label);
}
function controls(){
  shift=titles.map(()=>[0,0]);
  enabled=[false,true,true,true];
  $('#visibility').replaceChildren();
  $('#offsets').replaceChildren();
  titles.forEach((name,i)=>{
    const label=document.createElement('label'), toggle=document.createElement('input');
    toggle.type='checkbox';toggle.checked=enabled[i];
    toggle.onchange=()=>{enabled[i]=toggle.checked;composite()};
    label.append(toggle,name);
    $('#visibility').append(label);
  });
  for(const i of [1,2])for(const axis of [0,1])offsetControl(i,axis);
}
function splitGrid(){
  releaseTiles();
  const id=renderId,sw=sourceGrid.width/2,sh=sourceGrid.height/2;
  const scale=Math.min(1,2048/Math.max(sw,sh));
  const w=Math.max(1,Math.floor(sw*scale)),h=Math.max(1,Math.floor(sh*scale));
  titles.forEach((name,i)=>{
    const c=sheet(w,h),ctx=c.getContext('2d');
    ctx.drawImage(sourceGrid,(i%2)*sw,Math.floor(i/2)*sh,sw,sh,0,0,w,h);
    if($('#matte').checked && (i===1||i===2)){
      const data=ctx.getImageData(0,0,w,h),p=data.data;
      for(let j=0;j<p.length;j+=4){
        const minimum=Math.min(p[j],p[j+1],p[j+2]);
        const alpha=1-minimum/255;
        if(alpha>0)for(let k=0;k<3;k++)p[j+k]=(p[j+k]-minimum)/alpha;
        p[j+3]*=alpha;
      }
      ctx.putImageData(data,0,0);
    }
    tiles.push(c);
    const slot=document.createElement('div'),link=document.createElement('a');
    link.textContent=name+' PNG';link.download=name+'.png';
    c.toBlob(blob=>{if(blob && id===renderId)link.href=URL.createObjectURL(blob)});
    slot.append(c,link);$('#tiles').append(slot);
  });
  composite();
  notice.textContent='한 칸 '+w+' × '+h+'px · 선과 색이 맞는지 확인하세요.';
}
async function readGrid(file){
  const id=++gridId;
  notice.textContent='4칸을 나누는 중…';
  $('#layerBox').hidden=true;
  const url=URL.createObjectURL(file);
  try{
    const img=new Image();img.src=url;
    await img.decode();
    if(id!==gridId)return;
    if(img.width<2||img.height<2)throw Error();
    sourceGrid=img;
    $('#matte').checked=false;
    controls();splitGrid();
    $('#layerBox').hidden=false;
  }catch{if(id===gridId)notice.textContent='이미지를 읽지 못했어요. 2×2 PNG를 다시 선택하세요.'}
  finally{URL.revokeObjectURL(url)}
}
$('#gridFile').onchange=e=>{
  const file=e.target.files[0];e.target.value='';
  if(file)readGrid(file);
};
$('#matte').onchange=splitGrid;
$('#pasteGrid').onclick=async()=>{
  const current=gridId;
  try{
    for(const entry of await navigator.clipboard.read()){
      const type=entry.types.find(t=>t.startsWith('image/'));
      if(type){
        const file=await entry.getType(type);
        if(current===gridId)await readGrid(file);
        return;
      }
    }
    if(current!==gridId)return;
    notice.textContent='복사한 이미지가 없어요.';
  }catch{if(current!==gridId)return;notice.textContent='4칸 이미지 선택으로 파일을 열어 주세요.'}
};
document.addEventListener('paste',e=>{
  const file=Array.from(e.clipboardData.files).find(f=>f.type.startsWith('image/'));
  if(!file)return;
  e.preventDefault();
  if(e.target.closest('section')?.contains($('#gridFile')))readGrid(file);
  else openPhoto(file);
});
// Only accept a single, short-lived reference from a public photo card.
async function receivePhoto(){
  if(!/^#photo-[a-f0-9-]{36}$/.test(location.hash))return;
  const key=location.hash.slice(1);
  history.replaceState(null,'',location.pathname);
  const note=$('#attribution');
  note.hidden=false;
  try{
    const data=JSON.parse(sessionStorage.getItem(key));
    sessionStorage.removeItem(key);
    if(!data || !/^https:\/\//.test(data.thumb) || !/^https:\/\//.test(data.source) ||
      Date.now()-data.time>600000 || !/^(cc[- ]by(?:[- ]sa)?[- ]4[.]0|cc0(?:[- ]1[.]0)?)$/i.test(data.license))throw Error();
    const credit=data.author+' · '+data.provider+' · '+data.license+' · '+data.source+' · 구도 자르기 및 웹툰 변환';
    note.textContent='사진을 가져오는 중…';
    const response=await fetch(data.thumb,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(12000)});
    if(!response.ok || !/^image\/(jpeg|png|webp)/i.test(response.headers.get('content-type')))throw Error();
    const blob=await response.blob();
    if(blob.size>16000000)throw Error();
    if(version)return;
    await openPhoto(blob);
    if($('#captureBox').hidden)return;
    note.hidden=false;
    note.textContent='공개 사진을 편집·공유할 때 출처와 변경 내용을 표시하세요. BY-SA는 같은 조건으로 공유해야 해요.';
    const text=document.createElement('textarea');
    text.readOnly=true;text.value=credit;
    const link=document.createElement('a');
    link.href=data.source;link.target='_blank';link.rel='noopener noreferrer';link.textContent='원본과 이용 조건 확인 ↗';
    note.append(text,link);
  }catch{
    note.textContent='사진 제공처에서 직접 가져올 수 없어요. 이용 조건을 확인한 파일을 선택해 주세요.';
  }
}
receivePhoto();

function resetRequest(){
  $('#basis').value='absolute';
  heightInput.min='0';
  heightInput.value=heightInput.defaultValue;
  $('#angle').selectedIndex=0;
  $('#wish').value='';
  refreshRequest();
}
$('#resetRequest').onclick=()=>{
  resetRequest();
  $('#copyStatus').textContent='기본 요청문으로 돌아왔어요. 높이는 눈높이 1.6m, 방향은 자동입니다.';
};
$('#newWork').onclick=()=>{
  if(!confirm('현재 사진과 요청 설정, 분리한 레이어를 모두 비울까요? 저장한 파일과 즐겨찾기는 유지됩니다.'))return;
  stop();
  gridId++;
  releaseTiles();
  original=result=sourceGrid=null;
  shift=[];enabled=[];
  canvas.hidden=$('#controls').hidden=$('#layerBox').hidden=true;
  resetCapture();
  for(const c of [canvas,photo,$('#merged')])c.width=c.height=0;
  for(const id of ['#attribution','#offsets','#visibility'])$(id).replaceChildren();
  for(const input of document.querySelectorAll('input[type=file]'))input.value='';
  for(const input of document.querySelectorAll('#controls input')){
    input.value=input.defaultValue;
    input.nextElementSibling.value=input.value;
  }
  $('#matte').checked=false;
  for(const panel of document.querySelectorAll('details'))panel.open=false;
  notice.textContent='';
  statusLine.textContent=initialStatus;
  resetRequest();
  window.scrollTo(0,0);
};
// Single stored ZIP entry. Stream the CRC to avoid another full PSD copy on tablets.
async function zipPSD(blob){
  const table=Uint32Array.from({length:256},(_,i)=>{
    for(let k=0;k<8;k++)i=(i>>>1)^((i&1)?0xedb88320:0);
    return i;
  });
  let crc=0xffffffff;
  for(let start=0;start<blob.size;start+=1048576){
    const bytes=new Uint8Array(await blob.slice(start,start+1048576).arrayBuffer());
    for(const b of bytes)crc=(crc>>>8)^table[(crc^b)&255];
  }
  crc=(crc^0xffffffff)>>>0;
  const name=new TextEncoder().encode('namul-layers.psd');
  const now=new Date();
  const time=(now.getHours()<<11)|(now.getMinutes()<<5)|(now.getSeconds()>>1);
  const date=((now.getFullYear()-1980)<<9)|((now.getMonth()+1)<<5)|now.getDate();
  const record=(...fields)=>{
    const data=new Uint8Array(fields.reduce((n,f)=>n+(Array.isArray(f)?4:2),0));
    const view=new DataView(data.buffer);
    let pos=0;
    for(const f of fields){
      if(Array.isArray(f)){view.setUint32(pos,f[0],true);pos+=4}
      else{view.setUint16(pos,f,true);pos+=2}
    }
    return data;
  };
  const common=[20,0,0,time,date,[crc],[blob.size],[blob.size],name.length,0];
  const local=record([0x04034b50],...common);
  const directory=record([0x02014b50],20,...common,0,0,0,[0],[0]);
  const end=record([0x06054b50],0,0,1,1,[directory.length+name.length],[local.length+name.length+blob.size],0);
  return new Blob([local,name,blob,directory,name,end],{type:'application/zip'});
}
function clearZip(){
  exportRevision++;
  const link=$('#saveZip');
  revoke(link);
  link.hidden=true;
  $('#zipStatus').textContent='';
}

$('#exportPSD').onclick=()=>exportLayers(false);
$('#makeZip').onclick=()=>exportLayers(true);
async function exportLayers(zip){
  clearZip();
  const revision=exportRevision;
  const button=$(zip?'#makeZip':'#exportPSD'),title=button.textContent;
  $('#makeZip').disabled=$('#exportPSD').disabled=true;
  button.disabled=true;button.textContent='PSD 만드는 중…';
  const w=tiles[0].width,h=tiles[0].height,id=renderId;
  const layers=[1,2,3,0].map(i=>{
    const tile=tiles[i],offset=shift[i].slice();
    return {name:titles[i],psdName:english[i],hidden:i===0,multiply:i!==0,make:()=>{
      const c=sheet(w,h);
      c.getContext('2d').drawImage(tile,...offset);
      return c;
    }};
  });
  try{
    const blob=await psdWrite(w,h,layers);
    if(revision!==exportRevision)return;
    if(zip){
      const archive=await zipPSD(blob);
      if(revision!==exportRevision)return;
      const link=$('#saveZip');
      link.href=URL.createObjectURL(archive);
      link.hidden=false;
      $('#zipStatus').textContent='준비됐어요. 아래 버튼으로 ZIP을 저장하세요.';
      link.focus();
      return;
    }
    const a=document.createElement('a');
    a.href=URL.createObjectURL(blob.slice(0,blob.size,'application/octet-stream'));a.download='namul-layers.psd';
    document.body.append(a);a.click();a.remove();
    setTimeout(()=>revoke(a),60000);
    notice.textContent='4레이어 PSD를 만들었어요.';
  }catch{if(id!==renderId)return;notice.textContent='PSD 생성 실패. 작은 이미지로 다시 시도하세요.'}
  finally{$('#makeZip').disabled=$('#exportPSD').disabled=false;button.textContent=title}
};