/* Overview acceptance: deterministic synthetic inputs only, shared source caches. */
const assert=require("node:assert/strict");
module.exports=async function overview(browser,site){
 const context=await browser.newContext({viewport:{width:1920,height:1080}});
 const page=await context.newPage(),errors=[],requests=[];
 page.on("pageerror",e=>errors.push(e.message));page.on("request",r=>requests.push(r.url()));
 const base=new URL("staging/console/dashboard/",site).href;
 const weather="https://raw.githubusercontent.com/geometry8x8/geometry-widgets/weather-data/weather-points.json",actions="**/actions/workflows/weather-snapshot.yml/runs?*";
 const now=Date.now(),point="fixture",fresh={schemaVersion:2,locations:{[point]:{status:"ok",checkedAt:now,updated:now,next:now+3600000,rows:[{time:now,temp:12}]}}};
 const run={run_number:42,status:"completed",conclusion:"success",html_url:"https://github.com/geometry8x8/geometry-widgets/actions/runs/42",run_started_at:new Date(now-2000).toISOString(),updated_at:new Date(now).toISOString(),event:"schedule"};
 let fail=false,actionsCalls=0,weatherCalls=0,productionCalls=0,stagingCalls=0;
 try{
  await page.route("**/*",r=>new URL(r.request().url()).hostname==="127.0.0.1"?r.continue():r.abort());
  await page.route(weather,r=>{weatherCalls++;return fail?r.fulfill({status:503,body:"offline"}):r.fulfill({json:fresh})});
  await page.route(actions,r=>{actionsCalls++;return fail?r.fulfill({status:503,body:"offline"}):r.fulfill({json:{workflow_runs:[run]}})});
  await page.route("**/release/approval.json",r=>{productionCalls++;return fail?r.fulfill({status:503,body:"offline"}):r.fulfill({json:{version:"0.9.2-alpha"}})});
  await page.route("**/staging/release.json",r=>{stagingCalls++;return fail?r.fulfill({status:503,body:"offline"}):r.fulfill({json:{version:"0.13.0-alpha"}})});
  await page.route("**/production/1344x448-release.json",r=>fail?r.fulfill({status:503,body:"offline"}):r.fulfill({json:{version:"1.1.1",runtimeVersion:"0.13.0-alpha",approval:{status:"approved"}}}));
  await page.goto(base+"#overview");await page.waitForFunction(()=>!weatherRefreshPending&&!actionRefreshPending&&!releasePending);
  const text=id=>page.locator(id).innerText();
  assert.deepEqual(await page.locator("#stats b").allTextContents(),["37","37","37","3","4","37"]);
  assert.ok((await text("#ovFormats")).includes("1920x1080"));assert.ok((await text("#ovCities")).includes("23 · 62.2%"));assert.ok((await text("#ovCities")).includes("12 · 32.4%"));assert.ok((await text("#ovCities")).includes("2 · 5.4%"));
  assert.ok((await text("#ovHealth")).includes("Не оценивается"));assert.ok((await text("#ovHealth")).includes("Манифест совпадает"));assert.ok((await text("#ovVersions")).includes(require("../dashboard/console-release.json").version));assert.ok((await text("#ovVersions")).includes("0.9.2-alpha"));
  assert.ok((await text("#overviewAlerts")).includes("#42 · Успешно"));assert.ok((await text("#ovResources")).includes("Монтаж p95"));assert.ok(!(await text("#ovResources")).includes("Активные предпросмотры"));assert.ok((await text("#ovVersions")).includes("Рабочая среда"));
  assert.equal(await page.locator(".view, .native-preview, iframe, canvas").count(),0);assert.ok(!requests.some(u=>u.includes("/lab-native.js")||u.includes("/core/atmosphere-player.js")));
  assert.deepEqual([actionsCalls,weatherCalls,productionCalls,stagingCalls],[1,1,1,1]);
  await page.locator('.ov-nav a[href="#automation"]').click();await page.locator("#runs .runheader").waitFor();assert.equal(actionsCalls,1);
  await page.locator('#menu a[href="#releases"]').click();await page.locator("#releaseInfo .release-record").first().waitFor();assert.equal(productionCalls,1);assert.equal(stagingCalls,1);
  await page.locator('#menu a[href="#overview"]').click();assert.equal(actionsCalls,1);
  for(const [width,height] of [[1920,1080],[1440,900],[1024,768],[390,844]]){await page.setViewportSize({width,height});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"Overview overflow at "+width);assert.equal(await page.locator("#stats .ov-kpi").count(),6)}
  await page.locator("#theme").click();assert.equal(await page.locator("html").getAttribute("data-theme"),"light");await page.locator("#theme").click();
  await page.setViewportSize({width:1440,height:900});
  fail=true;await page.locator("#ovRefresh").click();await page.waitForFunction(()=>!weatherRefreshPending&&!actionRefreshPending&&!releasePending);
  assert.ok((await text("#ovHealth")).includes("Последние данные"));assert.ok((await text("#ovVersions")).includes("0.9.2-alpha · кэш"));assert.ok((await text("#overviewAlerts")).includes("История Actions недоступна"));assert.ok((await text("#overviewAlerts")).includes("#42 · Успешно"));
  fail=false;await page.locator("#ovRefresh").click();await page.waitForFunction(()=>!weatherRefreshPending&&!actionRefreshPending&&!releasePending);assert.ok(!(await text("#overviewAlerts")).includes("История Actions недоступна"));
  const registry=[{id:"FIXTURE-1",city:"Тестовый город",name:"Тестовая поверхность",address:"Тестовый адрес",type:"Тест",az:null,lat:40,lon:70,w:448,h:1344,point},{id:"FIXTURE-2",city:"Тестовый город",name:"Другой формат",address:"Тестовый адрес",type:"Тест",az:null,lat:40,lon:70,w:1600,h:900,point:"other"}];
  await page.locator("input[type=file]").setInputFiles({name:"synthetic.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(registry))});
  await page.waitForFunction(()=>typeof demoMode!=="undefined"&&!demoMode&&typeof weatherRefreshPending!=="undefined"&&!weatherRefreshPending&&!actionRefreshPending&&!releasePending);
  assert.deepEqual(await page.locator("#stats b").allTextContents(),["2","1","1","1","2","2"]);assert.ok((await text("#ovRegistry")).includes("Локальный реестр"));assert.ok((await text("#ovFormats")).includes("1600x900"));assert.ok((await text("#overviewAlerts")).includes("Неподдерживаемые форматы"));
  assert.equal(await page.locator(".view, .native-preview, iframe, canvas").count(),0);
  assert.deepEqual(errors,[]);console.log("OVERVIEW_ACCEPTANCE PASS: synthetic and imported KPIs/city/format; shared Actions/versions; degraded cache and recovery; responsive 1920/1440/1024/390; themes; no engine mounts");
 }finally{await context.close()}
};
