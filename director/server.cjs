"use strict";
// Isolated director console. Nothing in this service writes to GitHub or HUIDU.
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

const ROOT = path.resolve(__dirname, "..");
const MIME = {
  ".html":"text/html; charset=utf-8", ".js":"text/javascript; charset=utf-8",
  ".css":"text/css; charset=utf-8", ".json":"application/json; charset=utf-8",
  ".svg":"image/svg+xml", ".webp":"image/webp", ".png":"image/png",
  ".jpg":"image/jpeg", ".jpeg":"image/jpeg", ".woff2":"font/woff2", ".woff":"font/woff",
};
const PUBLIC_DIRS = new Set(["assets","brands","components","config","core","events","services","widgets"]);
const INITIAL_COUNTS = {"Бишкек":23,"Чолпон-Ата":12,"Балыкчы":2};
const sha256 = text => crypto.createHash("sha256").update(text).digest();
function registry(raw, expected = INITIAL_COUNTS) {
  if(typeof raw !== "string" || Buffer.byteLength(raw)>2*1024*1024) throw Error("Registry unavailable");
  const records=JSON.parse(raw), ids=new Set(), count=new Map();
  if(!Array.isArray(records)||!records.length||records.length>1000) throw Error("Invalid registry");
  const result=records.map(r=>{
    if(!r||typeof r!=="object"||Array.isArray(r))throw Error("Invalid registry row");
    for(const k of ["id","city","name","address","type","point"]){
      if(typeof r[k]!=="string"||r[k].length>250||/[\x00-\x1f]/.test(r[k]))throw Error("Invalid registry field");
    }
    if(!r.id||!r.city||!r.name||ids.has(r.id)||/^DEMO-/i.test(r.id))throw Error("Invalid registry identity");
    ids.add(r.id);count.set(r.city,(count.get(r.city)||0)+1);
    if(!Number.isFinite(r.lat)||Math.abs(r.lat)>90||!Number.isFinite(r.lon)||Math.abs(r.lon)>180||
      (r.az!==null&&(!Number.isFinite(r.az)||r.az<0||r.az>=360))||
      !Number.isInteger(r.w)||!Number.isInteger(r.h)||r.w<1||r.h<1||r.w>16384||r.h>16384)throw Error("Invalid registry geometry");
    return {id:r.id,city:r.city,name:r.name,address:r.address,type:r.type,point:r.point,lat:r.lat,lon:r.lon,az:r.az,w:r.w,h:r.h};
  });
  if(!expected||typeof expected!=="object"||Array.isArray(expected)||
    Object.keys(expected).length!==count.size||
    Object.entries(expected).some(([city,n])=>!Number.isInteger(n)||n<1||count.get(city)!==n))throw Error("Registry counts do not match approved scope");
  return result;
}
function credentials(raw) {
  const value=JSON.parse(raw||"null");
  if(!value||typeof value!=="object"||Array.isArray(value)||!Object.keys(value).length)throw Error("Credentials unavailable");
  const map=new Map();
  for(const [name,hash] of Object.entries(value)){
    if(!/^[a-zA-Z0-9_.-]{1,64}$/.test(name)||typeof hash!=="string"||!/^[a-f0-9]{64}$/.test(hash))throw Error("Invalid credential");
    map.set(name,Buffer.from(hash,"hex"));
  }
  return map;
}
function authenticate(header,users) {
  if(typeof header!=="string"||header.length>512||!header.startsWith("Basic "))return false;
  const decoded=Buffer.from(header.slice(6),"base64").toString("utf8"), i=decoded.indexOf(":");
  if(i<1)return false;
  const name=decoded.slice(0,i), password=decoded.slice(i+1);
  // Require CSPRNG-generated base64url tokens, not human-memorable passwords.
  if(!/^[A-Za-z0-9_-]{43}$/.test(password))return false;
  const expected=users.get(name), actual=sha256(password);
  const match=crypto.timingSafeEqual(expected||Buffer.alloc(32),actual);
  return !!expected&&match;
}
function render(records) {
  const html=fs.readFileSync(path.join(ROOT,"dashboard/index.html"),"utf8");
  const marker='<script src="../core/shared-resources.js?v=0.13.0-alpha">';
  const version='const CONSOLE_VERSION="1.0.0-rc.7"';
  const demo=/const demoInventory=\[.*?\];const inventoryKey=/s;
  if(html.split(marker).length!==2||html.split(version).length!==2||!demo.test(html)||!html.includes('<html lang="ru">'))throw Error("Protected registry insertion point changed");
  // Prevent HTML parsing of any untrusted literal closing tag.
  const safe=JSON.stringify(records).replace(/</g,"\\u003c").replace(/>/g,"\\u003e").replace(/&/g,"\\u0026");
  return html.replace('<html lang="ru">','<html lang="ru" data-registry-mode="protected">').replace(demo,"const demoInventory=[];const inventoryKey=").replace(version,'const CONSOLE_VERSION="1.0.0"').replace("lab-native.js?v=1.0.0-rc.7","lab-native.js?v=1.0.0").replace(marker,()=>'<script id="dce-protected-registry" type="application/json">'+safe+'</script>'+marker);
}
function create({records,users,localTest=false}) {
  const page=render(records), manifest=JSON.stringify({schemaVersion:1,version:"1.0.0",runtimeVersion:"0.13.0-alpha"});
  const server=http.createServer((req,res)=>{
    const send=(status,body,type="text/plain; charset=utf-8",headers={})=>{
      res.writeHead(status,{"Content-Type":type,"Cache-Control":"private, no-store, max-age=0","Pragma":"no-cache",
        "Referrer-Policy":"no-referrer","X-Content-Type-Options":"nosniff","X-Frame-Options":"DENY",
        "Cross-Origin-Resource-Policy":"same-origin","Content-Security-Policy":"frame-ancestors 'none'; object-src 'none'; base-uri 'self'",
        "X-Robots-Tag":"noindex, nofollow, noarchive","Vary":"Authorization",...headers});
      res.end(req.method==="HEAD"?undefined:body);
    };
    // Only a loopback test server may bypass the HTTPS-terminating ingress.
    if(!localTest&&req.headers["x-forwarded-proto"]!=="https")return send(403,"HTTPS required");
    if(!authenticate(req.headers.authorization,users))return send(401,"Требуется авторизация","text/plain; charset=utf-8",{"WWW-Authenticate":'Basic realm="DCE Operations Console", charset="UTF-8"'});
    if(!["GET","HEAD"].includes(req.method))return send(405,"Method not allowed","text/plain; charset=utf-8",{"Allow":"GET, HEAD"});
    let pathname;
    try{pathname=decodeURIComponent(new URL(req.url,"http://localhost").pathname)}catch{return send(400,"Bad request")}
    if(pathname==="/"||pathname==="/console"||pathname==="/console/"||pathname==="/console/dashboard")return send(302,"","text/plain; charset=utf-8",{Location:"/console/dashboard/"});
    if(pathname==="/console/dashboard/"||pathname==="/console/dashboard/index.html")return send(200,page,MIME[".html"]);
    if(pathname==="/console/release.json")return send(200,manifest,MIME[".json"]);
    if(!pathname.startsWith("/console/"))return send(404,"Not found");
    const rel=pathname.slice("/console/".length), parts=rel.split("/");
    if(parts.some(p=>!p||p==="."||p===".."||p.includes("\\")||p.startsWith("."))||
      (!PUBLIC_DIRS.has(parts[0])&&rel!=="dashboard/lab-native.js"))return send(404,"Not found");
    const target=path.resolve(ROOT,rel), mime=MIME[path.extname(target)];
    if(!mime||!target.startsWith(ROOT+path.sep))return send(404,"Not found");
    try{
      const actual=fs.realpathSync(target);
      if(!actual.startsWith(ROOT+path.sep)||!fs.statSync(actual).isFile())return send(404,"Not found");
      return send(200,fs.readFileSync(actual),mime);
    }catch{return send(404,"Not found")}
  });
  server.requestTimeout=15000;server.headersTimeout=10000;server.maxHeadersCount=32;
  return server;
}
if(require.main===module){
  try{
    const raw=process.env.DCE_REGISTRY_FILE?fs.readFileSync(process.env.DCE_REGISTRY_FILE,"utf8"):process.env.DCE_REGISTRY_JSON;
    const expected=process.env.DCE_APPROVED_COUNTS_JSON?JSON.parse(process.env.DCE_APPROVED_COUNTS_JSON):INITIAL_COUNTS;
    const records=registry(raw,expected),users=credentials(process.env.DCE_USERS_SHA256_JSON);
    create({records,users}).listen(Number(process.env.PORT||8080),"0.0.0.0",()=>console.log("DCE protected console ready"));
  }catch{console.error("DCE startup refused: missing or invalid protected configuration");process.exitCode=1}
}
module.exports={registry,credentials,authenticate,render,create};
