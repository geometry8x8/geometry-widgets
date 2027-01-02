"use strict";
// Deterministic runtime regression; DOM, image decode and XHR delays are simulated. Not a browser/LED benchmark.
const fs=require('fs'),vm=require('vm'),assert=require('assert');
const T=Date.UTC(2026,11,17,4), zone="42.85,74.60", balykchyZone="42.45,76.20";
const rows=Array.from({length:93},(_,i)=>({time:T+(i-3)*3600000,periodHours:1,temp:-3+i%6,symbol:"snow",wind:4,precip:.3}));
const weather={schemaVersion:1,provider:"MET Norway",locations:Object.fromEntries([zone,balykchyZone].map(id=>[id,{zone:{id},updated:T-120000,checkedAt:T-60000,rows}]))};
const exactWeather={schemaVersion:2,provider:"MET Norway",locations:Object.fromEntries(["42.8295,74.5790,857","42.8292,74.5787,860","42.4658,76.2224,1627"].map(id=>[id,{zone:{id},updated:T-120000,checkedAt:T-60000,rows}]))};
const modules=['core/atmosphere-rules.js','services/visual/depth-field.js','services/visual/lighting.js','services/time/index.js','components/clock/segment.js','services/weather/icons.js','services/weather/normalize.js','services/visual/scene-selector.js','services/weather/snapshot.js','core/atmosphere-player.js'];
const fastBackground = root => fs.readFileSync(root+'/core/atmosphere-player.js','utf8').includes('first-frame');
function run(root, storage={}, opts={}){
 let t=0,nextId=1,queue=[],cleared=new Set(),track={},reqs=[],errors=[];
 const optimized=fastBackground(root);
 const exactPoints=JSON.parse(fs.readFileSync(root+'/config/atmosphere.json','utf8')).liveWeather.exactPoints;
 const format=opts.format||'448x1344';
 const [width,height]=format.split('x').map(Number);
 const path='/widgets/'+format+'/atmosphere/index.html';
 const entry=fs.readFileSync(root+path,'utf8');
 const locationQuery=opts.balykchy?(exactPoints?'?lat=42.4658967793514&lon=76.2224012655601&location=Балыкчы':'?lat=42.45&lon=76.20&location=Балыкчы'):
  opts.statusSite?'?lat=42.829248&lon=74.578755&alt=860&azimuth=283&location=Бишкек':
  '?lat=42.829518&lon=74.579048&alt=857&azimuth=103&location=Бишкек';
 const [,canvasWidth,canvasHeight]=entry.match(/id="sky" width="(\d+)" height="(\d+)"/).map(Number);
 let effectGeometry, effectScene;
 const time=(fn,ms,repeat=0)=>{let id=nextId++;queue.push({at:t+ms,id,fn,repeat});return id;};
 function mark(k){if(track[k]===undefined)track[k]=t;}
 function el(id){
  let attr={},value="",classes=new Set(["weather","forecast","source","count","preview","assetCredit","diagnostics"].includes(id)?["hidden"]:[]),style={setProperty(k,v){this[k]=v;}},source="";
  let e={style,complete:false,naturalWidth:0, classList:{contains:k=>classes.has(k),toggle(k,b){if(b)classes.add(k);else classes.delete(k);if(!b&&['weather','forecast'].includes(id))mark(id);},remove:k=>classes.delete(k)},getAttribute:k=>attr[k]??null,setAttribute:(k,v)=>attr[k]=String(v),removeAttribute:k=>delete attr[k],get textContent(){return value;},set textContent(v){value=String(v);if(id==='date'&&value)mark('clock');},set innerHTML(v){value=v;},get innerHTML(){return value},get className(){return [...classes].join(' ')},set className(v){classes=new Set(v.split(' '));if(id==='bg'&&classes.has('show')){mark('backgroundReady');if(!optimized)time(()=>mark('backgroundFull'),doc.getElementById('main').getAttribute('data-library-scene')==='yes'?400:opts.bgFade||700);else mark('backgroundFull');}},get src(){return source;},set src(v){source=v;attr.src=v;e.complete=false;e.naturalWidth=0;time(()=>{if(source!==v)return;e.complete=true;e.naturalWidth=448;if(e.onload)e.onload();if(id==='logo')mark('logo');},170);}};
  return e;
 }
 let els={}; const doc={getElementById:id=>els[id]||(els[id]=el(id))}; doc.getElementById("bg").className="landscape";
 Object.assign(doc.getElementById("stage"),{offsetWidth:width,offsetHeight:height});
 Object.assign(doc.getElementById("sky"),{width:canvasWidth,height:canvasHeight});
 class XHR{
  open(method,url){this.url=url;}
  send(){const u=this.url,p=u.split('?')[0],cfg=p.startsWith('../../../'),exact=u.includes('exact-time'),utc=u.includes('utctime.app'),remote=!cfg&&!exact&&!utc; reqs.push({t,path:p});const delay=cfg?120:remote?350:220;
   time(()=>{if(this.aborted)return;let val=null,status=200;
    try {if(cfg){if(opts.configFail)throw Error('offline');val=JSON.parse(fs.readFileSync(root+'/'+p.slice(9),'utf8'));}
     else if(exact||utc){if(opts.timeFail||(exact&&opts.primaryFail))throw Error('time offline');const now=(opts.now??T)+t;val={reference:{synced:true},unixtime_ms:now,unix_ms:now};}
     else {if(opts.weatherFail)throw Error('weather offline');val=opts.weather||(exactPoints?exactWeather:weather);}
    }catch(e){status=503;}
    this.status=status;this.responseText=JSON.stringify(val);this.readyState=4;this.onreadystatechange?.();
   },delay);
  }
  abort(){this.aborted=true;}
 }
 let win={document:doc,location:{pathname:'/staging'+path,search:locationQuery+'&tz=Asia%2FBishkek&clock=segment&quality=max&brand=geometriya&region=kgz&diagnostics=1'+(opts.preview||'')},localStorage:{getItem:k=>storage[k]??null,setItem:(k,v)=>storage[k]=v},performance:{now:()=>t},innerWidth:width*(opts.viewportScale||1),innerHeight:height*(opts.viewportScale||1),addEventListener(){},console:{error:(...a)=>errors.push(a.join(' ')),warn:(...a)=>errors.push(a.join(' '))},setTimeout:(f,m)=>time(f,m),setInterval:(f,m)=>time(f,m,m)};
 win.DCEEffects=(canvas, scene)=>{
  effectGeometry=[canvas.width,canvas.height];
  effectScene=scene;
  return {stats:()=>({fps:30})};
 };
 const ctx=vm.createContext({window:win,document:doc,XMLHttpRequest:XHR,setTimeout:win.setTimeout,setInterval:win.setInterval,clearTimeout:id=>cleared.add(id),console:win.console});
 win.window=win;
 for(const m of modules)vm.runInContext(fs.readFileSync(root+'/'+m,'utf8'),ctx,{filename:m});
 const limit=opts.limit||1800; while(queue.length){queue.sort((a,b)=>a.at-b.at||a.id-b.id);let q=queue.shift();if(q.at>limit)break;if(cleared.has(q.id))continue;t=q.at;q.fn();if(q.repeat&&!cleared.has(q.id))queue.push({...q,at:t+q.repeat});}
 const q=win.DCEInspect?.(), text=id=>doc.getElementById(id).textContent;
 return {track,reqs,errors,date:text('date'),temperature:text('temp'),forecast:[text('f1'),text('f2')],clock:doc.getElementById('clock').getAttribute('data-clock-value'),inspect:q,weatherVisible:!doc.getElementById('weather').classList.contains('hidden'),forecastVisible:!doc.getElementById('forecast').classList.contains('hidden'),storage,
  countdownText:['days','hours','minutes'].map(unit=>text(unit)+' '+text(unit+'Label')),
  effectGeometry, effect:effectScene?.().effect, fireworksMinute:effectScene?.().fireworksMinute, light:effectScene?.().light,
  zoom:doc.getElementById('stage').style['--zoom'],
  countdownShift:doc.getElementById('main').style['--countdown-shift']};
}
// Verify the displayed text through the normal player entry for each format.
function testCountdown(root, format){
 const newYear=Date.UTC(2026,11,31,18);
 const cases=[
  [1,3,5,['01 ДЕНЬ','03 ЧАСА','05 МИНУТ']],
  [2,21,24,['02 ДНЯ','21 ЧАС','24 МИНУТЫ']],
  [13,11,14,['13 ДНЕЙ','11 ЧАСОВ','14 МИНУТ']],
  [21,1,31,['21 ДЕНЬ','01 ЧАС','31 МИНУТА']],
  [22,4,12,['22 ДНЯ','04 ЧАСА','12 МИНУТ']],
  [0,0,0,['00 ДНЕЙ','00 ЧАСОВ','00 МИНУТ']]
 ];
 for(const [days,hours,minutes,expected] of cases){
  const at=new Date(newYear-(days*1440+hours*60+minutes)*60000-30000).toISOString();
  const result=run(root,{}, {format,preview:'&preview=1&at='+encodeURIComponent(at)});
  assert(result.inspect.countdown);
  assert.deepStrictEqual(result.countdownText,expected,format+' '+at);
  assert.equal(result.errors.length,0,result.errors.join('|'));
 }
 // Let the real render loop cross a minute boundary without reloading the player.
 for(const [before,after] of [[5,'04 МИНУТЫ'],[2,'01 МИНУТА'],[1,'00 МИНУТ'],[11,'10 МИНУТ'],[21,'20 МИНУТ']]){
  const result=run(root,{}, {format,now:newYear-before*60000-1000,limit:3000});
  assert(result.inspect.countdown);
  assert.equal(result.countdownText[2],after,format+' minute transition '+before);
  assert.equal(result.errors.length,0,result.errors.join('|'));
 }
 for(const [before,expected] of [
  [5*60,['00 ДНЕЙ','04 ЧАСА','59 МИНУТ']],
  [2*1440,['01 ДЕНЬ','23 ЧАСА','59 МИНУТ']],
  [1440,['00 ДНЕЙ','23 ЧАСА','59 МИНУТ']]
 ]){
  const result=run(root,{}, {format,now:newYear-before*60000-1000,limit:3000});
  assert(result.inspect.countdown);
  assert.deepStrictEqual(result.countdownText,expected,format+' rollover '+before);
  assert.equal(result.errors.length,0,result.errors.join('|'));
 }
 const boundary=run(root,{}, {format,now:newYear-1000,limit:3000});
 assert(!boundary.inspect.countdown);
 console.log('PASS',format,'Russian countdown forms, leading zeros and live transitions');
}
function testFireworksDay(root,format){
 const newYear=Date.UTC(2026,11,31,18),cases=[
  [-1,"night","",false], [0,"night","fireworks",0],
  [4*60000+59000,"night","fireworks",4], [5*60000,"night","fireworks",5],
  [20*60000,"night","fireworks",20], [60*60000,"night","fireworks",60],
  [360*60000,"dawn","fireworks",360], [720*60000,"day","fireworks",720],
  [1080*60000,"sunset","fireworks",1080], [1439*60000+59000,"night","fireworks",1439],
  [1440*60000,"night","",false]];
 for(const [delta,light,effect,minute] of cases){
  const at=new Date(newYear+delta).toISOString();
  const r=run(root,{}, {format,preview:'&preview=1&light='+light+'&at='+encodeURIComponent(at)});
  assert.equal(r.effect,effect,format+' '+at);
  assert.equal(r.light,light,format+' '+at);
  if(minute!==false)assert.equal(r.fireworksMinute,minute,format+' '+at);
  assert.equal(r.errors.length,0,r.errors.join('|'));
 }
 const rollover=run(root,{}, {format,now:newYear+86400000-1000,limit:3000});
 assert.equal(rollover.effect,"");
 assert.equal(rollover.inspect.scene,"new-year");
 console.log('PASS',format,'24h fireworks, day/night, continuous minute and midnight rollover');
}
const roots=process.argv.slice(2);if(!roots.length)roots.push('.');
for(const root of roots){
 const optimized=fastBackground(root);
 let storage={}; const cold=run(root,storage),warm=run(root,storage), offline=run(root,storage,{configFail:true,weatherFail:true}),noTime=run(root,storage,{timeFail:true}),fallback=run(root,storage,{primaryFail:true});
 const warmNoCache=run(root,{}, {weatherFail:true});
 let stale=JSON.parse(JSON.stringify(JSON.parse(fs.readFileSync(root+"/config/atmosphere.json","utf8")).liveWeather.exactPoints?exactWeather:weather));for(const place of Object.values(stale.locations))place.checkedAt=T-9*3600000;const bad=run(root,{}, {weather:stale});
 for(const r of [cold,warm,offline,fallback]){assert.equal(r.date,'17 декабря 2026');assert(r.weatherVisible);assert(r.forecastVisible);assert.equal(r.clock,'10:00');assert.equal(r.errors.length,0,r.errors.join('|'));assert.equal(r.temperature,'+0°'.replace('+',''));assert(r.track.clock>=0);}
 assert(!noTime.date&&!noTime.weatherVisible&&!noTime.forecastVisible);
 assert(!warmNoCache.weatherVisible&&!bad.weatherVisible);
 console.log(JSON.stringify({root,cold:cold.track,warm:warm.track,offline:offline.track,fallback:fallback.track,requests:{cold:cold.reqs.length,warm:warm.reqs.length},data:{clock:cold.clock,date:cold.date,temp:cold.temperature,forecast:cold.forecast},noTime:noTime.inspect?.clock.status,staleRejected:!bad.weatherVisible,diagnostics:cold.inspect?.startup}));
 const status=run(root,{}, {statusSite:true});assert.equal(status.date,cold.date);assert.deepStrictEqual(status.forecast,cold.forecast);assert(status.weatherVisible);
 const ny=run(root,{}, {preview:'&preview=1&at=2026-12-31T18%3A05%3A00Z'});assert.equal(ny.date,'1 января 2027');assert(!ny.inspect.countdown);assert.equal(ny.inspect.scene,'new-year');assert(!ny.reqs.some(x=>x.path.includes('exact-time')||x.path.includes('raw.githubusercontent.com')));
 if(optimized){assert(cold.track.weather<cold.track.clock+400);assert(warm.track.clock<cold.track.clock);assert.equal(warm.reqs.filter(x=>x.path.startsWith('../../../')).length,0);assert(!noTime.track.clock);}
 const rulesContext=vm.createContext({window:{}});
 vm.runInContext(fs.readFileSync(root+'/core/atmosphere-rules.js','utf8'),rulesContext);
 const plural=rulesContext.window.DCERules.russianPluralForm;
 assert.equal(typeof plural,'function');
 for(const n of [1,21,31,101,121])assert.equal(plural(n),'one');
 for(const n of [2,3,4,22,23,24,102,104,124])assert.equal(plural(n),'few');
 for(const n of [0,5,9,10,11,12,13,14,15,20,25,100,111,112,113,114])assert.equal(plural(n),'many');
 // Full HD must retain the same data and time semantics, not a separate player.
 if(fs.existsSync(root+'/widgets/1920x1080/atmosphere/index.html')){
  const live=run(root,{}, {format:'1920x1080'});
  assert.equal(live.zoom,1);
  assert.deepStrictEqual(live.effectGeometry,[1632,1080]);
  assert.equal(live.clock,cold.clock);assert.equal(live.date,cold.date);
  assert.equal(live.temperature,cold.temperature);assert.deepStrictEqual(live.forecast,cold.forecast);
  assert(live.weatherVisible&&live.forecastVisible);assert.equal(live.errors.length,0);
  const half=run(root,{}, {format:'1920x1080',viewportScale:.5,preview:'&preview=1&at=2026-12-31T18%3A05%3A00Z'});
  assert.equal(half.zoom,.5);assert.equal(half.effect,'fireworks');
  assert(!run(root,{}, {format:'1920x1080',weather:stale}).weatherVisible);
  const failure=run(root,{}, {format:'1920x1080',timeFail:true});
  assert(!failure.weatherVisible&&!failure.forecastVisible&&!failure.date);
  console.log('PASS 1920x1080 native and scaled geometry, data parity, stale weather and no-time failure');
 }
 const registry=JSON.parse(fs.readFileSync(root+'/docs/widget-registry.json','utf8'));
 for(const widget of registry.widgets.filter(item=>item.id==='atmosphere')){
  testCountdown(root,widget.resolution.width+'x'+widget.resolution.height);
  testFireworksDay(root,widget.resolution.width+'x'+widget.resolution.height);
 }
 for(const [format,sceneHeight,shift,balykchy] of [['480x1200',960,'103px',false],['480x1440',1200,'129px',true]]){
  if(!fs.existsSync(root+'/widgets/'+format+'/atmosphere/index.html'))continue;
  const live=run(root,{}, {format,balykchy});
  assert.equal(live.zoom,1);
  assert.deepStrictEqual(live.effectGeometry,[480,sceneHeight]);
  assert.equal(live.countdownShift,shift);
  assert.equal(live.clock,cold.clock);
  assert.equal(live.date,cold.date);
  assert.equal(live.temperature,cold.temperature);
  assert.deepStrictEqual(live.forecast,cold.forecast);
  assert(live.weatherVisible&&live.forecastVisible&&live.inspect.countdown);
  assert.equal(live.errors.length,0,live.errors.join('|'));
  const demo=run(root,{}, {format,balykchy,viewportScale:.5,preview:'&preview=1&at=2026-12-31T18%3A05%3A00Z'});
  assert.equal(demo.zoom,.5);
  assert.equal(demo.effect,'fireworks');
  assert(!demo.inspect.countdown);
  assert.equal(demo.inspect.scene,'new-year');
  assert(!demo.reqs.some(x=>x.path.includes('exact-time')||x.path.includes('raw.githubusercontent.com')));
  assert(!run(root,{}, {format,balykchy,weather:stale}).weatherVisible);
  console.log('PASS',format,'native and scaled geometry, live data parity, stale weather and New Year mode');
 }
}
if(roots.length===2){let a=run(roots[0]),b=run(roots[1]);assert.deepStrictEqual(a.forecast,b.forecast);assert.deepStrictEqual(a.temperature,b.temperature);}
console.log('PASS forecast parity, time authority, cache, expired weather and network failure');
