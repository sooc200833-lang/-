// Test-only dependencies: playwright-core, ag-psd, pngjs. Run from background-finder.
const {chromium}=require('playwright-core');
const {PNG}=require('pngjs');
const {readPsd,initializeCanvas}=require('ag-psd');
const fs=require('node:fs'), assert=require('node:assert/strict');
initializeCanvas(()=>{throw Error('canvas')},(width,height)=>({width,height,data:new Uint8ClampedArray(width*height*4)}));
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try {
  const p=await b.newPage({viewport:{width:390,height:840},acceptDownloads:true});
  p.setDefaultTimeout(7000);
  const errors=[];
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  const gallery=await import('../functions/api/google-view.js');
  await p.route('**/*',async r=>{
    const url=new URL(r.request().url());
    if(url.pathname==='/api/google-view'){
      const response=await gallery.onRequestGet({request:new Request(url),env:{}});
      return r.fulfill({body:await response.text(),headers:Object.fromEntries(response.headers)});
    }
    if(url.pathname==='/api/roadview')return r.fulfill({json:{photos:[{
      author:'Test Author',provider:'Panoramax',license:'CC-BY-SA-4.0',
      source:'https://test.invalid/source',thumb:'https://test.invalid/test.png'
    }]}});
    if(url.pathname==='/test.png')return r.fulfill({body:file.buffer,contentType:'image/png'});
    const path=new URL(r.request().url()).pathname.split('/').pop();
    if(!/^[a-z-]+\.(html|js)$/.test(path))return r.abort();
    return r.fulfill({path});
  });
  const png=new PNG({width:320,height:200});
  for(let y=0;y<200;y++)for(let x=0;x<320;x++){
   const i=Number(x>=160)+2*Number(y>=100);
   png.data.set([[11,12,13,255],[0,0,0,x===160?0:255],[128,128,128,128],[210,15,21,255]][i],4*(y*320+x));
  }
  const file={name:'layers.png',mimeType:'image/png',buffer:PNG.sync.write(png)};
  await p.goto('https://test.invalid/convert.html');
  await p.setInputFiles('#photoInput',file);
  await p.waitForSelector('#download:visible');
  await p.locator('#cropArea').scrollIntoViewIfNeeded();
  const box=await p.locator('#cropArea').boundingBox();
  await p.mouse.move(box.x+10,box.y+10);await p.mouse.down();
  await p.mouse.move(box.x+100,box.y+70);await p.mouse.up();
  await p.click('#capture');await p.waitForSelector('#reference:visible');
  assert.match(await p.innerText('#cropStatus'),/^90 × 60/);
  const slider=p.locator('#heightRange');
  assert.match(await p.inputValue('#request'),/사람 눈높이/);
  await slider.press('ArrowLeft');
  assert.equal(await p.inputValue('#height'),'1.5');
  await slider.fill('-100');
  assert.match(await p.inputValue('#request'),/지면 높이/);
  await slider.fill('100');
  assert.match(await p.inputValue('#request'),/위 30m/);
  await p.fill('#height','0.6');
  assert.match(await p.inputValue('#request'),/눈높이보다 1.0m 낮은/);
  await p.selectOption('#basis','relative');
  assert.match(await p.inputValue('#request'),/촬영 위치 유지/);
  await slider.fill('-33');
  assert.match(await p.inputValue('#request'),/현재 사진보다 1m 더 아래/);
  await slider.fill('-100');
  assert.match(await p.inputValue('#request'),/30m 더 아래/);
  await p.fill('#height','31');assert.ok(await p.isDisabled('#copyRequest'));
  await p.fill('#height','10');
  assert.match(await p.inputValue('#request'),/현재 사진보다 10m 더 위/);
  await p.setInputFiles('#gridFile',file);
  await p.waitForSelector('#merged:visible');
  assert.equal(await p.locator('#tiles canvas').count(),4);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=390));
  const [download]=await Promise.all([p.waitForEvent('download'),p.click('#exportPSD')]);
  const raw=fs.readFileSync(await download.path());
  const psd=readPsd(raw,{useImageData:true});
  await p.click('#makeZip');
  const [archive]=await Promise.all([p.waitForEvent('download'),p.click('#saveZip')]);
  assert.equal(archive.suggestedFilename(),'namul-layers.zip');
  const packed=fs.readFileSync(await archive.path());
  assert.equal(packed.readUInt32LE(0),0x04034b50);
  assert.equal(packed.readUInt32LE(14),require('node:zlib').crc32(raw));
  const start=30+packed.readUInt16LE(26);
  assert.ok(raw.equals(packed.subarray(start,start+raw.length)));
  if(process.env.ZIP_TEST_PATH)await archive.saveAs(process.env.ZIP_TEST_PATH);
  const layers=psd.children;
  console.log(psd.width,psd.height,layers.map(l=>[l.name,l.hidden,l.imageData.data[3]]));
  assert.deepEqual([psd.width,psd.height],[160,100]);
  assert.deepEqual(layers.map(l=>l.name),['원본 변환','채색','명암','선화']);
  assert.deepEqual(layers.map(l=>l.blendMode),['normal','multiply','multiply','multiply']);
  assert.equal(layers[0].hidden,true);
  const red=await p.locator('#merged').evaluate(c=>c.getContext('2d').getImageData(0,0,1,1).data[0]);
  assert.ok(Math.abs(red-158)<=1);
  assert.equal(psd.imageData.data[0],red);
  assert.equal(layers[2].imageData.data[3],128);
  assert.equal(layers[3].left,1);
  await p.check('#matte');
  await p.click('#layerBox summary');
  await p.locator('#offsets input').first().fill('5');
  assert.ok(await p.isHidden('#saveZip'));
  await p.fill('#wish','노을빛 거리');
  await p.selectOption('#angle',{index:2});
  await p.click('#resetRequest');
  assert.equal(await p.inputValue('#wish'),'');
  assert.equal(await p.inputValue('#angle'),'auto');
  assert.equal(await p.inputValue('#height'),'1.6');
  assert.doesNotMatch(await p.inputValue('#request'),/노을빛 거리/);
  assert.equal(await p.locator('#tiles canvas').count(),4);
  assert.ok(await p.isVisible('#reference'));
  p.once('dialog',d=>d.dismiss());
  await p.click('#newWork');
  assert.ok(await p.isVisible('#merged'));
  p.once('dialog',d=>d.accept());
  await p.click('#newWork');
  assert.equal(await p.locator('#tiles canvas').count(),0);
  for(const selector of ['#captureBox','#layerBox','#download','#reference','#controls'])assert.ok(await p.isHidden(selector));
  assert.doesNotMatch(await p.inputValue('#request'),/90 × 60/);
  await p.setInputFiles('#photoInput',file);
  await p.waitForSelector('#download:visible');
  await p.goto('https://test.invalid/api/google-view?gallery=1');
  await p.getByText('구도 캡처 · AI 변환').first().click();
  await p.waitForURL('**/background-finder/convert.html*');
  await p.waitForSelector('#attribution textarea');
  assert.match(await p.inputValue('#attribution textarea'),/Test Author.*CC-BY-SA/);
  assert.ok(await p.isVisible('#captureBox'));
  assert.deepEqual(errors,[]);
  console.log('capture, prompt, layers and PSD passed');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});