"use strict";
const assert=require("node:assert/strict");
module.exports=async function testNewYear24h(browser,site){
 const context=await browser.newContext({viewport:{width:1344,height:1344}}),page=await context.newPage(),errors=[];
 page.on("pageerror",e=>errors.push(e.message));
 await page.route("**/*",r=>new URL(r.request().url()).hostname==="127.0.0.1"?r.continue():r.abort());
 const cases=[
  ["2026-12-31T17:59:59Z","night","off",true],
  ["2026-12-31T18:00:00Z","night","finale",false],
  ["2026-12-31T18:05:00Z","night","celebration",false],
  ["2026-12-31T19:00:00Z","night","encore",false],
  ["2027-01-01T00:00:00Z","dawn","encore",false],
  ["2027-01-01T06:00:00Z","day","encore",false],
  ["2027-01-01T12:00:00Z","sunset","encore",false],
  ["2027-01-01T17:59:59Z","night","encore",false],
  ["2027-01-01T18:00:00Z","night","off",false],
 ];
 try{
  for(const format of ["448x1344","480x1200","480x1440","720x360","1344x448"]){
   const base=new URL("staging/"+(format==="720x360"||format==="1344x448"?"console/":"")+"widgets/"+format+"/atmosphere/",site);
   for(const [at,light,phase,countdown] of cases){
    const query=new URLSearchParams({preview:"1",diagnostics:"1",at,light,weather:"clearsky",tz:"Asia/Bishkek",clock:"segment",quality:"lite"});
    await page.goto(base.href+"?"+query);
    await page.waitForFunction(({phase,countdown})=>{const r=window.DCEInspect?.();return r?.scene==="new-year"&&r.countdown===countdown&&r.fireworks?.phase===phase&&(phase==="off"||r.fireworks.active>0||r.fireworks.rockets>0)}, {phase,countdown},{timeout:12000});
    assert.equal(await page.locator("#main").getAttribute("data-light"),light,format+" "+at);
    assert.equal(await page.locator("#stage").evaluate(s=>s.offsetWidth+"x"+s.offsetHeight),format);
   }
   console.log("NY24 PASS "+format+": all four light phases, exact midnight boundaries, rendered fireworks and no hourly finale reset");
  }
  assert.deepEqual(errors,[]);
 }finally{await context.close()}
};
