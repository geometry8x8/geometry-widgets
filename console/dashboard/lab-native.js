/* Native console laboratories. Real shared renderers; only one full preview per lab. */
(function(w){"use strict";
const VERSION="0.13.0-alpha", weather="clearsky fair partlycloudy cloudy fog lightsnow snow heavysnow snowshowers snowandthunder blizzard lightrain rain heavyrain rainshowers heavyrainandthunder drizzle freezingrain lightsleet sleet heavysleet hail heavyhail snowgrains dust sandstorm".split(" "), clocks=["segment","modern","cinematic","technical","minimal"], dates={winter:"2027-01-20T06:00:00Z",spring:"2027-04-15T06:00:00Z",summer:"2027-07-15T06:00:00Z",autumn:"2027-10-15T06:00:00Z","new-year":"2026-12-16T07:38:00Z"};
const optionLabels={
  clearsky:"Ясно",fair:"Малооблачно",partlycloudy:"Переменная облачность",cloudy:"Пасмурно",fog:"Туман",lightsnow:"Небольшой снег",snow:"Снег",heavysnow:"Сильный снег",snowshowers:"Снежные заряды",snowandthunder:"Снег с грозой",blizzard:"Метель",lightrain:"Небольшой дождь",rain:"Дождь",heavyrain:"Сильный дождь",rainshowers:"Ливень",heavyrainandthunder:"Сильный дождь с грозой",drizzle:"Морось",freezingrain:"Ледяной дождь",lightsleet:"Небольшой мокрый снег",sleet:"Мокрый снег",heavysleet:"Сильный мокрый снег",hail:"Град",heavyhail:"Сильный град",snowgrains:"Снежная крупа",dust:"Пыльная буря",sandstorm:"Песчаная буря",
  day:"День",night:"Ночь",dawn:"Рассвет",sunset:"Закат",max:"Максимальное",lite:"Облегчённое",cinematic:"Кинематографическое",segment:"Сегментные",modern:"Современные",technical:"Технические",minimal:"Минималистичные"
};
function mount(root,kind,format,preview,tools){
 const d=root.ownerDocument,fields={},controller=new AbortController(),base=new URL(tools.base),linkBase=new URL(tools.linkBase||tools.base),journalKey="dce-lab-journal-v2:"+linkBase.pathname;
 let disposed=false,cycleTimer=null,metricsTimer=null,measureTimer=null,cycleCount=0,scenario=null,scenarioSelect=null,lastQuery="",measurement=null,journal=[],sampleList=[],measurementStarted=0,measurementTotal=0;
 try{const data=JSON.parse(w.localStorage.getItem(journalKey)||"[]");if(Array.isArray(data))journal=data.slice(-200)}catch{}
 function el(tag,text,cls){const e=d.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e}
 function button(text,fn){const e=el("button",text);e.type="button";e.onclick=fn;return e}
 const inspection=tools.inspection||root;
 function group(title,open=false,target=inspection){const box=el("details",undefined,"lab-section");box.open=open;box.append(el("summary",title));target.append(box);return box}
 function json(path){const u=new URL(path,base);u.searchParams.set("v",VERSION);return fetch(u,{signal:controller.signal}).then(r=>{if(!r.ok)throw Error("HTTP "+r.status);return r.json()})}
 function showError(e){if(!disposed)notice.textContent="Ошибка: "+e.message}
 const controls=el("div",undefined,"labcontrols"), notice=el("p","Изолированная проверка. Не изменяет эфирные программы.","meta");root.append(controls,notice);
 const secondary=el("div",undefined,"labcontrols");if(kind==="test")inspection.append(secondary);
 const secondaryKeys=new Set(["zone","lat","lon","alt","location","tz","diag"]);
 function add(k,label,values,initial,bounds){const l=el("label",label),e=el(Array.isArray(values)?"select":"input");e.dataset.labField=k;
  if(Array.isArray(values))for(const v of values){const option=el("option",k==="clock"&&v==="cinematic"?"Кинематографические":k==="depth"?(v==="1"?"Включена":"Выключена"):optionLabels[v]||v);option.value=v;e.append(option)}else e.type=values;
  if(bounds)Object.assign(e,bounds);e.value=initial??"";l.append(e);(secondaryKeys.has(k)&&kind==="test"?secondary:controls).append(l);fields[k]=e;return e}
 function numeric(k,label,val,min,max,step="any"){return add(k,label,"number",val,{min:String(min),max:String(max),step:String(step)})}
 function set(k,v){if(fields[k])fields[k].value=v}
 if(kind==="test"||kind==="weather"||kind==="fireworks"||kind==="visual"){
  add("weather","Погода",weather,"snow");add("light","Освещение",["night","day","dawn","sunset"],"night");add("quality","Качество",["max","cinematic","lite"],"max");
 }
 if(kind==="test"||kind==="weather"){
  numeric("wind","Ветер, м/с","5",0,25);numeric("winddir","Направление ветра","270",0,360);numeric("azimuth","Азимут","90",0,360);numeric("precip","Осадки, мм/ч","",0,30);numeric("cloud","Облачность, %","",0,100);numeric("fog","Туман, %","",0,100);
 }
 if(kind==="clock"||kind==="test")add("time","Время","time","17:15");
 if(kind==="fireworks")add("phase","Минута салюта",["00","10","35"],"00");
 if(kind==="visual"){add("depth","Карта глубины",["0","1"],"0");add("at","Дата UTC","text",dates["new-year"])}
 if(kind==="weather-icon"){add("weather","Состояние погоды",weather,"fair");add("light","Освещение",["day","night"],"day")}
 if(kind==="test"||kind==="clock")add("clock","Стиль часов",clocks,"segment");
 if((format==="720x360"||format==="1344x448")||tools.previewOnly){const tone=add("logoTone","Панель логотипа",["dark","light"],"dark");tone.options[0].textContent="Тёмная";tone.options[1].textContent="Светлая";}
 if(kind==="test"){
  scenarioSelect=add("scenario","Сценарий",["manual"],"manual");scenarioSelect.options[0].textContent="Ручной";
  const zone=add("zone","Погодная зона",["manual"],"manual");zone.options[0].textContent="Свои координаты";
  numeric("lat","Широта","42.87",-90,90);numeric("lon","Долгота","74.60",-180,180);numeric("alt","Высота, м","",-500,9000);add("location","Локация","text","Бишкек");add("tz","Часовой пояс","text","Asia/Bishkek");
  const diag=add("diag","Диагностика на виджете",["1","0"],((format==="720x360"||format==="1344x448")||tools.previewOnly)?"0":"1");diag.options[0].textContent="Включена";diag.options[1].textContent="Выключена";
  json("config/test-scenarios.json").then(j=>{if(disposed)return;const scenarios=new Map(j.scenarios.map(x=>[x.id,x]));for(const x of j.scenarios){const o=el("option",x.label);o.value=x.id;scenarioSelect.append(o)}scenarioSelect.onchange=()=>{scenario=scenarios.get(scenarioSelect.value)||null;run()}}).catch(showError);
  json("config/weather-zones.json").then(j=>{if(disposed)return;const zones=new Map(j.zones.map(x=>[x.id,x]));for(const x of j.zones){const o=el("option",x.id);o.value=x.id;zone.append(o)}zone.onchange=()=>{const z=zones.get(zone.value);if(z){set("lat",z.lat);set("lon",z.lon);set("alt",z.alt)}}}).catch(showError);
 }
 function valid(){for(const e of Object.values(fields))if(!e.checkValidity()){e.reportValidity();return false}return true}
 function query(live=false){const q=new URLSearchParams({clock:fields.clock?.value||"segment",tz:fields.tz?.value||"Asia/Bishkek"});for(const k of ["lat","lon","alt","location","azimuth","quality"])if(fields[k]?.value)q.set(k,fields[k].value);
  if(live)return q; if(!scenario||scenario.mode==="demo")q.set("preview","1");if(fields.diag?.value!=="0")q.set("diagnostics","1");
  if(!scenario){for(const k of ["weather","light","wind","winddir","precip","cloud","fog","depth","at"])if(fields[k]?.value)q.set(k,fields[k].value);
   if(fields.phase)q.set("at","2026-12-31T18:"+fields.phase.value+":00Z");if(fields.time?.value){const [h,m]=fields.time.value.split(":").map(Number);q.set("at",new Date(Date.UTC(2026,11,16,h-6,m)).toISOString())}}
  else for(const [k,v] of Object.entries(scenario.params||{}))q.set(k,v);if((format==="720x360"||format==="1344x448")||tools.previewOnly){q.set("preview","1");q.set("logoTone",fields.logoTone.value)}return q;
 }
 function href(q){return new URL("widgets/"+format+"/atmosphere/?"+q.toString(),linkBase).href}
 function present(q){if(disposed)return;lastQuery=q.toString();testURL.value=href(q);if(scenario?.expected)notice.textContent=scenario.expected.join(" · ");else notice.textContent="Изолированная проверка · не для эфира";preview({format,search:"?"+lastQuery})}
 function run(){if(valid())present(query())}
 controls.append(button("Применить",run));
 const urlBox=group("Тестовый URL и рабочая ссылка"),testURL=el("textarea"),liveURL=el("textarea");testURL.readOnly=liveURL.readOnly=true;testURL.rows=liveURL.rows=2;testURL.dataset.labUrl="test";liveURL.dataset.labUrl="live";urlBox.append(el("div","Тестовый URL"),testURL,button("Копировать тестовый URL",()=>copy(testURL.value)),button("Открыть тест отдельно",()=>w.open(testURL.value,"_blank","noopener")));if(tools.previewOnly)urlBox.append(el("p","Кандидат: рабочие URL не формируются до отдельного допуска.","meta"));else urlBox.append(el("div","Рабочий URL выбранной среды (без тестовых параметров)"),liveURL,button("Сформировать рабочий URL",()=>{if(valid())liveURL.value=href(query(true))}),button("Копировать рабочий URL",()=>copy(liveURL.value)));
 function copy(value){if(value)navigator.clipboard.writeText(value).catch(()=>w.prompt("Скопируйте ссылку",value))}
 function stopCycle(){clearTimeout(cycleTimer);cycleTimer=null}
 if(kind==="test"){const on=numeric("cycleOn","Показ, сек.","10",5,120,1),off=numeric("cycleOff","Перерыв, сек.","5",1,120,1),status=el("span","Циклы: 0","meta");
  function cycle(){if(disposed||d.hidden){stopCycle();return}if(!valid()){stopCycle();return}run();status.textContent="Циклы: "+(++cycleCount);cycleTimer=setTimeout(()=>{tools.stop?.();cycleTimer=setTimeout(cycle,Number(off.value)*1000)},Number(on.value)*1000)}
  controls.append(button("Начать цикл",()=>{stopCycle();cycle()}),button("Остановить цикл",stopCycle),status);
 }
 // Asset and clock galleries are fetched/rendered only on explicit expansion.
 function lazyGallery(title,build){const box=group(title);box.classList.add("lab-gallery");let started=false;box.addEventListener("toggle",()=>{if(box.open&&!started){started=true;Promise.resolve().then(()=>build(box)).catch(showError)}});return box}
 if(kind==="clock")lazyGallery("Галерея часов и геометрический тест",async box=>{
  await tools.prepare();if(disposed)return;const grid=el("div",undefined,"lab-clock-grid"),guide=el("input");guide.type="checkbox";guide.checked=true;const l=el("label"," Ось центра");l.prepend(guide);box.append(l,grid);guide.onchange=()=>grid.classList.toggle("no-guide",!guide.checked);
  for(const value of [fields.time.value,"17:05","11:11","00:00","08:08","21:19","23:59","10:01","12:34","18:18"]){const tile=el("div",undefined,"lab-clock"),c=el("div");tile.append(c,el("small",value));grid.append(tile);w.DCEClock(c,value||"17:15","segment",w.DCESegmentShapes,w.DCESegmentLit)}
  let passed=0;for(let h=0;h<24;h++)for(let m=0;m<60;m++){const value=String(h).padStart(2,"0")+":"+String(m).padStart(2,"0"),a=w.DCESegmentLayout(value,w.DCESegmentShapes,w.DCESegmentLit);let ok=Math.abs(a[0].left+a[4].right-400)<.001&&a[0].left>=0&&a[4].right<=400;for(let i=1;i<a.length;i++)ok=ok&&Math.abs(a[i].left-a[i-1].right-18)<.001;if(ok)passed++}box.append(el("p","Геометрические проверки: "+passed+"/1440.","lab-geometry"));
 });
 if(kind==="weather-icon")lazyGallery("Все погодные иконки · день и ночь",async box=>{
  const [c,l]=await Promise.all([json("config/weather-effects.json"),json("config/locales/ru.json"),tools.prepare()]);if(disposed)return;const search=el("input");search.placeholder="Поиск по состоянию или коду";const grid=el("div",undefined,"lab-icon-grid");box.append(search,grid);
  for(const code of [...c.providerCodes,...c.extraCodes]){const state=w.DCEWeather.normalize({symbol:code},{},c),label=w.DCEWeather.label(state,l),tile=el("article",undefined,"lab-icon-tile");tile.dataset.search=(label+" "+code).toLowerCase();tile.append(el("strong",label),el("small",code));for(const light of ["day","night"]){const b=button(light==="day"?"День":"Ночь",()=>{if(![...fields.weather.options].some(o=>o.value===code)){const option=el("option",label+" ("+code+")");option.value=code;fields.weather.append(option)}set("weather",code);set("light",light);present(new URLSearchParams({preview:"1",weather:code,light,clock:"segment",diagnostics:"1"}))}),im=el("img");im.loading="lazy";im.alt=label+" · "+optionLabels[light];im.src=w.DCEWeatherIcons.uri(state,light,base.href);b.prepend(im);tile.append(b)}grid.append(tile)}search.oninput=()=>{for(const x of grid.children)x.hidden=!x.dataset.search.includes(search.value.toLowerCase())};
 });
 if(kind==="visual")lazyGallery("Каталог визуальных ресурсов и лицензии",async box=>{
  const [c,k]=await Promise.all([json("assets/backgrounds/kgz/candidates.json"),json("assets/backgrounds/kgz/imported/catalog.json")]);if(disposed)return;const grid=el("div",undefined,"lab-asset-grid");box.append(el("p","Импортировано: "+k.entries.length+" / "+c.candidates.length,"meta"),grid);
  function tile(label,path,asset,season,credit,source,license,geography){const card=el("article",undefined,"lab-asset");if(path){const im=el("img");im.loading="lazy";im.src=new URL(path,base).href;im.alt=label;card.append(im)}card.append(el("strong",label),el("small",credit));if(geography)card.append(el("small","География не подтверждена"));for(const [title,url] of [["Источник",source],["Лицензия",license]])if(url&&/^https?:/.test(url)){const a=el("a",title);a.href=url;a.target="_blank";a.rel="noopener";card.append(a)}if(path)for(const [title,light,depth,at] of [["Рассвет","dawn","0"],["День","day","0"],["Закат","sunset","0"],["Ночь","night","0"],["Карта глубины","night","1"],...(asset?[]:[["Без отсчёта","night","0","2027-01-10T12:00:00Z"]])])card.append(button(title,()=>{const q=new URLSearchParams({preview:"1",clock:"segment",weather:depth==="1"?"snow":"clearsky",light,depth,at:at||dates[season]||dates.winter,diagnostics:"1"});if(asset){q.set("library","1");q.set("asset",asset)}present(q)}));grid.append(card)}
  tile("Зафиксированная праздничная сцена","assets/backgrounds/kgz/prototype/holiday-bishkek.webp",null,"new-year","Оригинальная ёлка; не заменяется другими фотографиями");
  for(const a of c.candidates){const b=k.entries.find(x=>x.id===a.id);tile(a.label,b?.path,b?.id,a.season,b?b.author+" · "+b.license+" · "+b.changes+" · "+(b.approved?"допущен":"не допущен"):"Ресурс не импортирован",a.source,b?.licenseUrl,a.geographyReview==="required")}
 });
 const details=group("Диагностика движка и измерения"),metrics=el("pre"),summary=el("p","Замер не начат.","meta");metrics.style.cssText="white-space:pre-wrap;max-height:240px;overflow:auto";details.append(summary,metrics);
 function measure(){return {at:new Date().toISOString(),format,kind,query:lastQuery,data:tools.inspect?.()||null}}
 function percentile(v,p){if(!v.length)return null;const list=[...v].sort((a,b)=>a-b);return list[Math.ceil(list.length*p)-1]}
 function endMeasure(){clearInterval(measureTimer);measureTimer=null;if(!measurementStarted)return;measurement={elapsedMs:Date.now()-measurementStarted,samples:measurementTotal,window:sampleList.length,fpsMedian:percentile(sampleList.map(x=>x.fps),.5),cpuFrameP95:percentile(sampleList.map(x=>x.frameMs),.95)};summary.textContent="Замер: "+measurement.samples+" отсчётов · медиана FPS "+(measurement.fpsMedian??"—")+" · P95 времени обработки кадра (CPU), мс "+(measurement.cpuFrameP95??"—");measurementStarted=0}
 function startMeasure(){endMeasure();measurement=null;measurementStarted=Date.now();measurementTotal=0;sampleList=[];summary.textContent="Замер выполняется (браузер; не GPU). Последние 3600 отсчётов, до 24 ч.";measureTimer=setInterval(()=>{if(d.hidden)return;if(Date.now()-measurementStarted>=86400000){endMeasure();return}const m=tools.inspect?.().runtime?.[0];if(m&&Number.isFinite(m.fps)&&m.fps>0&&Number.isFinite(m.frameMs)){measurementTotal++;sampleList.push({fps:m.fps,frameMs:m.frameMs});if(sampleList.length>3600)sampleList.shift()}},1000)}
 details.append(button("Начать замер",startMeasure),button("Завершить замер",endMeasure));
 function tick(){clearTimeout(metricsTimer);if(disposed||d.hidden||!details.open)return;const visible=measure();if(visible.data?.instances){const {active,...instances}=visible.data.instances;visible.data={...visible.data,instances}}metrics.textContent=JSON.stringify(visible,null,2);metricsTimer=setTimeout(tick,2000)}
 details.addEventListener("toggle",tick);
 const log=group("Протокол приёмки и журнал"),device=el("select"),firmware=el("input"),outcome=el("select"),notes=el("textarea"),logStatus=el("p",String(journal.length)+" записей","meta");firmware.placeholder="Прошивка / WebView / ID (локально)";firmware.maxLength=200;notes.placeholder="Наблюдения и фактические измерения устройства";notes.maxLength=2000;
 for(const v of ["Браузер / предварительно","HD-A3L","HD-A5L"]){const o=el("option",v);device.append(o)}for(const v of ["Не проверено","Пройдено","Дефект","Заблокировано"]){const o=el("option",v);outcome.append(o)}
 function persist(){try{w.localStorage.setItem(journalKey,JSON.stringify(journal));logStatus.textContent=journal.length+" записей (локально)"}catch{logStatus.textContent=journal.length+" записей (только до закрытия страницы)"}}
 function save(){journal.push({...measure(),measurement,device:device.value,firmware:firmware.value,outcome:outcome.value,notes:notes.value});if(journal.length>200)journal.shift();persist()}
 function download(){const u=URL.createObjectURL(new Blob([JSON.stringify({schemaVersion:2,records:journal},null,2)],{type:"application/json"}));const a=el("a");a.href=u;a.download="dce-lab-journal.json";a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}
 log.append(el("p","Браузерные показатели не заменяют измерение HUIDU.","meta"),device,firmware,outcome,notes,button("Сохранить результат",save),button("Экспорт JSON",download),button("Очистить журнал",()=>{if(w.confirm("Удалить локальный журнал лаборатории?")){journal=[];persist()}}),logStatus);
 function visibility(){if(d.hidden){stopCycle();endMeasure();clearTimeout(metricsTimer)}else tick()}
 d.addEventListener("visibilitychange",visibility);
 run();return {dispose(){disposed=true;controller.abort();stopCycle();endMeasure();clearTimeout(metricsTimer);d.removeEventListener("visibilitychange",visibility)}};
}
w.DCELab={mount};
})(window);
