# The pictures

Sources of the rendered pictures: the trophies and the podiums in `src/assets/`, and the gallery
of players' medals in `public/medals/`. The site does not need any of this to build; the results are committed.

```bash
python3 -m venv .venv-art && . .venv-art/bin/activate
pip install -r art/requirements.txt
# where the oidn package keeps its library
export LD_LIBRARY_PATH=$(python -c "import importlib.util as u;print(u.find_spec('oidn').submodule_search_locations[0])")/lib.linux.x64
python art/medals.py lion      # one medal of the gallery, some ten seconds; all with no name
SP=170 python art/trophies.py  # everything else for the dark look, a few minutes
SP=40 python art/spins.py light:ucl # a trophy turning, one sheet at a time or memory runs out
SP=40 python art/spins.py light:hero-wide-ucl # the same in the hero picture; again after it changes
SP=64 python art/daylight.py   # and for the light look, on a transparent ground
python art/logo.py             # the logo; then draw the icons with the next line
node scripts/brand.ts          # the link card, after the hero picture changed
```

**Another medal for the gallery:** put the drawing in `art/masks/<name>.png` (white on black,
1000 x 1000, inside the middle 60%), run `medals.py <name>`, and add the name to
`shared/medals.ts` and `src/i18n/strings.ts`; a test compares the lists. A device keeps a medal
for good once seen, so one that is drawn again gets a new name. Never remove a name someone may be
wearing. All the drawings are from [game-icons.net](https://game-icons.net) under those names
(CC BY 3.0, credited in `public/licenses.txt`).

| File             | What                                                                   |
| ---------------- | ---------------------------------------------------------------------- |
| `trophies.py`    | The four trophies, the place medals, the hero picture and the podiums  |
| `daylight.py`    | The same pictures in daylight, and the outlines of the hero's trophies |
| `logo.py`        | The logo, from `masks/logo.png`                                        |
| `placemedals.py` | The silver and bronze medals of second and third place                 |
| `medals.py`      | Gold relief over clear enamel, which the page tints                    |
| `studio.py`      | Meshes, metals, lights and the camera                                  |
| `denoise.py`     | Removes the render's grain                                             |
| `finish.py`      | Melts the floor into the page's black and writes the pictures          |
