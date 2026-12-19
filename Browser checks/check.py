"""Runs the browser checks: python3 "Browser checks/check.py" del people ann
Works on a throw-away database in /tmp/e2e, never on the real one. See README.md."""
import os
from pathlib import Path
import subprocess
import sys

HERE = Path(__file__).resolve().parent
PROJECT = HERE.parent
WORK = Path("/tmp/e2e")
venv = next((PROJECT / name for name in (".venv314", ".venv") if (PROJECT / name).exists()), None)
if not venv or len(sys.argv) < 2:
    sys.exit("Usage: check.py <names>. Names: ava alarm safe com sys prof priv people ann del pw admtour. Needs the project's Python folder (.venv314).")
WORK.mkdir(exist_ok=True)
for file in [*HERE.glob("*.py"), HERE / "answers.json"]:
    text = file.read_text(encoding="utf-8").replace("/home/claude/wa/.venv", str(venv)).replace("{ROOT}/.venv", str(venv)).replace("{R}/.venv", str(venv))
    text = text.replace("R+'/.venv", f"'{venv}").replace("/home/claude/wa", str(PROJECT))
    (WORK / file.name).write_text(text, encoding="utf-8")
if not (WORK / "pic.jpg").exists():
    from PIL import Image
    Image.effect_noise((900, 700), 60).convert("RGB").save(WORK / "pic.jpg")
bad = 0
for name in sys.argv[1:]:
    print(f"== {name}", flush=True)
    extra = ["pages"] if name == "admtour" else []
    bad += subprocess.run([sys.executable, str(WORK / f"{name}.py"), *extra], cwd=WORK, env={**os.environ}).returncode != 0
sys.exit(bad)
