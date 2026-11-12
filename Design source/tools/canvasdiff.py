import json, sys
sys.stdout.reconfigure(encoding="utf-8")
theirs = json.load(open(sys.argv[1], encoding="utf-8"))
mine = json.load(open(sys.argv[2], encoding="utf-8"))
print("top-level keys theirs:", sorted(theirs), "| mine:", sorted(mine))
for k in sorted(set(theirs) | set(mine)):
    if k in ("boards", "notes", "order"):
        continue
    if theirs.get(k) != mine.get(k):
        print(f"key {k}: theirs={json.dumps(theirs.get(k))[:300]} | mine={json.dumps(mine.get(k))[:200]}")
tb, mb = theirs.get("boards", {}), mine.get("boards", {})
look = {f for f in mb if f.startswith("Look")}
print("boards only theirs:", sorted(set(tb) - set(mb)))
print("boards only mine:", sorted(set(mb) - set(tb)))
moved = 0
for f in sorted(set(tb) & set(mb)):
    a, b = tb[f], mb[f]
    diffs = {k: (a.get(k), b.get(k)) for k in set(a) | set(b) if a.get(k) != b.get(k)}
    if diffs:
        moved += 1
        if moved <= 12:
            print(" ", f, diffs)
print("boards that differ:", moved)
tn, mn = theirs.get("notes", {}), mine.get("notes", {})
print("notes only theirs:", {k: tn[k] for k in set(tn) - set(mn)})
print("notes changed:", {k: (tn[k], mn[k]) for k in set(tn) & set(mn) if tn[k] != mn[k]})
