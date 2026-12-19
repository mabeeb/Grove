"""Keeps only the skin the dressed figure really shows; the rest of the picture is filled with plain colour."""
import json,sys,numpy as np
from PIL import Image,ImageDraw,ImageFilter
L="/tmp/av/live/"; h=json.load(open(L+"head.json")); b=open(L+"avatar.bin","rb").read(); B=h["body"]
g=lambda r,t:np.frombuffer(b,t,r[1],r[0]); uv=g(B["uv"],np.uint16).reshape(-1,4,2)/65535
m=Image.new("L",(512,512),0); d=ImageDraw.Draw(m)
for q in uv: d.polygon([(x*512,512-y*512) for x,y in q],fill=255)
print("shown share",round(np.asarray(m).mean()/255,3)); m=m.filter(ImageFilter.MaxFilter(7))
for s in("female","male"):
    p=f"{L}t/skin_{s}.jpg"; im=Image.open(f"/tmp/av/pp/npm/x/package/public/data/skins/young_african_{s}/textures/young_darkskinned_{s}_diffuse.png").convert("RGB"); a=np.asarray(im).reshape(-1,3); l=a.mean(1); med=tuple(int(v) for v in np.median(a[(l>51)&(l<191)],0))
    o=Image.new("RGB",(512,512),med); o.paste(im,(0,0),m); o.save(p,quality=93)
