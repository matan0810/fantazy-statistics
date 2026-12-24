# The pictures

Sources of the rendered pictures in `src/assets/`: the trophies, the podiums and the
players' medals. The site does not need any of this to build; the results are committed.

```bash
python3 -m venv .venv-art && . .venv-art/bin/activate
pip install -r art/requirements.txt
# where the oidn package keeps its library
export LD_LIBRARY_PATH=$(python -c "import importlib.util as u;print(u.find_spec('oidn').submodule_search_locations[0])")/lib.linux.x64
python art/medals.py 10        # one player's medal, a few seconds
SP=170 python art/trophies.py  # everything else for the dark look, a few minutes
SP=64 python art/daylight.py   # and for the light look, on a transparent ground
python art/logo.py             # the logo; then draw the icons with the next line
node scripts/brand.ts          # the link card, after the hero picture changed
```

**A medal for a new player:** put their drawing in `art/masks/<id>.png` (white on black,
1000 x 1000, inside the middle 60%) and run `medals.py <id>`. Until then the site shows
their initial. The drawings used so far are from [game-icons.net](https://game-icons.net)
(CC BY 3.0, credited in `public/licenses.txt`): shark-fin, trident, slingshot, cook,
thunder-struck, crown, juggler, galaxy and tiger-head, by player id.

| File             | What                                                                  |
| ---------------- | --------------------------------------------------------------------- |
| `trophies.py`    | The four trophies, the place medals, the hero picture and the podiums |
| `daylight.py`    | The same pictures in daylight, for the light look                     |
| `logo.py`        | The logo, from `masks/logo.png`                                       |
| `placemedals.py` | The silver and bronze medals of second and third place                |
| `medals.py`      | Gold relief on enamel, in the player's colour                         |
| `studio.py`      | Meshes, metals, lights and the camera                                 |
| `denoise.py`     | Removes the render's grain                                            |
| `finish.py`      | Melts the floor into the page's black and writes the pictures         |
