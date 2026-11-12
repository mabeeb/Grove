import os, sys
sys.stdout.reconfigure(encoding="utf-8")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import theme
from lib import D
PUB = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "published", "project")
same, diff = 0, []
for fn in sorted(os.listdir(PUB)):
    if not fn.endswith(".dc.html"):
        continue
    pub = open(os.path.join(PUB, fn), encoding="utf-8").read()
    mine = open(os.path.join(D, fn), encoding="utf-8").read()
    expect = pub if fn.startswith("Look") else theme.colorize(pub)
    if expect == mine:
        same += 1
    else:
        a, b = expect, mine
        i = next((k for k in range(min(len(a), len(b))) if a[k] != b[k]), min(len(a), len(b)))
        diff.append(f"{fn}: first difference at {i}: published→ {a[max(0, i - 40):i + 60]!r} | mine→ {b[max(0, i - 40):i + 60]!r}")
print(f"match after colouring: {same} | differ: {len(diff)}")
for d in diff[:10]:
    print(" ", d)
