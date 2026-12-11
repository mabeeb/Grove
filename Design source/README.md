# Design source

The files behind the design canvas, kept so nothing depends on the online copy.

- `screens/`: every screen as HTML (`*.dc.html`) plus `canvas.json` (the canvas layout). They're built for the Design canvas, and also open in a browser.
- `tools/`: the Python scripts that generated, coloured and checked the screens (`build.py`, `theme.py`, `palettes.py`, and others), and the scripts that make the download.
**Paths:** `lib.py` and `export.py` use paths relative to the repository. `lib.py`'s generators write to `build/design-out` (ignored by Git) instead of the screens, so they can't overwrite them by accident; compare before copying anything across.

- **The old look.** These screens show the old look. Use them for what each screen holds (fields, words, flows). The look now is in `Coding tasks/11 Screen rebuild in the mint and teal look (11 Dec 2026).md`. The UI 2.0 prototype was deleted on 11 Dec 2026 (owner).

**The offline copy of the screens:** run `"Design source/tools/refresh_download.sh"` from the project folder (Linux or macOS). It runs `export.py`, screenshots every screen with headless Chrome or Chromium, prints a PDF, and writes `Workout App UI UX (<date>).zip` (open its `index.html`) and `Workout App UI UX (<date>).pdf` to the project folder. Git ignores both. It needs `python3`, `zip` and Chrome or Chromium (or `CHROME=/path/to/chrome`). Checked 27 Nov 2026: 194 of 194 screenshots, a 24 MB zip and a 12 MB PDF in about a minute.
