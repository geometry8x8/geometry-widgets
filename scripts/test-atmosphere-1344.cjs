"use strict";
const assert=require("node:assert/strict");
const scenarios=require("../config/test-scenarios.json").scenarios;
const weatherCodes="clearsky fair partlycloudy cloudy fog lightsnow snow heavysnow snowshowers snowandthunder blizzard lightrain rain heavyrain rainshowers heavyrainandthunder drizzle freezingrain lightsleet sleet heavysleet hail heavyhail snowgrains dust sandstorm".split(" ");
module.exports=async function testWideHorizontal(browser,site){
 const context=await browser.newContext({viewport:{width:1344,height:448}}),page=await context.newPage(),errors=[];
 page.on("pageerror",e=>errors.push(e.message));
 const base=new URL("widgets/1344x448/atmosphere/",site);
 const now=Date.now(),rows=Array.from({length:95},(_,i)=>({time:now+(i-4)*3600000,periodHours:1,temp:-30+i%5,symbol:"heavyrainandthunder",wind:4,precip:1}));
 await page.route("**/*",route=>{
  const u=new URL(route.request().url());
  if(u.hostname==="127.0.0.1")return route.continue();
  if(u.hostname==="time.exact-time.eu"||u.hostname==="utctime.app")return route.fulfill({json:{reference:{synced:true},unixtime_ms:now,unix_ms:now}});
  if(u.hostname==="raw.githubusercontent.com")return route.fulfill({json:{schemaVersion:2,provider:"MET Norway",locations:{"42.8295,74.5790,857":{zone:{id:"42.8295,74.5790,857"},status:"ok",updated:now-120000,checkedAt:now-60000,rows}}}});
  return route.abort();
 });
 // Check CSS-rendered rectangles (not a screenshot or physical LED acceptance).
 async function measure(hostSelector,logoTone,caseName,live=false){
  const g=await page.evaluate(({hostSelector})=>{
   const root=hostSelector?document.querySelector(hostSelector)?.shadowRoot:document;
   if(!root)return null;
   const el=id=>root.querySelector("#"+id),rect=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,bottom:r.bottom,w:r.width,h:r.height}},visible=e=>!!e&&getComputedStyle(e).display!=="none"&&e.getBoundingClientRect().width>0;
   const s=el("stage"),b=el("brand"),m=el("main"),l=el("logo"),forecast=el("forecast"),r=[...forecast.querySelectorAll(".row")];
   const ids=["location","clock","date","temp","condition","icon","count","forecast","source"].filter(id=>visible(el(id)));
   const bounds=Object.fromEntries(ids.map(id=>[id,rect(el(id))]));
   const textBounds=id=>{const range=document.createRange();range.selectNodeContents(el(id));return rect(range)};
   return {stage:rect(s),brand:rect(b),main:rect(m),brandW:b.offsetWidth,mainW:m.offsetWidth,stageW:s.offsetWidth,stageH:s.offsetHeight,logo:rect(l),logoSrc:l.currentSrc,logoLoaded:l.complete&&l.naturalWidth>0,logoLight:b.classList.contains("light"),credit:getComputedStyle(el("assetCredit")).display,rows:r.map(e=>({box:rect(e),children:[...e.children].filter(visible).map(rect)})),separator:getComputedStyle(r[1],"::before").top,bounds,text:Object.fromEntries(["temp","condition","date"].filter(id=>ids.includes(id)).map(id=>[id,textBounds(id)])),countdown:m.getAttribute("data-countdown"),provider:el("sourceLink").textContent,sourceTime:el("sourceTime").textContent,sourcePrefix:getComputedStyle(el("sourceTime"),"::before").content,ifs:document.querySelectorAll("iframe").length};
  },{hostSelector});
  assert.ok(g,caseName); const fail=(x,msg)=>assert.ok(x,caseName+" "+msg+" "+JSON.stringify(g));
  const inside=(a,b,t=1.8)=>a.x>=b.x-t&&a.y>=b.y-t&&a.right<=b.right+t&&a.bottom<=b.bottom+t;
  const separate=(a,b,t=1.8)=>a.right<=b.x+t||b.right<=a.x+t||a.bottom<=b.y+t||b.bottom<=a.y+t;
  assert.equal(g.stageW,1344,caseName);assert.equal(g.stageH,448,caseName);assert.equal(g.brandW,192);assert.equal(g.mainW,1152);
  fail(Math.abs(g.brand.right-g.main.x)<1.5&&Math.abs(g.brand.h-g.main.h)<1.5,"side by side");
  fail(g.logoLoaded&&g.logoSrc.endsWith(logoTone==="light"?"/logo-dark.svg":"/logo-white.svg"),"original vertical logo");
  assert.equal(g.logoLight,logoTone==="light");assert.equal(g.credit,"none");assert.equal(g.ifs,0);
  fail(inside(g.logo,g.brand)&&g.logo.x>g.brand.x&&g.logo.right<g.brand.right,"logo margins");
  const scale=g.stage.w/g.stageW;const b=g.bounds;for(const [id,box] of Object.entries(b))fail(inside(box,g.main),id+" outside main");
  for(const [id,box] of Object.entries(g.text)){
   // Chromium Range includes font ascender/descender beyond line-height;
   // check the horizontal allocation and actual ink envelope vs other content.
   fail(box.x>=b[id].x-1.8&&box.right<=b[id].right+1.8&&inside(box,g.main),id+" text clipped");
   if(id==="temp"){if(b.condition)fail(separate(box,b.condition),"temperature text overlaps condition");if(b.icon)fail(separate(box,b.icon),"temperature text overlaps icon")}
  }
  for(const [a,c] of [["clock","temp"],["clock","condition"],["temp","icon"],["temp","condition"],["condition","forecast"],["date","forecast"],["count","forecast"],["forecast","source"]])if(b[a]&&b[c])fail(separate(b[a],b[c]),a+" overlaps "+c);
  if(b.forecast){
   for(const row of g.rows){for(const child of row.children)fail(inside(child,row.box),"forecast overflow");for(let i=1;i<row.children.length;i++)fail(separate(row.children[i-1],row.children[i]),"forecast children overlap")}
   if(g.countdown==="no"){fail(Number.parseFloat(g.separator)===14,"forecast dividers touch");fail(Math.abs(g.rows[0].box.y-g.rows[1].box.y)<1.5,"forecast not horizontal");}
  }
  fail(!!b.source&&/MET Norway/i.test(g.provider),"provider absent");fail(b.source.right>g.main.right-g.main.w/3&&b.source.bottom>g.main.bottom-22*scale,"provider position");
  if(live)fail(/Обновлено/.test(g.sourceTime),"live freshness absent");
  else fail(!g.sourceTime&&/Демо/.test(g.sourcePrefix),"demo source must not imply freshness");
  if(b.forecast)fail(b.forecast.bottom>g.main.bottom-34*scale,"forecast lower gap");
  if(b.count){fail(b.count.h/scale>=130,"countdown size");fail(separate(b.count,b.source),"countdown overlaps provider");}
 }
 async function open(params,name,live=false){
  const q=new URLSearchParams({tz:"Asia/Bishkek",location:"Орто-Сай",at:"2027-01-20T06:00:00Z",clock:"segment",logoTone:"dark",...params});
  if(!live)q.set("preview","1");else q.delete("at");
  await page.goto(base.href+"?"+q);
  await page.waitForFunction(()=>{const l=document.querySelector("#logo");return l.complete&&l.naturalWidth>0&&!document.querySelector("#weather").classList.contains("hidden")&&!document.querySelector("#forecast").classList.contains("hidden")&&document.querySelector("#clock").innerText!=="--:--"},null,{timeout:12000});
  await measure(null,q.get("logoTone"),name,live);
 }
 try{
  for(const [i,s] of scenarios.filter(s=>s.mode==="demo").entries())await open({...s.params,logoTone:i%2?"light":"dark"},s.id);
  for(const [i,weather] of weatherCodes.entries())await open({weather,clock:["segment","modern","cinematic","technical","minimal"][i%5],light:i%2?"night":"day"},weather);
  await open({lat:"42.829518",lon:"74.579048",alt:"857",weather:"heavyrainandthunder"},"live fixture with provider",true);
  // A direct widget must also fit a smaller browser viewport without distortion.
  await page.setViewportSize({width:672,height:224});
  await open({weather:"snow",at:"2026-12-28T16:00:00Z"},"half-scale preview");
  if(process.env.DCE_SCREENSHOT) {
    await page.setViewportSize({width:1344,height:448});
    await open({weather:"heavysnow",at:"2026-12-28T16:00:00Z",light:"night"},"holiday screenshot");
    await page.screenshot({path:process.env.DCE_SCREENSHOT+"-holiday.png"});
    await open({weather:"clearsky",at:"2027-01-20T06:00:00Z",light:"day",logoTone:"light"},"ordinary screenshot");
    await page.screenshot({path:process.env.DCE_SCREENSHOT+"-ordinary.png"});
  }
  assert.deepEqual(errors,[]);
  console.log("PASS 1344x448 layout: "+scenarios.filter(s=>s.mode==="demo").length+" demo scenarios, "+weatherCodes.length+" weather codes, five clocks, two original SVGs, live fixture/provider, half-scale viewport; direct staging candidate only.");
 }finally{await context.close()}
};
if(require.main===module)(async()=>{const {chromium}=require("playwright"),browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{})});try{const site=process.env.DCE_SITE_URL||"http://127.0.0.1:8765/";await module.exports(browser,site);if(require("node:fs").existsSync(__dirname+"/test-atmosphere-1920.cjs"))await require("./test-atmosphere-1920.cjs")(browser,site)}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
