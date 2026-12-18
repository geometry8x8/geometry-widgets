window.DCERules=(function rules(){
 var formatter=null,formatterTz=null;
 function pad(n){return n<10?"0"+n:String(n);}
 function russianPluralForm(n){
  var last=Math.abs(n)%10,lastTwo=Math.abs(n)%100;
  if(lastTwo>=11&&lastTwo<=14)return "many";
  if(last===1)return "one";
  if(last>=2&&last<=4)return "few";
  return "many";
 }
 function local(ms,tz,offsets){
  var d=new Date(ms),o={},p,i;
  try{if(formatterTz!==tz||!formatter){formatter=new Intl.DateTimeFormat("en-GB",{timeZone:tz,year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",second:"2-digit",hourCycle:"h23"});formatterTz=tz;}p=formatter.formatToParts(d);for(i=0;i<p.length;i++)if(p[i].type!=="literal")o[p[i].type]=+p[i].value;if(o.hour===24)o.hour=0;if(isFinite(o.year)&&isFinite(o.second))return o;}catch(e){}
  var m=offsets[tz];if(typeof m!=="number"){var match=String(tz).match(/^([+-]?)(\d{1,2})(?::(\d{2}))?$/);if(!match)throw Error("Unsupported timezone");m=(+match[2]*60+ +(match[3]||0))*(match[1]==="-"?-1:1);if(m< -720||m>840||+(match[3]||0)>59)throw Error("Invalid offset");}
  d=new Date(ms+m*60000);return {year:d.getUTCFullYear(),month:d.getUTCMonth()+1,day:d.getUTCDate(),hour:d.getUTCHours(),minute:d.getUTCMinutes(),second:d.getUTCSeconds()};
 }
 function iso(l){return l.year+"-"+pad(l.month)+"-"+pad(l.day);}
 function key(l){return iso(l).slice(5)+"T"+pad(l.hour)+":"+pad(l.minute)+":"+pad(l.second);}
 function season(l,lat){var s=l.month<=2||l.month===12?0:l.month<=5?1:l.month<=8?2:3;return ["winter","spring","summer","autumn"][(s+(lat<0?2:0))%4];}
 function solarPosition(ms,lat,lon){
  var d=new Date(ms),day=Math.floor((ms-Date.UTC(d.getUTCFullYear(),0,1))/86400000)+1,h=d.getUTCHours()+d.getUTCMinutes()/60+d.getUTCSeconds()/3600,g=2*Math.PI/((Date.UTC(d.getUTCFullYear()+1,0,1)-Date.UTC(d.getUTCFullYear(),0,1))/86400000)*(day-1+(h-12)/24),rad=Math.PI/180;
  var eq=229.18*(.000075+.001868*Math.cos(g)-.032077*Math.sin(g)-.014615*Math.cos(2*g)-.040849*Math.sin(2*g));
  var dec=.006918-.399912*Math.cos(g)+.070257*Math.sin(g)-.006758*Math.cos(2*g)+.000907*Math.sin(2*g)-.002697*Math.cos(3*g)+.00148*Math.sin(3*g);
  var t=((h*60+eq+4*lon)%1440+1440)%1440,a=(t/4-180)*rad,e=Math.asin(Math.sin(lat*rad)*Math.sin(dec)+Math.cos(lat*rad)*Math.cos(dec)*Math.cos(a))/rad;
  var az=(Math.atan2(Math.sin(a),Math.cos(a)*Math.sin(lat*rad)-Math.tan(dec)*Math.cos(lat*rad))/rad+180+360)%360;
  return {elevation:e,azimuth:az,phase:e< -6?"night":e>=12?"day":t<720?"dawn":"sunset"};
 }
 function solar(ms,lat,lon){return solarPosition(ms,lat,lon).phase;}
 function active(events,l,region){var k=key(l),full=iso(l)+"T"+k.slice(6),best=null;events.forEach(function(e){if(!e.enabled||(e.region!=="GLOBAL"&&e.region!==region))return;e.phases.forEach(function(p){var t=e.recurrence==="annual"?k:full,ok=p.start<p.end?t>=p.start&&t<p.end:e.recurrence==="annual"&&(t>=p.start||t<p.end);if(ok&&(!best||e.priority>best.priority)){best={id:e.id,priority:e.priority,phase:p};}});});return best;}
 function wall(l){return Date.UTC(l.year,l.month-1,l.day,l.hour,l.minute,l.second);}
 function target(ms,l,tz,offsets,targetKey){var y=l.year+(key(l)>=targetKey?1:0),a=targetKey.match(/^(\d\d)-(\d\d)T(\d\d):(\d\d):(\d\d)$/);if(!a)return null;var wanted=Date.UTC(y,+a[1]-1,+a[2],+a[3],+a[4],+a[5]),guess=wanted;for(var i=0;i<4;i++)guess+=wanted-wall(local(guess,tz,offsets));return Math.max(0,Math.floor((guess-ms)/60000));}
 return {pad:pad,russianPluralForm:russianPluralForm,local:local,iso:iso,key:key,season:season,solar:solar,solarPosition:solarPosition,active:active,target:target};
})();
