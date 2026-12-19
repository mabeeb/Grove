# The avatar

`viewer.js` is the live figure. `build_page.py` packs it, the shapes (`head.json`, `avatar.bin`) and `textures/` into one closed page:

    npm init -y && npm install three@0.187.0 fflate esbuild
    python3 build_page.py ../../apps/web/assets/avatar/page.js

`lib.py`, `build.py`, `look.py`, `hair.py` and `export.py` made the shapes, with Blender's Python package (`bpy`) and the MakeHuman files. They are only needed to change a shape, and their `/tmp/av` paths must then be pointed at those files.

## Where the parts come from

- Body, face shapes, skin, brows, lashes, the T-shirt, long sleeve, shirts, jacket, suit, dungarees, knee skirt, jeans, leather shoes and the plain trainer shape: MakeHuman's official set, released as CC0 (free for any use, also paid apps). The MakeHuman logos and the label on the jeans were removed.
- MakeHuman's own trainer picture shows a Nike shoe, so it is NOT used. Our trainer is drawn in `viewer.js`.
- Hair, beard, Ankara and adire cloth, football top, agbada, senator, boubou, dresses, long skirt, hijab, headwrap, joggers, leggings, shorts, collars, hood and accessories: made for Grove.
- three.js and fflate: MIT licence.

## Rules

- The figure is always dressed, also as a mannequin. Skin under clothes is never drawn or written into the files (`maskskin.py` blanks it in the skin pictures too), because teenagers use the app.
- Body shape is only the person's own choice. Training, weight and progress never change it.
- The page has no internet access and gets only the look: no name, email or health answer.

**To photograph the avatar** (needs `playwright`, see `Browser checks/README.md`): run `build_page.py`, then `shot.py jobs.json out.png`. A job is `{"look": {"tone": 3, "hair": "braids"}, "view": "full", "w": 300, "h": 600, "yaw": -0.2}`; `view` can also be `"face"`. Always dressed: never make a picture of the figure without clothes.
