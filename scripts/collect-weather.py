#!/usr/bin/env python3
"""Publish latest normalized MET forecasts to a static JSON branch; stdlib only."""
import argparse, datetime as dt, email.utils, gzip, json, math, random, time, urllib.request, urllib.error, urllib.parse
from pathlib import Path
HOUR=3600000
BASE="https://api.met.no/weatherapi/locationforecast/2.0/complete"
UA="GeometryDCE/0.6 (https://github.com/geometry8x8/geometry-widgets)"
def stamp(v):
    try: return int(dt.datetime.fromisoformat(v.replace("Z","+00:00")).timestamp()*1000)
    except (TypeError,ValueError,AttributeError): return 0
def httpdate(v):
    try: return int(email.utils.parsedate_to_datetime(v).timestamp()*1000)
    except (TypeError,ValueError,OverflowError): return 0
def num(v,lo,hi):
    return isinstance(v,(int,float)) and not isinstance(v,bool) and math.isfinite(v) and lo<=v<=hi
def retry_at(v,now):
    return now+int(v)*1000 if v and v.isdigit() else httpdate(v)
def next_at(headers,now,poll=HOUR):
    cache=headers.get("Cache-Control","")
    age=0
    for part in cache.split(","):
        k,_,v=part.strip().partition("=")
        if k.lower()=="max-age" and v.isdigit(): age=int(v)*1000
    return max(now+poll,httpdate(headers.get("Expires")),now+age)
def normalize(j,now):
    prop=j["properties"];updated=stamp(prop["meta"]["updated_at"])
    if not updated or updated>now+300000 or now-updated>24*HOUR: raise ValueError("invalid model timestamp")
    rows=[]
    names={"wind_speed":"wind","wind_from_direction":"windDirection","cloud_area_fraction":"cloud","cloud_area_fraction_low":"cloudLow","cloud_area_fraction_medium":"cloudMedium","cloud_area_fraction_high":"cloudHigh","fog_area_fraction":"fog","relative_humidity":"humidity","dew_point_temperature":"dewPoint"}
    for x in prop["timeseries"]:
        t=stamp(x.get("time"));d=x.get("data",{});inst=d.get("instant",{}).get("details",{})
        if not now-3*HOUR<=t<=now+96*HOUR or not num(inst.get("air_temperature"),-100,70): continue
        row={"time":t,"temp":inst["air_temperature"]}
        for a,b in names.items():
            if num(inst.get(a),-100,1000): row[b]=inst[a]
        for hours in (1,6,12):
            period=d.get(f"next_{hours}_hours",{});symbol=period.get("summary",{}).get("symbol_code")
            if not isinstance(symbol,str) or not symbol: continue
            row.update(symbol=symbol,periodHours=hours)
            amount=period.get("details",{}).get("precipitation_amount")
            if num(amount,0,1000): row.update(precip=round(amount/hours,3),precipAmount=amount)
            break
        rows.append(row)
    rows.sort(key=lambda r:r["time"])
    if not any(abs(r["time"]-now)<=3*HOUR for r in rows) or len(rows)<10: raise ValueError("incomplete forecast")
    return {"updated":updated,"rows":rows}
