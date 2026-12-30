# Neon Steps / 霓虹舞步: how the parts fit together

A dance rhythm game for the browser, in the spirit of QQ炫舞 / 劲舞团 (Audition). Own name, own art, own music. Live at `/Games/dance/` (GitHub Pages, static files only).
Runs on phones (upright and sideways), tablets and computers. Chinese and English; a page is all Chinese or all English.

Plain scripts, no modules, no framework. Everything hangs on the global `DN` (see `src/core/00-base.js`: `DN.words`, `DN.T`, `DN.rng`, `DN.on/emit`). `build.py` joins `src/core/*.js`, `src/gfx/*.js`, `src/app/*.js` in name order into `app.js`. three.js r188 is the global `THREE` (`src/vendor/three.min.js`). Files in `assets/` are read with `DN.Files` (`src/gfx/00-files.js`).
`src/core` must run in Node (no DOM, no THREE): `const DN = require('dance/tests/load.js')`.

## Which part is in which files
| part | files |
|---|---|
| base | core/00-base.js, gfx/00-files.js, build.py, tests/load.js, this file |
| dancers and outfits | gfx/10 to 13, assets/dancer-*, assets/ui-fit-*, dev/dancer/ (`convert.py`, `fits.py`, `tailor.py`) |
| motion | core/40 to 44 (bones, moves, choreography, poses for photos), gfx/20-performer.js, assets/moves*.bin, dev/motion/ |
| songs and sounds | songs/ (Python sources), core/10-songs.js (generated), core/15-beat.js (beat of own songs), app/05-audio.js, assets/songs/, dev/music/ |
| rules | core/20 to 26, core/30-bot.js, core/34-tune.js (steadily late or early?), tests/rules*.js, tests/star.test.js |
| extra rules | core/27-extras.js, app/50-play-extras.js, css/51-extras.css, dev/extras/, tests/extras.test.js |
| tour | core/32-stages.js, core/33-tour.js, tests/stages.test.js, tests/tour.test.js, dev/balance/ |
| levels, tasks, badges | core/34-goals.js, app/39-goals.js, app/39-album*.js, css/39-album.css, tests/goals.test.js |
| note skins, effects, things to wear | core/35-gear.js, gfx/12, gfx/13, app/41-play-skins.js, dev/gear/ |
| page | src/index.html, css/10, 34, app/00 to 38 (screens), app/99-main.js, assets/ui-*, src/fonts, dev/shell/ |
| photo booth and poster | core/44-poses.js, app/39-photo*.js, css/39-photo.css, dev/photo/ |
| stage and camera | gfx/30 to 60, assets/stage-*, dev/stage/ |
| playing | app/40 to 49, app/52-play-cut.js (entrance, bands, close-ups), app/53-tune.js, css/50-play.css, dev/play/ |
| lessons | app/51-lesson.js, css/53-lesson.css, dev/play/lesson.js |
| online | app/70 to 75, css/70-room.css, dev/online/ |

## Time
`t` = seconds of song time as the player hears it; beat 0 is at `t = 0`. `beat = t * bpm / 60`. Tempo is constant in a song. Everything (charts, dance, lights) reads `DN.Audio.time()`; nothing counts picture frames. A lead-in means `t` starts below 0.

## Songs (C)
`DN.SONGS = [{ id, name:{zh,en}, style:{zh,en}, bpm, beats, len, file:'songs/<id>.mp3', secs:[{at,n,kind,e}], grid:{k,s,h,m}, col:[c1,c2], scene:'club', lv:[easy,normal,hard] }]`
- `beats` is a multiple of 16; `secs`: section start beat, length in beats, kind `intro|verse|pre|chorus|break|bridge|outro`, energy 0..1.
- `grid` strings have one character per 16th note (4 per beat), `beats*4` long. `k` kick, `s` snare or clap, `h` hats: `x` accent, `o` soft, `.` nothing. `m` lead melody: `.` nothing, `-` held on, or a letter a..z that rises with the pitch.
- `lv`: how hard, 1..10 (shown as stars).
- The mp3 starts with a short marker click so that the player finds beat 0 exactly whatever delay the browser's decoder adds (the click is not heard).

