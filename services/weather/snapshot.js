(function(w){"use strict";
 function zone(g){return (Math.round(g.lat*20)/20).toFixed(2)+","+(Math.round(g.lon*20)/20).toFixed(2);}
 function point(g){return (Math.trunc(g.lat*10000)/10000).toFixed(4)+","+(Math.trunc(g.lon*10000)/10000).toFixed(4);}
 function valid(z,id,now,c){return !!z&&z.zone===id&&typeof z.updated==="number"&&isFinite(z.updated)&&typeof z.checkedAt==="number"&&isFinite(z.checkedAt)&&now-z.updated<=c.modelMaxAgeMs&&now-z.checkedAt<=c.maxCheckAgeMs&&z.updated<=now+300000&&z.checkedAt<=now+300000&&Array.isArray(z.rows)&&z.rows.length>0&&z.rows.length<=120&&z.rows.some(function(r){return Math.abs(r.time-now)<=10800000;});}
 function select(j,g,now,c){
  if(!j||j.schemaVersion!==(c.exactPoints?2:1)||j.provider!=="MET Norway"||!j.locations)return null;
  var id=c.exactPoints?point(g):zone(g),keys=c.exactPoints?Object.keys(j.locations).filter(function(k){return k.indexOf(id+",")===0;}):[id],z=keys.length===1?j.locations[keys[0]]:null;if(!z||!z.zone||z.zone.id!==keys[0]||!Array.isArray(z.rows)||z.rows.length>120)return null;
  var rows=z.rows.filter(function(r){return r&&typeof r.time==="number"&&isFinite(r.time)&&typeof r.temp==="number"&&isFinite(r.temp)&&r.temp>=-100&&r.temp<=70;});
  var record={updated:z.updated,checkedAt:z.checkedAt,rows:rows,zone:id};
  return valid(record,id,now,c)?record:null;
 }
 function create(g,c,onData,services){var cancelShared=null,disposed=false,activeX=null,activeTimer=null;
  var id=c.exactPoints?point(g):zone(g),key=((w.location&&/\/staging\//.test(w.location.pathname||""))?"dce-staging-":"")+(c.exactPoints?"dce-weather-points-v1:":"dce-weather-v2:")+id,record=null,next=0,busy=false,latest=null,delivered=undefined,storage=null,loaded=false,stat={status:"idle",requests:0,bytes:0,cache:false,zone:id,errors:0};
  try{if(!services&&c.storage!==false)storage=w.localStorage;}catch(e){}
  function load(now){if(loaded)return;loaded=true;try{if(!storage)return;var raw=storage.getItem(key);if(!raw||raw.length>150000)return;var s=JSON.parse(raw);if(valid(s.record,id,now,c)){record=s.record;stat.cache=true;}if(typeof s.next==="number"&&s.next>=now&&s.next<=now+c.refreshMs)next=s.next;}catch(e){}}
  function save(){try{if(storage)storage.setItem(key,JSON.stringify({record:record,next:next}));}catch(e){}}
  function publish(now){var x=valid(record,id,now,c)?record:null;if(x!==delivered){delivered=x;onData(x);}stat.status=x?(busy?"refreshing":stat.errors?"cached":"ready"):(busy?"loading":"unavailable");}
  function tick(now){
   if(disposed||typeof now!=="number"||!isFinite(now))return;latest=now;load(now);publish(now);
   if(busy||now<next)return;
   next=now+(c.retryMs||60000);busy=true;stat.requests++;save();publish(now);
   var x=null,done=false,timer;
   function finish(j,size){if(done||disposed)return;done=true;clearTimeout(timer);busy=false;stat.bytes+=size||0;var v=select(j,g,latest,c);
    if(v){if(!record||v.checkedAt>=record.checkedAt){if(!record||v.checkedAt!==record.checkedAt||v.updated!==record.updated)record=v;}next=latest+c.refreshMs;stat.errors=0;stat.cache=false;}
    else{stat.errors++;next=latest+(c.retryMs||60000);}
    if(record&&!valid(record,id,latest,c))record=null;save();publish(latest);
   }
   if(services){cancelShared=services.snapshot(c.url+"?slot="+Math.floor(now/c.refreshMs),finish);return;}x=new XMLHttpRequest();activeX=x;try{x.open("GET",c.url+"?slot="+Math.floor(now/c.refreshMs),true);x.onreadystatechange=function(){if(x.readyState!==4)return;var j=null,raw=x.responseText||"";try{if(x.status===200&&raw.length<=5000000)j=JSON.parse(raw);}catch(e){}finish(j,raw.length);};x.onerror=function(){finish(null,0);};timer=activeTimer=setTimeout(function(){finish(null,0);try{x.abort();}catch(e){}},7000);x.send();}catch(e){finish(null,0);}
  }
  return {tick:tick,stats:function(){return stat;},dispose:function(){if(disposed)return;disposed=true;if(cancelShared)cancelShared();clearTimeout(activeTimer);if(activeX){activeX.onreadystatechange=null;activeX.onerror=null;try{activeX.abort();}catch(e){}}record=null;delivered=null;storage=null;stat.status="disposed";}};
 }
 w.DCEWeatherSnapshot={zone:zone,select:select,create:create};
})(window);
