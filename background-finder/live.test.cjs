const { chromium } = require("playwright-core"),
  fs = require("fs");
(async () => {
  const rv = await import("../functions/api/roadview.js");
  const http = require("http")
    .createServer(async (req, res) => {
      const u = new URL(req.url, "http://localhost");
      if (u.pathname === "/api/roadview") {
        const r = await rv.onRequestGet({ request: new Request(u), env: {} });
        res.writeHead(r.status, Object.fromEntries(r.headers));
        return res.end(await r.text());
      }
      if (u.pathname === "/favicon.ico") {
        res.writeHead(204);
        return res.end();
      }
      const f = u.pathname.split("/").pop() || "index.html";
      if (!/^(index.html|scene-finder.js|visibility.js|search.js)$/.test(f)) {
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
    const p = await b.newPage({ viewport: { width: 390, height: 844 } });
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
      if (m.type() === "error") console.log(m.text().slice(0, 120));
    });
    await p.goto(
      "http://127.0.0.1:" + http.address().port + "/background-finder/",
    );
    for (const item of process.argv.length > 2
      ? process.argv.slice(2)
      : ["서울/하천과다리"]) {
      const [city, desc] = item.split("/");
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
      await p.click("#search");
      await p.waitForFunction(
        () => !document.querySelector("#search").disabled,
        null,
        { timeout: 190000 },
      );
      await p
        .locator("details")
        .first()
        .evaluateAll((els) => els.forEach((el) => (el.open = true)));
      console.log(
        "추천 권역",
        await p.evaluate(() => [...new Set(rankedPlaces.map((p) => p.region))]),
      );
      console.log(
        city,
        Date.now() - start,
        await p.locator("#status").innerText(),
        await p
          .locator(".place")
          .allInnerTexts()
          .then((a) => a.slice(0, 1)),
      );
      await p
        .locator(".leaflet-tile-loaded")
        .first()
        .waitFor({ state: "attached", timeout: 10000 });
      if (!(await p.locator(".leaflet-tile-loaded").count()))
        process.exitCode = 1;
      if (await p.locator(".place").count()) {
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
          await p.click("#verify");
          await p.waitForFunction(
            () => !document.querySelector("#verify").disabled,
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
