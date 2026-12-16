#!/usr/bin/env python3
"""Import reviewed Wikimedia candidates to local preview assets. No live approval is granted."""
import hashlib, html, io, json, re, time, urllib.parse, urllib.request, pathlib
from PIL import Image, ImageOps
ROOT=pathlib.Path(__file__).resolve().parents[1]
BASE=ROOT/"assets/backgrounds/kgz"
OUT=BASE/"imported"
OUT.mkdir(parents=True,exist_ok=True)
UA="GeometryDCE/0.4 (visual asset importer; https://github.com/geometry8x8/geometry-widgets)"
ALLOWED={"CC BY 2.0","CC BY 2.5","CC BY 3.0","CC BY 4.0","CC BY-SA 2.0","CC BY-SA 2.5","CC BY-SA 3.0","CC BY-SA 4.0","CC0","CC0 1.0"}
def request(url,limit):
    req=urllib.request.Request(url,headers={"User-Agent":UA})
    with urllib.request.urlopen(req,timeout=45) as response:
        data=response.read(limit+1)
    if len(data)>limit: raise ValueError("response too large")
    return data
def plain(s):
    return html.unescape(re.sub(r"<[^>]*>","",s)).strip()
def inspect(c):
    q=urllib.parse.urlencode({"action":"query","format":"json","titles":"File:"+c["title"],"prop":"imageinfo","iiprop":"url|extmetadata|sha1|size","iiextmetadatafilter":"Artist|LicenseShortName|LicenseUrl|Attribution|Credit|ImageDescription|UsageTerms|Restrictions","iiurlwidth":"1600"})
    j=json.loads(request("https://commons.wikimedia.org/w/api.php?"+q,2_000_000))
    page=next(iter(j["query"]["pages"].values()))
    if "missing" in page: raise ValueError("source file missing")
    item=page["imageinfo"][0]; m=item.get("extmetadata",{})
    get=lambda k:plain(m.get(k,{}).get("value",""))
    license=get("LicenseShortName"); url=get("LicenseUrl"); author=get("Artist") or get("Attribution")
    if license not in ALLOWED or not author or not url.startswith("https://creativecommons.org/"): raise ValueError("license/author not on allowlist: "+license)
    if get("Restrictions"): raise ValueError("additional restrictions require review: "+get("Restrictions"))
    image_url=item.get("thumburl") or item["url"]
    if urllib.parse.urlparse(image_url).hostname!="upload.wikimedia.org": raise ValueError("unexpected source host")
    raw=request(image_url,30_000_000)
    with Image.open(io.BytesIO(raw)) as im:
        im=ImageOps.exif_transpose(im).convert("RGB")
        # Preserve full-height portrait crop; do not invent dawn/night from a daytime photograph.
        cropped=ImageOps.fit(im,(448,1152),method=Image.Resampling.LANCZOS,centering=tuple(c["focus"]))
        name=c["id"]+".webp"; path=OUT/name
        for quality in [84,78,72,66,60]:
            cropped.save(path,"WEBP",quality=quality,method=6)
            if path.stat().st_size<=200_000: break
        if path.stat().st_size>200_000: path.unlink(); raise ValueError("image exceeds budget")
    return {**c,"path":"assets/backgrounds/kgz/imported/"+name,"sourceFile":item.get("descriptionurl",c["source"]),"sourceImage":item["url"],"sourceSha1":item.get("sha1"),"author":author,"license":license,"licenseUrl":url,"credit":get("Credit"),"changes":"Crop to 448×1152; WebP compression","sha256":hashlib.sha256(path.read_bytes()).hexdigest(),"bytes":path.stat().st_size,"status":"review","approved":False,"actualPhaseVerified":False,"depthMap":None,"foregroundMask":None}
def main():
    entries=[]; failures=[]
    for c in json.loads((BASE/"candidates.json").read_text())["candidates"]:
        try:
            entries.append(inspect(c));print("Imported",c["id"],flush=True)
        except Exception as e:
            failures.append({"id":c["id"],"error":str(e)});print("Review needed",c["id"],str(e),flush=True)
        time.sleep(1)
    (OUT/"catalog.json").write_text(json.dumps({"schemaVersion":1,"region":"kgz","status":"review","entries":entries,"failures":failures},ensure_ascii=False,indent=2)+"\n")
    if not entries: raise SystemExit("No assets imported")
if __name__=="__main__":main()
