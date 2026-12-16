(function normalization(w){
 var finite=function(x){return typeof x==="number"&&isFinite(x);},clamp=function(x,a,b){return Math.max(a,Math.min(b,x));};
 function valid(x,a,b){return finite(x)&&x>=a&&x<=b?x:null;}
 function normalize(row,geo,cfg){
  row=row||{};geo=geo||{};var raw=String(row.symbol||"").toLowerCase().trim(),code=raw.replace(/_(day|night|polartwilight)$/,""),canonical=code.replace(/^lightssnow/,"lightsnow").replace(/^lightssleet/,"lightsleet");
  var known=cfg.providerCodes.indexOf(code)>=0||cfg.extraCodes.indexOf(code)>=0||["clear","cloud"].indexOf(code)>=0;
  // Only explicitly reported types; never infer hail or blizzard from wind/temperature.
  var kind=!known?"unknown":canonical==="clearsky"||canonical==="clear"?"clear":canonical==="fair"?"fair":canonical==="partlycloudy"?"partlycloudy":canonical==="cloudy"||canonical==="cloud"?"cloud":canonical==="fog"?"fog":canonical==="freezingrain"?"freezingrain":canonical==="snowgrains"?"snowgrains":canonical==="blizzard"?"blizzard":canonical==="sandstorm"?"sandstorm":canonical==="dust"?"dust":canonical==="drizzle"?"drizzle":canonical==="thunder"?"thunder":/hail/.test(canonical)?"hail":/sleet/.test(canonical)?"sleet":/snow/.test(canonical)?"snow":/rain/.test(canonical)?"rain":"unknown";
  var strength=/^light/.test(canonical)?"light":/^heavy/.test(canonical)?"heavy":"moderate",shower=known&&(/showers/.test(canonical)||row.reportedShower===true),thunder=known&&(/andthunder/.test(canonical)||kind==="thunder"||row.reportedThunder===true),p=cfg.presets[kind]||cfg.presets.unknown,style=cfg.intensity[strength],mm=valid(row.precip,0,1000),wind=valid(row.wind,0,150),from=valid(row.windDirection,0,360),az=valid(geo.azimuth,0,360),cloud=valid(row.cloud,0,100),fog=valid(row.fog,0,100);
  var density=p.density*style.density;if(mm!==null&&p.density>0&&kind!=="dust"&&kind!=="sandstorm"){var rate=Math.sqrt(clamp(mm,0,cfg.limits.precip)/5);density=clamp(density*(.75+.35*rate),.12,1.25);}
  var speed=wind===null?0:clamp(wind,0,cfg.limits.wind),angle=(from-az)*Math.PI/180;
  // Viewer faces the surface; right points toward azimuth+270 degrees.
  var windX=from!==null&&az!==null?Math.sin(angle)*speed:speed*.35,windZ=from!==null&&az!==null?-Math.cos(angle)*speed:0;
  var layers=[valid(row.cloudLow,0,100),valid(row.cloudMedium,0,100),valid(row.cloudHigh,0,100)];
  return {raw:raw,code:canonical,weather:kind,strength:strength,shower:shower,thunder:thunder,density:density,size:style.size,speed:style.speed,precip:mm,wind:wind,windX:windX,windZ:windZ,windDirection:from,cloud:cloud===null?p.cloud:cloud,cloudLayers:layers,fog:fog===null?(p.fog||0):fog,humidity:valid(row.humidity,0,100),dewPoint:valid(row.dewPoint,-100,70)};
 }
 function label(s,locale){var l=locale.weatherAdvanced||{},base=l[s.weather]||(locale.weather||{})[s.weather]||"";if(!base)return "";var precipitation=/^(snow|rain|sleet|hail|drizzle|freezingrain|snowgrains)$/.test(s.weather);
  if(precipitation){var names=l.intensity||{},set=names[s.weather]||{};base=set[s.strength]||base;if(s.shower){var sh=l.showers||{};base=(sh[s.weather]||{})[s.strength]||base;}}
  return base+(s.thunder&&s.weather!=="thunder"?(l.withThunder||" с грозой"):"");
 }
 function icon(s){return /^(clear|fair)$/.test(s.weather)?"clear":/^(partlycloudy|cloud|dust|sandstorm|unknown)$/.test(s.weather)?"cloud":/^(snow|snowgrains|blizzard|hail)$/.test(s.weather)?"snow":/^(rain|drizzle|freezingrain|thunder)$/.test(s.weather)?"rain":s.weather;}
 w.DCEWeather={normalize:normalize,label:label,icon:icon};
})(window);
