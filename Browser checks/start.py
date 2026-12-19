"""Starts the practice server, the web app and the admin site on a brand new database file each time.
Nothing old is removed. Import it, use `start()`, and call `stop()` at the end."""
import os
import subprocess
import time

ROOT = "/home/claude/wa"
PYTHON = "/home/claude/wa/.venv/bin/python"
procs = []


def start(api_script=None):
    stamp = str(int(time.time()))
    env = {
        **os.environ,
        "WORKOUT_APP_DB_PATH": f"/tmp/e2e/run-{stamp}.sqlite3",
        "WORKOUT_APP_PROFILE_PICTURES_DIR": f"/tmp/e2e/pictures-{stamp}",
        "WORKOUT_APP_PHOTOS_DIR": f"/tmp/e2e/photos-{stamp}",
        "WORKOUT_APP_SECRET_KEY_FILE": "/tmp/e2e/secret.key",
        "WORKOUT_APP_DEV_CODES": "true",
        "WORKOUT_APP_ENV": "development",
        "GROVE_EMAIL_ENABLED": "0",
        "NO_PROXY": "127.0.0.1,localhost",
    }
    python = PYTHON
    api = [python, api_script] if api_script else [python, "-m", "uvicorn", "apps.api.main:app", "--host", "127.0.0.1", "--port", "8000"]
    quiet = {"stdout": subprocess.DEVNULL, "stderr": subprocess.DEVNULL}
    procs.append(subprocess.Popen(api, cwd=ROOT, env=env, stdout=open("/tmp/e2e/api.log", "w"), stderr=subprocess.STDOUT))
    procs.append(subprocess.Popen(["python3", "-m", "http.server", "8081", "--bind", "127.0.0.1", "-d", f"{ROOT}/apps/web/dist"], **quiet))
    procs.append(subprocess.Popen(["npx", "vite", "preview", "--port", "8082", "--host", "127.0.0.1"], cwd=f"{ROOT}/apps/admin", **quiet))
    time.sleep(8)
    return env


def stop():
    for proc in procs:
        proc.terminate()
