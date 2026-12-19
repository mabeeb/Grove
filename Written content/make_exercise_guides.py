"""Writes the how-to text the app shows (apps/web/data/exerciseGuides.json) from exercise_content.json.
Run it again after changing that file. Moves that aren't in the exercise library are left out, and so are
"make it harder" and the advanced notes: the app decides when someone is ready for a harder step."""
import json
from pathlib import Path
import re

HERE = Path(__file__).resolve().parent
library = {e["id"] for e in json.loads((HERE.parent / "Exercise library/exercises.json").read_text(encoding="utf-8"))["exercises"]}
# Notes between the people who made the app, not advice for someone doing the move.
FOR_US = re.compile(r"reviewer|slot in the plan|offered to|quiet plans|alternative to|version of the")


def for_people(text: str) -> str:
    return " ".join(s for s in re.split(r"(?<=[.!?])\s+", text) if not FOR_US.search(s))


guides = {}
for record in json.loads((HERE / "exercise_content.json").read_text(encoding="utf-8"))["records"]:
    if record["id"] in library:
        c = record["content"]
        guides[record["id"]] = {
            "about": c["about"], "steps": c["how_to"], "breathing": c["breathing"], "easier": c["make_it_easier"], "safety": for_people(c["safety_notes"]),
            "mistakes": [[m["mistake"], m["fix"]] for m in c["common_mistakes"] if "mistake" in m],
        }
(HERE.parent / "apps/web/data/exerciseGuides.json").write_text(json.dumps(guides, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
print(len(guides), "guides.", len(library) - len(guides), "moves have none:", ", ".join(sorted(library - set(guides))))
