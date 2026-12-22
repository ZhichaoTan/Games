# Props, grounds and worlds of Tilty Tails

Everything in the game that is not an animal is built in Python with `propkit.py` (no bought or downloaded models or pictures), packed by `bakeprops.py` into one small file per kit, and drawn by `src/gfx/35-props.js`.

**Look:** a lush, handcrafted miniature world in warm light, seen from the height of a puppy. Real materials (wood grain, stone, straw, bark, cloth), slightly rounded and chunky shapes, small imperfections (nothing perfectly straight, equal or clean), rich but natural colours. Never flat single-colour toys, never plastic, no text on signs (the game is in two languages), no emoji, no known characters or brands. `props/farm.py` sets the standard.

## Space
- 1 unit = the length of a puppy. A puppy's back is .55 high, its ears about .95. Y up, a prop stands on y = 0 and goes a little into the ground (y = -.05) where it is uneven.
- The runners come from -Z and run towards +Z. **They (and the camera, 2 units high and 4 behind) see the side that looks to -Z.** Fronts of signs, doors, faces of things on the road look to -Z. +X is on the left of the runners.
- Obstacles keep to their hit box, because the player must trust what they see: `rock` 1.24 wide, 1.1 deep, .85 high; `block` 2.0 x 1.7 x 1.5; `wall` 3.8 wide, .56 deep, 1.15 high (the game stretches it in x by .8 to 1.2; several stand side by side as one long fence, so both ends look finished and meet cleanly); `rail` 3.68 long, .5 wide, .85 high (runs along the road: length in X); `log` 3.24 wide, .64 deep, visibly LOW (.45 to .55 high, clearly something to jump over); `bush` 1.7 x 1.6 x .9 to 1.2 (soft: bursts when hit; must look soft: hay, leaves, snow, foam); `pot` .84 wide, .7 high (light: flies away when hit; buckets, balls, baskets); `roller` a ball or barrel of radius .85 around its own middle (the game turns it as it rolls towards the runners: Z is the rolling direction, X the axle); `walker` a small friendly animal that walks over the road, .9 long, .7 high, looking to +Z, first shape = parent, second = child; `swing` hangs from its origin down to y = -3.6, the lower part .7 half-wide (a sack, a lantern, a buoy) with its rope; `frame` the gate it hangs from: posts at x = +-5.2, beam at 4.6, nothing between the posts below 4.4; `ramp` 3.0 wide, 3.0 long, rising from 0 at z = -1.5 to .85 at z = +1.5, open or solid at the back.
- Mud, puddles, ice and speed strips are drawn by the game itself (no shapes needed). A world can give them its own colours: `patch: { mud: { a, b (dark and light colour, linear light), rim, k: [shine, still water, bumps, ice cracks] }, water: {...}, ice: {...} }`, see `AREA` in `src/gfx/60-things.js`.

