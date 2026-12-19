import sys, glob
from PIL import Image, ImageDraw
out, w, cols, maxh, *files = sys.argv[1:]; w, cols, maxh = int(w), int(cols), int(maxh); ims = []
for f in files:
    i = Image.open(f).convert("RGB"); i = i.resize((w, round(i.height * w / i.width)), Image.LANCZOS).crop((0, 0, w, min(maxh, round(i.height * w / i.width)))); ims.append((f.split("/")[-1], i))
rows = [ims[i:i + cols] for i in range(0, len(ims), cols)]; H = sum(max(i.height for _, i in r) + 22 for r in rows); s = Image.new("RGB", (cols * (w + 8), H), "#555"); d = ImageDraw.Draw(s); y = 0
for r in rows:
    for c, (n, i) in enumerate(r): d.text((c * (w + 8) + 4, y + 5), n, fill="white"); s.paste(i, (c * (w + 8), y + 20))
    y += max(i.height for _, i in r) + 22
s.save(out)