def request(zone,old,now,poll=HOUR):
    q={"lat":f'{zone["lat"]:.4f}',"lon":f'{zone["lon"]:.4f}'}
    if zone.get("alt") is not None: q["altitude"]=str(zone["alt"])
    h={"User-Agent":UA,"Accept":"application/json","Accept-Encoding":"gzip"}
    if old.get("modified") and old.get("rows"): h["If-Modified-Since"]=old["modified"]
    req=urllib.request.Request(BASE+"?"+urllib.parse.urlencode(q),headers=h)
    try:
        with urllib.request.urlopen(req,timeout=15) as r:
            if r.status not in (200,203): raise ValueError("unexpected status")
            data=r.read(2_000_001)
            if len(data)>2_000_000: raise ValueError("response too large")
            if r.headers.get("Content-Encoding")=="gzip": data=gzip.decompress(data)
            if len(data)>8_000_000: raise ValueError("response too large")
            norm=normalize(json.loads(data),int(time.time()*1000))
            if r.status==203: print("WARNING: MET product deprecation notice",flush=True)
            return {**norm,"zone":zone,"checkedAt":now,"next":next_at(r.headers,now,poll),"modified":r.headers.get("Last-Modified"),"status":"ok"},0
    except urllib.error.HTTPError as e:
        if e.code==304 and old.get("rows"): return {**old,"checkedAt":now,"next":next_at(e.headers,now,poll),"status":"ok"},0
        block=max(now+max(poll,6*HOUR if e.code in (403,429) else HOUR),retry_at(e.headers.get("Retry-After"),now),httpdate(e.headers.get("Expires")))
        return {**old,"zone":zone,"next":block,"status":f"http-{e.code}"},block if e.code in (403,429) else 0
def collect(config,previous):
    now=int(time.time()*1000);old=previous.get("locations",{});out={};blocked=previous.get("blockedUntil",0)
    poll=config.get("pollHours",1)*HOUR
    for z in config["zones"]:
        k=z["id"];p=old.get(k,{})
        if p.get("zone")!=z: p={}
        if now<max(p.get("next",0),blocked):
            out[k]=p or {"zone":z,"status":"deferred"};continue
        time.sleep(random.uniform(1.5,3.5))
        try: row,block=request(z,p,int(time.time()*1000),poll);blocked=max(blocked,block);out[k]=row
        except Exception as e:
            print(f"{k}: {type(e).__name__}",flush=True)
            out[k]={**p,"zone":z,"next":now+poll,"status":"fetch-error"}
        print(k,out[k]["status"],flush=True)
    if blocked<=now: blocked=0
    return {"schemaVersion":config.get("schemaVersion",1),"provider":"MET Norway","license":"CC BY 4.0","licenseUrl":"https://creativecommons.org/licenses/by/4.0/","source":BASE,"gridDegrees":config.get("gridDegrees"),"blockedUntil":blocked,"locations":out}
def main():
    a=argparse.ArgumentParser();a.add_argument("--zones",required=True);a.add_argument("--output",required=True);args=a.parse_args()
    conf=json.loads(Path(args.zones).read_text());path=Path(args.output)
    exact=conf.get("schemaVersion")==2
    if exact:
        if conf.get("pollHours")!=6 or conf.get("coordinateDecimals")!=4: raise ValueError("invalid point policy")
        conf["zones"]=conf["points"]
    ids=set()
    for z in conf["zones"]:
        if not num(z["lat"],-90,90) or not num(z["lon"],-180,180) or z["id"]!=(f'{z["lat"]:.4f},{z["lon"]:.4f},{z["alt"]}' if exact else f'{z["lat"]:.2f},{z["lon"]:.2f}') or z["id"] in ids or (z.get("alt") is not None and not num(z["alt"],-500,9000)): raise ValueError("invalid zone")
        ids.add(z["id"])
    if not 1<=len(ids)<=250: raise ValueError("invalid zone count")
    old=json.loads(path.read_text()) if path.exists() else {}
    new=collect(conf,old);path.parent.mkdir(parents=True,exist_ok=True)
    temp=path.with_suffix(".tmp");temp.write_text(json.dumps(new,ensure_ascii=False,separators=(",",":"),allow_nan=False)+"\n");temp.replace(path)
    now=int(time.time()*1000);fresh=sum(1 for x in new["locations"].values() if x.get("rows") and -300000<=now-x.get("updated",0)<=12*HOUR and -300000<=now-x.get("checkedAt",0)<=(8 if exact else 6)*HOUR)
    print(f"Fresh weather zones: {fresh}/{len(ids)}")
    return 0 if fresh==len(ids) else 2
if __name__=="__main__": raise SystemExit(main())
