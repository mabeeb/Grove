# Design source

The files behind the design canvas, kept so nothing depends on the online copy.

- `screens/`: every screen as HTML (`*.dc.html`) plus `canvas.json` (the canvas layout). They're built for the Design canvas, and also open in a browser.
- `tools/`: the Python scripts that generated, coloured and checked the screens (`build.py`, `theme.py`, `palettes.py`, and others), and the scripts that make the download.
- `tools/update_9nov.py`: the 9 Nov 2026 wording changes for the 8 Nov spec clarifications (83 edits on 34 screens; dark copies rebuilt with `theme.make_dark`). It takes the screens folder, the tools folder and a backup folder as arguments, and only writes with `--write` when every edit matches.

- `tools/update_9nov_b.py`: the daily sign-in points (weekly maximum 117) on the leaderboard and admin points screens.
- `tools/pages_9nov.py`: the 18 new screens for the 9 Nov features (equipment, harder versions, change my plan, quick workout, beginner course, find your weight, equipment guide, help improve the app), the links to them, and their two canvas rows. Run it with the screens folder; it only writes with `--write` when every check passes.

- `tools/update_11nov.py`: the 11 Nov decisions.
  - **Rebuilt:** parent consent becomes a checkbox; the equipment guide is about the backpack; "Find your load" replaces "Find your weight".
  - **Removed:** the "Your equipment" screens.
  - **Reworded:** equipment lists, leaderboard (country, 18 and over), admin location figures, "Make it harder" and Change my plan.
  - **Canvas:** the layout is updated to match.

- `tools/pages_community.py`: the 17 Community screens of 12 Nov 2026 (8 phone, 8 laptop, 1 admin), from `Community (12 Nov 2026).md`.
  - **Links in:** Me, Workout done, the admin menu, Roles, Privacy and Shortcuts.
  - **Canvas:** two new rows.
  - **Me (phone):** now scrolls.
  - It ran once; its edits are now in the screens, so a second run reports problems and writes nothing.
  - `lib.py` gained the `chat` and `more` icons and the "Community posts" admin menu item.

The older scripts point at the folders this session used. To run them again, change the paths at the top of `lib.py`, `export.py` and the `.ps1` files.

- `ui-2.0-prototype/`: the UI 2.0 prototype, round 3 (14 HTML files, 116 screens, and `HANDOFF.md`), added 25 Nov 2026. Open a file in a browser.

**The offline copy of the screens** (`Workout App UI UX (date).zip` and a PDF, both ignored by Git) was made by `tools/refresh_download.ps1`. **It won't run as it is** (checked 27 Nov 2026): its second line sets `$base` to an old temporary folder (`C:\Users\HP\AppData\Local\Temp\claude\...`) and it runs `export.py` and `shots.ps1` from there, not from `tools/`; `export.py` and `lib.py` also have old paths at the top; and the date (12 Nov 2026) is fixed in the file names. To use it, set `$base` to a scratch folder, copy `export.py` and `shots.ps1` into `$base\tools-export\`, fix `SRC`, `OUT` and the date in `export.py` and the script, then run `powershell -ExecutionPolicy Bypass -File "Design source\tools\refresh_download.ps1"`. It needs Windows and Microsoft Edge.
