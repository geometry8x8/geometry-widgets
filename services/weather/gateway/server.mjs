import http from 'node:http';
import fs from 'node:fs/promises';
import {point,createCache,valid} from './cache.mjs';
const ua=process.env.MET_USER_AGENT||'',origin=process.env.DCE_ORIGIN||'https://geometry8x8.github.io',allowed=JSON.parse(process.env.DCE_LOCATIONS||'[]');
if(!ua||/[\r\n]/.test(ua)||!/(https?:\/\/|[^\s@]+@[^\s@]+\.[^\s@]+)/.test(ua)||!Array.isArray(allowed)||!allowed.length||allowed.length>250)throw Error('Set MET_USER_AGENT with real monitored contact and DCE_LOCATIONS (1–250 points)');
const keys=[...new Set(allowed.map(x=>point(x.lat,x.lon,x.alt??null)))],permitted=new Set(keys);
const dir=process.env.DCE_CACHE_DIR||'./weather-cache';await fs.mkdir(dir,{recursive:true});
const cache=createCache({ua,fetcher:fetch,read:async k=>JSON.parse(await fs.readFile(dir+'/'+k+'.json','utf8')),write:async(k,c)=>{await fs.writeFile(dir+'/'+k+'.tmp',JSON.stringify(c));await fs.rename(dir+'/'+k+'.tmp',dir+'/'+k+'.json');}});
const started=Date.now();let index=0,working=false;
async function warm(){if(working)return;working=true;try{await cache.refresh(keys[index++%keys.length]);}catch(e){console.warn('prewarm',e.message);}finally{working=false;}}
const timer=setInterval(warm,3000);timer.unref();warm();
const server=http.createServer(async(req,res)=>{
 res.setHeader('Access-Control-Allow-Origin',origin);res.setHeader('Vary','Origin');res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Cache-Control','no-store');
 function send(status,data){res.writeHead(status);res.end(JSON.stringify(data));}
 try{const u=new URL(req.url,'http://localhost');if(req.method!=='GET')return send(405,{error:'method'});
 if(u.pathname==='/healthz')return send(200,{service:'geometry-dce-weather',version:'0.5.0-alpha',locations:keys.length,uptimeSeconds:Math.floor((Date.now()-started)/1000)});
 if(u.pathname==='/readyz'){const all=await Promise.all(keys.map(k=>cache.load(k))),fresh=all.filter(c=>valid(c?.data,Date.now())).length;return send(fresh===keys.length?200:503,{ready:fresh===keys.length,fresh,total:keys.length});}
 if(u.pathname!=='/weather')return send(404,{error:'not_found'});
 if(!u.searchParams.get('lat')?.trim()||!u.searchParams.get('lon')?.trim())return send(400,{error:'coordinates_required'});
 const alt=u.searchParams.get('alt');if(alt!==null&&!alt.trim())return send(400,{error:'invalid_altitude'});
 let k;try{k=point(Number(u.searchParams.get('lat')),Number(u.searchParams.get('lon')),alt===null?null:Number(alt));}catch{return send(400,{error:'invalid_coordinates'});}
 if(!permitted.has(k))return send(403,{error:'location_not_registered'});
 const c=await cache.get(k);if(!c)return send(503,{error:'forecast_unavailable'});
 res.setHeader('Cache-Control','public, max-age=60');return send(200,{...c.data,provider:'MET Norway',license:'CC BY 4.0',licenseUrl:'https://creativecommons.org/licenses/by/4.0/',checkedAt:c.checkedAt,locationKey:k});
 }catch(e){console.warn('request failure',e.message);if(!res.headersSent)send(503,{error:'unavailable'});else res.end();}
});
server.requestTimeout=15000;server.headersTimeout=10000;server.listen(Number(process.env.PORT)||8080,'0.0.0.0');
function stop(){clearInterval(timer);server.close(()=>process.exit(0));setTimeout(()=>process.exit(0),10000).unref();}process.on('SIGTERM',stop);process.on('SIGINT',stop);
