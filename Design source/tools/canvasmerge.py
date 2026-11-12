"""Merge: start from the published canvas (keeps the app's own fields), shift everything down
to make room for the look row, and add the look boards and their title."""
import json, sys
sys.stdout.reconfigure(encoding="utf-8")
theirs_p, mine_p = sys.argv[1], sys.argv[2]
theirs = json.load(open(theirs_p, encoding="utf-8"))
mine = json.load(open(mine_p, encoding="utf-8"))
SHIFT = 1760
odd = []
for f, b in theirs["boards"].items():
    m = mine["boards"][f]
    other = {k for k in set(b) | set(m) if k != "y" and b.get(k) != m.get(k)}
    if other or m["y"] - b["y"] != SHIFT:
        odd.append((f, other, m["y"] - b["y"]))
print("boards changed by hand on the canvas:", odd or "none")
if odd:
    sys.exit(1)
merged = theirs
for b in merged["boards"].values():
    b["y"] += SHIFT
for n in merged["notes"].values():
    n["y"] += SHIFT
look = [f for f in mine["order"] if f.startswith("Look")]
for f in look:
    merged["boards"][f] = mine["boards"][f]
merged["order"] = look + [f for f in theirs["order"] if f not in look]
merged["notes"]["look"] = dict(mine["notes"]["look"], w=240)
merged["noteOrder"] = ["look"] + [k for k in theirs.get("noteOrder", []) if k != "look"]
assert set(merged["boards"]) == set(mine["boards"]), "board sets differ"
json.dump(merged, open(mine_p, "w", encoding="utf-8"), indent=2, ensure_ascii=False)
print("merged:", len(merged["boards"]), "boards,", len(merged["notes"]), "notes")