`DN.Audio`: `unlock()` (call in a tap; also gets past the iPhone silent switch), `load(id) -> Promise`, `start(id, {from:0, lead:3})`, `pause()`, `resume(lead)`, `stop(fade)`, `time()`, `beat()`, `playing`, `ended` event `DN.on('songend')`, `preview(id)` / `previewStop()` (loops the chorus with fades), `menu(on)` (soft music of the lobby), `sfx(name, {vol,rate,pan})`, `level()` -> `{bass,mid,high,all}` 0..1 for lights, `vol(kind, 0..1)` kinds `music|sfx`, `offset` (seconds, from calibration; already taken into account by `time()`), `clickTrack(bpm)`/`clickStop()`/`clickTime()` for calibration, `loadFile(arrayBuffer)` later for own songs.
Sound names: `tap, wrong, ok, perfect, great, good, bad, miss, combo, fever, ui, back, open, pick, buy, star, count, go, win, lose, cheer, clap, coin, finish`.

## Rules (D)
Modes `classic`, `fall`, `bubble`, `star`; difficulty `lv` 0,1,2 (easy, normal, hard). Judgements `perfect|great|good|bad|miss`.
- `DN.Chart.make(song, mode, lv, {seed, aspect}) -> chart`: `{ mode, lv, song, notes|rounds:[...], total }`, always the same for the same input. `seed` default is the song id.
  - classic: `rounds:[{ i, show, at, keys:[0..3], rev:[0/1], n, fin }]`: from time `show` the row can be typed, confirm at time `at` (always on beat 4 of the bar). `fin` marks a finish move. Keys: 0 left, 1 down, 2 up, 3 right; confirm is `'ok'`. `rev`: a red key, press the opposite direction.
  - fall: `notes:[{ i, lane:0..3, at, end? }]` (`end` = long note).
  - bubble: `notes:[{ i, x, y, at, path?:[[x,y],...], end?, n }]`, x and y 0..1 inside the play field, `path` = slide, `n` = number to show. `aspect` = width/height of the field; times do not depend on it.
  - star: `notes:[{ i, lane:0..4, at, dir?:-1|1, end?, way?:[{at, lane},...], two? }]`: `dir` = swipe to the next point, `end` = hold, `way` = ribbon that bends (its first entry is the start; every further one is a bend that is judged by itself), `two` = the other note of a pair. `chart.pre` = seconds in view. `DN.Chart.parts(n)` = how many judgements a note has.
- star rules are in `core/26-judge-star.js` (called by the referee): fingers have a place on the line 0..4 (`down(id, x, 0, t)`), keys `press(0..4)` are fingers too. A swipe without its move is at most `good`; a missed start can still be caught later; any finger may go on with a hold. More events: `{type:'arm', i}` (swipe touched, move still to come); judge events carry `bend: k` for a bend and `long: true` for the end.
- `new DN.Judge(chart, {onEvent, assist})`: `press(key, t)`, `release(key, t)`, `down(id, x, y, t)`, `move(id, x, y, t)`, `up(id, t)` (bubble), `update(t)`, `state` (score, combo, best, px = perfects in a row, counts, acc 0..1, life/heat, round index, typed count), `result()` -> `{score, acc, counts, best, full, all, grade:'SSS|SS|S|A|B|C|D'}`.
  Events: `{type:'judge', j, i, delta, combo, px, add, lane|x,y, long?}`, `{type:'key', ok, k, pos}`, `{type:'reset'}` (wrong key in classic), `{type:'round', i}`, `{type:'fever', on}`, `{type:'hold', i, on}`, `{type:'end'}`.
- `new DN.Bot(chart, skill 0..5, seed)`: `update(t)` sends the same events to `onEvent`, has the same `state` and `result()`.
- `DN.STAGES` campaign list, `DN.stageCheck(stage, result) -> [bool,bool,bool]`, `DN.coins(result, ctx)`.

## Dancers (A)
`DN.BONES` (in core/40-bones.js, owned by B): the order of bones, VRM humanoid names without fingers: hips spine chest upperChest neck head leftShoulder leftUpperArm leftLowerArm leftHand rightShoulder rightUpperArm rightLowerArm rightHand leftUpperLeg leftLowerLeg leftFoot leftToes rightUpperLeg rightLowerLeg rightFoot rightToes.
Rest pose: T-pose, every local rotation is the identity, the dancer stands at the origin on y=0 and looks along **+Z**; the dancer's own left is **+X**. Metres.
A pose `P = { q: Float32Array(22*4) (x,y,z,w local rotations), hip: [x,y,z] (offset of the hips from rest, divided by the rest height of the hips), hands: [l, r] (names below), face: {name: 0..1} }`; `DN.pose()` makes a rest pose. Hand shapes: `relax open fist point peace heart thumb`. Faces: `joy fun sorrow angry a i u e o blink`.
- `DN.DANCERS = [{ id, name:{zh,en}, sex:'f'|'m', col, parts:{hair,top,bottom,shoes,eyes: default colours}, ... }]`.
- `DN.Dancer.load(id) -> Promise<asset>`; `d = new DN.Dancer(asset, look)`; `d.group`; `d.pose(P)`; `d.update(dt)` (springs for hair and cloth, blinking); `d.look({hair:'#rrggbb', ...})`; `d.quality(0|1|2)`; `d.height`; `d.head` (Vector3 in the world, for name tags); `d.light({key, fill, rim: colours, dir})`; `d.dispose()`.
- Six dancers must run at once on a middle-class phone.

