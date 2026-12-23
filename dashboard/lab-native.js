/* Native scenario controls; no nested documents. */
(function(w){"use strict";
const weather="clearsky fair partlycloudy cloudy fog lightsnow snow heavysnow snowshowers snowandthunder blizzard lightrain rain heavyrain rainshowers heavyrainandthunder drizzle freezingrain lightsleet sleet heavysleet hail snowgrains dust sandstorm".split(" ");
function mount(root,kind,format,preview){const d=root.ownerDocument,fields={};function el(tag,text){const e=d.createElement(tag);if(text)e.textContent=text;return e}function field(key,label,values,initial){const l=el("label",label+" "),e=el(Array.isArray(values)?"select":"input");if(Array.isArray(values))values.forEach(v=>{const o=el("option",v);o.value=v;e.append(o)});else e.type=values;e.value=initial||"";l.append(e);root.append(l);fields[key]=e;return e}
const controls=el("div");controls.className="labcontrols";root.append(controls);const target=root;function add(...args){const e=field(...args);controls.append(e.parentElement);return e}
if(kind==="weather"||kind==="test"||kind==="fireworks"){add("weather","Погода",weather,"snow");add("light","Освещение",["night","day","dawn","sunset"],"night");add("quality","Качество",["max","cinematic","lite"],"max")}
if(kind==="weather"||kind==="test"){for(const [k,l,v] of [["wind","Ветер, м/с","5"],["winddir","Направление ветра","270"],["azimuth","Азимут","90"],["precip","Осадки",""],["cloud","Облачность",""],["fog","Туман",""]])add(k,l,"number",v)}
if(kind==="clock"||kind==="test")add("time","Время","time","17:15");
if(kind==="fireworks")add("phase","Минута салюта",["00","10","35"],"00");
if(kind==="visual"){add("light","Освещение",["night","day","dawn","sunset"],"night");add("weather","Погода",weather,"snow");add("depth","Карта глубины",["0","1"],"1");add("at","Дата UTC","text","2026-12-16T07:38:00Z")}
if(kind==="weather-icon"){add("weather","Погодный код",weather,"fair");add("light","Освещение",["day","night"],"day")}
const button=el("button","Применить");controls.append(button);const note=el("p","Предварительный нативный сценарий. Полный протокол исходной лаборатории ещё не перенесён.");note.className="meta";root.append(note);
function run(){const q=new URLSearchParams({preview:"1",diagnostics:"1",clock:"segment"});for(const [k,e] of Object.entries(fields))if(e.value&&k!=="phase"&&k!=="time")q.set(k,e.value);if(fields.phase)q.set("at","2026-12-31T18:"+fields.phase.value+":00Z");if(fields.time){const [h,m]=fields.time.value.split(":").map(Number);q.set("at",new Date(Date.UTC(2026,11,16,h-6,m)).toISOString())}preview({format,search:"?"+q.toString()})}button.onclick=run;run();}
w.DCELab={mount};
})(window);