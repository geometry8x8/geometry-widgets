/* Diagnostics acceptance using isolated synthetic source responses and registry. */
const assert=require("node:assert/strict"),fs=require("node:fs");
module.exports=async function diagnostics(browser,site){
 const context=await browser.newContext({viewport:{width:1920,height:1080},acceptDownloads:true});
 const page=await context.newPage(),errors=[],requests=[],wire=[];page.on("pageerror",e=>errors.push(e.message));page.on("request",r=>{requests.push(r.url());wire.push([r.url(),r.method(),r.postData()||"",JSON.stringify(r.headers())].join(" "));});
 const base=new URL("staging/console/dashboard/",site).href,now=Date.now();
 const fresh={schemaVersion:2,locations:{fixture:{status:"ok",checkedAt:now,updated:now,next:now+3600000,rows:[{time:now,temp:12}]}}};
 const run={run_number:42,status:"completed",conclusion:"success",html_url:"https://github.com/geometry8x8/geometry-widgets/actions/runs/42",run_started_at:new Date(now-2000).toISOString(),updated_at:new Date(now).toISOString()};
 let fail=false,calls=[0,0,0,0];
 const idle=()=>page.waitForFunction(()=>!weatherRefreshPending&&!actionRefreshPending&&!releasePending&&!diagActive);
 const contents=id=>page.locator(id).innerText();
 try{
  await page.route("**/*",r=>new URL(r.request().url()).hostname==="127.0.0.1"?r.continue():r.abort());
  await page.route("https://raw.githubusercontent.com/geometry8x8/geometry-widgets/weather-data/weather-points.json",r=>{calls[0]++;return fail?r.fulfill({status:503,body:"offline"}):r.fulfill({json:fresh})});
  await page.route("**/actions/workflows/weather-snapshot.yml/runs?*",r=>{calls[1]++;return fail?r.fulfill({status:503,body:"offline"}):r.fulfill({json:{workflow_runs:[run]}})});
  await page.route("**/release/approval.json",r=>{calls[2]++;return fail?r.fulfill({status:503,body:"offline"}):r.fulfill({json:{version:"0.9.2-alpha"}})});
  await page.route("**/staging/release.json",r=>{calls[3]++;return fail?r.fulfill({status:503,body:"offline"}):r.fulfill({json:{version:"0.13.0-alpha"}})});
  await page.route("**/production/1344x448-release.json",r=>fail?r.fulfill({status:503,body:"offline"}):r.fulfill({json:{version:"1.1.1",runtimeVersion:"0.13.0-alpha",approval:{status:"approved"}}}));
  await page.goto(base+"#diagnostics");await idle();
  assert.deepEqual(calls,[1,1,1,1]);
  assert.ok((await contents("#dgWeather")).includes("Нет данных"));assert.ok(!(await contents("#dgComponents")).includes("Нет данных · Нет данных"));assert.ok((await contents("#dgPerf")).includes("CPU / GPU / диск"));
  assert.ok((await contents("#dgComponents")).includes("Манифест Консоль"));assert.ok((await contents("#dgComponents")).includes("Ответ проверен"));
  assert.ok((await contents("#dgEvents")).includes("#42"));assert.ok(!(await contents("#consoleTelemetry")).includes("Активные предпросмотры"));assert.ok(!(await contents("#dgComponents")).includes("Активные 0"));assert.equal(await page.locator("#dgLevel option[value=WARN]").textContent(),"Предупреждение");assert.equal(await page.locator(".view,.native-preview,iframe,canvas").count(),0);
  assert.ok(!requests.some(u=>u.includes("/lab-native.js")||u.includes("/core/atmosphere-player.js")));
  for(const [width,height] of [[1920,1080],[1440,900],[1024,768],[390,844]]){await page.setViewportSize({width,height});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"Diagnostics overflow at "+width)}
  await page.locator("#theme").click();assert.equal(await page.locator("html").getAttribute("data-theme"),"light");await page.locator("#theme").click();
  await page.locator('#menu a[href="#overview"]').click();await page.locator('#menu a[href="#diagnostics"]').click();assert.deepEqual(calls,[1,1,1,1]);
  fail=true;await page.locator("#dgRun").click();await idle();assert.deepEqual(calls,[2,2,2,2]);assert.ok((await contents("#dgComponents")).includes("Последние данные"));
  await page.locator("#dgLevel").selectOption("WARN");assert.ok((await contents("#dgEvents")).includes("Ответ недоступен"));assert.ok(!(await contents("#dgEvents")).includes("#42"));
  fail=false;await page.evaluate(()=>Promise.all([runDiagnostics(),runDiagnostics(),runDiagnostics()]));await idle();assert.deepEqual(calls,[3,3,3,3]);assert.ok((await contents("#dgContext")).includes("Проверки завершены"));assert.ok(!(await contents("#dgComponents")).includes("Последние данные"));
  await page.locator("#dgLevel").selectOption("");await page.locator("#dgSource").selectOption("Сборщик");assert.ok((await contents("#dgEvents")).includes("#42"));assert.ok(!(await contents("#consoleTelemetry")).includes("Активные предпросмотры"));assert.ok(!(await contents("#dgComponents")).includes("Активные 0"));assert.equal(await page.locator("#dgLevel option[value=WARN]").textContent(),"Предупреждение");
  const registry=[{id:"PRIVATE-FIXTURE-ID",city:"PRIVATE-CITY",name:"PRIVATE-NAME",address:"PRIVATE-ADDRESS",type:"test",az:null,lat:40.123456,lon:70.123456,w:448,h:1344,point:"fixture"},{id:"OTHER-PRIVATE-ID",city:"PRIVATE-CITY",name:"PRIVATE-NAME",address:"PRIVATE-ADDRESS",type:"test",az:null,lat:40,lon:70,w:1600,h:900,point:"private-point"}];
  await page.locator("input[type=file]").setInputFiles({name:"synthetic.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(registry))});await page.waitForFunction(()=>typeof demoMode!=="undefined"&&!demoMode);await idle();
  const model=await page.evaluate(()=>diagModel());assert.equal(model.registry.surfaces,2);assert.equal(model.registry.unsupported,1);assert.equal(model.weather.healthy,1);assert.equal(model.weather.points,1);
  const download=page.waitForEvent("download");await page.locator("#dgExport").click();const d=await download,raw=fs.readFileSync(await d.path(),"utf8"),report=JSON.parse(raw);
  assert.equal(report.consoleVersion,require("../dashboard/console-release.json").version);assert.equal(report.privacy,"aggregate-only");assert.equal(report.performance.cpu,null);assert.equal(report.telemetry["Активные предпросмотры"],0);assert.ok(!raw.includes("PRIVATE-")&&!raw.includes("40.123456")&&!raw.includes("private-point")&&!raw.includes("https://"));
  assert.equal(await page.locator(".view,.native-preview,iframe,canvas").count(),0);
  // The local JSON fixture stays in this browser tab. Exercise all sections, 
  // same-environment native previews, persisted group state and reset without
  // opening any external working URL. No inventory fields in request metadata.
  const markers=["PRIVATE-FIXTURE-ID","OTHER-PRIVATE-ID","PRIVATE-CITY","PRIVATE-NAME","PRIVATE-ADDRESS","40.123456","70.123456","private-point"];
  const go=async key=>{await page.locator('#menu a[href="#'+key+'"]').click();await page.waitForFunction(k=>document.querySelector('#menu a[aria-current=page]')?.hash==="#"+k,key)};
  await page.setViewportSize({width:1920,height:1080});
  await go("overview");assert.ok((await contents("#ovRegistry")).includes("Локальный реестр"));
  await go("widgets");await page.waitForFunction(()=>document.querySelector('.card[data-preview=active]'));assert.equal(await page.locator(".card").count(),2);
  await page.selectOption("#groupPrimary","city");await page.selectOption("#groupSecondary","point");await page.locator("#collapseGroups").click();
  assert.ok(await page.evaluate(()=>sessionStorage.getItem(groupingKey+":local")?.includes("PRIVATE-CITY")));
  await page.reload();await page.waitForFunction(()=>typeof demoMode!=="undefined"&&!demoMode&&document.querySelectorAll('.matrix-group').length>0);
  assert.equal(await page.locator(".matrix-group[open]").count(),0);await page.locator("#expandGroups").click();
  await go("weather");assert.ok((await contents("#weatherPage")).includes("PRIVATE-NAME"));
  await go("configurator");assert.ok((await page.locator("#cfgProgram").inputValue()).includes("PRIVATE-FIXTURE-ID"));await page.locator("#cfgOpen").click();await page.locator("#cfgEmbed .native-preview").scrollIntoViewIfNeeded();await page.waitForFunction(()=>document.querySelector("#cfgEmbed .native-preview")?.shadowRoot?.querySelector("#stage"));
  await go("laboratory");await page.locator("#labLinks a").first().click();await page.waitForFunction(()=>document.querySelector("#labEmbed .native-preview")?.shadowRoot?.querySelector("#stage"));
  await go("automation");await idle();await go("releases");await idle();await go("diagnostics");await idle();
  assert.ok(!(await contents("#dgComponents")).includes("Нет данных · Нет данных"));
  assert.ok(await page.evaluate(()=>Object.fromEntries(telemetrySummary())["Активные предпросмотры"]===0));
  assert.ok(!wire.some(line=>markers.some(marker=>line.includes(marker))),"local registry marker in network request");
  assert.ok(await page.evaluate(values=>!values.some(v=>JSON.stringify(localStorage).includes(v)),markers),"local registry marker in persistent storage");
  // Close groups again so that the reset must erase private group state too.
  await go("widgets");await page.locator("#collapseGroups").click();
  await page.getByRole("button",{name:"Сбросить реестр"}).click();await page.waitForFunction(()=>typeof demoMode!=="undefined"&&demoMode&&document.querySelectorAll(".card").length===37);
  assert.ok(await page.evaluate(values=>!values.some(v=>JSON.stringify(sessionStorage).includes(v)),markers),"local registry marker after reset");
  assert.deepEqual(errors,[]);
  console.log("LOCAL_REGISTRY_PRIVACY PASS: 8 sections, native previews, local group persistence, request metadata, persistent storage, reset and redacted JSON export");
  console.log("DIAGNOSTICS_ACCEPTANCE PASS: sources/dedup, active checks, cache failure/recovery, N/A, event filters, redacted JSON export, 4 viewports, themes, no engines");
 }finally{await context.close()}
};
