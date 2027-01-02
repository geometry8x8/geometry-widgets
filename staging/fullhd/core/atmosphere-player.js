(function(w,d){function player(root,options){options=options||{};var viewport=options.viewport||root.host||root;var disposed=false,timers=[],requests=[],intervals=[],resourceCancels=[];function later(fn,ms){var id=w.setTimeout(function(){timers=timers.filter(function(t){return t!==id;});if(!disposed)fn();},ms);timers.push(id);return id;}
 "use strict";var base=options.base||"../../../",release="0.13.1-alpha",R=w.DCERules,$=function(id){return root===d?d.getElementById(id):root.querySelector("#"+id);},params={},preview=false,cfg,locale,events,weatherConfig,visualCatalog=null,depthProfiles=null,depthKey="",geo,clockStyle,scene={light:"night",weather:"unknown"},lastScene="",lastTime=null,lastBg="",weather=null,liveClient=null,timeClient=null,effectClient=null,weatherKey=null,weatherObject=undefined,bgRetry=0,bgFailed="",diagnostics=false,random=Math.random(),startup={},firstBg=true,weatherRenderPending=false;
 (options.search===undefined?w.location.search||"":options.search).slice(1).split("&").forEach(function(p){var a=p.split("=");try{params[decodeURIComponent(a[0])]=decodeURIComponent(a.slice(1).join("="));}catch(e){}});
 preview=params.preview==="1";diagnostics=params.diagnostics==="1";
 function mark(name){if(diagnostics&&startup[name]===undefined&&w.performance&&typeof w.performance.now==="function")startup[name]=Math.round(w.performance.now());}
 function request(path,done,timeout,preferCache){if(disposed)return;if(options.resources){var cancel=options.resources.json(path,release,function(v){if(!disposed)done(v);});if(cancel)resourceCancels.push(cancel);return;}var local=path.indexOf(base)===0,key=((w.location&&/\/staging\//.test(w.location.pathname||""))?"dce-staging-":"")+"dce-config:"+release+":"+path;function cached(){if(!local)return null;try{var v=JSON.parse(w.localStorage.getItem(key)||"null");return path===base+"config/atmosphere.json"&&(!v||v.version!==release)?null:v;}catch(e){return null;}}function remember(v){if(!local||!v)return;try{w.localStorage.setItem(key,JSON.stringify(v));}catch(e){}}var hit=preferCache?cached():null;if(hit){done(hit);return;}var x=new XMLHttpRequest(),ended=false,timer;requests.push(x);function finish(v){if(ended||disposed)return;ended=true;requests=requests.filter(function(q){return q!==x;});clearTimeout(timer);if(v)remember(v);done(v||cached());}try{x.open("GET",path.indexOf(base)===0?path+(path.indexOf("?")<0?"?":"&")+"v="+release:path,true);x.onreadystatechange=function(){if(x.readyState===4){var data=null;try{if(x.status===200)data=JSON.parse(x.responseText);}catch(e){}finish(data);}};x.onerror=function(){finish(null);};timer=later(function(){finish(null);try{x.abort();}catch(e){}},timeout||5000);x.send();}catch(e){finish(null);}}
 function txt(id,v){var e=$(id),s=String(v);if(e.textContent!==s)e.textContent=s;}function visible(id,v){var e=$(id),hide=!v;if(e.classList.contains("hidden")!==hide)e.classList.toggle("hidden",hide);}
 var stage=$("stage"),sky=$("sky"),countdownShiftStyle="",rasterScale=1;
 function fit(){
  if(stage.offsetWidth&&stage.offsetHeight&&w.innerWidth&&w.innerHeight){
   var zoom=Math.min((root===d?w.innerWidth:viewport.clientWidth)/stage.offsetWidth,(root===d?w.innerHeight:viewport.clientHeight)/stage.offsetHeight);stage.style.setProperty("--zoom",zoom);
   if(options.rasterPreview&&zoom>0){rasterScale=Math.min(1,zoom*(w.devicePixelRatio||1));if(effectClient&&effectClient.resize)effectClient.resize(rasterScale);}
  }
 }
 fit();var resizeObserver=root!==d&&w.ResizeObserver?new w.ResizeObserver(fit):null;if(resizeObserver)resizeObserver.observe(viewport);else w.addEventListener("resize",fit);
 function number(v,min,max,fallback){if(v===undefined||v==="")return fallback;var n=Number(v);return isFinite(n)&&n>=min&&n<=max?n:fallback;}
 function id(v,f){return /^[a-z0-9-]+$/.test(v||"")?v:f;}
 function iconAllowed(){return preview||cfg.weatherIconsApproved===true;}
 function icon(state,light){return w.DCEWeatherIcons.uri(state,light,base);}
 function img(id,url){var e=$(id);if(e.getAttribute("src")!==url)e.src=url;}
 function showBackground(v,focus,pinned,countdown){if(!$("bg").classList.contains("show")||firstBg){$("bg").className="landscape show"+(firstBg?" first-frame":"");firstBg=false;}mark("backgroundReady");updateDepth(v,focus,pinned,countdown);}
 function digital(value){w.DCEClock($("clock"),value,clockStyle,w.DCESegmentShapes,w.DCESegmentLit);}
 function countdownShift(pinned){
  var baseline=pinned?(pinned.countdownShiftPx||124):90;
  return Math.round(baseline*sky.height/cfg.layout.main.height);
 }
 function updateDepth(path,focus,pinned,countdown){
  var shift=countdown?-countdownShift(pinned):0,zoom=countdown?1.02:1;
  var k=path+"|"+focus.join(",")+"|"+shift+"|"+zoom;
  if(k===depthKey)return;depthKey=k;scene.depth=null;scene.depthDebug=preview&&params.depth==="1";
  if(!cfg.effects.depthEnabled||preview&&params.depth==="0"||!w.DCEDepth||!depthProfiles||!depthProfiles.scenes)return;
  try{scene.depth=w.DCEDepth.build(depthProfiles.scenes[path],{width:sky.width,height:sky.height,focus:focus,shift:shift,zoom:zoom});}catch(e){if(w.console&&w.console.warn)w.console.warn("DCE depth",e);}
 }
 function bg(key){
  var pinned=(cfg.pinnedScenes||{})[key],selected=null,sets=cfg.scenes[geo.region]||cfg.scenes.kgz,items=sets[key]||[],v=null;
  if(pinned){
   // An explicit pinned holiday scene cannot be overridden by an imported asset or preview selector.
   if((preview||pinned.approved===true)&&w.DCEVisual.safePath(pinned.path))v=pinned.path;
  }else{
   selected=w.DCEVisual?w.DCEVisual.choose(visualCatalog,{region:geo.region,season:key,light:scene.light,countdown:$("main").getAttribute("data-countdown")==="yes",preview:preview,id:params.library==="1"?params.asset:null},random):null;
   if(selected)v=selected.path;
   else if(preview||cfg.assetsApproved)v=items[Math.floor(random*items.length)];
  }
  scene.pinned=!!pinned;scene.exactLight=!!(selected&&selected.actualPhase);
  if(!v){$("bg").className="landscape";lastBg="";depthKey="";scene.depth=null;visible("assetCredit",false);return;}
  $("main").setAttribute("data-library-scene",selected?"yes":"no");
  $("main").setAttribute("data-exact-light",selected&&selected.actualPhase?"yes":"no");
  $("bg").style.objectPosition=selected?Math.round(selected.focus[0]*100)+"% "+Math.round(selected.focus[1]*100)+"%":"";
  var shift=countdownShift(pinned)+"px";
  if(shift!==countdownShiftStyle){
   countdownShiftStyle=shift;
   $("main").style.setProperty("--countdown-shift",shift);
  }
  txt("assetCredit",selected?selected.author+" · "+selected.license:"");visible("assetCredit",!!selected);
  var focus=selected?selected.focus:[.5,.5],countdown=$("main").getAttribute("data-countdown")==="yes";
  if(v===bgFailed&&Date.now()<bgRetry)return;
  if(v===lastBg){if($("bg").complete&&$("bg").naturalWidth>0)updateDepth(v,focus,pinned,countdown);return;}lastBg=v;scene.depth=null;depthKey="";if(!firstBg)$("bg").classList.remove("first-frame");
  $("bg").onload=function(){if(lastBg!==v)return;bgFailed="";showBackground(v,focus,pinned,countdown);};
  $("bg").onerror=function(){$("bg").className="landscape";bgFailed=v;bgRetry=Date.now()+30000;lastBg="";scene.depth=null;depthKey="";visible("assetCredit",false);$("bg").removeAttribute("src");};
  img("bg",base+v);
  if($("bg").complete&&$("bg").naturalWidth>0)showBackground(v,focus,pinned,countdown);
 }
 function classify(s){return w.DCEWeather.normalize({symbol:s},geo,weatherConfig);}
 function temp(n){return (n>0?"+":"")+Math.round(n)+"°";}
 function weatherView(ms,l){var live=weather&&Array.isArray(weather.rows)&&weather.rows.length&&ms-weather.updated<=(preview?cfg.weatherMaxAgeMs:cfg.liveWeather.modelMaxAgeMs)&&ms-weather.updated>=-300000,rows=live?weather.rows:[],near=null,best=Infinity;
  rows.forEach(function(r){var gap=Math.abs(r.time-ms);if(r.periodHours>0&&ms>=r.time&&ms<r.time+r.periodHours*3600000){if(!near||!(best<0)||r.time>near.time){near=r;best=-1;}}else if(best>=0&&gap<best){near=r;best=gap;}});
  if(!near||best>10800000||!isFinite(near.temp)){scene.weather="unknown";scene.atmosphere=w.DCEWeather.normalize({},geo,weatherConfig);scene.wind=null;scene.precip=null;visible("weather",false);visible("forecast",false);visible("source",false);return;}
  scene.atmosphere=w.DCEWeather.normalize(near,geo,weatherConfig);scene.weather=scene.atmosphere.weather;scene.wind=near.wind;scene.precip=near.precip;visible("weather",true);txt("temp",temp(near.temp));txt("condition",w.DCEWeather.label(scene.atmosphere,locale));if(iconAllowed()&&scene.weather!=="unknown"){visible("icon",true);img("icon",icon(scene.atmosphere,scene.light));}else visible("icon",false);
  var days=[],localDay=R.iso(l);for(var i=1;i<=2;i++){var q=new Date(Date.UTC(l.year,l.month-1,l.day+i));days.push(q.toISOString().slice(0,10));}
  days.forEach(function(day,i){var month=Number(day.slice(5,7))-1,short=locale.monthsShort||["янв","фев","мар","апр","мая","июн","июл","авг","сен","окт","ноя","дек"];txt("f"+(i+1)+"label",Number(day.slice(8))+" "+(short[month]||(locale.months||[])[month]||day.slice(5,7)));});
  var buckets=days.map(function(){return {count:0,lo:Infinity,hi:-Infinity,dist:Infinity,row:null};});
  rows.forEach(function(r){if(!isFinite(r.temp))return;var local=R.local(r.time,geo.tz,cfg.timezoneOffsets),i=days.indexOf(R.iso(local));if(i<0)return;var b=buckets[i],dist=Math.abs(local.hour*60+local.minute-720);b.count++;b.lo=Math.min(b.lo,r.temp);b.hi=Math.max(b.hi,r.temp);if(dist<b.dist){b.dist=dist;b.row=r;}});
  var out=buckets.map(function(b){return b.count<3?null:{lo:b.lo,hi:b.hi,symbol:classify(b.row.symbol)};});
  visible("forecast",!!out[0]&&!!out[1]);if(out[0]&&out[1])out.forEach(function(o,i){txt("f"+(i+1),temp(o.hi)+" / "+temp(o.lo));var u=iconAllowed()?icon(o.symbol,"day"):null;visible("f"+(i+1)+"icon",!!u);if(u)img("f"+(i+1)+"icon",u);});
  mark("weatherReady");if(out[0]&&out[1])mark("forecastReady");visible("source",!preview);if(!preview){var stamp=R.local(weather.checkedAt,geo.tz,cfg.timezoneOffsets);txt("sourceTime","Обновлено "+R.pad(stamp.hour)+":"+R.pad(stamp.minute)+" · ");txt("sourceLink",locale.forecastSource);}
 }
 function countdownUnit(unit,value){
  var forms=locale.countdownUnits&&locale.countdownUnits[unit];
  txt(unit,R.pad(value));
  txt(unit+"Label",forms?forms[R.russianPluralForm(value)]:locale[unit]);
 }
 function render(ms){lastTime=ms;if(ms===null){weatherKey=null;weatherObject=undefined;scene.effect="";scene.weather="unknown";scene.atmosphere=null;scene.lighting=null;digital("--:--");txt("date","");visible("count",false);visible("weather",false);visible("forecast",false);visible("source",false);showDiagnostics();return;}
  var l;try{l=R.local(ms,geo.tz,cfg.timezoneOffsets);}catch(e){digital("--:--");return;}
  scene.solar=R.solarPosition(ms,geo.lat,geo.lon);var override=preview&&["dawn","day","sunset","night"].indexOf(params.light)>=0;scene.light=override?params.light:scene.solar.phase;
  var event=R.active(events,l,geo.region),season=R.season(l,geo.lat),key=event&&event.phase.scene||season;scene.effect=event&&event.phase.effect||"";scene.fireworksMinute=l.hour*60+l.minute;$("main").setAttribute("data-scene",key);$("main").setAttribute("data-countdown",event&&event.phase.countdown?"yes":"no");bg(key);
  digital(R.pad(l.hour)+":"+R.pad(l.minute));txt("date",l.day+" "+locale.months[l.month-1]+" "+l.year);mark("clockReady");
  var countdown=event&&event.phase.countdown,mins=countdown?R.target(ms,l,geo.tz,cfg.timezoneOffsets,countdown.target):null;visible("count",mins!==null);
  if(mins!==null){
   txt("countLabel",locale[countdown.label]||"");
   countdownUnit("days",Math.floor(mins/1440));
   countdownUnit("hours",Math.floor(mins/60)%24);
   countdownUnit("minutes",mins%60);
  }
  if(liveClient)liveClient.tick(ms);
  var wk=Math.floor(ms/60000)+"|"+scene.light;if(weatherObject!==weather||weatherKey!==wk){weatherObject=weather;weatherKey=wk;try{weatherView(ms,l);}catch(e){scene.weather="unknown";scene.atmosphere=null;visible("weather",false);visible("forecast",false);visible("source",false);if(w.console&&w.console.error)w.console.error("DCE forecast",e);}}
  $("main").setAttribute("data-light",scene.light);$("main").setAttribute("data-weather",scene.weather);
  if(w.DCELighting&&cfg.lighting){var sun={elevation:override?({night:-15,dawn:2,day:35,sunset:2})[scene.light]:scene.solar.elevation,azimuth:override?(scene.light==="sunset"?270:90):scene.solar.azimuth,phase:scene.light};scene.lighting=w.DCELighting.calculate(sun,scene.atmosphere,cfg.lighting,scene.pinned,scene.exactLight,geo.azimuth,override);var li=scene.lighting,main=$("main");main.style.setProperty("--scene-grade","brightness("+li.exposure.toFixed(3)+") saturate("+li.saturation.toFixed(3)+") sepia("+li.warmth.toFixed(3)+")");main.setAttribute("data-graded","yes");}showDiagnostics();
 }

 function inspect(){var t=timeClient&&timeClient.stats?timeClient.stats():{},q=effectClient&&effectClient.stats?effectClient.stats():{},n=liveClient&&liveClient.stats?liveClient.stats():{},heap=w.performance&&w.performance.memory?w.performance.memory.usedJSHeapSize:null;return {release:release,startup:startup,mode:preview?"demo":"live",fps:q.fps||0,quality:q.quality||"",frameMs:q.frameMs,frames:q.frames||0,particles:q.particles||0,layers:q.layers||0,fireworks:q.fireworks?{phase:q.fireworks.phase,active:q.fireworks.active,rockets:q.fireworks.rockets}:null,clock:t,weather:n,heapBytes:heap,background:lastBg,scene:$("main").getAttribute("data-scene"),countdown:!$("count").classList.contains("hidden"),weatherVisible:!$("weather").classList.contains("hidden"),forecastVisible:!$("forecast").classList.contains("hidden"),time:lastTime};}
 function showDiagnostics(){if(!diagnostics)return;var t=timeClient&&timeClient.stats?timeClient.stats():{},q=effectClient&&effectClient.stats?effectClient.stats():{},n=liveClient&&liveClient.stats?liveClient.stats():{},heap=w.performance&&w.performance.memory?w.performance.memory.usedJSHeapSize:null;visible("diagnostics",true);txt("diagnostics",[
 "DCE "+release+" | "+(preview?"DEMO":"LIVE"),
 "FPS "+(q.fps||"—")+" / "+(q.quality||"—")+" | draw "+(q.frameMs===undefined?"—":q.frameMs)+" ms",
 "Particles "+(q.particles||0)+" | layers "+(q.layers||0),
 "Fireworks "+(q.fireworks?q.fireworks.phase+" | sparks "+q.fireworks.active+" | rockets "+q.fireworks.rockets:"off"),
 "Clock "+(preview?"fixed":t.status||"starting")+" "+(t.source||"")+" | age "+(t.ageMs==null?"—":Math.floor(t.ageMs/1000)+"s"),
 "Weather "+(n.status||"—")+" | "+(n.zone||"—")+" | "+(n.requests||0)+" req / "+Math.round((n.bytes||0)/1024)+" Ki chars",
 "JS heap "+(heap==null?"n/a":Math.round(heap/1048576)+" MiB")+" | bg "+(lastBg?"set":"fallback"),
 "Startup ms: config "+(startup.configReady===undefined?"—":startup.configReady)+" / clock "+(startup.clockReady===undefined?"—":startup.clockReady)+" / weather "+(startup.weatherReady===undefined?"—":startup.weatherReady)+" / forecast "+(startup.forecastReady===undefined?"—":startup.forecastReady)+" / bg "+(startup.backgroundReady===undefined?"—":startup.backgroundReady)+" / logo "+(startup.logoReady===undefined?"—":startup.logoReady)
 ].join("\n"));}
 function init(){mark("configReady");geo={lat:number(params.lat,-90,90,cfg.defaults.lat),lon:number(params.lon,-180,180,cfg.defaults.lon),alt:number(params.alt,-500,9000,null),azimuth:number(params.azimuth,0,360,null),tz:params.tz||cfg.defaults.timezone,region:id(params.region,cfg.defaults.region),brand:id(params.brand,cfg.defaults.brand)};
  geo.valid=preview||(number(params.lat,-90,90,null)!==null&&number(params.lon,-180,180,null)!==null&&(params.alt===undefined||geo.alt!==null));
  txt("location",String(params.location||(preview?cfg.defaults.location:"")).slice(0,50));clockStyle=cfg.clockStyles.indexOf(params.clock)>=0?params.clock:cfg.clockStyles[Math.floor(Math.random()*cfg.clockStyles.length)];$("clock").className="clock "+clockStyle;
  txt("f1label",locale.tomorrow);txt("f2label",locale.afterTomorrow);
  request(base+"brands/"+geo.brand+"/brand.json",function(br){if(br&&typeof br.logo==="string"&&/^brands\/[a-z0-9-]+\/[a-z0-9.-]+\.svg$/.test(br.logo)){ $("brand").style.background=br.background;$("logo").style.maxWidth=br.maxWidth+"px";$("logo").style.maxHeight=br.maxHeight+"px";$("logo").onload=function(){mark("logoReady");};img("logo",base+br.logo);if($("logo").complete&&$("logo").naturalWidth>0)mark("logoReady");}},5000,true);
  if(preview||cfg.assetsApproved)$("main").style.setProperty("--cloud","url("+base+cfg.effects.cloud+")");
  effectClient=w.DCEEffects($("sky"),function(){return scene;},cfg.effects,["lite","cinematic","max"].indexOf(params.quality)>=0?params.quality:cfg.effects.defaultProfile,options.rasterPreview?rasterScale:undefined);
  if(diagnostics){if(root===d)w.DCEInspect=inspect;if(preview)intervals.push(w.setInterval(showDiagnostics,1000));}
  if(preview){visible("preview",true);txt("preview",locale.preview);var ms=Date.parse(params.at||"2026-12-16T07:38:00Z");if(!isFinite(ms))ms=Date.UTC(2026,11,16,7,38);var candidate=params.weather||"snow",symbol=w.DCEWeather.normalize({symbol:candidate},geo,weatherConfig).weather!=="unknown"?candidate:"snow",demo={symbol:symbol,wind:number(params.wind,0,25,5),windDirection:number(params.winddir,0,360,270),precip:number(params.precip,0,30,null),cloud:number(params.cloud,0,100,null),fog:number(params.fog,0,100,null)};weather={updated:ms,rows:[]};for(var i=-2;i<90;i++)weather.rows.push({time:ms+i*3600000,periodHours:1,temp:(/rain|drizzle/.test(symbol)?6:-4)+Math.sin(i/4)*3,symbol:symbol,wind:demo.wind,windDirection:demo.windDirection,precip:demo.precip,cloud:demo.cloud,fog:demo.fog});render(ms);}
  else{if(params.live!=="0"&&geo.valid&&cfg.liveWeather&&w.DCEWeatherSnapshot)liveClient=w.DCEWeatherSnapshot.create(geo,cfg.liveWeather,function(j){weather=j;if(weatherRenderPending)return;weatherRenderPending=true;later(function(){weatherRenderPending=false;if(weatherObject!==weather&&timeClient){var current=timeClient();if(current!==null)render(current);}},0);},options.services);timeClient=options.services?options.services.time(render,cfg.reliability):w.DCETime(render,cfg.reliability);}
 }
 function bootstrap(){
  var pending={};
  function load(path,cb){var entry=pending[path];if(entry){if(cb){if(entry.done)cb(entry.value);else entry.callbacks.push(cb);}return;}
   entry=pending[path]={done:false,value:null,callbacks:cb?[cb]:[]};
   request(base+path,function(j){entry.done=true;entry.value=j;entry.callbacks.forEach(function(fn){fn(j);});entry.callbacks=[];},5000,true);
  }
  load("config/atmosphere.json",function(c){if(!c||c.version!==release){later(bootstrap,30000);return;}cfg=c;var n=0;function ready(){if(++n!==5)return;if(locale&&events&&weatherConfig)init();else later(bootstrap,30000);}
   load(cfg.locale,function(j){locale=j;ready();});load(cfg.events,function(j){events=j&&j.events;ready();});load(cfg.weatherEffects,function(j){weatherConfig=j;ready();});if(cfg.visualCatalog)load(cfg.visualCatalog,function(j){visualCatalog=j;ready();});else ready();if(cfg.depthProfiles)load(cfg.depthProfiles,function(j){depthProfiles=j;ready();});else ready();
  });
  // The standard release paths can start before atmosphere.json arrives; authoritative paths still come from cfg.
  ["config/locales/ru.json","events/registry.json","config/weather-effects.json","assets/backgrounds/kgz/imported/catalog.json","assets/backgrounds/kgz/depth-profiles.json"].forEach(function(path){load(path);});
 }
 bootstrap();return {inspect:inspect,dispose:function(){if(disposed)return;disposed=true;resourceCancels.forEach(function(c){c();});resourceCancels=[];timers.forEach(function(t){w.clearTimeout(t);});intervals.forEach(function(t){w.clearInterval(t);});requests.forEach(function(x){x.onreadystatechange=null;x.onerror=null;try{x.abort();}catch(e){}});timers=[];intervals=[];requests=[];if(resizeObserver)resizeObserver.disconnect();else w.removeEventListener("resize",fit);[timeClient,liveClient,effectClient].forEach(function(c){if(c&&c.dispose)c.dispose();});["bg","logo","icon","f1icon","f2icon"].forEach(function(id){var e=$(id);if(e){e.onload=null;e.onerror=null;e.removeAttribute("src");}});if(root===d&&w.DCEInspect===inspect)delete w.DCEInspect;}};
}w.DCEAtmosphere={mount:player};if(d.getElementById("stage"))player(d);
})(window,document);
