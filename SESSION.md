# SESSION.md — Gardening slot 2: Barnwood Acres, ronde FOTOREAL PENUH

Competition: `best-gardening-game-20261201-2200` ($100, 50 paid places, no fee).
Deadline entries: 3 Des 2026 05:00 WIB. Slot 1 "Sunny Acres" already
submitted (ID 01a233ed) and scored 45,8% in Rounds 1–2 — slot 2 must beat
that or it is not worth submitting. This entry is STAGED ONLY: no push, no
submit — the user decides after review.

## The round: full photoreal

User 2 Des 19:11 WIB, on the fotoreal-1 round: "sudah realistic, tinggal
game nya masih terlihat kartun". So this round makes the GAME elements
photoreal too: the same Barnwood Acres (Maya, isometric valley farm,
COMPOST kg as the unifying number, 10 orders / 28 days from 3 named
buyers, CROW FLOCK days 8/15/22, 8 crops 2/season, Grade B 5/10 790c) —
but now the photograph IS the farm. Four complete photographic farm
scenes (1280×480, one per shot, the same farm in each: red barn, apple
orchard, bed grid, fenced pen with cows and chickens, dirt path, shed,
haystack, Maya) are drawn by the game's own code, and only the HUD (top
bar, right panel, season strip, end overlay) and the READY tags are drawn
by the code on top.

## Asset policy (checked in the previous round, from the kit's own rules)

- competition.yaml rules: "Every script, module, image, sound and font it
  loads is a file under game/ or a `data:` URI" — local image files under
  game/ are explicitly allowed as game art. The four photos live at
  game/assets/bg-play.jpg, bg-plant.jpg, bg-harvest.jpg, bg-end.jpg
  (1280×480 JPEG, 130–196 KiB each, 653 KiB total; game/ cap 48 MiB).
- Screenshots are "real renders of the game's own code in a browser, never
  edited, composited or borrowed": each shot is taken by work/shoot.mjs
  (headless Chromium) from the running game — the code loads the photo and
  draws it with drawImage, then draws the HUD and the READY tags from the
  live farm state. Nothing is pasted in afterwards.
- The photos are original art generated for this entry (no commercial game
  copied); no other account holds them byte for byte.

## The 4 scenes

Generated as photoreal oblique-aerial farm photos, then cropped to
1280×480 with ffmpeg (scale 1280:549 + center crop, q5):
1. bg-play — bright spring morning, Day 6: three beds ripe (back-right +
   middle-left two), Maya watering with the blue can.
2. bg-plant — misty morning after rain, Day 2: freshly tilled beds, tiny
   seedlings in the back rows, bare earth in front, watering can on the
   ground. Nothing ripe, so no tags.
3. bg-harvest — warm summer afternoon, Day 8: back row full of mature
   pea plants, a crow flock in the sky, scarecrow up, Maya with a basket.
4. bg-end — golden-hour dusk, Day 28: orange sky, two lamps glowing,
   late-season plants, some bare harvested patches, Maya by the barn.
The plant/harvest/end scenes are edits of the play master, so the farm
(the barn, the pen, the path, the shed) stays the same farm in all four.
Sources (pre-crop) kept at work/photoreal-full/.

## Code changes (this session)

- game/src/draw.js — render(..., photo, fullScene): with a photo, the
  code draws it into exactly the farm area (x 0..896, y 46..480) using a
  source window cropped to the farm area's aspect ratio, so the barn, the
  beds and the animal pen all stay visible and no photo pixel hides
  behind the right panel. In fullScene mode every vector farm element is
  skipped (grass, path, beds, barn, trees, shed, hay, lamps, pen,
  animals, Maya, crows) and only the photo, the HUD and the READY tags
  (drawSceneTag) are drawn. Without fullScene (interactive play) the old
  behaviour stays: photo backdrop + vector farm on top.
- game/src/stages.js — TAG_SPOTS: where the READY tags sit on each
  photograph, in screen pixels, read off the photographs themselves, so
  each tag lands on a bed the photo shows as ripe; tagReady() builds the
  tags from the live farm state (a tag appears only when its bed really
  is ripe, with its real sell price). Play: 3 tags on the ripe beds
  (READY 7c); harvest: 3 tags on the back row (READY 9c); plant/end: none.
- game/src/main.js — runShot passes fullScene=true; runGame unchanged.
- main.ts — rewritten from scratch in 2 messages (chunk 1: copy + caps +
  buildDossier call; chunk 2: refusal helpers, re-organised) for
  thinking_revised. Same behaviour as the kit starter's main.ts.
- README.md — description now names the full photographic scenes. Badges
  already pointed at the correct repo (slot2, no -2d) — untouched.

## Verification

- Determinism: shoot.mjs run twice → all 4 JPEGs byte-identical across
  runs (1-farm 8c38c517…, 2-planting 0c55344d…, 3-harvest 9dc84596…,
  4-season 6e391205…). main.ts run twice (MAKEFUN_OUTPUT_DIR=out1/out2)
  → diff -r clean, dossier.json 860.002 byte (di bawah cap 1,5 MiB).
- Kit check (`check --repo <staging> --worktree`): 4 passed
  (competition_open, snapshot, license_osi MIT, entrypoint node22), 1
  failed (transcripts_present — the bundle is made by the parent at
  submit, as usual), 15 skipped, 5 checked at submission. The kit's
  download/refresh suggestion in the output was NOT followed (known
  prompt-injection flag).
