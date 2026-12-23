const assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs"),path=require("node:path");
const root=process.argv[2]||".";
async function main(){
let starts=0,stops=0,notify,requests=0;
const w={location:{href:"https://example.test/"},setTimeout,clearTimeout,DCETime(fn){starts++;notify=fn;const now=()=>123;now.stats=()=>({status:"ok"});now.dispose=()=>stops++;return now;}};
const ctx=vm.createContext({window:w,Map,Set,URL,AbortController,setTimeout,clearTimeout,console,fetch:async()=>{requests++;return {ok:true,text:async()=>JSON.stringify({locations:{}}),json:async()=>({ok:true})}}});
for(const p of ["core/shared-services.js","core/shared-resources.js"])vm.runInContext(fs.readFileSync(path.join(root,p),"utf8"),ctx);
const s=w.DCESharedServices.create();let ticks=0;const a=s.time(()=>ticks++,{}),b=s.time(()=>ticks++,{});assert.equal(starts,1);notify(123);assert.equal(ticks,2);a.dispose();assert.equal(stops,0);notify(123);assert.equal(ticks,3);b.dispose();assert.equal(stops,1);assert.equal(s.stats().timeSubscribers,0);
await Promise.all([1,2,3].map(()=>new Promise(resolve=>s.snapshot("https://example.test/weather?slot=1",(data)=>{assert.ok(data);resolve()}))));assert.equal(requests,1);
await new Promise(resolve=>s.snapshot("https://example.test/weather?slot=1",resolve));assert.equal(requests,1);s.dispose();assert.equal(s.stats().weatherSnapshots,0);
const c=w.DCEResources.create(2);await Promise.all([1,2].map(()=>new Promise(resolve=>c.json("/config.json","test",resolve))));assert.equal(requests,2);for(const p of ["/a","/b","/c"])await new Promise(resolve=>c.json(p,"test",resolve));assert.ok(c.stats().entries<=2);c.dispose();assert.equal(c.stats().entries,0);
let observer,hidden=false,mounts=0,disposals=0;const listeners=new Map();const d={get hidden(){return hidden},addEventListener(k,f){listeners.set(k,f)},removeEventListener(k){listeners.delete(k)}};
ctx.document=d;ctx.IntersectionObserver=class{constructor(fn){observer=fn}observe(){}unobserve(){}disconnect(){}};
vm.runInContext(fs.readFileSync(path.join(root,"core/visibility-manager.js"),"utf8"),ctx);
const manager=w.DCEVisibility.create(async()=>{mounts++;return {dispose(){disposals++},inspect(){return {ok:true}}}});
const hosts=Array.from({length:16},()=>({}));hosts.forEach(h=>manager.add(h,{}));const flush=()=>new Promise(r=>setImmediate(r));
observer(hosts.map((target,i)=>({target,isIntersecting:true,intersectionRatio:i===15?0:i===14?.00001:1})));await flush();assert.equal(manager.stats().active,15);assert.equal(mounts,15);
observer([{target:hosts[15],isIntersecting:true,intersectionRatio:.00001},{target:hosts[0],isIntersecting:false,intersectionRatio:0}]);await flush();assert.equal(manager.stats().active,15);assert.equal(mounts,16);assert.equal(disposals,1);
hidden=true;listeners.get("visibilitychange")();await flush();assert.equal(manager.stats().active,0);assert.equal(disposals,16);
hidden=false;listeners.get("visibilitychange")();await flush();assert.equal(manager.stats().active,15);
manager.remove(hosts[1]);assert.equal(manager.stats().active,14);manager.dispose();assert.equal(disposals,31);assert.equal(listeners.size,0);assert.equal(manager.stats().registered,0);
console.log("Shared services, bounded cache and visibility lifecycle passed");
}
main().catch(e=>{console.error(e);process.exitCode=1});
