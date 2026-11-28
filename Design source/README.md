# Design source

The files behind the design canvas, kept so nothing depends on the online copy.

- `screens/`: every screen as HTML (`*.dc.html`) plus `canvas.json` (the canvas layout). They're built for the Design canvas, and also open in a browser.
- `tools/`: the Python scripts that generated, coloured and checked the screens (`build.py`, `theme.py`, `palettes.py`, and others), and the scripts that make the download.
- **Removed 27 Nov 2026** (with the owner's OK): the one-off scripts that had already run and whose changes are in the screens: `update_9nov.py`, `update_9nov_b.py`, `pages_9nov.py`, `update_11nov.py` and `pages_community.py`. They're in the Git history (for example `git show 147db3b:"Design source/tools/pages_community.py"`).

**Paths (changed 27 Nov 2026):** `lib.py` and `export.py` now use paths relative to the repository, so they run on Linux. `lib.py`'s generators write to `build/design-out` (ignored by Git) instead of the screens, so they can't overwrite them by accident; compare before copying anything across. The Windows `refresh_download.ps1` and `shots.ps1` still point at old temporary folders.

- `ui-2.0-prototype/`: the UI 2.0 prototype, round 3 (14 HTML files, 116 screens, and `HANDOFF.md`), added 25 Nov 2026. Open a file in a browser.

**The offline copy of the screens:** run `"Design source/tools/refresh_download.sh"` from the project folder (Linux or macOS; added 27 Nov 2026). It runs `export.py`, screenshots every screen with headless Chrome or Chromium, prints a PDF, and writes `Workout App UI UX (<date>).zip` (open its `index.html`) and `Workout App UI UX (<date>).pdf` to the project folder. Git ignores both. It needs `python3`, `zip` and Chrome or Chromium (or `CHROME=/path/to/chrome`). Checked 27 Nov 2026: 194 of 194 screenshots, a 24 MB zip and a 12 MB PDF in about a minute.
