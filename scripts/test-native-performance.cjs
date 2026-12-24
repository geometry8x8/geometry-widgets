/* Compare exact previous source with checkout in identical browser/network fixtures. */
const assert=require("node:assert/strict"),fs=require("node:fs"),os=require("node:os"),path=require("node:path"),http=require("node:http"),{execFileSync}=require("node:child_process");
const BASE="4950738de8c025c6d48e6024059f8bdc4e71f961",PREVIOUS="e1fe9159e830b475f15181ddddbbc390d5cb1650";
module.exports=async function compare(browser){
 const folder=fs.mkdtempSync(path.join(os.tmpdir(),"dce-compare-")),baseline=path.join(folder,"base"),previous=path.join(folder,"previous");fs.mkdirSync(baseline);fs.mkdirSync(previous);
 let server;
 try{
  for(const [sha,dir] of [[BASE,baseline],[PREVIOUS,previous]]){
   try{execFileSync("git",["cat-file","-e",sha+"^{commit}"],{stdio:"ignore"})}catch{execFileSync("git",["fetch","--no-tags","--depth=1","origin",sha],{stdio:"inherit"})}
   const archive=execFileSync("git",["archive","--format=tar",sha],{maxBuffer:80*1024*1024});
   execFileSync("tar",["-xf","-","-C",dir],{input:archive});
  }
  const roots={baseline,previous,candidate:process.cwd()}, mime={".html":"text/html",".js":"application/javascript",".css":"text/css",".json":"application/json",".webp":"image/webp",".png":"image/png",".svg":"image/svg",".jpg":"image/jpeg",".woff2":"font/woff2"};
  server=http.createServer((req,res)=>{try{const u=new URL(req.url,"http://localhost"),m=u.pathname.match(/^\/(baseline|previous|candidate)\/geometry-widgets\/(.*)$/);if(!m){res.writeHead(404);return res.end()}const root=roots[m[1]],file=path.resolve(root,decodeURIComponent(m[2])+(m[2].endsWith("/")?"index.html":""));if(!file.startsWith(root+path.sep)||!fs.statSync(file).isFile())throw Error("not found");res.writeHead(200,{"Content-Type":mime[path.extname(file)]||"application/octet-stream","Cache-Control":"no-cache"});fs.createReadStream(file).pipe(res)}catch{res.writeHead(404);res.end()}});
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));const port=server.address().port;
  async function sample(label){
   const context=await browser.newContext({viewport:{width:1920,height:1080},deviceScaleFactor:1}),page=await context.newPage(),errors=[],requests=[];page.on("request",r=>requests.push(r.url()));
   try{
    page.on("pageerror",e=>errors.push(e.message));await page.route("**/*",async route=>{const u=new URL(route.request().url());if(u.hostname!=="127.0.0.1"||u.port!==String(port))return route.abort();if(/\/(core|services|components)\/.*\.js$/.test(u.pathname))await new Promise(r=>setTimeout(r,90));return route.continue()});
    const url="http://127.0.0.1:"+port+"/"+label+"/geometry-widgets/dashboard/#widgets";
    async function ready(){await page.waitForFunction(()=>{const header=document.querySelector(".workspace>header")?.getBoundingClientRect().bottom||0;let n=0;for(const v of document.querySelectorAll(".view")){const r=v.getBoundingClientRect(),show=r.width>0&&r.height>0&&r.bottom>header&&r.top<document.documentElement.clientHeight&&r.right>0&&r.left<document.documentElement.clientWidth;if(show){n++;const sky=v.shadowRoot?.querySelector("#sky");if(!sky?.hasAttribute("data-quality"))return false}}return n>0},{},{timeout:30000})}
    const start=Date.now();await page.goto(url,{waitUntil:"domcontentloaded"});await ready();const cold=Date.now()-start,coldRequests=requests.length,labRequests=requests.filter(u=>u.includes("/lab-native.js")).length,actionRequests=requests.filter(u=>u.includes("/actions/workflows/weather-snapshot.yml/runs")).length;
    const raster=await page.evaluate(()=>{const a=[...document.querySelectorAll(".view")].map(v=>v.shadowRoot?.querySelector("#sky")).filter(c=>c?.hasAttribute("data-quality"));return {n:a.length,pixels:a.reduce((n,c)=>n+c.width*c.height,0),largest:Math.max(...a.map(c=>c.width*c.height))}});
    const cdp=await context.newCDPSession(page);await cdp.send("Performance.enable");const metrics=async()=>Object.fromEntries((await cdp.send("Performance.getMetrics")).metrics.map(x=>[x.name,x.value]));
    const m1=await metrics();await page.waitForTimeout(2000);const m2=await metrics();
    await page.evaluate(()=>location.hash="overview");await page.waitForFunction(()=>!document.querySelector(".view"));const warmStart=Date.now();await page.evaluate(()=>location.hash="widgets");await ready();const warm=Date.now()-warmStart;
    assert.deepEqual(errors,[]);return {label,coldMs:cold,warmMs:warm,coldRequests,labRequests,actionRequests,active:raster.n,canvasPixels:raster.pixels,largestCanvas:raster.largest,cpuTaskMs:Math.round((m2.TaskDuration-m1.TaskDuration)*1000),scriptMs:Math.round((m2.ScriptDuration-m1.ScriptDuration)*1000)};
   }finally{await context.close()}
  }
  const results=[];for(const order of [["baseline","previous","candidate"],["candidate","previous","baseline"],["previous","baseline","candidate"],["candidate","baseline","previous"],["previous","candidate","baseline"]])for(const label of order)results.push(await sample(label));
  console.log("PERF_COMPARISON "+JSON.stringify({baselineSHA:BASE,previousSHA:PREVIOUS,viewport:"1920x1080 @1x",moduleDelayMs:90,cpuWindowMs:2000,runs:results}));
  const b=results.filter(x=>x.label==="baseline"),p=results.filter(x=>x.label==="previous"),c=results.filter(x=>x.label==="candidate");
  assert.ok(c.every(x=>x.labRequests===0&&x.actionRequests===0),"unrelated lab/Actions requests during cold startup");
  assert.ok(c.every(x=>x.active>=b[0].active&&x.active>=p[0].active),"visible preview density regressed vs baseline or RC.6");
  assert.ok(c.every(x=>x.canvasPixels/x.active<b[0].canvasPixels/b[0].active*.65),"per-preview backing-store reduction below target");
  assert.ok(c.every(x=>x.canvasPixels<b[0].canvasPixels*.65),"canvas backing-store reduction below target");
  // Timing is telemetry, not a machine-dependent pass threshold. Functional
  // readiness, equal card counts and the deterministic pixel budget are gates.
 }finally{if(server)await new Promise(resolve=>server.close(resolve));fs.rmSync(folder,{recursive:true,force:true})}
};
