import base64, json, zlib, subprocess, sys
from PIL import Image; import numpy as np
import os; D=os.path.dirname(os.path.abspath(__file__))+"/"; b64=lambda p:base64.b64encode(open(p,'rb').read()).decode()
subprocess.run(["npx","esbuild",D+"viewer.js","--bundle","--minify","--format=iife","--target=es2020","--outfile="+D+"viewer.min.js","--log-level=warning"],cwd=D,check=True,env={**__import__('os').environ,"NODE_PATH":D+"node_modules"})
used=["brow001","brow008","brow004","brow002","brow006","brow010","lashes"]
tex={n:"data:image/png;base64,"+b64(f"{D}textures/{n}.png") for n in used}; tex|={f"skin_{s}":"data:image/jpeg;base64,"+b64(f"{D}textures/skin_{s}.jpg") for s in("female","male")}
tex|={n:"data:image/jpeg;base64,"+b64(f"{D}textures/{n}.jpg") for n in("male_casualsuit06_normal","male_casualsuit06_ao","male_casualsuit02_normal","male_casualsuit02_ao","jeans","male_casualsuit03_normal","male_casualsuit03_ao","male_casualsuit05_normal","male_casualsuit05_ao","male_worksuit01_normal","male_worksuit01_ao","female_elegantsuit01_normal","female_elegantsuit01_ao","jacket","stripeshirt","suit","overalls","leather","leather_normal")}
avg={}
for s in("female","male"):
    a=np.asarray(Image.open(f"{D}textures/skin_{s}.jpg").convert("RGB")).reshape(-1,3)/255; l=a.mean(1); m=np.median(a[(l>.2)&(l<.75)],0); avg[s]=[round(float(((c+.055)/1.055)**2.4),4) for c in m]
d={"head":json.load(open(D+"head.json")),"tex":tex,"avg":avg,"bin":base64.b64encode(zlib.compress(open(D+"avatar.bin","rb").read(),9)).decode()}
js=open(D+"viewer.min.js").read().replace("</script","<\\/script")
html=f'''<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; connect-src 'none'; form-action 'none'; base-uri 'none'"><title>Avatar</title><style>html,body,#stage{{margin:0;height:100%;width:100%;overflow:hidden;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}}canvas{{display:block;width:100%;height:100%;touch-action:none;cursor:grab}}canvas:active{{cursor:grabbing}}</style></head><body><div id="stage" role="img" aria-label="Your avatar. Drag to turn it."></div><script>window.addEventListener("error",function(){{var m=JSON.stringify({{from:"grove-avatar",type:"failed"}});if(window.ReactNativeWebView)window.ReactNativeWebView.postMessage(m);else if(window.parent!==window)window.parent.postMessage(m,"*")}})</script><script>window.GROVE_AVATAR={json.dumps(d,separators=(",",":"))}</script><script>{js}</script></body></html>'''
open(D+"avatar.html","w").write(html); print("page",len(html)//1024,"KB")

out=sys.argv[1] if len(sys.argv)>1 else None
if out: open(out,"w").write("// Made by Design source/avatar/build_page.py. Don't edit by hand.\nexport const AVATAR_PAGE = "+json.dumps(html).replace("\u2028","\\u2028").replace("\u2029","\\u2029")+";\n")
