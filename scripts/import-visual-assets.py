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
    # Commons may supply protocol-relative or HTTP Creative Commons links.
    if url.startswith("//"): url="https:"+url
    if url.startswith("http://creativecommons.org/"): url="https://"+url[len("http://"):]
    if license in {"CC0","CC0 1.0"} and not url: url="https://creativecommons.org/publicdomain/zero/1.0/"
    if license not in ALLOWED or not url.startswith("https://creativecommons.org/"): raise ValueError("license not on allowlist: "+license)
    if not author:
        if license in {"CC0","CC0 1.0"}: author="Author not specified in Commons metadata"
        else: raise ValueError("attribution missing")
    if get("Restrictions"): raise ValueError("additional restrictions require review: "+get("Restrictions"))
    # Some Wikimedia thumbnail responses point at a thumbnail service rather than upload.wikimedia.org.
    # Fall back to the source image; restrict the request to HTTPS on the known upload host.
    urls=[]
    for image_url in [item.get("thumburl"),item.get("url")]:
        if not image_url: continue
        if image_url.startswith("//"): image_url="https:"+image_url
        u=urllib.parse.urlparse(image_url)
        if u.scheme=="http" and u.hostname=="upload.wikimedia.org": image_url="https:"+image_url[5:];u=urllib.parse.urlparse(image_url)
        if u.scheme=="https" and u.hostname=="upload.wikimedia.org" and image_url not in urls: urls.append(image_url)
    if not urls: raise ValueError("no supported Wikimedia upload URL")
    errors=[]
    for image_url in urls:
        try:
            raw=request(image_url,40_000_000)
            with Image.open(io.BytesIO(raw)) as trial: trial.verify()
            break
        except Exception as exc: errors.append(str(exc))
    else: raise ValueError("image download failed: "+"; ".join(errors))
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
    candidates=json.loads((BASE/"candidates.json").read_text())["candidates"]
    previous={e["id"]:e for e in json.loads((OUT/"catalog.json").read_text()).get("entries",[])} if (OUT/"catalog.json").exists() else {}
    for c in candidates:
        if c.get("season")=="new-year": continue
        old=previous.get(c["id"])
        if old and old.get("title")==c["title"] and old.get("focus")==c["focus"]:
            path=ROOT/old["path"]
            if path.is_file() and hashlib.sha256(path.read_bytes()).hexdigest()==old.get("sha256"):
                entries.append(old);print("Retained",c["id"],flush=True);continue
        try:
            entries.append(inspect(c));print("Imported",c["id"],flush=True)
        except Exception as e:
            failures.append({"id":c["id"],"error":str(e)});print("Review needed",c["id"],str(e),flush=True)
        time.sleep(1)
    (OUT/"catalog.json").write_text(json.dumps({"schemaVersion":1,"region":"kgz","status":"review","entries":entries,"failures":failures},ensure_ascii=False,indent=2)+"\n")
    if not entries: raise SystemExit("No seasonal assets imported")
if __name__=="__main__":main()
