/* 1344x448 console acceptance: synthetic inventory only, no physical device claims. */
const assert=require('node:assert/strict');
module.exports=async function testWideConsole(browser,site){
 const context=await browser.newContext({viewport:{width:1920,height:1080}}),page=await context.newPage(),errors=[],requests=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>requests.push(r.url()));
 try{
  await page.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
  const base=new URL('staging/console/dashboard/#widgets',site).href;
  const previewVersion=require('../dashboard/console-release.json').version;
  await page.goto(base);await page.waitForFunction(()=>typeof supported!=="undefined"&&supported.has('1344x448'));
  await page.selectOption('#fmt','1344x448');assert.equal(await page.locator('#main .card').count(),2);assert.equal(await page.locator('#main .matrix-pair').count(),1);
  const fixture=[[448,1344],[1344,448],[720,360],[1344,448],[480,1200]].map(([w,h],i)=>({id:'WIDE-FIXTURE-'+i,name:'Synthetic '+i,address:'Test',city:'Тестовый город',type:'roof',point:'unique-'+i,lat:40+i/1000,lon:70,az:null,w,h}));
  await page.locator('input[type=file]').setInputFiles({name:'wide-fixture.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(fixture))});
  await page.waitForFunction(()=>typeof demoMode!=="undefined"&&!demoMode&&document.querySelectorAll('#main .card').length===5);
  await page.selectOption('#fmt','1344x448');assert.equal(await page.locator('#main .card').count(),2);
  const host=page.locator('#main .view').first();await host.scrollIntoViewIfNeeded();await page.waitForFunction(()=>{const h=document.querySelector('#main .view');return !!h?.shadowRoot?.querySelector('#stage')});
  const g=await host.evaluate(e=>{const s=e.shadowRoot.querySelector('#stage'),b=e.shadowRoot.querySelector('#brand'),m=e.shadowRoot.querySelector('#main'),r=e.getBoundingClientRect();return {w:s.offsetWidth,h:s.offsetHeight,b:b.offsetWidth,m:m.offsetWidth,ratio:r.width/r.height,kind:e.dataset.surfaceGeometry,frames:document.querySelectorAll('iframe').length}});
  assert.equal(g.w,1344);assert.equal(g.h,448);assert.equal(g.b,192);assert.equal(g.m,1152);assert.equal(g.kind,'led');assert.equal(g.frames,0);assert.ok(Math.abs(g.ratio-3)<.02,JSON.stringify(g));
  const second=page.locator('#main .view').nth(1);await second.scrollIntoViewIfNeeded();await page.waitForFunction(()=>document.querySelectorAll('#main .view')[1]?.shadowRoot?.querySelector('#stage'));assert.deepEqual(await second.evaluate(e=>['brand','main'].map(id=>e.shadowRoot.querySelector('#'+id).offsetWidth)),[192,1152]);
  for(const name of ['index.html','layout.css']){const matches=requests.filter(u=>new URL(u).pathname.endsWith('/1344x448/atmosphere/'+name));assert.ok(matches.length>0,name);assert.ok(matches.every(u=>new URL(u).searchParams.get('v')===previewVersion),JSON.stringify(matches))}
  assert.ok(requests.some(u=>new URL(u).pathname.endsWith('/dashboard/native-host.js')&&new URL(u).searchParams.get('v')===previewVersion));
  const checkURL=(value,prefix)=>{const u=new URL(value);assert.ok(u.pathname.endsWith(prefix+'/widgets/1344x448/atmosphere/'),u.pathname);assert.equal(u.searchParams.get('location'),'Тестовый город');assert.ok(!u.searchParams.has('preview')&&!u.searchParams.has('diagnostics'));return u;};
  const card=page.locator('#main .card').first();await card.locator('details summary').click();const vals=await card.locator('textarea').evaluateAll(a=>a.map(e=>e.value));assert.ok(vals[0].includes('1344x448'));checkURL(vals[1],'/production');checkURL(vals[2],'/staging/console');await card.locator('details summary').click();
  await card.locator('a[data-matrix-open]').click();await page.waitForFunction(()=>location.hash==='#configurator'&&document.querySelector('#cfgURL'));
  checkURL(await page.locator('#cfgURL').inputValue(),'/staging/console');await page.selectOption('#cfgEnv','');checkURL(await page.locator('#cfgURL').inputValue(),'/production');
  await page.evaluate(()=>location.hash='laboratory');await page.selectOption('#labFormat','1344x448');await page.locator('#labLinks a').first().click();await page.locator('#labEmbed .native-preview').waitFor();
  const lab=page.locator('#labEmbed .native-preview');await lab.scrollIntoViewIfNeeded();await page.waitForFunction(()=>document.querySelector('#labEmbed .native-preview')?.shadowRoot?.querySelector('#stage'));
  assert.deepEqual(await lab.evaluate(e=>['stage','brand','main'].map(id=>e.shadowRoot.querySelector('#'+id).offsetWidth)),[1344,192,1152]);assert.ok(await page.locator('#labEmbed select').count()>0);
  await page.evaluate(()=>location.hash='widgets');if(await page.locator('#clearFilters').isVisible())await page.locator('#clearFilters').click();if(await page.locator('#matrixSettings').getAttribute('aria-expanded')==='false')await page.locator('#matrixSettings').click();await page.selectOption('#groupPrimary','resolution');await page.locator('#collapseGroups').click();await page.waitForFunction(()=>matrixManager.stats().active===0&&matrixManager.stats().pending===0);assert.deepEqual(errors,[]);assert.ok(requests.some(u=>u.includes('/dashboard/native-host.js')));assert.ok(!requests.some(u=>u.includes('/core/native-host.js')));console.log('WIDE CONSOLE PASS: two demo cards, synthetic import, 3:1 native preview, working URLs, lab and lifecycle');
 }finally{await context.close()}
};
if(require.main===module){(async()=>{const {chromium}=require('playwright');const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{})});try{await module.exports(browser,process.env.DCE_SITE_URL||'http://127.0.0.1:8765/geometry-widgets/')}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1})}
