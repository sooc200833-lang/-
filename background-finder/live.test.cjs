const { chromium } = require("playwright-core"),
  fs = require("fs");
(async () => {
  const rv = await import("../functions/api/roadview.js");
  const http = require("http")
    .createServer(async (req, res) => {
      const u = new URL(req.url, "http://localhost");
      if (u.pathname === "/api/google-view") {
        const view = await import("../functions/api/google-view.js");
        const r = await view.onRequestGet({request:new Request(u),env:{}});
        res.writeHead(r.status,Object.fromEntries(r.headers));
        return res.end(await r.text());
      }
      if (u.pathname === "/api/roadview") {
        const r = await rv.onRequestGet({ request: new Request(u), env: {} });
        res.writeHead(r.status, Object.fromEntries(r.headers));
        return res.end(await r.text());
      }
      if (u.pathname === "/favicon.ico") {
        res.writeHead(204);
        return res.end();
      }
      if (/^\/background-finder\/exterior-data\/(catalog\.json|[A-Za-z]+(?:-\d+-\d+)?\.bin)$/.test(u.pathname)) {
        const path="."+u.pathname;
        if (!fs.existsSync(path)) {res.writeHead(404);return res.end();}
        return fs.createReadStream(path).pipe(res);
      }
      const f = u.pathname.split("/").pop() || "index.html";
      if (!/^(index.html|scene-finder.js|visibility.js|facade.js|exterior-index.js|search.js)$/.test(f)) {
        res.writeHead(404);
        return res.end();
      }
      res.setHeader(
        "content-type",
        f.endsWith("js") ? "text/javascript" : "text/html; charset=utf-8",
      );
      res.end(fs.readFileSync("background-finder/" + f));
    })
    .listen(0, "127.0.0.1");
  const b = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const p = await b.newPage({ viewport: { width: Number(process.env.PHONE_WIDTH)||390, height: 844 }, isMobile:true, hasTouch:true });
    p.setDefaultTimeout(30000);
    p.on("pageerror", (e) => {
      process.exitCode = 1;
      console.error(e.message);
    });
    p.on("requestfailed", (r) =>
      console.log(r.url().slice(0, 60), r.failure().errorText),
    );
    p.on("response", (r) => {
      if (r.url().includes("interpreter"))
        console.log(r.status(), r.url().slice(0, 42));
    });
    p.on("console", (m) => {
      if (m.type() === "error" || m.text().includes("외관 분석")) console.log(m.text().slice(0, 120));
    });
    if (process.env.CHECK_OUTAGE==="1") {
      await p.route(/overpass|openfreemap|tile\.openstreetmap|elevation-tiles-prod/i,route=>route.abort());
    }
    await p.goto(
      "http://127.0.0.1:" + http.address().port + "/background-finder/",
    );
    await p.setViewportSize({width:320,height:740});
    await p.getByRole('link',{name:'갤러리',exact:true}).tap();
    await p.waitForURL('**/api/google-view?gallery=1');
    const links=p.locator("article .preview-link");
    const batch=await links.evaluateAll(rows=>rows.map(a=>a.getAttribute("href")));
    if(batch.length!==10 || new Set(batch).size!==10) throw Error("grid");
    await p.locator("#more").scrollIntoViewIfNeeded();
    await p.waitForFunction(()=>document.querySelectorAll("main article").length>=20);
    await links.first().tap();
    await p.waitForURL("**/*spot=*");
    const first=await p.locator('h1').innerText();
    await p.locator('header a').last().tap();
    await p.waitForURL('**/*spot=*');
    if(first===await p.locator('h1').innerText() || await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth)) throw Error("street gallery");
    console.log("거리뷰 전환",first,await p.locator('h1').innerText());
    await p.locator('.modes a').first().tap();
    await p.waitForURL('**/background-finder/');
    for (const width of [320,360,390,430]) {
      await p.setViewportSize({width,height:844});
      const summary=p.locator("#filters summary");
      await summary.tap();
      await p.locator("#chips button").first().tap();
      if (await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth)) throw Error("mobile overflow "+width);
      await p.locator("#chips button").first().tap();
      await summary.tap();
      console.log("mobile",width,await p.locator("#analyzeAll").textContent());
    }
    await p.setViewportSize({width:Number(process.env.PHONE_WIDTH)||390,height:844});
    for (const item of process.argv.length > 2
      ? process.argv.slice(2)
      : ["서울/하천과다리"]) {
      const [city, desc] = item.split("/");
      await p.locator("#regionOptions").evaluate(el=>el.open=true);
      if (["KR", "JP", "WORLD"].includes(city))
        await p.selectOption("#scope", city);
      else if (city.startsWith("@")) {
        await p.fill("#cityQuery", city.slice(1));
        await p.click("#locate");
        await p
          .locator("#cityMatches button")
          .first()
          .click({ timeout: 25000 });
        console.log(await p.locator("#cityState").innerText());
      } else {
        await p.selectOption("#scope", "");
        await p.selectOption("#city", { label: city });
      }
      await p.fill("#desc", desc);
      await p.selectOption("#range", { index: 0 });
      const start = Date.now();
      if (process.env.CHECK_OUTAGE==="1") {
        await p.click("#search");
        await p.waitForFunction(()=>!document.querySelector("#search").disabled &&
          !document.querySelector("#galleryStart").disabled,null,{timeout:85000});
        const count=await p.locator("#galleryGrid article").count();
        const buildings=await p.locator("#buildingList article").count();
        console.log("장애 시험",city,count,buildings,await p.locator("#status").textContent());
        if(!await p.locator("#searchSummary").textContent()) throw Error("missing status");
        if (!count || (city==="서울" && !buildings)) throw Error("fallback missing");
        if (await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth)) throw Error("overflow");
        continue;
      }
      if (process.env.CHECK_GALLERY==="1") {
        if (process.env.CHECK_GALLERY_AUTO==="1") await p.click("#search");
        else await p.click("#galleryStart");
        await p.waitForFunction(()=>!document.querySelector("#galleryStart").disabled,null,{timeout:70000});
        console.log(city,await p.locator("#galleryCount").innerText(),(await p.locator("#galleryGrid strong").allTextContents()).slice(0,4));
        if (!(await p.locator(".galleryOpen img").count())) {process.exitCode=1; continue;}
        if (process.env.CHECK_GALLERY_MATCH==="1" || process.env.CHECK_GALLERY_AI==="1") {
          await p.click("#analyzeAll");
          await p.waitForFunction(()=>!document.querySelector("#galleryStart").disabled,null,{timeout:240000});
        }
        if (process.env.CHECK_GALLERY_MATCH==="1") {
          await p.waitForFunction(()=>!document.querySelector("#galleryStart").disabled,null,{timeout:220000});
          const scores=await p.locator(".photoMatch").allTextContents();
          console.log("사진 비교",await p.locator("#galleryMatchStatus").innerText(),scores.slice(0,3));
          const points=scores.map(v=>Number(v.match(/(\d+)점/)[1]));
          if (!scores.length || points.some((n,i)=>i && n>points[i-1])) throw Error("사진 정렬 실패");
        }
        if (process.env.CHECK_GALLERY_AI==="1") {

          await p.waitForFunction(()=>!document.querySelector("#galleryStart").disabled,null,{timeout:180000});
          console.log("갤러리 분석",await p.locator("#galleryAnalysis").innerText());
          if (await p.locator("#galleryLarge").isEnabled()) {
            await p.check("#galleryLarge");
            console.log("큰 건물",await p.locator("#galleryGrid strong").allTextContents());
            await p.uncheck("#galleryLarge");
          } else process.exitCode=1;
        }
        const first=p.locator(".galleryOpen img").first();
        await first.scrollIntoViewIfNeeded();
        await p.waitForFunction(()=>document.querySelector(".galleryOpen img")?.naturalWidth>0,null,{timeout:20000});
        await first.tap();
        await p.locator("#galleryDialog[open]").waitFor({timeout:3000});
        await p.locator("#galleryDialog button").click();
        await p.locator("#galleryGrid button").filter({hasText:"촬영 위치"}).first().click();
        await p.locator("#map .leaflet-popup").waitFor({timeout:4000});
        if (await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth)) throw Error("gallery overflow");
        console.log("갤러리 확인",await p.evaluate(()=>[document.documentElement.scrollWidth,document.querySelectorAll("#galleryGrid img").length]));
        continue;
      }
      await p.click("#search");
      await p.waitForFunction(
        () => !document.querySelector("#search").disabled,
        null,
        { timeout: 190000 },
      );
      const statusText = await p.locator("#status").textContent();
      if (/before initialization|is not defined|Cannot access/.test(statusText))
        throw Error(statusText);
      await p
        .locator("details")
        .first()
        .evaluateAll((els) => els.forEach((el) => (el.open = true)));
      if (process.env.CHECK_BUILDINGS==="1") {
        const list=p.locator("#buildingList");
        console.log("건물 목록",await p.locator("#buildingCount").innerText(),await list.locator("article").count());
        if (await list.locator("article").count()) {
          console.log("건물 상세",(await list.locator("article").first().innerText()).slice(0,180));
          await list.getByText("지도에서 보기",{exact:true}).first().click();
          await p.locator("#map .leaflet-tooltip").first().waitFor({timeout:4000});
          if (await p.locator("#buildingFull").isEnabled()) {
            await p.check("#buildingFull");
            if (await list.getByText(/^미확인 · /).count()) throw Error("Partial match in complete list");
            await p.uncheck("#buildingFull");
          }
          if (await p.locator("#moreBuildings").isVisible()) await p.click("#moreBuildings");
          await list.getByText("주변 사진",{exact:true}).first().click();
          await p.waitForFunction(()=>!document.querySelector("#photoStatus").textContent.includes("검색 중"));
          console.log("건물 주변",await p.locator("#photoStatus").innerText());
        }
      }
      console.log("촬영점 비교", await p.evaluate(() => ({
        moved: rankedPlaces.filter(p => p.notes.some(n => n.includes("m 이동"))).length,
        changed: rankedPlaces.filter(p => p.notes.some(n => n.includes("대상 변경"))).length,
        matched: rankedPlaces.filter(qualifies).length,
      })));
      console.log(
        "추천 권역",
        await p.evaluate(() => [...new Set(rankedPlaces.map((p) => p.region))]),
      );
      console.log(
        city,
        Date.now() - start,
        await p.locator("#status").textContent(),
        await p
          .locator(".place")
          .allInnerTexts()
          .then((a) => a.slice(0, 1)),
      );
      if (process.env.CHECK_RESULT_GALLERY === "1") {
        await p.frameLocator("#resultFrames").locator("main article").first().waitFor();
        if (process.env.CHECK_REAL_THUMB === "1") {
          await p.frameLocator("#resultFrames").locator("img").first().waitFor({timeout:20000});
          console.log("정지 썸네일 실제 로딩",await p.frameLocator("#resultFrames").locator("img").first().evaluate(img=>img.naturalWidth));
        }
        if(await p.locator("#resultDetails").getAttribute("open")!==null) throw Error("details should start closed");
        await p.locator("#resultGallery").tap();
        await p.waitForURL("**/*shots=*");
        const cards = await p.locator("main article").count();
        if (!cards) throw Error("조건에 맞는 거리뷰 후보가 없습니다.");
        await p.locator("main article a").first().tap();
        await p.waitForURL("**/api/google-view?lat=*");
        console.log("검색 조건 거리뷰 갤러리",cards);
        await p.goto("http://127.0.0.1:" + http.address().port + "/background-finder/");
        continue;
      }
      await p
        .locator(".leaflet-tile-loaded")
        .first()
        .waitFor({ state: "attached", timeout: 10000 });
      if (!(await p.locator(".leaflet-tile-loaded").count()))
        process.exitCode = 1;
      if (await p.locator(".place").count()) {
        await p.locator("#resultDetails summary").click();
        await p.locator(".place .row button").first().click();
        await p.waitForFunction(
          () =>
            !document
              .querySelector("#photoStatus")
              .innerText.includes("검색 중"),
        );
        await p.waitForFunction(
          () => !document.querySelector("#coverage").disabled,
          null,
          { timeout: 65000 },
        );
        await p.waitForTimeout(1200);
        if (process.env.CHECK_FACADE==="1") {
          await p.click("#analyzeAll");
          await p.waitForFunction(()=>!document.querySelector("#galleryStart").disabled,null,{timeout:180000});
          console.log("외관 검증",await p.locator("#facadeStatus").innerText(),
            await p.locator(".facadeResult figcaption, .facadeResult p").allTextContents());
          const figure=p.locator(".facadeResult").filter({has:p.locator("canvas")}).first();
          if (!(await figure.count())) process.exitCode=1;
          else {
            await figure.getByText("원본과 비교").click();
            await figure.locator("img").waitFor({state:"visible",timeout:4000});
            await figure.getByText("건물 영역 보기").click();
            await figure.locator("canvas").waitFor({state:"visible",timeout:4000});
          }
        }
        const links = p.locator(".fallback");
        if (await links.count()) {
          console.log(
            "외부 검색",
            await links.first().innerText(),
            await links
              .first()
              .locator("a")
              .evaluateAll((els) => els.map((a) => a.hostname)),
          );
          if (process.env.CHECK_ADDRESS === "1" && city === "KR") {
            const button = links.first().locator("button");
            await button.click();
            await p.waitForFunction(
              () =>
                !document.body.innerText.includes("주소 조회 중") &&
                ![...document.querySelectorAll(".fallback button")].some(
                  (b) => b.disabled,
                ),
              null,
              { timeout: 76000 },
            );
            console.log("주소", await links.first().innerText());
          }
        }
        console.log(
          "사진 상태",
          await p
            .locator(".coverage")
            .allTextContents()
            .then((x) => x.slice(0, 3)),
        );
        if (
          process.env.CHECK_CLIP === "1" &&
          ["교토", "서울", "KR"].includes(city)
        ) {
          await p.waitForFunction(
            () => !document.querySelector("#coverage").disabled,
            null,
            { timeout: 60000 },
          );
          await p.click("#analyzeAll");
          await p.waitForFunction(
            () => !document.querySelector("#galleryStart").disabled,
            null,
            { timeout: 200000 },
          );
          console.log(await p.locator("#clipStatus").innerText());
          console.log(
            await p
              .locator(".viewinfo")
              .allTextContents()
              .then((a) => a.slice(0, 3).map((t) => t.split("\n")[0])),
          );
        }
        console.log(await p.locator("#photoStatus").innerText());
      }
      console.log(
        await p.evaluate(() => [
          document.documentElement.scrollWidth,
          document.querySelectorAll(".leaflet-tile-loaded").length,
          document.querySelectorAll("path").length,
          [...document.querySelectorAll("#photos img")].filter(
            (i) => i.naturalWidth,
          ).length,
        ]),
      );
    }
  } finally {
    await b.close();
    http.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
