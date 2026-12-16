(function player(w,d){
 "use strict";var base="../../../",release="0.8.5-alpha",R=w.DCERules,$=function(id){return d.getElementById(id);},params={},preview=false,cfg,locale,events,weatherConfig,visualCatalog=null,depthProfiles=null,depthKey="",geo,clockStyle,scene={light:"night",weather:"unknown"},lastScene="",lastTime=null,lastBg="",weather=null,liveClient=null,timeClient=null,effectClient=null,weatherKey=null,weatherObject=undefined,bgRetry=0,bgFailed="",diagnostics=false,random=Math.random();
 (w.location.search||"").slice(1).split("&").forEach(function(p){var a=p.split("=");try{params[decodeURIComponent(a[0])]=decodeURIComponent(a.slice(1).join("="));}catch(e){}});
 preview=params.preview==="1";diagnostics=params.diagnostics==="1";
 function request(path,done,timeout){var local=path.indexOf(base)===0,key=((w.location&&/\/staging\//.test(w.location.pathname||""))?"dce-staging-":"")+"dce-config:"+release+":"+path;function cached(){if(!local)return null;try{return JSON.parse(w.localStorage.getItem(key)||"null");}catch(e){return null;}}function remember(v){if(!local||!v)return;try{w.localStorage.setItem(key,JSON.stringify(v));}catch(e){}}var x=new XMLHttpRequest(),ended=false,timer;function finish(v){if(ended)return;ended=true;clearTimeout(timer);if(v)remember(v);done(v||cached());}try{x.open("GET",path.indexOf(base)===0?path+(path.indexOf("?")<0?"?":"&")+"v="+release:path,true);x.onreadystatechange=function(){if(x.readyState===4){var data=null;try{if(x.status===200)data=JSON.parse(x.responseText);}catch(e){}finish(data);}};x.onerror=function(){finish(null);};timer=setTimeout(function(){finish(null);try{x.abort();}catch(e){}},timeout||5000);x.send();}catch(e){finish(null);}}
 function txt(id,v){var e=$(id),s=String(v);if(e.textContent!==s)e.textContent=s;}function visible(id,v){var e=$(id),hide=!v;if(e.classList.contains("hidden")!==hide)e.classList.toggle("hidden",hide);}
 function fit(){$("stage").style.setProperty("--zoom",Math.min(w.innerWidth/448,w.innerHeight/1344));}
 fit();w.addEventListener("resize",fit);
 function number(v,min,max,fallback){if(v===undefined||v==="")return fallback;var n=Number(v);return isFinite(n)&&n>=min&&n<=max?n:fallback;}
 function id(v,f){return /^[a-z0-9-]+$/.test(v||"")?v:f;}
 function iconAllowed(){return preview||cfg.weatherIconsApproved===true;}
 function icon(state,light){return w.DCEWeatherIcons.uri(state,light,base);}
 function img(id,url){var e=$(id);if(e.getAttribute("src")!==url)e.src=url;}
 function digital(value){w.DCEClock($("clock"),value,clockStyle,w.DCESegmentShapes,w.DCESegmentLit);}
 function updateDepth(path,focus,pinned,countdown){
  var shift=countdown?(pinned?-(pinned.countdownShiftPx||124):-90):0,zoom=countdown?1.02:1;
  var k=path+"|"+focus.join(",")+"|"+shift+"|"+zoom;
  if(k===depthKey)return;depthKey=k;scene.depth=null;scene.depthDebug=preview&&params.depth==="1";
  if(!cfg.effects.depthEnabled||preview&&params.depth==="0"||!w.DCEDepth||!depthProfiles||!depthProfiles.scenes)return;
  try{scene.depth=w.DCEDepth.build(depthProfiles.scenes[path],{width:cfg.layout.main.width,height:cfg.layout.main.height,focus:focus,shift:shift,zoom:zoom});}catch(e){if(w.console&&w.console.warn)w.console.warn("DCE depth",e);}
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
  if(pinned)$("main").style.setProperty("--countdown-shift",String(pinned.countdownShiftPx||124)+"px");
  txt("assetCredit",selected?selected.author+" · "+selected.license:"");visible("assetCredit",!!selected);
  var focus=selected?selected.focus:[.5,.5],countdown=$("main").getAttribute("data-countdown")==="yes";
  if(v===bgFailed&&Date.now()<bgRetry)return;
  if(v===lastBg){if($("bg").complete&&$("bg").naturalWidth>0)updateDepth(v,focus,pinned,countdown);return;}lastBg=v;scene.depth=null;depthKey="";
  $("bg").onload=function(){bgFailed="";$("bg").className="landscape show";updateDepth(v,focus,pinned,countdown);};
  $("bg").onerror=function(){$("bg").className="landscape";bgFailed=v;bgRetry=Date.now()+30000;lastBg="";scene.depth=null;depthKey="";visible("assetCredit",false);$("bg").removeAttribute("src");};
  img("bg",base+v);
  if($("bg").complete&&$("bg").naturalWidth>0){$("bg").className="landscape show";updateDepth(v,focus,pinned,countdown);}
 }
 function classify(s){return w.DCEWeather.normalize({symbol:s},geo,weatherConfig);}
 function temp(n){return (n>0?"+":"")+Math.round(n)+"°";}
 function weatherView(ms,l){var live=weather&&Array.isArray(weather.rows)&&weather.rows.length&&ms-weather.updated<=(preview?cfg.weatherMaxAgeMs:cfg.liveWeather.modelMaxAgeMs)&&ms-weather.updated>=-300000,rows=live?weather.rows:[],near=null,best=Infinity;
  rows.forEach(function(r){var gap=Math.abs(r.time-ms);if(r.periodHours>0&&ms>=r.time&&ms<r.time+r.periodHours*3600000){if(!near||!(best<0)||r.time>near.time){near=r;best=-1;}}else if(best>=0&&gap<best){near=r;best=gap;}});
  if(!near||best>10800000||!isFinite(near.temp)){scene.weather="unknown";scene.atmosphere=w.DCEWeather.normalize({},geo,weatherConfig);scene.wind=null;scene.precip=null;visible("weather",false);visible("forecast",false);visible("source",false);return;}
  scene.atmosphere=w.DCEWeather.normalize(near,geo,weatherConfig);scene.weather=scene.atmosphere.weather;scene.wind=near.wind;scene.precip=near.precip;visible("weather",true);txt("temp",temp(near.temp));txt("condition",w.DCEWeather.label(scene.atmosphere,locale));if(iconAllowed()&&scene.weather!=="unknown"){visible("icon",true);img("icon",icon(scene.atmosphere,scene.light));}else visible("icon",false);
  var days=[],localDay=R.iso(l);for(var i=1;i<=2;i++){var q=new Date(Date.UTC(l.year,l.month-1,l.day+i));days.push(q.toISOString().slice(0,10));}
  days.forEach(function(day,i){var month=Number(day.slice(5,7))-1,short=locale.monthsShort||["янв","фев","мар","апр","мая","июн","июл","авг","сен","окт","ноя","дек"];txt("f"+(i+1)+"label",Number(day.slice(8))+" "+(short[month]||(locale.months||[])[month]||day.slice(5,7)));});
  var out=days.map(function(day){var list=rows.filter(function(r){return R.iso(R.local(r.time,geo.tz,cfg.timezoneOffsets))===day&&isFinite(r.temp);});if(list.length<3)return null;var v=list.map(function(r){return r.temp;});return {lo:Math.min.apply(null,v),hi:Math.max.apply(null,v),symbol:classify(list.slice().sort(function(a,b){var x=R.local(a.time,geo.tz,cfg.timezoneOffsets),y=R.local(b.time,geo.tz,cfg.timezoneOffsets);return Math.abs(x.hour*60+x.minute-720)-Math.abs(y.hour*60+y.minute-720);})[0].symbol)};});
  visible("forecast",!!out[0]&&!!out[1]);if(out[0]&&out[1])out.forEach(function(o,i){txt("f"+(i+1),temp(o.hi)+" / "+temp(o.lo));var u=iconAllowed()?icon(o.symbol,"day"):null;visible("f"+(i+1)+"icon",!!u);if(u)img("f"+(i+1)+"icon",u);});
  visible("source",!preview);if(!preview){var stamp=R.local(weather.checkedAt,geo.tz,cfg.timezoneOffsets);txt("sourceTime","Обновлено "+R.pad(stamp.hour)+":"+R.pad(stamp.minute)+" · ");txt("sourceLink",locale.forecastSource);}
 }
 function render(ms){lastTime=ms;if(ms===null){weatherKey=null;weatherObject=undefined;scene.effect="";scene.weather="unknown";scene.atmosphere=null;scene.lighting=null;digital("--:--");txt("date","");visible("count",false);visible("weather",false);visible("forecast",false);visible("source",false);showDiagnostics();return;}
  var l;try{l=R.local(ms,geo.tz,cfg.timezoneOffsets);}catch(e){digital("--:--");return;}
  scene.solar=R.solarPosition(ms,geo.lat,geo.lon);var override=preview&&["dawn","day","sunset","night"].indexOf(params.light)>=0;scene.light=override?params.light:scene.solar.phase;
  var event=R.active(events,l,geo.region),season=R.season(l,geo.lat),key=event&&event.phase.scene||season;scene.effect=event&&event.phase.effect||"";scene.fireworksMinute=l.minute;$("main").setAttribute("data-scene",key);$("main").setAttribute("data-countdown",event&&event.phase.countdown?"yes":"no");bg(key);
  digital(R.pad(l.hour)+":"+R.pad(l.minute));txt("date",l.day+" "+locale.months[l.month-1]+" "+l.year);
  var countdown=event&&event.phase.countdown,mins=countdown?R.target(ms,l,geo.tz,cfg.timezoneOffsets,countdown.target):null;visible("count",mins!==null);if(mins!==null){txt("countLabel",locale[countdown.label]||"");txt("days",R.pad(Math.floor(mins/1440)));txt("hours",R.pad(Math.floor(mins/60)%24));txt("minutes",R.pad(mins%60));}
  if(liveClient)liveClient.tick(ms);
  var wk=Math.floor(ms/60000)+"|"+scene.light;if(weatherObject!==weather||weatherKey!==wk){weatherObject=weather;weatherKey=wk;try{weatherView(ms,l);}catch(e){scene.weather="unknown";scene.atmosphere=null;visible("weather",false);visible("forecast",false);visible("source",false);if(w.console&&w.console.error)w.console.error("DCE forecast",e);}}
  $("main").setAttribute("data-light",scene.light);$("main").setAttribute("data-weather",scene.weather);
  if(w.DCELighting&&cfg.lighting){var sun={elevation:override?({night:-15,dawn:2,day:35,sunset:2})[scene.light]:scene.solar.elevation,azimuth:override?(scene.light==="sunset"?270:90):scene.solar.azimuth,phase:scene.light};scene.lighting=w.DCELighting.calculate(sun,scene.atmosphere,cfg.lighting,scene.pinned,scene.exactLight,geo.azimuth,override);var li=scene.lighting,main=$("main");main.style.setProperty("--scene-grade","brightness("+li.exposure.toFixed(3)+") saturate("+li.saturation.toFixed(3)+") sepia("+li.warmth.toFixed(3)+")");main.setAttribute("data-graded","yes");}showDiagnostics();
 }

 function inspect(){var t=timeClient&&timeClient.stats?timeClient.stats():{},q=effectClient&&effectClient.stats?effectClient.stats():{},n=liveClient&&liveClient.stats?liveClient.stats():{},heap=w.performance&&w.performance.memory?w.performance.memory.usedJSHeapSize:null;return {release:release,mode:preview?"demo":"live",fps:q.fps||0,quality:q.quality||"",frameMs:q.frameMs,frames:q.frames||0,particles:q.particles||0,layers:q.layers||0,fireworks:q.fireworks?{phase:q.fireworks.phase,active:q.fireworks.active,rockets:q.fireworks.rockets}:null,clock:t,weather:n,heapBytes:heap,background:lastBg,scene:$("main").getAttribute("data-scene"),countdown:!$("count").classList.contains("hidden"),weatherVisible:!$("weather").classList.contains("hidden"),forecastVisible:!$("forecast").classList.contains("hidden"),time:lastTime};}
 function showDiagnostics(){if(!diagnostics)return;var t=timeClient&&timeClient.stats?timeClient.stats():{},q=effectClient&&effectClient.stats?effectClient.stats():{},n=liveClient&&liveClient.stats?liveClient.stats():{},heap=w.performance&&w.performance.memory?w.performance.memory.usedJSHeapSize:null;visible("diagnostics",true);txt("diagnostics",[
 "DCE "+release+" | "+(preview?"DEMO":"LIVE"),
 "FPS "+(q.fps||"—")+" / "+(q.quality||"—")+" | draw "+(q.frameMs===undefined?"—":q.frameMs)+" ms",
 "Particles "+(q.particles||0)+" | layers "+(q.layers||0),
 "Fireworks "+(q.fireworks?q.fireworks.phase+" | sparks "+q.fireworks.active+" | rockets "+q.fireworks.rockets:"off"),
 "Clock "+(preview?"fixed":t.status||"starting")+" "+(t.source||"")+" | age "+(t.ageMs==null?"—":Math.floor(t.ageMs/1000)+"s"),
 "Weather "+(n.status||"—")+" | "+(n.zone||"—")+" | "+(n.requests||0)+" req / "+Math.round((n.bytes||0)/1024)+" Ki chars",
 "JS heap "+(heap==null?"n/a":Math.round(heap/1048576)+" MiB")+" | bg "+(lastBg?"set":"fallback")
 ].join("\n"));}
 function init(){geo={lat:number(params.lat,-90,90,cfg.defaults.lat),lon:number(params.lon,-180,180,cfg.defaults.lon),alt:number(params.alt,-500,9000,null),azimuth:number(params.azimuth,0,360,null),tz:params.tz||cfg.defaults.timezone,region:id(params.region,cfg.defaults.region),brand:id(params.brand,cfg.defaults.brand)};
  geo.valid=preview||(number(params.lat,-90,90,null)!==null&&number(params.lon,-180,180,null)!==null&&(params.alt===undefined||geo.alt!==null));
  txt("location",String(params.location||(preview?cfg.defaults.location:"")).slice(0,50));clockStyle=cfg.clockStyles.indexOf(params.clock)>=0?params.clock:cfg.clockStyles[Math.floor(Math.random()*cfg.clockStyles.length)];$("clock").className="clock "+clockStyle;
  txt("daysLabel",locale.days);txt("hoursLabel",locale.hours);txt("minutesLabel",locale.minutes);txt("f1label",locale.tomorrow);txt("f2label",locale.afterTomorrow);
  request(base+"brands/"+geo.brand+"/brand.json",function(br){if(br&&typeof br.logo==="string"&&/^brands\/[a-z0-9-]+\/[a-z0-9.-]+\.svg$/.test(br.logo)){ $("brand").style.background=br.background;$("logo").style.maxWidth=br.maxWidth+"px";$("logo").style.maxHeight=br.maxHeight+"px";img("logo",base+br.logo);}});
  if(preview||cfg.assetsApproved)$("main").style.setProperty("--cloud","url("+base+cfg.effects.cloud+")");
  effectClient=w.DCEEffects($("sky"),function(){return scene;},cfg.effects,["lite","cinematic","max"].indexOf(params.quality)>=0?params.quality:cfg.effects.defaultProfile);
  if(diagnostics){w.DCEInspect=inspect;if(preview)w.setInterval(showDiagnostics,1000);}
  if(preview){visible("preview",true);txt("preview",locale.preview);var ms=Date.parse(params.at||"2026-12-16T07:38:00Z");if(!isFinite(ms))ms=Date.UTC(2026,11,16,7,38);var candidate=params.weather||"snow",symbol=w.DCEWeather.normalize({symbol:candidate},geo,weatherConfig).weather!=="unknown"?candidate:"snow",demo={symbol:symbol,wind:number(params.wind,0,25,5),windDirection:number(params.winddir,0,360,270),precip:number(params.precip,0,30,null),cloud:number(params.cloud,0,100,null),fog:number(params.fog,0,100,null)};weather={updated:ms,rows:[]};for(var i=-2;i<90;i++)weather.rows.push({time:ms+i*3600000,periodHours:1,temp:(/rain|drizzle/.test(symbol)?6:-4)+Math.sin(i/4)*3,symbol:symbol,wind:demo.wind,windDirection:demo.windDirection,precip:demo.precip,cloud:demo.cloud,fog:demo.fog});render(ms);}
  else{if(params.live!=="0"&&geo.valid&&cfg.liveWeather&&w.DCEWeatherSnapshot)liveClient=w.DCEWeatherSnapshot.create(geo,cfg.liveWeather,function(j){weather=j;});timeClient=w.DCETime(render,cfg.reliability);}
 }
 function bootstrap(){request(base+"config/atmosphere.json",function(c){if(!c||c.version!==release){setTimeout(bootstrap,30000);return;}cfg=c;var n=0;function ready(){if(++n!==5)return;if(locale&&events&&weatherConfig)init();else setTimeout(bootstrap,30000);}request(base+cfg.locale,function(j){locale=j;ready();});request(base+cfg.events,function(j){events=j&&j.events;ready();});request(base+cfg.weatherEffects,function(j){weatherConfig=j;ready();});if(cfg.visualCatalog)request(base+cfg.visualCatalog,function(j){visualCatalog=j;ready();});else ready();if(cfg.depthProfiles)request(base+cfg.depthProfiles,function(j){depthProfiles=j;ready();});else ready();});}
 bootstrap();
})(window,document);
