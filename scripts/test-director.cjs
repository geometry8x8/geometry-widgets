"use strict";
const assert=require("node:assert/strict"),crypto=require("node:crypto"),{chromium}=require("playwright");
const expectedVersion=require("../dashboard/director-console-release.json").version;
const marker="PRIVATE-SYNTHETIC-ONLY",key=crypto.randomBytes(32),iv=crypto.randomBytes(12),token=key.toString("base64url");
const records=Array.from({length:37},(_,i)=>({id:marker+"-"+i,city:i<23?"Бишкек":i<35?"Чолпон-Ата":"Балыкчы",name:marker+" "+i,address:marker,type:"Тест",point:"fixture-"+i,lat:40+i/1000,lon:70,az:null,w:i===0?720:(i===15||i===16)?1344:448,h:i===0?360:(i===15||i===16)?448:1344}));
const cipher=crypto.createCipheriv("aes-256-gcm",key,iv);cipher.setAAD(Buffer.from("DCE Director Registry v1"));
const fixture={schemaVersion:1,algorithm:"AES-256-GCM",iv:iv.toString("base64url"),ciphertext:Buffer.concat([cipher.update(JSON.stringify(records)),cipher.final(),cipher.getAuthTag()]).toString("base64url")};
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{})});
 try{
  const context=await browser.newContext({viewport:{width:1440,height:900}}),page=await context.newPage(),errors=[],leaks=[],wideRequests=[];
  const site=process.env.DCE_SITE_URL||"http://127.0.0.1:8765/geometry-widgets/";
  const url=new URL("console/dashboard/",site).href,origin=new URL(site).origin;
  page.on("pageerror",e=>errors.push(e.message));
  await page.route("**/*",r=>{
   const req=r.request(),u=new URL(req.url());
   if(/1344x448\/atmosphere\/(index\.html|layout\.css)$/.test(u.pathname))wideRequests.push(u);
   if([req.url(),req.postData()||"",JSON.stringify(req.headers())].some(v=>v.includes(marker)||v.includes(token)||/lat=40(?:[.&]|$)|lon=70(?:&|$)/.test(v)))leaks.push("request");
   if(u.pathname.endsWith("/director-registry.enc.json"))return r.fulfill({json:fixture});
   if(u.origin===origin)return r.continue();
   if(u.pathname.endsWith("/release/approval.json"))return r.fulfill({json:{version:"0.9.2-alpha"}});
   if(u.pathname.endsWith("/staging/release.json"))return r.fulfill({json:{version:"0.13.0-alpha"}});
   if(u.pathname.endsWith("/weather-points.json"))return r.fulfill({json:{schemaVersion:2,locations:{}}});
   if(u.pathname.includes("/actions/workflows/"))return r.fulfill({json:{workflow_runs:[]}});
   return r.abort();
  });
  for(const suffix of ["#widgets","#widgets?key="+crypto.randomBytes(32).toString("base64url")]){
   await page.goto(url+suffix);await page.reload();await page.getByText("Закрытый реестр недоступен.",{exact:false}).waitFor();
   assert.equal(await page.locator(".card").count(),0);
  }
  await page.goto(url+"#widgets?key="+token);await page.reload();
  await page.waitForFunction(()=>document.querySelectorAll(".card").length===37);
  await page.waitForFunction(()=>[...document.querySelectorAll(".view")].some(v=>v.shadowRoot?.querySelector("#stage")));
  assert.ok((await page.locator("header").innerText()).includes("Закрытый рабочий реестр"));
  assert.equal(await page.getByRole("button",{name:"Загрузить реестр JSON"}).count(),0);
  assert.equal(await page.getByRole("button",{name:"Сбросить реестр"}).count(),0);
  assert.equal(await page.locator("iframe").count(),0);
  assert.equal(await page.evaluate(()=>CONSOLE_VERSION),expectedVersion);
  assert.equal(await page.evaluate(()=>CONSOLE_RUNTIME),require("../dashboard/director-console-release.json").runtimeVersion);
  assert.equal(await page.evaluate(()=>demoMode),false);
  assert.ok(await page.evaluate(()=>[...document.querySelectorAll(".view")].some(v=>{const s=v.shadowRoot?.querySelector("#stage");return s&&v.dataset.surfaceGeometry==="logo-plus"&&getComputedStyle(s).backgroundSize==="18px 32px, 18px 32px"})));
  await page.selectOption("#fmt","1344x448");assert.equal(await page.locator("#main .card").count(),2);
  await page.waitForFunction(()=>[...document.querySelectorAll("#main .view")].every(v=>v.shadowRoot?.querySelector("#stage")?.offsetWidth===1344));
  assert.ok(await page.evaluate(()=>[...document.querySelectorAll("#main .view")].every(v=>v.shadowRoot.querySelector("#stage").offsetHeight===448&&v.shadowRoot.querySelector("#brand").offsetWidth===192&&v.shadowRoot.querySelector("#main").offsetWidth===1152&&v.dataset.surfaceGeometry==="led")));
  for(const asset of ["index.html","layout.css"]){const matches=wideRequests.filter(u=>u.pathname.endsWith("/"+asset));assert.ok(matches.length&&matches.every(u=>u.searchParams.get("v")===expectedVersion),"stale wide "+asset)}
  await page.selectOption("#fmt","");
  for(const section of ["overview","weather","diagnostics","configurator","laboratory","automation","releases","widgets"]){
   await page.evaluate(h=>location.hash=h,section);
   await page.waitForFunction(h=>document.querySelector("#menu a[aria-current=page]")?.hash==="#"+h,section);
   assert.ok(page.url().endsWith("?key="+token));
   if(section==="laboratory"){
    await page.locator("#labLinks a").first().click();
    await page.waitForFunction(()=>!!document.querySelector("#labEmbed .native-preview")?.shadowRoot?.querySelector("#stage"));
   }
   if(section==="configurator"){
    await page.locator("#cfgSearch").fill(marker+"-0");
    await page.locator("#cfgSurface").selectOption(marker+"-0");
    await page.selectOption("#cfgEnv","");
    const production=new URL(await page.locator("#cfgURL").inputValue());
    assert.ok(production.pathname.endsWith("/production/widgets/720x360/atmosphere/"));
    assert.equal(production.searchParams.get("preview"),null);
    assert.ok(!(await page.locator("#cfgProgram").inputValue()).startsWith("STG-"));
    await page.selectOption("#cfgEnv","staging/");
    const staging=new URL(await page.locator("#cfgURL").inputValue());
    assert.ok(staging.pathname.endsWith("/staging/console/widgets/720x360/atmosphere/"));
    assert.ok((await page.locator("#cfgProgram").inputValue()).startsWith("STG-"));
    await page.locator("#cfgSearch").fill(marker+"-15");await page.locator("#cfgSurface").selectOption(marker+"-15");
    await page.selectOption("#cfgEnv","");const wideProduction=new URL(await page.locator("#cfgURL").inputValue());assert.ok(wideProduction.pathname.endsWith("/production/widgets/1344x448/atmosphere/"));assert.equal(wideProduction.searchParams.get("location"),"Бишкек");assert.equal(wideProduction.searchParams.get("preview"),null);assert.ok(!(await page.locator("#cfgProgram").inputValue()).startsWith("STG-"));
    await page.selectOption("#cfgEnv","staging/");const wideStaging=new URL(await page.locator("#cfgURL").inputValue());assert.ok(wideStaging.pathname.endsWith("/staging/console/widgets/1344x448/atmosphere/"));assert.ok((await page.locator("#cfgProgram").inputValue()).startsWith("STG-"));
    await page.locator("#cfgSearch").fill("");
   }
   if(section==="diagnostics"){
    assert.equal(await page.evaluate(()=>diagModel().registry.mode),"protected");
    assert.ok(!(await page.evaluate(()=>JSON.stringify(diagModel()))).includes(marker));
   }
   if(section==="releases")await page.waitForFunction(v=>document.querySelector("#releaseInfo")?.textContent.includes(v),expectedVersion);
  }
  await page.reload();await page.waitForFunction(()=>document.querySelectorAll(".card").length===37);
  const saved=await page.evaluate(()=>JSON.stringify({local:{...localStorage},session:{...sessionStorage}}));
  assert.ok(!saved.includes(marker)&&!saved.includes(token));
  assert.deepEqual(leaks,[]);assert.deepEqual(errors,[]);
  console.log("DIRECTOR LINK PASS: valid encrypted registry 37, invalid/missing key fail closed, eight sections, native preview/lab, no secret in requests/storage, reload");
  await context.close();
 }finally{await browser.close();}
})().catch(e=>{console.error(e.message.replaceAll(token,"[redacted]"));process.exitCode=1});