## Writing a prop
`props/<kit>.py` has `PROPS = {name: function() -> Mesh or dict(mesh=Mesh, far=Mesh, meta={...})}`. `far` = a much lighter version (a tenth of the triangles) that the game shows beyond 46 units; needed for everything big or numerous (trees, bushes, houses).
- Shapes: `box(w,h,d, bevel=, mat=, at=, grain=)`, `tube(points, radii, n=)`, `lathe([(r,y),...])`, `blob(r or (x,y,z), n=fineness, rough=)`, `sdf(sdfkit.Model, tris=)` for soft joined shapes, `leaves(...)`, `cards(...)` (leaf pictures: blossom, broad, slender, spray, feather, round, frond, maple), `crown(lumps, count, size, col_in, col_out, cell=)`. Join with `join(a, b, ...)` or `+`.
- Mesh methods: `move turn(rx,ry,rz in degrees) scale warp(fn) rough(amp,freq) paint(fn(points, normals) -> colours) tint vary grad(y0,c0,y1,c1) shade_low set(gloss=, glow=, sway=) swayby(fn)`. Colours are ordinary screen colours 0..1 (not white above .95, not black below .06).
- `mat`: plain, wood, stone, straw, bark, cloth, brick, plaster (surface pictures; for stone and soft shapes end with `boxuv(m)`). `gloss` 0..1 wet or polished, `glow` 0..1 shines on its own (lamps, windows at night), `sway` 0..1 moves in the wind (0 at the foot), `leaf` 1 = light shines through.
- Lights: `meta=dict(halo=[(x, y, z, size, (r, g, b)), ...])` puts a soft glow around a lamp, lantern or window (positions in the shape's own space, size 1 to 3, colour in linear light, for example (1.0, .55, .18) for a warm lantern). Give the lamp itself `glow`.
- `far` is made by itself (same points, a fifth of the triangles) for every solid shape above 260 triangles. Only shapes with cards or leaves (`leafy`) need a `far` of their own. `meta` `noshade=1` = casts no shadow (small flowers), `max=88` = not drawn beyond 88 units.
- `meta`: `two=1` thin things seen from both sides (leaves, cloth), `leafy=1` when cards are used (both are set in the farm helpers), `noao`, `aofar`.
- Triangles: small things 150 to 700, obstacles 300 to 1500, trees 900 to 1300 (`far` about 200), big houses up to 4000 (`far` about 400). A whole kit: at most about 80,000 triangles and 600 KB packed.

## Commands
Python: `/home/claude/work/venv/bin/python` (has bpy, numpy, scipy, pillow, scikit-image, fast-simplification).
```
cd tails/models && /home/claude/work/venv/bin/python bakeprops.py <kit> [--only a,b] [--stats]      # writes ../assets/<kit>.bin; --only keeps the others
/home/claude/work/venv/bin/python ground_<world>.py road|land                                        # ground pictures (see ground_farm.py, groundkit.py), 512 px, each under 110 KB
# pictures (a web server for the repo root runs on port 8080):
D=1 W=1500 H=1000 OUT=<your folder> LINES_MAX=5 ../dev/sheet.sh sheet1 1 'props.html?w=farm&p=treeA,rock0,wall0&cols=3'
```
`props.html`: `w` world (light, sky, ground from `src/worlds/<w>.js`), `k` kit file if not the same as the world, `p` shapes, `cols`, `v=turn,tilt,distance` (default 205,16,2.9 = nearly what the runners see), `a=shiba` puppy for size (`a=0` none), `far=1`, `yaw`, `road=4` (half width of the road under the prop), `grass=0`, `fov`. Other people use the same 4 processor cores: run one picture at a time, keep each command under a minute.

## A world
`src/worlds/<name>.js` (copy the shape of `farm.js`): names, `light` (sun direction and colours in linear light, fog, wind, bend), `sky` (three colours, clouds, rings of far hills), `land`, `ground`, `grass`, `roles` (which shapes stand for which role; first shapes are used most), `burst` (colour of the bits), `deco` (what grows where), `marks` (big landmarks), `fly` (things in the air), `bits` (what drifts through the air). More fields, all optional: `sea: { y, from, to, sd }` = open water along the road (`y` height against the road, `from` distance from the road's edge where it starts, `sd` 1 right side, -1 left, 0 both; let the land go under it with `land.left` / `land.right`: `(s, a, y) => height to add`, a = distance from the edge), `water: { deep, shal, foam, flow: [x, z, white caps 0..1, foam at the bank] }` for the sea and for the brooks that cross the road, `dust` and `dustE` = colour of the dust on and beside the road, `bitE` = shape that flies up beside the road (`bit_leaf`, `bit_snow`, ...). Fields are explained by `src/gfx/45-dress.js`, `30-ground.js`, `40-grass.js`, `50-sky.js`.
Every world needs its own shape for every role, at least 3 or 4 variants for rock, block and wall, 2 for log, bush and roller, 3 or 4 for pot; 3 or more trees or tall plants, 3 or more small plants or ground things, 3 or more landmarks, one or two things in the air, an `arch` for start and finish (posts at +-5.4, beam at 4.6, festive, no text).

`deco` entries can carry `sd: 1` (right side only) or `sd: -1` (left side only). `light` can also have `glow` (how bright lamps and windows are, default 1.2), `halo` (strength of the light around them, default 1), `pool` (0 to 1: warm round light on the ground below lamps that hang higher than .5, default 0) and `fill` (light from the camera's side on the animals, default .15). `sky` can also have `stars` (0 to 1) and `moon: [x, y, z, half size as an angle, for example .055]`.
`night: { light: {...}, sky: {...}, ... }` = the same world after dark: only the fields that differ, merged one level deep. A track with `night: 1` uses it (`dev/race.html?w=town&night=1`).

## Looking at the whole world
`dev/race.html?w=<world>&a=pig,shiba,cat&t=9,17,26&cols=3&q=3&W=390&H=750` shows moments of a real race (portrait pictures as on a phone; W=844&H=390 for a phone on its side). `node dev/count.js 'race.html?w=<world>&t=17&cols=1&q=3&a=shiba,pig'` lists what costs how many triangles: props with their shadows together should stay under 160,000. Judge the world by these pictures: depth (something near, middle, far), a clear road, obstacles that stand out, a landmark in view most of the time, beautiful light.

## Check before you call it done
1. Every shape close up at D=2: reads at once, materials believable, no holes, no inside-out faces, no floating parts, nothing sinks.
2. Next to the puppy: size right, same light, same finish as the farm.
3. From the race camera (`v=180,18,...`): the role is clear in half a second. Low things look low, soft things look soft, hard things look hard. Obstacles stand out from the ground by brightness or colour.
4. The far version has the same outline and colour as the near one.
