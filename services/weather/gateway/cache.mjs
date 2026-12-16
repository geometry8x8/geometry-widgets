import {parseMET} from './met-normalize.mjs';
export const HOUR=3600000;
export function point(lat,lon,alt=null){
 if(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180||alt!==null&&(!Number.isFinite(alt)||alt< -500||alt>9000))throw Error('Invalid point');
 const trunc=x=>(Math.trunc(x*10000)/10000).toFixed(4);
 return [trunc(lat),trunc(lon),alt===null?'model':String(Math.round(alt))].join(',');
}
export function retryAfter(s,now){return !s?0:/^\d+$/.test(s.trim())?now+Number(s)*1000:Date.parse(s)||0;}
export function valid(data,now,maxAge=6*HOUR){return !!data&&data.schemaVersion===2&&Number.isFinite(data.updated)&&data.updated<=now+300000&&now-data.updated<=maxAge&&Array.isArray(data.rows)&&data.rows.length>0&&data.rows.length<=500&&data.rows.some(r=>Number.isFinite(r.time)&&Number.isFinite(r.temp)&&Math.abs(r.time-now)<=3*HOUR);}
export function nextRefresh(headers,now,random=Math.random){
 const age=Number((headers.get('Cache-Control')||'').match(/(?:^|,)\s*max-age=(\d+)/)?.[1]||0);
 return Math.max(now+HOUR+(1+Math.floor(random()*10))*60000,Date.parse(headers.get('Expires')||'')||0,now+age*1000);
}
export function createCache({read,write,fetcher,ua,clock=Date.now,random=Math.random,log=console.warn,pause=ms=>new Promise(r=>setTimeout(r,ms))}){
 const memory=new Map(),pending=new Map();let blocked=0,tail=Promise.resolve(),lastStart=0;
 async function load(k){if(memory.has(k))return memory.get(k);let c=null;try{c=await read(k);}catch{}if(!memory.has(k))memory.set(k,c);return memory.get(k);}
 async function save(k,c){memory.set(k,c);try{await write(k,c);}catch(e){log('cache write failed',e.message);}}
 function upstream(url,headers){
  const task=tail.then(async()=>{const wait=Math.max(0,lastStart+1200-clock());if(clock()<blocked)throw Error('provider backoff');if(wait)await pause(wait);if(clock()<blocked)throw Error('provider backoff');lastStart=clock();return fetcher(url,{headers,signal:AbortSignal.timeout(8000),redirect:'error'});});
  tail=task.then(()=>{},()=>{});return task;
 }
 function refresh(k){
  if(pending.has(k))return pending.get(k);
  const p=(async()=>{
   let c=await load(k),now=clock();if(c&&now<c.next||now<blocked)return c;
   const [lat,lon,alt]=k.split(','),url='https://api.met.no/weatherapi/locationforecast/2.0/complete?lat='+lat+'&lon='+lon+(alt==='model'?'':'&altitude='+alt);
   const headers={'User-Agent':ua,'Accept':'application/json'};if(c?.modified&&c?.data)headers['If-Modified-Since']=c.modified;
   let r;try{r=await upstream(url,headers);now=clock();
    if(r.status===304&&c?.data){c={...c,next:nextRefresh(r.headers,now,random),checkedAt:now};}
    else if(r.status===200||r.status===203){const data=parseMET(await r.json());if(!valid(data,now,24*HOUR))throw Error('invalid model');if(r.status===203)log('MET 203: deprecation warning');c={data,next:nextRefresh(r.headers,now,random),modified:r.headers.get('Last-Modified'),checkedAt:now};}
    else{if(r.status===429||r.status===403){blocked=Math.max(now+(r.status===403?6*HOUR:HOUR),retryAfter(r.headers.get('Retry-After'),now));log('MET backoff',r.status);}throw Error('MET status '+r.status);}
   }catch(e){now=clock();log('MET refresh failed',e.message);c={...(c||{data:null}),next:Math.max(now+HOUR,blocked,c?.next||0,retryAfter(r?.headers.get('Retry-After'),now),Date.parse(r?.headers.get('Expires')||'')||0)};}
   await save(k,c);return c;
  })().finally(()=>pending.delete(k));pending.set(k,p);return p;
 }
 async function get(k){const c=await load(k);if(c&&valid(c.data,clock())){if(clock()>=c.next)refresh(k).catch(()=>{});return c;}const n=await refresh(k);return n&&valid(n.data,clock())?n:null;}
 return {get,refresh,load};
}