## Motion (B)
- `DN.Choreo.make(song, seed) -> choreo`: which move is danced at which beat, from the sections and their energy.
- `p = new DN.Performer(choreo, {style: dancer id, seed})`: `p.hit(j, beat, px)` after a judgement, `p.tier` 0..3 (how grand), `p.mode('idle'|'ready'|'dance'|'win'|'lose'|'greet'|'show')`, `p.sample(beat, dt, P)` fills a pose. The same choreo makes all dancers on the stage dance together. A miss makes a stumble that blends back.
- `DN.MOVES` metadata.

## Stage (F)
`DN.SCENES = [{ id, name:{zh,en}, cost }]`.
`v = new DN.Show(canvas)`: `v.scene(id) -> Promise`, `v.cast([{ dancer, performer, name, me }])`, `v.frame(dt, { t, beat, song, playing, level })` draws one picture (also calls performer.sample and dancer.update), `v.shot('lobby'|'wardrobe'|'play'|'result'|'finish')` camera, `v.insets({top,right,bottom,left})` css pixels covered by the page's own panels (the dancers stay in the free part), `v.fx(name, castIndex, data)` names `perfect great good bad miss combo fever finish win`, `v.quality(-1 auto|0|1|2)`, `v.resize()`, `v.colors(c1,c2)`.

## Play (P)
`DN.Play.start({ song, mode, lv, seed, cast, stage?, online? }) -> Promise<result>`: the whole song from countdown to end. Draws the notes on a 2D canvas above the 3D picture, reads touch, mouse and keyboard, shows score, combo, judgement, rank list, pause menu. `cast` entries: `{ id, name, look, me, bot? }`; other players: `DN.Play.other(i, {score, combo, j})`. `DN.on('playev', ev)` gives every event of the player for the online part. `DN.Play.calibrate() -> Promise<offset>`.

## Shell (E)
`DN.Store.s` (saved under `mh_dn_save`; name `mh_name`, avatar `mh_av`, language `mh_lang` are shared by all games of the site), save code, `DN.UI` (h() to make elements, sheet, toast, icons), `DN.App.go(screen, data)`; screens `home, songs, wardrobe, map, settings, result, room`. `DN.App.show` is the one `DN.Show`.

