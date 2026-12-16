(function adapter(w){
 "use strict";
 function finite(x,a,b){return typeof x==="number"&&isFinite(x)&&x>=a&&x<=b?x:null;}
 function symbol(r){
  var c=String(r.conditions||"").toLowerCase(),i=String(r.icon||"").toLowerCase(),p=Array.isArray(r.preciptype)?r.preciptype:[],has=function(s){return p.indexOf(s)>=0;};
  var thunder=/thunder/.test(c+" "+i),showers=/shower/.test(c+" "+i),kind="unknown",strength="moderate";
  if(/\bhail\b/.test(c))kind="hail";
  else if(/\bblizzard\b/.test(c))kind="blizzard";
  else if(/\bdust storm\b/.test(c))kind="dust";
  else if(/\bsandstorm\b|\bsand storm\b/.test(c))kind="sandstorm";
  else if(has("freezingrain")||/freezing rain/.test(c))kind="freezingrain";
  else if(/snow grains/.test(c))kind="snowgrains";
  else if(has("rain")&&has("snow")||/sleet|rain and snow/.test(c))kind="sleet";
  else if(/drizzle/.test(c))kind="drizzle";
  else if(has("snow")||/snow/.test(i)||/\bsnow\b/.test(c))kind="snow";
  else if(has("rain")||/rain|showers/.test(i)||/\brain\b/.test(c))kind="rain";
  else if(has("ice"))kind="unknown";
  else if(thunder)kind="thunder";
  else if(/fog/.test(i)||/\bfog\b/.test(c))kind="fog";
  else if(/partly-cloudy/.test(i))kind="partlycloudy";
  else if(i==="cloudy")kind="cloudy";
  else if(/^clear-/.test(i))kind="clearsky";
  if(/^(rain|snow|sleet)$/.test(kind)){if(new RegExp("(?:heavy|intense)\\s+(?:freezing\\s+)?"+kind).test(c))strength="heavy";else if(new RegExp("(?:light|slight)\\s+"+kind).test(c))strength="light";}
  // Only reported intensity; precipitation amount in currentConditions has no reliable hourly interval.
  var code=kind;if(/^(rain|snow|sleet)$/.test(kind)){code=(strength==="moderate"?"":strength)+kind+(showers?"showers":"")+(thunder?"andthunder":"");if(strength==="light"&&showers&&thunder&&(kind==="snow"||kind==="sleet"))code="light"+"s"+kind+"showersandthunder";}
  return {symbol:code,thunder:thunder,shower:showers};
 }
 function parse(j,now){
  if(!j||typeof j!=="object"||!Array.isArray(j.days))return null;
  var r=j.currentConditions||{},time=finite(r.datetimeEpoch,0,4102444800),temp=finite(r.temp,-100,70),s=symbol(r),current=null;
  if(time!==null&&temp!==null&&time*1000<=now+300000&&now-time*1000<=7200000)current={time:time*1000,temp:temp,symbol:s.symbol,reportedThunder:s.thunder,reportedShower:s.shower,wind:finite(r.windspeed,0,540)===null?null:r.windspeed/3.6,windDirection:finite(r.winddir,0,360),cloud:finite(r.cloudcover,0,100),humidity:finite(r.humidity,0,100),dewPoint:finite(r.dew,-100,70)};
  var daily=j.days.slice(0,4).map(function(d){var lo=finite(d.tempmin,-100,70),hi=finite(d.tempmax,-100,70);return /^\d{4}-\d{2}-\d{2}$/.test(d.datetime||"")&&lo!==null&&hi!==null&&lo<=hi?{date:d.datetime,lo:lo,hi:hi,symbol:symbol(d).symbol}:null;}).filter(function(x){return !!x;});
  if(!current&&!daily.length)return null;
  return {provider:"visual-crossing",received:now,current:current,daily:daily};
 }
 function nextRetry(status,header,now,c){var n=/^\d+$/.test(header||"")?now+Number(header)*1000:Date.parse(header||"")||0;return Math.max(now+(status===429||status===403?c.limitBackoffMs:c.errorBackoffMs),n);}
 function allowed(g,c){return c.locations.some(function(x){return Math.abs(x.lat-g.lat)<.00005&&Math.abs(x.lon-g.lon)<.00005;});}
 function url(g,days,c){return c.endpoint+g.lat.toFixed(4)+","+g.lon.toFixed(4)+"/"+days[0]+"/"+days[2]+"?unitGroup=metric&include=current,days&elements=datetime,datetimeEpoch,temp,tempmax,tempmin,preciptype,windspeed,winddir,cloudcover,humidity,dew,icon,conditions&iconSet=icons2&lang=en&contentType=json";}
 function create(g,c,onData){
  var key="dce-vc-pilot-v1:"+g.lat.toFixed(4)+","+g.lon.toFixed(4),store=null,busy=false,record=null;
  try{store=w.localStorage;var raw=store.getItem(key);record=raw?JSON.parse(raw):{};if(!record||typeof record!=="object")record={};store.setItem(key,JSON.stringify(record));}catch(e){store=null;}
  function save(){try{store.setItem(key,JSON.stringify(record));return true;}catch(e){store=null;return false;}}
  function tick(now,days){
   if(!store||!allowed(g,c)||!isFinite(now))return;
   if(record.data&&record.data.provider==="visual-crossing"&&now>=record.data.received&&now-record.data.received<=c.forecastTTL)onData(record.data);
   else if(record.data){delete record.data;save();onData(null);}
   if(busy||now<(record.next||0))return;
   // Reserve the interval before the request, so a controller reload does not create a request storm.
   record.next=now+c.errorBackoffMs;if(!save())return;
   busy=true;var x=new XMLHttpRequest(),ended=false,timer,start=now,mono=w.performance&&w.performance.now?w.performance.now():null;
   function finish(status,j,h){if(ended)return;ended=true;clearTimeout(timer);busy=false;var received=start+(mono===null?0:Math.max(0,w.performance.now()-mono));var data=status===200?parse(j,received):null;if(data){record.data=data;record.next=received+c.refreshMinMs+Math.floor(Math.random()*60000);save();onData(data);}else{record.next=nextRetry(status,h,received,c);save();}}
   try{x.open("GET",url(g,days,c),true);x.onreadystatechange=function(){if(x.readyState!==4)return;var j=null,h=null;try{j=JSON.parse(x.responseText);}catch(e){}try{h=x.getResponseHeader("Retry-After");}catch(e){}finish(x.status,j,h);};x.onerror=function(){finish(0,null,null);};timer=setTimeout(function(){finish(0,null,null);try{x.abort();}catch(e){}},7000);x.send();}catch(e){finish(0,null,null);}
  }
  return {tick:tick,enabled:!!store&&allowed(g,c)};
 }
 w.DCEVisualCrossing={parse:parse,symbol:symbol,allowed:allowed,url:url,nextRetry:nextRetry,create:create};
})(window);
