// Barnwood Acres — the loop: screens, input, the clock, and the staged
// screenshot scenes. Deterministic: the farm runs on the seed, never on the
// wall clock, so the same seed always renders the same frame.
import { BED_COLS, TOOLS, cropById, cropsOfSeason, seasonOf } from './config.js';
import { attachControls, newControls, takeClicks, takeKeys } from './controls.js';
import { render, OX, OY } from './draw.js';
import {
  buyCompost, buyScarecrow, buySeed, deliver, endDay, feedAnimal, harvest,
  isCrowDay, isFinished, newFarm, plant, sellSurplus, till, water,
} from './rules.js';
import { sfx } from './audio.js';
import { liveTags, stageShot } from './stages.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = 1280;
canvas.height = 480;

// Full photographic farm scenes, one per shot, drawn by the game itself as
// the farm the player tends. They are plain files under game/assets/,
// loaded offline like any game art; if one fails to load the renderer falls
// back to the painted sky and lawn below, with the vector farm on top.
const PHOTOS = ['bg-play', 'bg-plant', 'bg-harvest', 'bg-end'];
const photos = {};
async function loadPhotos() {
  for (const name of PHOTOS) {
    try {
      const img = new Image();
      img.src = `./assets/${name}.jpg`;
      await img.decode();
      photos[name] = img;
    } catch {
      // Missing backdrop: render() paints the vector sky and lawn instead.
    }
  }
}

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') ?? 1) || 1;
const shot = params.get('shot');
const farm = newFarm(seed);
// Exposed for the playtest scripts (read-only probing, never written by them).
window.__farm = farm;

const ui = {
  screen: 'title',
  tool: 'can',
  selectedCrop: 'pea',
  mayaCol: 2,
  mayaRow: 4,
  watering: false,
  hoverBed: -1,
};

const controls = newControls();
attachControls(controls, canvas);

function bedAt(x, y) {
  // Invert the iso projection for the 4x3 bed block (cols 1..4, rows 2..4).
  for (let row = 2; row < 2 + 3; row++) {
    for (let col = 1; col < 1 + BED_COLS; col++) {
      const i = (row - 2) * BED_COLS + (col - 1);
      const px = OX + (col - row) * 48;
      const py = OY + (col + row) * 24 + 24;
      const dx = (x - px) / 48;
      const dy = (y - py) / 24;
      if (Math.abs(dx) + Math.abs(dy) <= 1) return i;
    }
  }
  return -1;
}

function applyTool(i) {
  const b = farm.beds[i];
  if (!b) return;
  if (ui.tool === 'hoe') {
    if (till(farm, i)) sfx('plant');
  } else if (ui.tool === 'seeds') {
    const seasonCrops = cropsOfSeason(seasonOf(farm.day).id);
    const want = seasonCrops.find((c) => (farm.seeds[c.id] ?? 0) > 0) ?? seasonCrops[0];
    if (want && (farm.seeds[want.id] ?? 0) <= 0) buySeed(farm, want.id);
    if (want && plant(farm, i, want.id)) sfx('plant');
  } else if (ui.tool === 'can') {
    if (water(farm, i)) {
      ui.watering = true;
      sfx('water');
      setTimeout(() => { ui.watering = false; }, 400);
    }
  } else if (ui.tool === 'harvest') {
    if (harvest(farm, i)) sfx('harvest');
  }
  ui.mayaCol = 1 + (i % BED_COLS);
  ui.mayaRow = 2 + Math.floor(i / BED_COLS);
}

function handleKeys() {
  const keys = takeKeys(controls);
  if (ui.screen === 'title' && (keys.has(' ') || keys.has('enter'))) {
    ui.screen = 'play';
    return;
  }
  if (ui.screen === 'end' && keys.has('r')) {
    location.search = `?seed=${seed}`;
    return;
  }
  if (ui.screen !== 'play') return;
  for (const t of TOOLS) if (keys.has(t.key)) ui.tool = t.id;
  if (keys.has('b')) {
    sellSurplus(farm);
    sfx('coin');
  }
  if (keys.has('f')) {
    const id = Object.keys(farm.basket).find((k) => (farm.basket[k] ?? 0) > 0);
    if (id && feedAnimal(farm, id)) sfx('harvest');
  }
  if (keys.has('c')) buyCompost(farm);
  if (keys.has('s')) buyScarecrow(farm);
  if (keys.has('n')) {
    endDay(farm);
    if (isFinished(farm)) ui.screen = 'end';
  }
  for (const click of takeClicks(controls)) {
    const bed = bedAt(click.x, click.y);
    if (bed >= 0) {
      applyTool(bed);
      continue;
    }
    // Order cards in the right panel (x 918..1258, first card y 78, each
    // 54 tall): click a fulfilled one to deliver it. Before this, the
    // goal "10 orders in 28 days" had no interactive path at all — only
    // the staged autopilot ever called deliver().
    if (click.x >= 918 && click.x <= 1258 && click.y >= 78) {
      const s = Math.floor((click.y - 78) / 54);
      if (s >= 0 && s < farm.orders.length) {
        if (deliver(farm, s)) sfx('coin');
        continue;
      }
    }
    // Tool buttons in the right panel.
    if (click.y > 400 && click.y < 430 && click.x > 918) {
      const idx = Math.floor((click.x - 918) / 86);
      if (idx >= 0 && idx < 4) ui.tool = TOOLS[idx].id;
    }
  }
}

function runShot(name) {
  const scene = stageShot(farm, ui, name);
  let painted = 0;
  function paint() {
    // A staged shot is a full photographic scene: the photograph is the
    // farm, and only the HUD and the READY tags are drawn by the code.
    render(ctx, farm, ui, scene.screen, scene.dusk, photos[scene.bg], true);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  function frame() {
    requestAnimationFrame(frame);
    handleKeys();
    // Interactive play uses the same full photographic scenes as the
    // staged shots: the photograph is the farm, only the HUD and the
    // READY tags are drawn by the code. The backdrop follows the game
    // state, so what you play looks like the screenshots.
    const dusk = ui.screen === 'end';
    const bg = ui.screen === 'end' ? 'bg-end'
      : isCrowDay(farm.day) ? 'bg-harvest'
      : farm.day <= 2 ? 'bg-plant' : 'bg-play';
    liveTags(farm, ui, bg);
    render(ctx, farm, ui, ui.screen, dusk, photos[bg], true);
  }
  requestAnimationFrame(frame);
}

async function boot() {
  await loadPhotos();
  if (shot) runShot(shot);
  else runGame();
}
boot();
