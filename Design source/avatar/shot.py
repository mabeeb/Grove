import sys, json, base64, io
from playwright.sync_api import sync_playwright
from PIL import Image
jobs=json.loads(open(sys.argv[1]).read()); out=sys.argv[2]
with sync_playwright() as p:
    b=p.chromium.launch(args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"]); pg=b.new_page(viewport={"width":200,"height":200}); pg.on("console",lambda m:print("console:",m.text[:600]) if m.type in("error","warning") and "GPU stall" not in m.text else None); pg.on("pageerror",lambda e:print("error:",str(e)[:700]))
    pg.goto((__import__("pathlib").Path(__file__).resolve().parent/"avatar.html").as_uri()); pg.wait_for_timeout(1500); ims=[]
    for j in jobs:
        pg.evaluate("l=>window.__avatar.setLook(l)",j["look"]); pg.wait_for_timeout(250)
        d=pg.evaluate("j=>j.snap?window.__avatar.snap():window.__avatar.still(j.view,j.yaw||0,j.w,j.h)",j); im=Image.open(io.BytesIO(base64.b64decode(d.split(",")[1]))).convert("RGBA"); bg=Image.new("RGBA",im.size,j.get("back","#bfe9da")); bg.alpha_composite(im); ims.append(bg.convert("RGB"))
    b.close()
o=Image.new("RGB",(sum(i.width for i in ims),max(i.height for i in ims)),"white"); x=0
for i in ims: o.paste(i,(x,0)); x+=i.width
o.save(out)
