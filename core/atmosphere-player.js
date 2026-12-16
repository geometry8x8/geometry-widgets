(function player(w,d){
 "use strict";var base="../../../",R=w.DCERules,$=function(id){return d.getElementById(id);},params={},preview=false,cfg,locale,events,geo,clockStyle,scene={light:"night",weather:"unknown"},lastScene="",lastTime=null,lastBg="",weather=null,weatherBusy=false,lastWeather=-Infinity,random=Math.random();
 (w.location.search||"").slice(1).split("&").forEach(function(p){var a=p.split("=");try{params[decodeURIComponent(a[0])]=decodeURIComponent(a.slice(1).join("="));}catch(e){}});
 preview=params.preview==="1";
 function request(path,done){var x=new XMLHttpRequest(),ended=false,timer;function finish(v){if(ended)return;ended=true;clearTimeout(timer);done(v);}try{x.open("GET",path,true);x.onreadystatechange=function(){if(x.readyState===4){try{finish(x.status===200?JSON.parse(x.responseText):null);}catch(e){finish(null);}}};x.onerror=function(){finish(null);};timer=setTimeout(function(){finish(null);try{x.abort();}catch(e){}},5000);x.send();}catch(e){finish(null);}}
 function txt(id,v){$(id).textContent=v;}function visible(id,v){$(id).classList.toggle("hidden",!v);}
 function fit(){$("stage").style.setProperty("--zoom",Math.min(w.innerWidth/448,w.innerHeight/1344));}
 fit();w.addEventListener("resize",fit);
 function number(v,min,max,fallback){if(v===undefined||v==="")return fallback;var n=Number(v);return isFinite(n)&&n>=min&&n<=max?n:fallback;}
 function id(v,f){return /^[a-z0-9-]+$/.test(v||"")?v:f;}
 function icon(kind,light){var k=kind==="clear"&&light==="night"?"moon":cfg.icons[kind]||"cloud";return base+"assets/weather-icons/icon-"+k+".webp";}
 function img(id,url){var e=$(id);if(e.getAttribute("src")!==url)e.src=url;}
 function digital(value){if(clockStyle!=="segment"){txt("clock",value);return;}if(value.indexOf("-")>=0){txt("clock",value);return;}var map=["abcdef","bc","abdeg","abcdg","bcfg","acdfg","acdefg","abc","abcdefg","abcdfg"],paths={a:"M8 0H48L54 6L48 12H8L2 6Z",b:"M49 9L55 15V36L49 42L43 36V15Z",c:"M49 46L55 52V73L49 79L43 73V52Z",d:"M8 76H48L54 82L48 88H8L2 82Z",e:"M6 46L12 52V73L6 79L0 73V52Z",f:"M6 9L12 15V36L6 42L0 36V15Z",g:"M8 38H48L54 44L48 50H8L2 44Z"},s='<svg viewBox="0 0 400 105" xmlns="http://www.w3.org/2000/svg" fill="#f4faff">',digits=value.replace(":","").split("");digits.forEach(function(n,i){s+='<g transform="translate('+[35,112,225,302][i]+' 8)">';map[+n].split("").forEach(function(k){s+='<path d="'+paths[k]+'"/>';});s+="</g>";});$("clock").innerHTML=s+'<circle cx="200" cy="36" r="6"/><circle cx="200" cy="72" r="6"/></svg>';}
 function bg(key){var sets=cfg.scenes[geo.region]||cfg.scenes.kgz,items=sets[key]||[],v=items[Math.floor(random*items.length)];if(!v||(!preview&&!cfg.assetsApproved)){ $("bg").className="landscape";return;}if(v===lastBg)return;lastBg=v;$("bg").onload=function(){$("bg").className="landscape show";};$("bg").onerror=function(){$("bg").className="landscape";lastBg="";};img("bg",base+v);}
 function classify(s){s=String(s||"");return /thunder/.test(s)?"thunder":/sleet/.test(s)?"sleet":/snow/.test(s)?"snow":/rain/.test(s)?"rain":/fog/.test(s)?"fog":/cloud/.test(s)?"cloud":/clear|fair/.test(s)?"clear":"unknown";}
 function temp(n){return (n>0?"+":"")+Math.round(n)+"°";}
 function weatherView(ms,l){var live=weather&&Array.isArray(weather.rows)&&weather.rows.length&&ms-weather.updated<=cfg.weatherMaxAgeMs&&ms-weather.updated>=-300000,rows=live?weather.rows:[],near=null,best=Infinity;
  rows.forEach(function(r){var gap=Math.abs(r.time-ms);if(gap<best){near=r;best=gap;}});
  if(!near||best>10800000||!isFinite(near.temp)){scene.weather="unknown";visible("weather",false);visible("forecast",false);visible("source",false);return;}
  scene.weather=classify(near.symbol);visible("weather",true);txt("temp",temp(near.temp));txt("condition",locale.weather[scene.weather]||"");if(preview||cfg.assetsApproved){visible("icon",true);img("icon",icon(scene.weather,scene.light));}else visible("icon",false);
  var days=[],localDay=R.iso(l);for(var i=1;i<=2;i++){var q=new Date(Date.UTC(l.year,l.month-1,l.day+i));days.push(q.toISOString().slice(0,10));}
  var out=days.map(function(day){var list=rows.filter(function(r){return R.iso(R.local(r.time,geo.tz,cfg.timezoneOffsets))===day&&isFinite(r.temp);});if(list.length<3)return null;var v=list.map(function(r){return r.temp;});return {lo:Math.min.apply(null,v),hi:Math.max.apply(null,v),symbol:classify(list[Math.floor(list.length/2)].symbol)};});
  visible("forecast",!!out[0]&&!!out[1]);if(out[0]&&out[1])out.forEach(function(o,i){txt("f"+(i+1),temp(o.hi)+" / "+temp(o.lo));visible("f"+(i+1)+"icon",preview||cfg.assetsApproved);if(preview||cfg.assetsApproved)img("f"+(i+1)+"icon",icon(o.symbol,"day"));});
  visible("source",!preview);txt("source",locale.forecastSource);
 }
 function render(ms){lastTime=ms;if(ms===null){digital("--:--");txt("date","");visible("count",false);visible("weather",false);visible("forecast",false);visible("source",false);return;}
  var l;try{l=R.local(ms,geo.tz,cfg.timezoneOffsets);}catch(e){digital("--:--");return;}
  scene.light=R.solar(ms,geo.lat,geo.lon);if(preview&&["dawn","day","sunset","night"].indexOf(params.light)>=0)scene.light=params.light;
  var event=R.active(events,l,geo.region),season=R.season(l,geo.lat),key=event&&event.phase.scene||season;bg(key);
  digital(R.pad(l.hour)+":"+R.pad(l.minute));txt("date",l.day+" "+locale.months[l.month-1]);
  weatherView(ms,l);$("main").setAttribute("data-light",scene.light);$("main").setAttribute("data-weather",scene.weather);
  var countdown=event&&event.phase.countdown,mins=countdown?R.target(ms,l,geo.tz,cfg.timezoneOffsets,countdown.target):null;visible("count",mins!==null&&mins>0);if(mins!==null&&mins>0){txt("countLabel",locale[countdown.label]||"");txt("days",R.pad(Math.floor(mins/1440)));txt("hours",R.pad(Math.floor(mins/60)%24));txt("minutes",R.pad(mins%60));}
  if(!preview&&cfg.weatherGateway&&w.performance&&w.performance.now()-lastWeather>600000)loadWeather();
 }
 function loadWeather(){if(weatherBusy||!cfg.weatherGateway)return;weatherBusy=true;lastWeather=w.performance.now();var u=cfg.weatherGateway.replace(/\/$/,"")+"/weather?lat="+geo.lat+"&lon="+geo.lon+"&alt="+geo.alt;request(u,function(j){weatherBusy=false;if(j&&Array.isArray(j.rows)&&typeof j.updated==="number")weather=j;render(lastTime);});}
 function init(){geo={lat:number(params.lat,-90,90,cfg.defaults.lat),lon:number(params.lon,-180,180,cfg.defaults.lon),alt:number(params.alt,-500,9000,800),tz:params.tz||cfg.defaults.timezone,region:id(params.region,cfg.defaults.region),brand:id(params.brand,cfg.defaults.brand)};
  txt("location",String(params.location||cfg.defaults.location).slice(0,50));clockStyle=cfg.clockStyles.indexOf(params.clock)>=0?params.clock:cfg.clockStyles[Math.floor(Math.random()*cfg.clockStyles.length)];$("clock").className="clock "+clockStyle;
  txt("daysLabel",locale.days);txt("hoursLabel",locale.hours);txt("minutesLabel",locale.minutes);txt("f1label",locale.tomorrow);txt("f2label",locale.afterTomorrow);
  request(base+"brands/"+geo.brand+"/brand.json",function(br){if(br&&typeof br.logo==="string"&&/^brands\/[a-z0-9-]+\/[a-z0-9.-]+\.svg$/.test(br.logo)){ $("brand").style.background=br.background;$("logo").style.maxWidth=br.maxWidth+"px";$("logo").style.maxHeight=br.maxHeight+"px";img("logo",base+br.logo);}});
  if(preview||cfg.assetsApproved)$("main").style.setProperty("--cloud","url("+base+cfg.effects.cloud+")");
  w.DCEEffects($("sky"),function(){return scene;},cfg.effects);
  if(preview){visible("preview",true);txt("preview",locale.preview);var ms=Date.parse(params.at||"2026-12-16T07:38:00Z");if(!isFinite(ms))ms=Date.UTC(2026,11,16,7,38);var symbol=["snow","rain","fog","cloud","clear"].indexOf(params.weather)>=0?params.weather:"snow";weather={updated:ms,rows:[]};for(var i=-2;i<90;i++)weather.rows.push({time:ms+i*3600000,temp:-4+Math.sin(i/4)*3,symbol:symbol});render(ms);}
  else{loadWeather();w.DCETime(render);}
 }
 request(base+"config/atmosphere.json",function(c){if(!c)return;cfg=c;var n=0;function ready(){if(++n===2&&locale&&events)init();}request(base+cfg.locale,function(j){locale=j;ready();});request(base+cfg.events,function(j){events=j&&j.events;ready();});});
})(window,document);
