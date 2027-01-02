/* Full HD integration: Staging candidate only; no real inventory or physical acceptance. */
const assert=require('node:assert/strict');
module.exports=async function testFullHDConsole(browser,site){
 const context=await browser.newContext({viewport:{width:1440,height:900}}),page=await context.newPage(),errors=[],requests=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>requests.push(r.url()));
 try{
  await page.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
  await page.goto(new URL('staging/console/dashboard/#widgets',site).href);
  await page.waitForFunction(()=>typeof supported!=='undefined'&&supported.has('1920x1080'));
  await page.selectOption('#fmt','1920x1080');assert.equal(await page.locator('#main .card').count(),1);
  const fixture=[[448,1344],[480,1200],[480,1440],[720,360],[1344,448],[1920,1080]].map(([w,h],i)=>({id:'FULLHD-FIXTURE-'+i,name:'Synthetic '+i,address:'Test',city:'Тестовый город',type:'test',point:'fixture-'+i,lat:40,lon:70,az:null,w,h}));
  await page.locator('input[type=file]').setInputFiles({name:'fixture.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(fixture))});
  await page.waitForFunction(()=>!demoMode&&document.querySelectorAll('#main .card').length===6);assert.equal(await page.locator('#main .matrix-pair[data-single=true]').count(),1);
  const checkURL=value=>{const u=new URL(value);assert.ok(u.pathname.endsWith('/staging/fullhd/widgets/1920x1080/atmosphere/'),u.pathname);assert.equal(u.searchParams.get('preview'),'1');return u};
  await page.selectOption('#fmt','1920x1080');const host=page.locator('#main .view');await host.scrollIntoViewIfNeeded();await page.waitForFunction(()=>document.querySelector('#main .view')?.shadowRoot?.querySelector('#stage'));
  const g=await host.evaluate(e=>{const s=e.shadowRoot.querySelector('#stage'),b=e.shadowRoot.querySelector('#brand'),m=e.shadowRoot.querySelector('#main'),r=e.getBoundingClientRect();return {w:s.offsetWidth,h:s.offsetHeight,b:b.offsetWidth,m:m.offsetWidth,ratio:r.width/r.height,kind:e.dataset.surfaceGeometry,frames:document.querySelectorAll('iframe').length}});
  assert.deepEqual([g.w,g.h,g.b,g.m,g.kind,g.frames],[1920,1080,288,1632,'led',0]);assert.ok(Math.abs(g.ratio-16/9)<.02,JSON.stringify(g));
  const card=page.locator('#main .card');await card.locator('summary').click();assert.equal(await card.locator('textarea').count(),1);checkURL(await card.locator('textarea').inputValue());await card.locator('summary').click();
  for(const width of [390,1024,1440]){await page.setViewportSize({width,height:900});await host.scrollIntoViewIfNeeded();assert.ok(await host.evaluate(e=>Math.abs(e.clientWidth/e.clientHeight-16/9)<.035));}
  await card.locator('a[data-matrix-open]').click();await page.waitForSelector('#cfgURL');assert.equal(await page.locator('#cfgEnv').isDisabled(),true);assert.equal(await page.locator('#cfgProgram,#cfgOtherURL').count(),0);checkURL(await page.locator('#cfgURL').inputValue());
  await page.locator('#cfgLocation').fill('Тест & проверка');assert.equal(checkURL(await page.locator('#cfgURL').inputValue()).searchParams.get('location'),'Тест & проверка');await page.locator('#cfgOpen').click();await page.locator('#cfgEmbed .native-preview').scrollIntoViewIfNeeded();await page.waitForFunction(()=>document.querySelector('#cfgEmbed .native-preview')?.shadowRoot?.querySelector('#stage'));
  await page.evaluate(()=>location.hash='laboratory');await page.selectOption('#labFormat','1920x1080');await page.locator('#labLinks a').first().click();await page.waitForSelector('[data-lab-url=test]');await page.locator('#labEmbed .native-preview').scrollIntoViewIfNeeded();assert.equal(await page.locator('#labEnv').isDisabled(),true);assert.equal(await page.locator('[data-lab-url=live]').count(),0);checkURL(await page.locator('[data-lab-url=test]').inputValue());
  await page.locator('[data-lab-field=logoTone]').selectOption('light');await page.getByRole('button',{name:'Применить',exact:true}).click();await page.locator('#labEmbed .native-preview').scrollIntoViewIfNeeded();await page.waitForFunction(()=>{const b=document.querySelector('#labEmbed .native-preview')?.shadowRoot?.querySelector('#brand');return b?.classList.contains('light')});
  await page.evaluate(()=>location.hash='widgets');if(await page.locator('#matrixSettings').getAttribute('aria-expanded')==='false')await page.locator('#matrixSettings').click();await page.selectOption('#env','');await page.selectOption('#fmt','1920x1080');assert.equal(await page.locator('#main .card a').count(),0);assert.ok((await page.locator('#main .card').innerText()).includes('тестовой среде'));
  await page.selectOption('#env','staging/');await page.selectOption('#groupPrimary','resolution');await page.locator('#collapseGroups').click();await page.waitForFunction(()=>matrixManager.stats().active===0&&matrixManager.stats().pending===0);
  assert.deepEqual(errors,[]);assert.ok(!requests.some(u=>u.includes('/production/widgets/1920x1080')));assert.ok(requests.some(u=>u.includes('/staging/fullhd/widgets/1920x1080/atmosphere/index.html?v=1.3.0-rc.1')));console.log('FULL HD CONSOLE PASS: six formats, 16:9 geometry, odd landscape, staging-only URL, lab logo, collapse lifecycle');
 }finally{await context.close()}
};
if(require.main===module)(async()=>{const {chromium}=require('playwright'),browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{})});try{await module.exports(browser,process.env.DCE_SITE_URL||'http://127.0.0.1:8765/geometry-widgets/')}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