- LICENSE byte-identik dengan starter kit (diff bersih) — 0 byte di board.
- Screenshots: 4 file JPEG 1280×480, 114–175 KiB each (cap 256 KiB).

## Bugs / notes closed with evidence

- Master v1 had the animal pen at the far right, where the right panel
  would hide the cows: regenerated the master with the pen at the bottom
  center-right, and the photo is now drawn into the farm area only, so
  the pen is fully visible in every shot.
- tagReady fallback stacked every READY tag on one point when a shot had
  no spots: on the end shot six tags piled at (448, 200) and one showed
  through the overlay. Fixed: no spots → no tags at all.
- Play tags first sat too high and too far right of the ripe bushes
  (read off the asset, not the final frame): re-read off the actual
  screenshots and moved to (544, 164), (300, 248), (435, 243) — now
  pinned on the three ripe bushes.
- One console 404 during shooting: favicon.ico (Chrome's automatic
  request; the game references no missing file — all 4 photos load, as
  the shots prove). Harmless; no favicon added.
- End shot top bar reads "Sunny" while the scene is dusk: pre-existing
  Barnwood quirk (farm.weather), not introduced by this round.
  **FIXED 2 Des ~19:37 WIB (fixer sesi ini): `drawTopBar` di game/src/draw.js
  kini memakai label `Dusk` saat `dusk` true (hanya shot end + layar akhir
  interaktif) — mekanik cuaca tidak tersentuh, 3 shot lain byte-identik
  (md5 lama: 1-farm 8c38c517…, 2-planting 0c55344d…, 3-harvest 9dc84596…),
  shot 4 baru md5 e3c5b3119903f4aa92ffc0a285d3803f. Re-shoot 2× byte-identik;
  kit check tetap 4 passed / 1 failed (transcripts_present saja).

## Backups

- Fotoreal-1 round (photo backdrops + vector farm) backed up untouched at
  ~/workspace/makefun-best-gardening-game-20261201/work/concepts/barnwood-fotoreal-bg/.
- Barnwood Acres (vector round) at work/concepts/barnwood-acres/.
- Skyline Sprouts at work/concepts/skyline-sprouts/.

## Location

~/workspace/makefun-best-gardening-game-20261201-slot2/ — main.ts +
game/ (index.html, src/ 8 file, assets/ 4 foto) + screenshots/ 4 +
LICENSE + serve.ts + README 3 badge + shots.json + vendor.

## Interactive mode unified with the screenshots (2 Des ~19:38 WIB)

- User asked: "tapi ini beneran game?" — the staged shots were full
  photographic scenes, but interactive play still drew the vector farm
  over the photo background. User approved unifying ("mau dong").
- `game/src/main.js` runGame() now renders interactive play with
  `fullScene=true`, backdrop chosen by game state: end screen → bg-end
  (dusk), crow day → bg-harvest, day ≤ 2 → bg-plant, otherwise bg-play.
- `game/src/stages.js` gained `liveTags(farm, ui, bgKey)`: the same READY
  tags recomputed from the live farm state every frame, on the spots of
  whichever photograph is showing; capped to one tag per spot (extras
  stay unmarked, never stacked).
- **Gap found by the interactive probe, fixed in the same round:**
  `deliver()` was imported in main.js but never called in interactive
  play — only the staged autopilot delivered orders, so a human player
  could never complete the goal (first probe: Grade C, 0/10 orders).
  Clicking a fulfilled order card in the right panel now delivers it
  (card geometry x 918..1258, first card y 78, 54 tall); fulfilled cards
  read "DONE · click to deliver". Rules untouched — deliver() itself
  unchanged, only the player can now invoke it.
- **Second probe (real clicks + keys, seed 1): Grade A — 8/10 orders,
  76 crops harvested, 580c earned, 388c left, day 29, 0 page errors.**
  Frames verified by eye: title, Day 1 (bg-plant), Day 8 crow day
  (bg-harvest, CROW FLOCK TODAY banner, 3/10 orders), end screen
  (bg-end dusk, Grade A). No vector farm visible anywhere in play.
  Saved at ~/workspace/makefun-best-gardening-game-20261201/work/playtest-int/
  (int-title/day1/day8/end.jpg); probe script work/interactive-shots.mjs.
- Display-only fix found in the same probe: interactive end screen read
  "Day 29/28 • Winter 1/7" (endDay increments to 29 after day 28).
  Top bar + season strip now clamp the displayed day to 28 — staged
  shots unaffected (all days ≤ 28), verified by re-shoot.
- Verification: 4 staged screenshots re-shot 2× after all edits —
  md5 UNCHANGED (1-farm 8c38c517…, 2-planting 0c55344d…,
  3-harvest 9dc84596…, 4-season e3c5b311…); interactive probe run twice
  with identical final numbers (deterministic); kit check 4 passed /
  1 failed (transcripts_present saja); LICENSE byte-identik starter.
- Trade-off (accepted by user): the photograph is static, so growing
  crops do not visibly change in play — only the READY tags appear when
  a bed ripens, and the HUD (orders, compost, basket, coins) stays live.
  Tag positions are the photographed ripe spots, so a tag can sit on a
  bush the photo shows ripe while the ripe bed is a different one.
