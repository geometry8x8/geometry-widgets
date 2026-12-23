(function timeEngine(w){
 w.DCETime=function(onTick,options){
  options=options||{};var disposed=false,activeX=null,activeTimer=null,interval=null;var p=w.performance,anchor=null,base=null,busy=false,last=-Infinity,source="",errors=0,roundTrip=null,holdover=options.timeHoldoverMs||21600000,syncMs=options.timeSyncMs||900000,retryMs=options.timeRetryMs||90000,providers=[
   {name:"exact-time",url:"https://time.exact-time.eu/api/v1/time",parse:function(j){return j.reference&&j.reference.synced===true?j.unixtime_ms:null;}},
   {name:"utctime",url:"https://utctime.app/api/now",parse:function(j){return j.unix_ms;}}
  ];
  function mono(){return p&&typeof p.now==="function"?p.now():null;}
  function now(){var n=mono();return anchor===null||n===null||n<base||n-base>holdover?null:anchor+n-base;}
  function sync(){if(disposed||busy||mono()===null)return;busy=true;last=mono();function req(i){if(disposed)return;if(i===providers.length){busy=false;errors++;onTick(now());return;}var q=providers[i],x=new XMLHttpRequest(),start=mono(),done=false,timer;
   activeX=x;function finish(ok){if(done||disposed)return;done=true;clearTimeout(timer);if(!ok){try{x.abort();}catch(e){}req(i+1);}else{busy=false;errors=0;onTick(now());}}
   try{x.open("GET",q.url+"?nonce="+Math.floor(Math.random()*1e9),true);x.onreadystatechange=function(){if(x.readyState!==4||done)return;try{var end=mono(),rtt=end-start,raw=q.parse(JSON.parse(x.responseText));if(x.status!==200||typeof raw!=="number"||!isFinite(raw)||raw<1704067200000||raw>4102444800000||rtt<0||rtt>4000)return finish(false);anchor=raw+rtt/2;base=end;source=q.name;roundTrip=rtt;finish(true);}catch(e){finish(false);}};x.onerror=function(){finish(false);};timer=activeTimer=setTimeout(function(){finish(false);},4500);x.send();}catch(e){finish(false);}}
   req(0);
  }
  now.stats=function(){var n=mono(),age=anchor===null||n===null?null:Math.max(0,n-base);return {status:now()===null?"unsynchronized":errors||age>syncMs*2?"holdover":"synchronized",source:source,ageMs:age,rttMs:roundTrip,errors:errors};};
  sync();interval=setInterval(function(){onTick(now());var n=mono();if(n!==null&&n-last>(anchor===null||errors||now()===null?retryMs:syncMs))sync();},1000);
  function online(){if(!disposed&&mono()!==null&&mono()-last>10000)sync();}if(w.addEventListener)w.addEventListener("online",online);now.dispose=function(){if(disposed)return;disposed=true;clearInterval(interval);clearTimeout(activeTimer);if(w.removeEventListener)w.removeEventListener("online",online);if(activeX){activeX.onreadystatechange=null;activeX.onerror=null;try{activeX.abort();}catch(e){}}};
  return now;
 };
})(window);
