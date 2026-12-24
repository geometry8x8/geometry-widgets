/* Preview UX and 1000-surface capacity test. Synthetic data and isolated routes. */
const assert=require("node:assert/strict");
module.exports=async function widgetMatrix(browser,site){
 const context=await browser.newContext({viewport:{width:1920,height:1080}}),page=await context.newPage(),errors=[],requests=[];
 page.on("pageerror",e=>errors.push(e.message));page.on("request",r=>requests.push(r.url()));
 const base=new URL("staging/console/dashboard/",site).href;
 await page.route("**/*",r=>new URL(r.request().url()).hostname==="127.0.0.1"?r.continue():r.abort());
 const now=Date.now();
 await page.route("https://raw.githubusercontent.com/geometry8x8/geometry-widgets/weather-data/weather-points.json",r=>r.fulfill({json:{schemaVersion:2,locations:{}}}));
 const go=hash=>page.evaluate(h=>location.hash=h,hash);
 const count=()=>page.locator("#main .card").count();
 const exact=()=>page.waitForFunction(()=>{
   const top=document.querySelector(".workspace>header").getBoundingClientRect().bottom,views=[...document.querySelectorAll("#main .view")];
   let active=0;
   for(const v of views){if(v.closest(".card").dataset.preview==="unsupported")continue;const r=v.getBoundingClientRect(),visible=r.height>0&&r.width>0&&r.bottom>top&&r.top<document.documentElement.clientHeight&&r.right>0&&r.left<document.documentElement.clientWidth;if(visible)active++;if(!!v.shadowRoot?.querySelector("#stage")!==visible)return false}
   return active>0&&matrixManager.stats().active===active;
 },null,{timeout:30000});
 try{
  await page.goto(base+"#widgets");await exact();assert.equal(await count(),37);assert.equal(await page.locator("#matrixTotal").innerText(),"37");assert.equal(await page.locator("#matrixActive").count(),0);assert.equal(await page.locator(".wm-metric").count(),3);assert.equal(await page.locator("#env option:checked").textContent(),"Тестовая среда");
  assert.ok(await page.evaluate(()=>[...document.querySelectorAll(".card")].every(c=>{let v=c.querySelector(".view"),r=v.getBoundingClientRect(),[w,h]=v.style.getPropertyValue("--ratio").split("/").map(Number);return Math.abs(r.width/r.height-w/h)<.01})));
  assert.equal(await page.locator("#main textarea").count(),0);
  assert.equal(await page.locator("#summary").innerText(),"37");assert.equal(await page.locator("#matrixSelectionDetail").innerText(),"37 карточек");
  assert.equal(await page.locator("#matrixSettings").getAttribute("aria-expanded"),"false");assert.equal(await page.locator("#matrixAdvanced").isVisible(),false);assert.equal(await page.locator("#clearFilters").isVisible(),false);
  await page.locator("#matrixSettings").click();assert.equal(await page.locator("#matrixAdvanced").isVisible(),true);
  await page.locator("#compact").check();await page.waitForFunction(()=>matrixManager.stats().active===0);
  await page.locator("#compact").uncheck();await page.locator("#env").focus();await page.keyboard.press("Escape");assert.equal(await page.locator("#matrixSettings").getAttribute("aria-expanded"),"false");assert.equal(await page.locator("#matrixAdvanced").isVisible(),false);await exact();
  // Russian status fits alongside the preview link at default scale.
  assert.ok(await page.evaluate(()=>[...document.querySelectorAll('.card[data-preview=active]')].every(c=>{const s=c.querySelector('.preview-status'),a=c.querySelector('.preview-footer a');return s.textContent==="Запущен"&&Math.abs(s.getBoundingClientRect().top+s.offsetHeight/2-a.getBoundingClientRect().top-a.offsetHeight/2)<3})));
  const desktopTools=await page.locator("#widgetTools").boundingBox();console.log("WIDGET_TOOLBAR_LAYOUT",JSON.stringify(await page.evaluate(()=>Object.fromEntries(["#widgetTools",".wm-overview",".wm-panel",".preview-controls",".matrix-group-tools",".wm-scale"].map(s=>{const r=document.querySelector(s).getBoundingClientRect();return [s,{w:r.width,h:r.height}]})))));assert.ok(desktopTools.height<=200,"desktop toolbar too tall: "+desktopTools.height);

  const details=page.locator("#main .linkbox").first();await details.locator("summary").click();await details.locator("textarea").first().waitFor();assert.equal(await details.locator("textarea").count(),3);
  await details.locator("summary").click();await page.waitForFunction(()=>!document.querySelector("#main textarea"));
  await page.locator("#q").fill("Бишкек");await page.waitForFunction(()=>document.querySelectorAll("#main .card").length===23);await page.locator("#clearFilters").click();assert.equal(await count(),37);assert.equal(await page.locator("#clearFilters").isVisible(),false);
  const size=page.locator("#size");await size.evaluate(e=>{e.value="112";e.dispatchEvent(new Event("input"))});await page.evaluate(()=>scrollTo(0,0));await exact();assert.equal(await page.locator("#sizeValue").innerText(),"112 px");
  for(const [width,height] of [[1440,900],[1024,768],[390,844]]){await page.setViewportSize({width,height});await page.evaluate(()=>scrollTo(0,0));if(width===390)await page.locator("#main .view").first().scrollIntoViewIfNeeded();await exact();assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"matrix overflow "+width);assert.ok(await page.evaluate(()=>{const controls=[...document.querySelectorAll("#widgetTools button:not([hidden]),#widgetTools input,#widgetTools select")].filter(e=>e.getClientRects().length);return controls.every(e=>{const b=e.getBoundingClientRect();return b.left>=0&&b.right<=document.documentElement.clientWidth+1&&b.width>0&&b.height>0})}),"toolbar control clipped "+width)}
  await page.locator("#theme").click();assert.equal(await page.locator("html").getAttribute("data-theme"),"light");await page.locator("#theme").click();await page.setViewportSize({width:1920,height:1080});
  // 20 cities, 1000 unique records; no real data or external provider requests.
  const registry=Array.from({length:1000},(_,i)=>({id:"SYNTH-"+i,name:"Synthetic "+i,address:"Fixture",city:"City-"+(i%20),type:i%2?"roof":"wall",point:"point-"+i,lat:40,lon:70,az:null,w:i%100===0?1344:i%2?448:480,h:i%100===0?448:i%2?1344:1200}));
  const t=Date.now();await page.locator("input[type=file]").setInputFiles({name:"scale.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(registry))});
  await page.waitForFunction(()=>typeof demoMode!=="undefined"&&!demoMode&&document.querySelectorAll("#main .card").length===1000);await exact();
  const elapsed=Date.now()-t;
  assert.equal(await page.locator("#city option").count(),21);assert.equal(await page.locator("#matrixTotal").innerText(),"1000");assert.equal(await page.locator("#main textarea").count(),0);
  assert.equal(await page.locator("#main iframe").count(),0);assert.ok(!requests.some(u=>u.includes("/lab-native.js")||u.includes("/actions/workflows/")));
  await page.selectOption("#surfaceFilter","roof");assert.equal(await count(),500);await page.selectOption("#city","City-1");assert.equal(await count(),50);
  await page.locator("#clearFilters").click();await page.selectOption("#previewFilter","unsupported");assert.equal(await count(),10);assert.equal(await page.locator("#main .missing").count(),10);await page.locator("#clearFilters").click();
  await page.selectOption("#groupPrimary","city");await page.selectOption("#groupSecondary","resolution");assert.equal(await page.locator('.matrix-group[data-level="1"]').count(),20);
  await page.locator("#collapseGroups").click();await page.waitForFunction(()=>matrixManager.stats().active===0&&matrixManager.stats().pending===0);
  await page.locator("#expandGroups").click();await page.evaluate(()=>scrollTo(0,0));await exact();
  const cdp=await context.newCDPSession(page);await cdp.send("Performance.enable");await cdp.send("HeapProfiler.collectGarbage");const metrics=Object.fromEntries((await cdp.send("Performance.getMetrics")).metrics.map(x=>[x.name,x.value]));const before=await page.evaluate(()=>({registered:matrixManager.stats().registered,active:matrixManager.stats().active,canvas:[...document.querySelectorAll(".view")].filter(v=>v.shadowRoot?.querySelector("#sky")).length}));
  assert.equal(before.registered,990);assert.ok(before.active>0&&before.active<100);assert.equal(before.active,before.canvas);
  await page.locator("#main .view").last().scrollIntoViewIfNeeded();await exact();await page.locator("#main .view").first().scrollIntoViewIfNeeded();await exact();
  await go("overview");await page.waitForFunction(()=>!document.querySelector("#main .view")&&telemetry.pending===0&&Object.fromEntries(telemetrySummary())["Подписки времени"]===0);
  // Cold failure produces a real error; manual re-load after recovery clears/retries.
  let fail=true;await page.route("**/staging/console/widgets/*/atmosphere/index.html?*",r=>fail?r.fulfill({status:503,body:"unavailable"}):r.continue());
  await page.goto(base+"?fault=1#widgets");await page.waitForFunction(()=>Number(document.querySelector("#matrixErrors")?.textContent)>0);
  await page.selectOption("#previewFilter","error");assert.ok(await count()>0);
  fail=false;await page.locator("#clearFilters").click();await page.locator("#reload").click();await exact();assert.equal(await page.locator("#matrixErrors").innerText(),"0");
  assert.deepEqual(errors,[]);
  console.log("WIDGET_MATRIX_ACCEPTANCE PASS: "+JSON.stringify({surfaces:1000,cities:20,registered:before.registered,active:before.active,canvas:before.canvas,heap:metrics.JSHeapUsedSize,nodes:metrics.Nodes,listeners:metrics.JSEventListeners,importReadyMs:elapsed}));
 }finally{await context.close()}
};
