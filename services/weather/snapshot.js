(function(w){"use strict";
 function zone(g){return (Math.round(g.lat*20)/20).toFixed(2)+","+(Math.round(g.lon*20)/20).toFixed(2);}
 function select(j,g,now,c){
  if(!j||j.schemaVersion!==1||j.provider!=="MET Norway"||!j.locations)return null;
  var z=j.locations[zone(g)];
  if(!z||!z.zone||z.zone.id!==zone(g)||typeof z.updated!=="number"||typeof z.checkedAt!=="number"||now-z.updated>c.modelMaxAgeMs||now-z.checkedAt>c.maxCheckAgeMs||z.updated>now+300000||z.checkedAt>now+300000||!Array.isArray(z.rows)||!z.rows.length||z.rows.length>120)return null;
  var rows=z.rows.filter(function(r){return r&&typeof r.time==="number"&&isFinite(r.time)&&typeof r.temp==="number"&&isFinite(r.temp)&&r.temp>=-100&&r.temp<=70;});
  if(!rows.some(function(r){return Math.abs(r.time-now)<=10800000;}))return null;
  return {updated:z.updated,checkedAt:z.checkedAt,rows:rows,zone:z.zone.id};
 }
 function create(g,c,onData){
  var last=-Infinity,busy=false,snapshot=null,nowLatest=null;
  function tick(now){
   if(typeof now!=="number"||!isFinite(now))return;nowLatest=now;onData(select(snapshot,g,now,c));
   if(busy||now-last<c.refreshMs)return;last=now;busy=true;
   var x=new XMLHttpRequest(),done=false,timer;
   function finish(j){if(done)return;done=true;clearTimeout(timer);busy=false;if(j&&j.provider==="MET Norway"&&j.schemaVersion===1)snapshot=j;onData(select(snapshot,g,nowLatest,c));}
   try{x.open("GET",c.url+"?slot="+Math.floor(now/c.refreshMs),true);x.onreadystatechange=function(){if(x.readyState===4){var j=null;try{if(x.status===200)j=JSON.parse(x.responseText);}catch(e){}finish(j);}};x.onerror=function(){finish(null);};timer=setTimeout(function(){finish(null);try{x.abort();}catch(e){}},7000);x.send();}catch(e){finish(null);}
  }
  return {tick:tick};
 }
 w.DCEWeatherSnapshot={zone:zone,select:select,create:create};
})(window);
