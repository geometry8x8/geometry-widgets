const assert=require("node:assert/strict");
module.exports=async function testGeometry(browser,site){
 const page=await browser.newPage({viewport:{width:1440,height:900}});
 try{
  await page.route("**/*",r=>new URL(r.request().url()).hostname==="127.0.0.1"?r.continue():r.abort());
  const target=new URL("staging/console/dashboard/#widgets",site);await page.goto(target.href);
  const formats=["448x1344","480x1200","480x1440"];
  const inventory=formats.map((f,i)=>{const [w,h]=f.split("x").map(Number);return {id:"GEOMETRY-TEST-"+i,city:"Тест",name:"Формат "+f,address:"Тестовая поверхность",type:"Тест",az:null,lat:40,lon:70,w,h,point:"geometry-"+i}});
  await page.locator('input[type=file]').setInputFiles({name:"geometry-fixture.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(inventory))});
  await page.waitForFunction(()=>document.querySelector("header").innerText.includes("Реестр загружен локально"));
  async function verify(host,format){
   await host.scrollIntoViewIfNeeded();
   await host.evaluate(e=>new Promise((resolve,reject)=>{let n=0;const t=setInterval(()=>{const s=e.shadowRoot?.querySelector("#stage");if(s&&s.style.getPropertyValue("--zoom")){clearInterval(t);resolve()}else if(++n>150){clearInterval(t);reject(Error("Preview mount timeout"))}},100)}));
   const g=await host.evaluate(e=>{
    const root=e.shadowRoot,s=root.querySelector("#stage"),b=root.querySelector("#brand"),m=root.querySelector("#main");
    const sr=s.getBoundingClientRect(),br=b.getBoundingClientRect(),mr=m.getBoundingClientRect(),hr=e.getBoundingClientRect();
    const css=getComputedStyle(s);return {frameImage:css.backgroundImage,frameSize:css.backgroundSize,framePosition:css.backgroundPosition,frameRepeat:css.backgroundRepeat,kind:e.dataset.surfaceGeometry,stageCount:root.querySelectorAll("#stage").length,stageWidth:s.offsetWidth,stageHeight:s.offsetHeight,brand:b.offsetHeight,main:m.offsetHeight,scale:sr.width/s.offsetWidth,gap:mr.top-br.bottom,top:br.top, bottom:mr.bottom,hostTop:hr.top,hostBottom:hr.bottom,iframes:document.querySelectorAll("iframe").length};
   });
   const [w,h]=format.split("x").map(Number),split=format==="448x1344";
   assert.equal(g.kind,split?"logo-plus":"led");
   assert.equal(g.stageCount,1);assert.equal(g.iframes,0);
   assert.equal(g.stageWidth,w);assert.equal(g.brand+g.main,h);assert.equal(g.stageHeight,h+(split?32:0));
   if(split){assert.equal(g.brand,192);assert.equal(g.main,1152);assert.equal(g.frameSize,"18px 32px, 18px 32px");assert.equal(g.framePosition,"56px 192px, 374px 192px");assert.match(g.frameImage,/linear-gradient.*linear-gradient/);assert.match(g.frameRepeat,/^no-repeat(, no-repeat)?$/)}else{assert.equal(g.frameImage,"none")}
   assert.ok(g.scale>0);assert.ok(Math.abs(g.gap-(split?32*g.scale:0))<1.5,JSON.stringify(g));
   assert.ok(g.top>=g.hostTop-1.5&&g.bottom<=g.hostBottom+1.5,JSON.stringify(g));
  }
  for(const theme of ["dark","light"]){
   const switchTheme=page.getByRole("button",{name:theme==="light"?"Включить светлую тему":"Включить тёмную тему"});if(await switchTheme.count())await switchTheme.click();
   for(const f of formats){
   await page.selectOption("#fmt",f);
   const host=page.locator(".view").first();await verify(host,f);
   await page.locator(".card a.btn").first().click();
   await page.waitForFunction(()=>location.hash==="#configurator");
   await verify(page.locator("#cfgEmbed .native-preview"),f);
   await page.evaluate(()=>location.hash="laboratory");
   await page.selectOption("#labFormat",f);
   await page.locator("#labLinks a").first().click();
   await verify(page.locator("#labEmbed .native-preview"),f);
   await page.evaluate(()=>location.hash="widgets");
  }
  }
  console.log("PASS geometry: 3 formats × matrix/configurator/laboratory × 2 themes; symmetric CSS frame only on Logo+, one native stage, no clipping");
 }finally{await page.close()}
};
if(require.main===module){(async()=>{const {chromium}=require("playwright");const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{})});try{await module.exports(browser,process.env.DCE_SITE_URL||"http://127.0.0.1:8765/geometry-widgets/")}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1})}