## Hooks: how a new part joins in without touching the others
- **Song:** `DN.Play.addons.push(G => ({ … }))` (see the head of `app/48-play.js`): `rules begin ev botEv other step under over size down move up key pause finish close leave`. `G` is the running game: `G.mode G.lv G.song G.cast G.me G.judge G.bots G.scores G.L` (places) `G.fx G.hud G.show G.beat G.spb G.t G.now G.online G.stage G.ex G.o` (options of start), `G.vfx(name, i, data)`, `G.clock()`, `G.live()`.
- **Places and pace of the notes:** `P.layout` sets where everything sits, always for the real size of the window. `L.flat` = a phone on its side: the keys are about as large as on an upright phone, their line lies low, the combo stands at the top right. `L.slow` (1 to 1.35) gives the notes more time where the way is short; `P.lead(G)` is the time a note of `fall` and `star` is on its way, and everything that draws or hides notes must use it. `opts.size` 0, 1, 2 = small, normal, large keys by touch in these two modes; `P.setSize(f)` and `P.setSpeed(f)` make the switches for the pause panel and the settings. None of this touches the chart, the judging or the points.
- **Extra rules:** `cfg.ex = { id: 1, … }` in `DN.App.play(cfg)`, for a stage of the tour `stage.ex`; `DN.Extras.mods(ex)` turns the ones that change notes into `mods`; `G.ex` has all. Everything off = exactly the normal game. Songs with extras do not touch the normal records.
- **Lessons:** `DN.App.perform(song, options of DN.Play.start)` with `chart, clock, silent, tail`. `App.howto(mode)` plays the lesson before the first song of a mode; in a room friends are waiting, so there `App.brief(mode)` shows only the drawn steps. A dance is made for all `song.beats` before a song starts: keep them few (100000 beats froze the page for 20 seconds).
- **Bands over the stage:** while a band of `52-play-cut.js` lies over a part of the display, the play root has the class `cutin`; what it would cover fades out there.
- **Names of stages:** `DN.stageTitle(stage)`, never the bare id.
- **Save:** a file in `src/core` sets `DN.SAVE = DN.SAVE || {}; DN.SAVE.name = { fresh() {…}, clean(v) {…} }`; the value is `DN.Store.s.name`, saved with `DN.Store.save()`. `clean` must turn anything into the right kind.
- **Events:** `DN.on('playdone', ({ res, cfg, cast }) => …)` once after every finished song (also stages and rooms), before the result is shown; `'playev'` every event of the player; `'playstart'` (G), `'screen'` (name), `'coins'` (n).
- **Outfits:** `DN.DANCERS[…].fits = [{ id, name, cost, parts }]`, `look.fit`, `DN.Dancer.load(id, fit)`, `DN.partsOf(id, fit)`.
- **Camera by hand:** `show.lead({ y, p, z, r, f })` in degrees, `null` ends it. `show.calm` 1 = few and gentle moves (default), 0 = lively (`opts.cam`).
- **Photos:** `show.snap(w, h)` -> a 2D canvas with one picture in that size (after `lead`, without the page).
- **3D effects of other parts:** `DN.SHOWFX.push((show, dt, beat, playing) => …)` with `show.parts`, `DN.Burst`, `show.people[i].lx`.
- **Curtain:** `P.curtain(el, song, mode, lv, o)` gets the options of start (`stage, cast, ex`); its `min` (ms) and `go` (promise) say how long it stays.
- **Pace:** `show.frame(dt, { gap })` leaves out pictures; `opts.eco` = 30 a second for the 3D picture. Callers go on calling it for every picture of the browser.
- **Dances:** the tapes are in `assets/moves.bin` (people standing about, first tapes; loaded with the page) and `assets/moves-b.bin` (loaded before a song); `DN.Motion.load()` / `DN.Motion.all()`. Phrases of eight beats and the chorus dance of every song are in `core/43-choreo.js`; `DN.Choreo.side(ch)` is the same dance for those on the left of a group. How to add a tape: `dev/motion/clips.js`, `capture.js`, `table.js`, then look at it with `shot.js` and measure with `check.js songs`.
- **Optional parts** are asked for by name and may be missing: `DN.Extras`, `DN.Lesson`, `DN.Goals`, `DN.Daily`, `DN.Album`, `DN.Photo`, `DN.GEAR`.

## Look
Night city stage light, glossy, quick, slanted (panels skewed about -8 degrees; the heritage of 2000s dance games, redrawn clean). Ink `#0c0a1e` / `#1a1440`, hot pink `#ff3d8b`, cyan `#25e0ff`, lemon `#ffe14a`, violet `#8a6bff`, white. Judgement colours: perfect lemon-to-pink, great cyan, good green `#58e08a`, bad orange `#ff9a3d`, miss grey-violet. Arrow colours: left pink, down cyan, up lemon, right green; reversed keys red `#ff3b3b` with a turned-over mark (never colour alone). Icons are drawn as SVG or canvas in this style, **never emoji**. No thin grey web cards: the 3D scene is always the main thing, panels float on it. Text is short and natural, not sweet.

## Sizes to check (css px)
390x664, 375x548, 390x844 upright; 667x331, 844x340 sideways; 820x1180 and 1180x820 tablet; 1440x900 computer.

## Checks
`SITE=http://localhost:<port> GL=/home/claude/work/gl node dance/dev/all.js [rules,pages,looks,rounds,long,own,online,hub,hands]` runs everything with one table at the end; `ONLY=part of a name` for one of them. The logs and pictures go to `/home/claude/work/log/all`. All parts together take longer than 10 minutes: run them one after the other.
Classic charts and judging are what people know: compare them with the live version after touching `core/20` to `25`.
After new words: `dev/makefont.py`, then `build.py`, `hub/build.py`.

## Working together
- The machine has 4 cores and no graphics card. Run every script that opens Chromium with 3D through `/home/claude/work/gl node ...` (only two run at once). Chromium flags: `--use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist`; add `--autoplay-policy=no-user-gesture-required` for sound. `require('playwright')` works from any folder; do not install it. A web server for the repo root runs on `localhost:8080`; another copy of the repo: its own server, and `SITE=http://localhost:<port>` before the command.
- Real time is far too slow in software drawing: step time yourself (`frame(1/60, …)`) and draw only the pictures you want to look at.
- Look at your own pictures (Read a PNG) and improve until they are good. Scratch goes to `/home/claude/work/<part>/`, not into the repo.
- No git commands that change anything; the coordinator commits. No test run over 10 minutes.
- If an interface here does not work for you, choose the smallest change, and name it in your final report.
