// Run from repo root with Playwright Core and Chrome. Test provider responses only.
const {chromium}=require('playwright-core');
(async()=>{
const g=await import('../functions/api/google-view.js');
const b=await chromium.launch({channel:'chrome'});
try{
const p=await b.newPage({viewport:{width:390,height:820}});
p.setDefaultTimeout(6000);
await p.addInitScript(()=>{delete AbortSignal.timeout});
const assert=require('assert/strict');
const pic=await p.screenshot();let mode='first',requests=0;const errors=[];
p.on('pageerror',e=>errors.push(e.message));
await p.route('**/*',async r=>{
const u=new URL(r.request().url());
if(u.hostname!=='test.invalid')return r.abort();
if(u.pathname==='/api/street-thumbnail'){
requests++;
if(mode==='none'||(mode==='first'&&requests<=2))return r.fulfill({status:204});
if(mode==='error')return r.fulfill({status:502});
return r.fulfill({body:pic,headers:{'content-type':'image/png','X-Address':encodeURIComponent('서울 종로구 세종대로'),'X-Distance':'223','X-Credit':'test','X-Report':'https://www.google.com'}})}
if(u.pathname==='/api/roadview')return r.fulfill({json:{photos:[]}});
if(u.pathname==='/api/google-view'){
const response=await g.onRequestGet({request:new Request(u),env:{STREET_THUMBNAILS:'enabled',GOOGLE_TILES_KEY:'test',STREET_USAGE:{}}});
return r.fulfill({body:await response.text(),headers:Object.fromEntries(response.headers)});
}
return r.abort();
});

const base='https://test.invalid/api/google-view?gallery=1';
const shots=Array.from({length:12},(_,i)=>"37."+String(50000+i)+",127.01000,90").join("~");
await p.goto(base+'&shots='+shots);
await p.waitForSelector('article img');
await p.waitForFunction(()=>document.querySelectorAll('article').length===10&&!document.querySelector('#more'));
assert.equal(await p.locator('article').first().getAttribute('data-road'),shots.split('~')[2]);
assert.match(await p.locator('.address').first().innerText(),/223m/);
await p.locator('.save').first().click();
mode='none';
await p.goto(base+'&saved=1');
await p.getByText(/300m 내 거리뷰 없음/).waitFor();
assert.equal(await p.locator('article').count(),1);
await p.goto(base+'&shots='+shots);
await p.getByText(/300m 내 거리뷰 없음/).waitFor();
await p.waitForFunction(()=>document.querySelectorAll('article').length===1&&!document.querySelector('#more'));
mode='error';
await p.goto(base+'&shots='+shots);
await p.getByText(/미리보기 연결 실패/).first().waitFor();
assert.equal(await p.locator('article').count(),10);
mode='none';requests=0;
await p.goto(base+'&theme=coast');
await p.getByText('다른 후보 더 보기').waitFor();
console.log('missing requests',requests,'errors',errors);
assert.ok(requests>=20 && requests<=22);
assert.deepEqual(errors,[]);
console.log('passed');
} finally {await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
