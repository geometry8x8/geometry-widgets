/* Browser-only acceptance, isolated fault injection and sustained resource profile.
 * All inventory and weather fixtures are synthetic; no live provider traffic. */
const assert=require("node:assert/strict");
module.exports=async function stability(browser,site){
 const context=await browser.newContext({viewport:{width:1440,height:900}});
 const page=await context.newPage(), errors=[];
 page.on("pageerror",e=>errors.push(e.message));
 const url=new URL("staging/console/dashboard/",site).href;
 const weather="https://raw.githubusercontent.com/geometry8x8/geometry-widgets/weather-data/weather-points.json";
 const actions="**/actions/workflows/weather-snapshot.yml/runs?*";
 const point="fixture", now=Date.now();
 const fresh={schemaVersion:2,locations:{[point]:{status:"ok",checkedAt:now,updated:now,next:now+3600000,rows:[{time:now,temp:12}]}}};
 const registry=[{id:"TEST-LOCAL",city:"Тестовый город",name:"Тестовая поверхность",address:"Тестовый адрес",type:"Тест",az:null,lat:40,lon:70,w:448,h:1344,point},{id:"TEST-UNSUPPORTED",city:"Тестовый город",name:"Другой формат",address:"Тестовый адрес",type:"Тест",az:null,lat:40,lon:70,w:1344,h:448,point:"fixture-other"}];
 const sleep=ms=>new Promise(r=>setTimeout(r,ms));
 const go=async hash=>{await page.evaluate(h=>location.hash=h,hash);await page.waitForFunction(h=>location.hash==="#"+h&&document.querySelector("#menu a[aria-current=page]")?.hash==="#"+h,hash)};
 const settled=()=>page.waitForFunction(()=>{const s=Object.fromEntries(telemetrySummary());return ["Активные предпросмотры","Ожидают монтажа","Выполняются запросы монтажа","Подписки времени","Незавершённые загрузки кэша"].every(k=>s[k]===0)},null,{timeout:30000});
 const exact=()=>page.waitForFunction(()=>{const top=document.querySelector(".workspace>header").getBoundingClientRect().bottom,views=[...document.querySelectorAll(".view")];let n=0;for(const v of views){const r=v.getBoundingClientRect(),show=r.width>0&&r.height>0&&r.bottom>top&&r.top<document.documentElement.clientHeight&&r.right>0&&r.left<document.documentElement.clientWidth;if(show)n++;if(!!v.shadowRoot?.querySelector("#stage")!==!!show)return false}return n>0},null,{timeout:30000});
 try{
  await page.route("**/*",r=>new URL(r.request().url()).hostname==="127.0.0.1"?r.continue():r.abort());
  let weatherCalls=0,weatherMode="valid";
  await page.route(weather,async r=>{weatherCalls++;if(weatherMode==="hang"){await sleep(11000);return r.abort().catch(()=>{})}if(weatherMode==="http")return r.fulfill({status:503,body:"unavailable"});if(weatherMode==="malformed")return r.fulfill({json:{schemaVersion:2,locations:{fixture:{status:"ok",rows:{}}}}});return r.fulfill({json:fresh})});
  await page.goto(url+"#overview");await page.waitForFunction(()=>!weatherRefreshPending);
  await page.locator("input[type=file]").setInputFiles({name:"synthetic.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(registry))});
  await page.waitForFunction(()=>typeof demoMode!=="undefined"&&!demoMode&&typeof weatherRefreshPending!=="undefined"&&!weatherRefreshPending);
  await go("widgets");await page.locator(".missing").waitFor();assert.equal(await page.locator(".card").count(),2);assert.equal(await page.locator(".card a.btn").count(),1);
  assert.ok((await page.locator("#summary").innerText()).startsWith("2 поверхностей"));
  await page.waitForFunction(()=>!!document.querySelector(".card.healthy"));
  await go("weather");await settled();weatherMode="malformed";let before=weatherCalls;await page.evaluate(()=>Promise.all([refreshWeather(),refreshWeather(),refreshWeather()]));assert.equal(weatherCalls,before+1);
  assert.ok((await page.locator("#weatherPage").innerText()).includes("12.0 °C"));assert.ok((await page.locator("#weatherPage").innerText()).includes("последние полученные данные"));
  weatherMode="http";await page.evaluate(()=>refreshWeather());assert.ok((await page.locator("#weatherPage").innerText()).includes("12.0 °C"));
  weatherMode="hang";const start=Date.now();await page.evaluate(()=>refreshWeather());assert.ok(Date.now()-start>=9500&&Date.now()-start<15000,"weather deadline");
  weatherMode="valid";await page.evaluate(()=>refreshWeather());assert.ok(!(await page.locator("#weatherPage").innerText()).includes("не обновился"));
  await go("configurator");assert.equal(await page.locator("#cfgSurface option").count(),1);
  await page.locator("input[type=file]").setInputFiles({name:"invalid.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify([registry[0],registry[0]]))});
  await page.waitForFunction(()=>document.querySelector("header").textContent.includes("Ошибка импорта"));assert.equal(await page.locator("#cfgSurface option").count(),1);
  await page.getByRole("button",{name:"Сбросить реестр"}).click();await page.waitForFunction(()=>typeof demoMode!=="undefined"&&demoMode&&typeof weatherRefreshPending!=="undefined"&&!weatherRefreshPending);
  await go("overview");assert.ok((await page.locator("#overviewAlerts").innerText()).includes("Демонстрационный реестр"));
  let failActions=true;await page.route(actions,r=>failActions?r.fulfill({status:503,body:"unavailable"}):r.fulfill({json:{workflow_runs:[]}}));
  await go("automation");await page.waitForFunction(()=>document.querySelector("#actionstate").textContent.includes("недоступна"));
  failActions=false;await page.locator("#actionrefresh").click();await page.waitForFunction(()=>document.querySelector("#actionstate").textContent==="Нет запусков");
  let failLab=true;await page.route("**/staging/console/dashboard/lab-native.js?*",r=>failLab?r.abort():r.continue());
  await go("laboratory");await page.locator("#labLinks a").first().click();await page.waitForFunction(()=>document.querySelector("#labEmbed").textContent.includes("Не удалось загрузить"));
  failLab=false;await page.locator("#labLinks a").first().click();await page.locator(".lab-grid").waitFor();await page.waitForFunction(()=>!!document.querySelector("#labEmbed .native-preview")?.shadowRoot?.querySelector("#stage"));
  await go("diagnostics");await settled();
  // Cold template failure must be visible, then a reload restores the existing matrix.
  let failTemplate=true;await page.route("**/staging/console/widgets/*/atmosphere/index.html?*",r=>failTemplate?r.fulfill({status:503,body:"unavailable"}):r.continue());
  await page.goto(url+"#widgets");await page.waitForFunction(()=>[...document.querySelectorAll(".view")].some(v=>(v.shadowRoot||v).textContent.includes("Ошибка предпросмотра")));
  failTemplate=false;await page.reload();await exact();await go("diagnostics");await settled();
  console.log("FAULT_ACCEPTANCE PASS: malformed/HTTP/hanging weather, last-known snapshot, dedup, invalid import, unsupported format, Actions retry, lab retry, template error/reload");
  // Warm all common paths first, then sample identical idle states after GC.
  const cdp=await context.newCDPSession(page);await cdp.send("Performance.enable");
  async function metrics(){await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));await cdp.send("HeapProfiler.collectGarbage");const m=Object.fromEntries((await cdp.send("Performance.getMetrics")).metrics.map(x=>[x.name,x.value]));return {heap:m.JSHeapUsedSize,nodes:m.Nodes,listeners:m.JSEventListeners,taskMs:Math.round(m.TaskDuration*1000),scriptMs:Math.round(m.ScriptDuration*1000),...await page.evaluate(()=>{const s=Object.fromEntries(telemetrySummary());return {active:s["Активные предпросмотры"],pending:s["Выполняются запросы монтажа"],cache:s["Кэш конфигураций"],subscriptions:s["Подписки времени"],mounts:s["Успешные монтажи"],errors:s["Ошибки монтажа"],p95:s["Монтаж p95"]}})}}
  let peakCanvas=0,peakActive=0;
  async function raster(){const r=await page.evaluate(()=>{const a=[...document.querySelectorAll(".view")].map(v=>v.shadowRoot?.querySelector("#sky")).filter(Boolean);return {n:a.length,pixels:a.reduce((n,c)=>n+c.width*c.height,0)}});peakCanvas=Math.max(peakCanvas,r.pixels);peakActive=Math.max(peakActive,r.n)}
  async function cycle(i){await go("widgets");await page.selectOption("#groupPrimary","city");await page.selectOption("#groupSecondary","resolution");if(await page.locator("#expandGroups").isEnabled())await page.locator("#expandGroups").click();await page.evaluate(()=>scrollTo(0,0));await exact();await raster();await page.locator(".view").last().scrollIntoViewIfNeeded();await exact();await raster();await page.locator("#collapseGroups").click();await settled();await go("laboratory");await page.locator("#labLinks a").nth(i%6).click();await page.locator(".lab-grid").waitFor();await page.waitForFunction(()=>!!document.querySelector("#labEmbed .native-preview")?.shadowRoot?.querySelector("#stage"));await go("configurator");await page.locator("#cfgOpen").click();await page.locator("#cfgEmbed .native-preview").scrollIntoViewIfNeeded();await page.waitForFunction(()=>!!document.querySelector("#cfgEmbed .native-preview")?.shadowRoot?.querySelector("#stage"));await go("diagnostics");await settled();assert.equal(await page.locator("iframe").count(),0)}
  for(let i=0;i<6;i++)await cycle(i);
  const baseline=await metrics(),samples=[],began=Date.now(),duration=180000;let cycles=0;
  do{await cycle(cycles);cycles++;if(cycles%6===0)samples.push(await metrics());if(Date.now()-began<duration)await sleep(500)}while(Date.now()-began<duration||cycles<24);
  const end=await metrics();samples.push(end);
  console.log("SOAK_PROFILE "+JSON.stringify({durationMs:Date.now()-began,cycles,peakActive,peakCanvas,baseline,samples,end}));
  assert.ok(samples.every(s=>s.active===0&&s.pending===0&&s.subscriptions===0&&s.cache<=48&&s.errors===0),"unreleased or unbounded resources");
  assert.ok(end.heap<=baseline.heap+8*1024*1024,"post-GC heap grew >8 MiB");assert.ok(end.nodes<=baseline.nodes+1500,"DOM growth");assert.ok(end.listeners<=baseline.listeners+150,"listener growth");
  assert.deepEqual(errors,[]);
 }finally{await context.close()}
};
