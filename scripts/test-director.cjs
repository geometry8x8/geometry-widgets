"use strict";
const assert=require("node:assert/strict");
const crypto=require("node:crypto");
const {chromium}=require("playwright");
const {registry,credentials,create}=require("../director/server.cjs");
const marker="PRIVATE-FIXTURE-ONLY";
const password=crypto.randomBytes(32).toString("base64url");
const valid=credentials(JSON.stringify({director:crypto.createHash("sha256").update(password).digest("hex")}));
const auth="Basic "+Buffer.from("director:"+password).toString("base64");
const synthetic=Array.from({length:37},(_,i)=>({
  id:marker+"-"+i,city:i<23?"Бишкек":i<35?"Чолпон-Ата":"Балыкчы",
  name:marker+" "+i,address:i===0?"</script><img src=x onerror=alert(1)>":marker,
  type:"Тест",point:"fixture-"+i,lat:40+i/1000,lon:70,az:null,w:448,h:1344
}));
assert.throws(()=>registry("[]"));
assert.throws(()=>registry(JSON.stringify(synthetic.slice(1))));
assert.throws(()=>registry(JSON.stringify(synthetic.map((r,i)=>i? r:{...r,id:"DEMO-001"}))));
assert.throws(()=>registry(JSON.stringify(synthetic.map((r,i)=>i? r:{...r,lat:91}))));
const records=registry(JSON.stringify(synthetic));
(async()=>{
 const server=create({records,users:valid,localTest:true});
 await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
 const base="http://127.0.0.1:"+server.address().port;
 let browser;
 try{
  for(const url of ["/","/console/dashboard/","/console/release.json","/console/core/native-host.js","/console/../director/server.cjs"]){
   const denied=await fetch(base+url);
   assert.equal(denied.status,401);
   assert.ok(!(await denied.text()).includes(marker));
  }
  assert.equal((await fetch(base+"/console/dashboard/",{headers:{Authorization:"Basic invalid"}})).status,401);
  const allowed=await fetch(base+"/console/dashboard/",{headers:{Authorization:auth}});
  assert.equal(allowed.status,200);
  assert.match(allowed.headers.get("cache-control"),/no-store/);
  assert.equal(allowed.headers.get("referrer-policy"),"no-referrer");
  assert.equal(allowed.headers.get("cross-origin-resource-policy"),"same-origin");
  const html=await allowed.text();
  assert.ok(html.includes(marker));
  assert.ok(!html.includes("DEMO-001"));
  assert.ok(!html.includes("</script><img src=x"));
  assert.equal((await fetch(base+"/console/dashboard/",{method:"POST",headers:{Authorization:auth}})).status,405);
  for(const url of ["/console/director/server.cjs","/console/docs/PROJECT-STATE.md","/console/dashboard/console-release.json","/console/%2e%2e/director/server.cjs"]){
   assert.equal((await fetch(base+url,{headers:{Authorization:auth}})).status,404);
  }
  console.log("DIRECTOR HTTP PASS: auth, no-store, unsafe paths, malformed inventory and escaping");
  if(process.env.DCE_DIRECTOR_HTTP_ONLY==="1")return;
  browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{})});
  const context=await browser.newContext({viewport:{width:1440,height:900},httpCredentials:{username:"director",password,origin:base}});
  const page=await context.newPage(),errors=[],leaks=[];
  page.on("pageerror",e=>errors.push(e.message));
  await page.route("**/*",r=>{
   const req=r.request(),u=new URL(req.url());
   if(u.origin===base){if(req.url().includes(marker))leaks.push("same-origin route");return r.continue();}
   if([req.url(),req.postData()||"",JSON.stringify(req.headers())].some(v=>v.includes(marker)||v.includes(password)||v.includes(auth)||/lat=40(?:[.&]|$)|lon=70(?:&|$)/.test(v)))leaks.push("external request");
   if(u.pathname.endsWith("/release/approval.json"))return r.fulfill({json:{version:"0.9.2-alpha"}});
   if(u.pathname.endsWith("/staging/release.json"))return r.fulfill({json:{version:"0.13.0-alpha"}});
   if(u.pathname.endsWith("/weather-points.json"))return r.fulfill({json:{schemaVersion:2,locations:{}}});
   if(u.pathname.includes("/actions/workflows/"))return r.fulfill({json:{workflow_runs:[]}});
   return r.abort();
  });
  await page.goto(base+"/console/dashboard/#widgets");
  await page.waitForFunction(()=>document.querySelectorAll(".card").length===37);
  await page.waitForFunction(()=>[...document.querySelectorAll(".view")].some(v=>v.shadowRoot?.querySelector("#stage")));
  assert.ok((await page.locator("header").innerText()).includes("Закрытый рабочий реестр"));
  assert.equal(await page.getByRole("button",{name:"Загрузить реестр JSON"}).count(),0);
  assert.equal(await page.getByRole("button",{name:"Сбросить реестр"}).count(),0);
  assert.equal(await page.locator("iframe").count(),0);
  assert.equal(await page.evaluate(()=>CONSOLE_VERSION),"1.0.0");
  assert.equal(await page.evaluate(()=>demoMode),false);
  assert.equal(await page.evaluate(()=>inventory.length),37);
  assert.ok((await page.locator(".card a.btn").first().getAttribute("href")).startsWith("https://geometry8x8.github.io/geometry-widgets/staging/widgets/"));
  for(const section of ["overview","weather","diagnostics","configurator","laboratory","automation","releases","widgets"]){
   await page.evaluate(h=>location.hash=h,section);
   await page.waitForFunction(h=>document.querySelector("#menu a[aria-current=page]")?.hash==="#"+h,section);
   if(section==="laboratory"){
    await page.locator("#labLinks a").first().click();
    await page.waitForFunction(()=>!!document.querySelector("#labEmbed .native-preview")?.shadowRoot?.querySelector("#stage"));
   }
   if(section==="diagnostics"){
    assert.equal(await page.evaluate(()=>diagModel().registry.mode),"protected");
    assert.ok(!(await page.evaluate(()=>JSON.stringify(diagModel()))).includes(marker));
   }
   if(section==="releases")await page.waitForFunction(()=>document.querySelector("#releaseInfo")?.textContent.includes("1.0.0"));
  }
  const saved=await page.evaluate(()=>JSON.stringify({local:{...localStorage},session:{...sessionStorage}}));
  assert.ok(!saved.includes(marker));
  assert.deepEqual(leaks,[]);
  assert.deepEqual(errors,[]);
  console.log("DIRECTOR ACCEPTANCE PASS: protected 37-record synthetic fixture, eight sections, native preview/lab, no public data transfer, no demo fallback, auth and restricted paths");
  await context.close();
 } finally {
  if(browser)await browser.close();
  await new Promise(resolve=>server.close(resolve));
 }
})().catch(e=>{console.error(e);process.exitCode=1});
