const assert = require('node:assert/strict');
const {DatabaseSync} = require('node:sqlite');
(async()=>{
  const {onRequestGet} = await import('../functions/api/street-thumbnail.js');
  const database = new DatabaseSync(':memory:');
  database.exec('CREATE TABLE street_usage(day TEXT PRIMARY KEY,used INTEGER NOT NULL)');
  const env = {
    GOOGLE_TILES_KEY:'test-key',
    STREET_THUMBNAILS:'enabled',
    STREET_USAGE:{prepare:sql=>({bind:day=>({first:()=>database.prepare(sql).get(day)})})}
  };
  const run = (options=env,site='same-origin')=>onRequestGet({env:options,request:new Request(
    'https://test.invalid/api/street-thumbnail?lat=37.569&lon=126.97&heading=97',
    {headers:{'Sec-Fetch-Site':site}})});
  const previous = global.fetch;
  let calls = 0;
  try {
    global.fetch = async url=>{
      calls++;
      if(url.includes('createSession'))return Response.json({session:'test',expiry:Date.now()/1000+600});
      if(url.includes('metadata'))return Response.json({panoId:'demo',copyright:'© test',addressComponents:[{types:['locality'],longName:'서울특별시'},{types:['route'],longName:'세종대로'},{types:['street_number'],longName:'1'}],reportProblemLink:'https://cbks0.googleapis.com/report'});
      assert.equal(new URL(url).searchParams.get('yaw'),'97');
      return new Response('image',{headers:{'content-type':'image/jpeg'}});
    };
    assert.equal((await run({})).status,503);
    assert.equal((await run(env,'cross-site')).status,403);
    assert.equal(calls,0);
    const result=await run();
    assert.equal(result.status,200);
    assert.equal(decodeURIComponent(result.headers.get('X-Address')),'서울 세종대로');
    assert.equal(decodeURIComponent(result.headers.get('X-Credit')),'© test');
    assert.equal(result.headers.get('cache-control'),'private, no-store');
    assert.equal(calls,3);
    database.exec('UPDATE street_usage SET used=1499');
    const batch=await Promise.all([run(),run(),run()]);
    assert.deepEqual(batch.map(r=>r.status).sort(),[200,429,429]);
    assert.equal(calls,5);
    console.log('Thumbnail quota and response tests passed');
  } finally {
    global.fetch=previous;
    database.close();
  }
})().catch(error=>{console.error(error);process.exitCode=1});
