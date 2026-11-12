import re, sys, os
sys.stdout.reconfigure(encoding="utf-8")
NAV = {"Today", "My plan", "Library", "Lessons", "Me", "Install app"}
d = sys.argv[1]
names = sys.argv[2].split(",")
tag = re.compile(r'<(a|button)\b([^>]*)>(.*?)</\1>', re.S)
for n in names:
    p = os.path.join(d, n + ".dc.html")
    if not os.path.exists(p):
        print(n, "MISSING"); continue
    lines = open(p, encoding="utf-8").read().split("\n")
    out = []
    for i, line in enumerate(lines, 1):
        for m in tag.finditer(line):
            href = re.search(r'href="([^"]+)"', m.group(2))
            label = re.search(r'aria-label="([^"]+)"', m.group(2))
            text = re.sub(r"<[^>]+>", "", m.group(3)).strip()
            if text in NAV:
                continue
            out.append(f'{i}:{m.group(1)[0]}:{href.group(1) if href else "-"}:{text or (label.group(1) if label else "")}')
    print(n, "|", " ; ".join(out))
