// Node.js 20+; deploy on a persistent single instance. No client access to MET Norway.
import http from 'node:http';
import fs from 'node:fs/promises';
const ua=process.env.MET_USER_AGENT, allowed=JSON.parse(process.env.DCE_LOCATIONS||'[]'), origin=process.env.DCE_ORIGIN||'https://geometry8x8.github.io';
if(!ua||!allowed.length)throw Error('Set MET_USER_AGENT with real contact and DCE_LOCATIONS allowlist');
const dir=process.env.DCE_CACHE_DIR||'./weather-cache';await fs.mkdir(dir,{recursive:true});
const pending=new Map(), memory=new Map();
function key(lat,lon,alt){return [Math.trunc(lat*10000)/10000,Math.trunc(lon*10000)/10000,Math.round(alt)].join(',');}
const permitted=new Set(allowed.map(x=>key(x.lat,x.lon,x.alt)));
async function retrieve(k){
 if(pending.has(k))return pending.get(k);
 const p=(async()=>{const file=dir+'/'+k+'.json';let c=memory.get(k);if(!c)try{c=JSON.parse(await fs.readFile(file,'utf8'));}catch{}
 const now=Date.now();if(c&&now<c.next)return c.data;
 const [lat,lon,alt]=k.split(','),q=new URLSearchParams({lat,lon,altitude:alt});
 const headers={'User-Agent':ua,'Accept':'application/json'};if(c?.modified)headers['If-Modified-Since']=c.modified;
 // Conservative polling: never earlier than Expires, and at least 60 min with jitter. Recheck product-specific ToS before deployment.
 let response;try{response=await fetch('https://api.met.no/weatherapi/locationforecast/2.0/compact?'+q,{headers,signal:AbortSignal.timeout(12000)});}catch(e){response=null;}
 const next=Math.max(now+3600000+Math.floor(Math.random()*600000),Date.parse(response?.headers.get('Expires')||'')||0);
 if(response?.status===304&&c){c.next=next;}
 else if(response?.ok){const j=await response.json(),updated=Date.parse(j.properties?.meta?.updated_at),rows=(j.properties?.timeseries||[]).map(x=>({time:Date.parse(x.time),temp:x.data.instant.details.air_temperature,wind:x.data.instant.details.wind_speed,precip:(x.data.next_1_hours||{}).details?.precipitation_amount,symbol:(x.data.next_1_hours||x.data.next_6_hours||x.data.next_12_hours)?.summary?.symbol_code||''})).filter(x=>Number.isFinite(x.time)&&Number.isFinite(x.temp));if(!Number.isFinite(updated)||!rows.length)throw Error('Incomplete forecast');c={next,modified:response.headers.get('Last-Modified'),data:{updated,rows}};}
 else {if(!c)c={data:null};c.next=Math.max(now+3600000,Date.parse(response?.headers.get('Retry-After')||'')||0);}
 memory.set(k,c);await fs.writeFile(file+'.tmp',JSON.stringify(c));await fs.rename(file+'.tmp',file);return c.data;
 })().finally(()=>pending.delete(k));pending.set(k,p);return p;
}
http.createServer(async(req,res)=>{res.setHeader('Access-Control-Allow-Origin',origin);res.setHeader('Content-Type','application/json');try{const u=new URL(req.url,'http://localhost');if(req.method!=='GET'||u.pathname!=='/weather'){res.writeHead(404);return res.end('{}');}const v=['lat','lon','alt'].map(k=>u.searchParams.has(k)?Number(u.searchParams.get(k)):NaN);if(!v.every(Number.isFinite)||!permitted.has(key(...v))){res.writeHead(403);return res.end('{}');}const data=await retrieve(key(...v));res.setHeader('Cache-Control','public, max-age=300');res.writeHead(data?200:503);res.end(JSON.stringify(data||{}));}catch{res.writeHead(503);res.end('{}');}}).listen(Number(process.env.PORT)||8080);
