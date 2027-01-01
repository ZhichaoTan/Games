# Animals of Tilty Tails

Every animal is a Python file in `animals/`. `bake.py` turns it into `../assets/<name>.bin` (one light mesh with bones, hair length, hair direction, shade) and one small picture per coat, `../assets/<name>-<look>.webp`. The game moves it (`src/gfx/25-rig.js`), and draws the coat as thin shells with single hairs that follow the way the fur lies (`src/gfx/10-hair.js`, `20-animal.js`).

**Goal: a baby animal you want to pick up.** Realistic (true proportions of a young animal, true markings, real fur), a little rounder and bigger-eyed than life. Not a cartoon, not a toy, no human face. `pig.py` and `shiba.py` set the standard; a new animal must look at home next to them.

## Space and bones
- X = the animal's left (+), Y up, Z forward (nose at +Z). About 1 unit from nose to rump. Feet stand on y = 0. Shoulder height .45 to .65, head top .75 to 1.0.
- Bones (all rest with no turn; the position is the joint): `root, hips, spine, chest, neck, head, jaw, ear, ear2, tail, tail2, tail3`, front leg `farm` (elbow height), `fleg` (wrist), `fpaw`, hind leg `thigh, shank, hock, hpaw`. Mirrored bones get `_L` / `_R` (`mirror=True`). All of these must exist. Tail bones may be tiny for a short tail.
- Joints of a leg must zigzag like the real ones (see shiba: front leg nearly straight, hind leg knee forward, hock back), otherwise the running looks stiff.
- Build with `m.add(shape, bone, blend, mirror=)`; bigger blend = softer join. `m.cut` carves (nostrils, eye sockets, a faint mouth). Shapes: `ell ball cone chain disc rbox leaf` in `sdfkit.py`. Each part belongs to one bone; skin weights come from the parts.
- `m.eyes = [dict(c=(x,y,z), r=.., look=(x,y,z))]` for the left eye. Carve a socket a little larger than the ball with `m.cut(ball(...))`, so about 40 % of the ball shows. Eyes sit on the side/front as in life, dark and large, r about .025 to .034.
- `m.focus = [(point, radius, up to 2.4)]` gives nose and mouth more triangles and picture (eyes get it on their own).

## Hair
- `m.fur = {bone: length}`: .008 fuzz, .012 to .02 short, .03 to .045 plush, .05 to .07 long (tail, mane). `m.furmap = lambda q, n: factor` for local changes (`q` = point with |x|). `m.flow = {bone: direction}` = the way hair lies (away from the nose, down the legs). `m.flowmap(p, n, C)` for special cases (whorls, a parting).
- `m.bare = [(point or list of points, inner radius, fade[, what is left])]`: nose, around the eyes, mouth line, hooves. `m.gloss` = wet or hard and shiny (`(point, radius, fade, amount)`). `m.thin = {bone: amount}` = light shines through (ears).
- `m.meta['look']`: `dense` (9 = normal, higher = finer hairs), `lean` (.7; how flat it lies), `fuzz` (.9 to 1.1), `plush` (1 = fur with dark roots, .2 = fuzz over skin), `shellK` (.5 for very short fur), `pupil` (.6).
- Fur adds to the silhouette: model the body thinner by about 60 % of the hair length.

## Coats
`LOOKS = {'a': dict(zh=, en=, color=fn(p, n, m) -> rgb 0..1, iris=, lid=), 'b': ..., 'c': ...}`: three real coats of the species. `color` gets points on the surface; use `mix`, `smooth`, `fbm`, `near_line(q, m.line(POINTS))` (a line laid onto the surface). Colours are ordinary screen colours; keep the lightest at about .97 and never pure white or black (darkest about .10). `iris` and `lid` are linear light (dark brown iris (.09,.042,.016); lid = the colour of the fur around the eye, squared). Edges between markings should be broken up a little with noise. Mouth lines and dark eye rims are painted; hair must be short there.

The fourth coat, `d` (星河 / Galaxy), is not in these files: `star.py` paints it for all animals from the baked ones (`python star.py [name ...]`, needs only numpy and Pillow). It works out where on the body every point of the picture lies and paints a night sky there. Which parts are night and which are pearl comes from the animal's own markings (`KIND` at its top); the faces are in `starkinds.py`. It writes `../assets/<name>-d.webp` and `src/gfx/21-starlook.js` (the eyelids, the jewel on the forehead and the place of the constellation on the back). Run it again after an animal has been baked anew, and give a new animal a line in `KIND`, a constellation in `src/core/75-stars.js`, a fourth row of colours in `src/app/45-flatart.js` and its portrait in `assets/stars.webp` (`C=128 bash tails/dev/with.sh node tails/dev/pics.js stars`). This is the first of the nine colours of the coat. The other eight are not painted: `src/core/77-hues.js` works them out from this one while the game runs, with the help of thirteen colours of the painted coat (`SRC` there). Somebody who paints the night or the pearl in other colours has to change them there too.

## Movement
`m.meta['gait']` changes how it runs; defaults and their meaning are at the top of `src/gfx/25-rig.js` (`cad` steps per second, `reach`/`back` stride, `bounce`, `pitch`, `flex` of the back, `flop` of the ears, `hop` for rabbits, `lidOpen` how wide the eyes are in degrees, `tailUp`, `tailRest`, `head`).

## Commands
Python: `/home/claude/work/venv/bin/python` (has numpy, scipy, scikit-image, xatlas, fast-simplification, pillow, bpy).
```
cd tails/models && /home/claude/work/venv/bin/python bake.py <name> --draft --look a     # about 10 s
/home/claude/work/venv/bin/python bake.py <name>                                          # final, all coats
/home/claude/work/venv/bin/python bake.py <name> --only-tex                               # colours only, a few seconds
# pictures (a web server for the repo root already runs on port 8080)
D=2 W=430 H=430 OUT=<your folder> tails/dev/sheet.sh face 3 'view.html?a=pig&mode=idle&v=25,6,1.5,0.60,.25' 'view.html?a=pig&mode=idle&v=90,6,2.4,0.45' 'view.html?a=pig&mode=run&v=180,22,3.2,0.6'
```
`view.html`: `a=name:coat,name2:coat2` (side by side), `v=turn,tilt,distance,height,forward` (turn 0 = from the front, 90 = its left side, 180 = from behind), `mode=idle|run|sit|jump|happy`, `n=8&rows=2&v2=...` = contact sheet of a run cycle (2 views), `sh` = shells (24 close, 14 in a race), `speed`, `steer`, `eyes` 0..1 shut, `mouth` 0..1, `lookx`, `looky`, `gap`, `fov`.

## Check before you call it done
1. Face from the front, 3/4 and side at D=2: would you want to pet it? Eyes symmetrical, no holes, no ragged edge around the eyes, mouth friendly.
2. From behind and above (the race camera, `v=180,22,3.2,0.6`): the animal is recognisable by rump, tail and ears alone.
3. Run cycle side and rear (`mode=run&n=8&rows=2&v=90,6,3,0.45&v2=180,20,3.2,0.5`): feet touch the ground, legs do not cross or pinch, belly does not tear, ears and tail move.
4. `sit`, `jump`, `happy`, `eyes=1` (lids close cleanly over the ball).
5. All three coats next to `shiba` and `pig`: same size class, same light, same level of finish.
