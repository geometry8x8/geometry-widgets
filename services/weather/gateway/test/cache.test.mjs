import test from 'node:test';
import assert from 'node:assert/strict';
import {point,retryAfter,nextRefresh,valid,createCache,HOUR} from '../cache.mjs';
import {parseMET} from '../met-normalize.mjs';
const now=Date.UTC(2026,11,16,6),k=point(42.8746,74.5698);
const fixture=()=>({properties:{meta:{updated_at:new Date(now).toISOString()},timeseries:Array.from({length:30},(_,i)=>({time:new Date(now+i*HOUR).toISOString(),data:{instant:{details:{air_temperature:i%7}},next_1_hours:{summary:{symbol_code:'snow'},details:{precipitation_amount:2}}}}))}});
const ok=()=>new Response(JSON.stringify(fixture()),{status:200,headers:{Expires:new Date(now+2*HOUR).toUTCString(),'Last-Modified':new Date(now).toUTCString()}});
function harness(fetcher){let time=now,calls=0;const disk=new Map(),cache=createCache({ua:'mock',clock:()=>time,random:()=>0,pause:async ms=>{time+=ms},read:async k=>disk.get(k),write:async(k,v)=>disk.set(k,v),fetcher:async(...a)=>{calls++;return fetcher(...a)},log:()=>{}});return {cache,disk,calls:()=>calls,advance:ms=>time+=ms};}
test('point and elevation',()=>{assert.equal(point(42.851087,74.585202,794),'42.8510,74.5852,794');assert.equal(point(-12.345678,-5.123456),'-12.3456,-5.1234,model');assert.throws(()=>point(91,0));});
test('Retry-After and Expires',()=>{assert.equal(retryAfter('120',now),now+120000);assert.equal(nextRefresh(new Headers({Expires:new Date(now+3*HOUR).toUTCString()}),now,()=>0),now+3*HOUR);});
test('single-flight and cache reuse',async()=>{const h=harness(async()=>ok());const res=await Promise.all(Array.from({length:20},()=>h.cache.get(k)));assert.ok(res.every(c=>c.data.rows.length===30));assert.equal(h.calls(),1);await h.cache.refresh(k);assert.equal(h.calls(),1);});
test('304 preserves model age',async()=>{let n=0;const h=harness(async(url,opts)=>{if(n++===0)return ok();assert.equal(opts.headers['If-Modified-Since'],new Date(now).toUTCString());return new Response(null,{status:304});});await h.cache.refresh(k);h.advance(2*HOUR+1000);const c=await h.cache.refresh(k);assert.equal(c.data.updated,now);assert.ok(c.checkedAt>now);});
test('429 blocks other points',async()=>{const h=harness(async()=>new Response(null,{status:429,headers:{'Retry-After':'7200'}}));assert.equal(await h.cache.get(k),null);assert.equal(await h.cache.get(point(40,72)),null);assert.equal(h.calls(),1);});
test('bad JSON preserves cache',async()=>{let n=0;const h=harness(async()=>n++===0?ok():new Response('{broken',{status:200}));await h.cache.refresh(k);h.advance(2*HOUR+1000);assert.equal((await h.cache.refresh(k)).data.updated,now);});
test('old forecast rejected even after 304',async()=>{let n=0;const h=harness(async()=>n++===0?ok():new Response(null,{status:304}));await h.cache.refresh(k);h.advance(7*HOUR);assert.equal(await h.cache.get(k),null);});
test('invalid future or empty data',()=>{const p=parseMET(fixture());assert.ok(valid(p,now));assert.equal(valid({...p,updated:now+HOUR},now),false);assert.equal(valid({...p,rows:[]},now),false);});
