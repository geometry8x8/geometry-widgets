(function timeEngine(w){
 w.DCETime=function(onTick){
  var p=w.performance,anchor=null,base=null,busy=false,last=0,providers=[
   {url:"https://time.exact-time.eu/api/v1/time",parse:function(j){return j.reference&&j.reference.synced===true?j.unixtime_ms:null;}},
   {url:"https://utctime.app/api/now",parse:function(j){return j.unix_ms;}}
  ];
  function mono(){return p&&typeof p.now==="function"?p.now():null;}
  function now(){var n=mono();return anchor===null||n===null||n<base||n-base>3600000?null:anchor+n-base;}
  function sync(){if(busy||mono()===null)return;busy=true;last=mono();function req(i){if(i===providers.length){busy=false;onTick(now());return;}var q=providers[i],x=new XMLHttpRequest(),start=mono(),done=false,timer;
   function finish(ok){if(done)return;done=true;clearTimeout(timer);if(!ok){try{x.abort();}catch(e){}req(i+1);}else{busy=false;onTick(now());}}
   try{x.open("GET",q.url+"?nonce="+Math.floor(Math.random()*1e9),true);x.onreadystatechange=function(){if(x.readyState!==4||done)return;try{var end=mono(),rtt=end-start,raw=q.parse(JSON.parse(x.responseText));if(x.status!==200||typeof raw!=="number"||!isFinite(raw)||raw<1704067200000||raw>4102444800000||rtt<0||rtt>4000)return finish(false);anchor=raw+rtt/2;base=end;finish(true);}catch(e){finish(false);}};x.onerror=function(){finish(false);};timer=setTimeout(function(){finish(false);},4500);x.send();}catch(e){finish(false);}}
   req(0);
  }
  sync();setInterval(function(){onTick(now());var n=mono();if(n!==null&&n-last>(anchor===null?90000:900000))sync();},1000);return now;
 };
})(window);
