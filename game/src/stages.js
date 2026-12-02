// Barnwood Acres — staged scenes for the screenshots (?shot=cover|plant|
// harvest|end). A scripted autopilot plays the farm deterministically from
// the seed, so every shot is a real render of real play, not a mock-up.
import { cropById, cropsOfSeason } from './config.js';
import {
  buyCompost, buyScarecrow, buySeed, deliver, endDay, feedAnimal, harvest,
  isCrowDay, isFinished, plant, sellSurplus, till, water,
} from './rules.js';

function autoDay(farm) {
  for (let i = 0; i < farm.beds.length; i++) harvest(farm, i);
  for (let s = 0; s < farm.orders.length; s++) deliver(farm, s);
  // Feed the animals from the basket: milk, eggs and manure for the pile.
  for (const id of Object.keys(farm.basket)) {
    while ((farm.basket[id] ?? 0) > 0 && farm.animals.fedToday < 5) feedAnimal(farm, id);
  }
  for (let i = 0; i < farm.beds.length; i++) {
    const b = farm.beds[i];
    if (b.withered || !b.tilled) till(farm, i);
  }
  // Plant a few beds a day: what the open orders ask for first (they pay
  // 1.5x and carry the goal), then the best-paying crop. Staggered planting
  // keeps the farm at several growth stages at once.
  const seasonCrops = cropsOfSeason(farm.day <= 7 ? 'spring' : farm.day <= 14 ? 'summer' : farm.day <= 21 ? 'autumn' : 'winter');
  const wanted = [];
  for (const o of farm.orders) {
    const have = (farm.basket[o.crop] ?? 0) + o.have;
    if (have < o.count && !wanted.includes(o.crop)) wanted.push(o.crop);
  }
  const ranked = [...seasonCrops].sort((a, b) => b.sell - a.sell);
  const queue = [...wanted, ...ranked.map((c) => c.id)].filter((id, i, arr) => arr.indexOf(id) === i);
  if (queue.length > 0) {
    let plantedToday = 0;
    for (let i = 0; i < farm.beds.length && plantedToday < 6; i++) {
      const p = farm.beds[i];
      if (!p.tilled || p.crop || p.withered) continue;
      const want = queue[plantedToday < 3 ? 0 : 1] ?? queue[0];
      // Keep a coin reserve: never spend the farm down to nothing on seeds.
      if ((farm.seeds[want] ?? 0) <= 0 && (farm.coins <= 20 || !buySeed(farm, want))) {
        const alt = seasonCrops.find((c) => (farm.seeds[c.id] ?? 0) > 0);
        if (!alt) break;
        if (plant(farm, i, alt.id)) plantedToday++;
        continue;
      }
      if (plant(farm, i, want)) plantedToday++;
    }
  }
  for (let i = 0; i < farm.beds.length; i++) {
    const p = farm.beds[i];
    if (p.crop && !p.withered && p.moisture === 0) water(farm, i);
  }
  if (farm.compost < 8) buyCompost(farm);
  if (isCrowDay(farm.day + 1)) buyScarecrow(farm);
  sellSurplus(farm);
  endDay(farm);
}

function runDays(farm, n) {
  for (let d = 0; d < n; d++) {
    if (isFinished(farm)) break;
    autoDay(farm);
  }
}

function ensureSeeds(farm, id, n) {
  // Capped, and never below a 25c reserve: seeds are cheap, bankruptcy is not.
  while ((farm.seeds[id] ?? 0) < n && farm.coins > 25 && buySeed(farm, id)) { /* bought one */ }
}

// Where the READY tags sit on each photograph, in screen pixels: the spots
// were read off the photographs themselves, so each tag lands on a bed the
// photo shows as ripe. The labels come from the live farm state — a tag
// appears only when its bed really is ripe, with its real sell price.
const TAG_SPOTS = {
  play: [{ x: 544, y: 164 }, { x: 300, y: 248 }, { x: 435, y: 243 }],
  harvest: [{ x: 303, y: 140 }, { x: 431, y: 140 }, { x: 544, y: 140 }],
  plant: [],
  end: [],
};

function tagReady(farm, ui, shot) {
  const spots = TAG_SPOTS[shot] ?? [];
  // No spots for this shot (planting has nothing ripe, the end screen is
  // covered by its overlay): no tags at all, never a stack of them piled
  // on one fallback point.
  if (spots.length === 0) { ui.tags = []; return; }
  const ready = [];
  farm.beds.forEach((b, i) => {
    if (!b.crop) return;
    const crop = cropById(b.crop);
    if (crop && b.stage >= crop.days) ready.push(i);
  });
  ui.tags = ready.map((i, k) => ({
    ...(spots[k] ?? spots[spots.length - 1]),
    label: `READY ${cropById(farm.beds[i].crop).sell}c`,
  }));
}

// Interactive play: the same READY tags, recomputed from the live farm
// state every frame, on the spots of whichever photograph is showing.
// (Staged shots set ui.tags once via tagReady; interactive play calls
// this per frame so tags appear and vanish as beds ripen and are picked.)
// Never pile tags: one tag per photographed ripe spot, extras stay
// unmarked rather than stacked on the last spot.
export function liveTags(farm, ui, bgKey) {
  const key = bgKey === 'bg-harvest' ? 'harvest' : bgKey === 'bg-plant' ? 'plant' : bgKey === 'bg-end' ? 'end' : 'play';
  tagReady(farm, ui, key);
  const spots = TAG_SPOTS[key] ?? [];
  if (ui.tags.length > spots.length) ui.tags = ui.tags.slice(0, spots.length);
}

export function stageShot(farm, ui, shot) {
  ui.screen = 'play';
  ui.tool = 'can';
  ui.mayaCol = 2;
  ui.mayaRow = 5;
  ui.watering = false;
  if (shot === 'plant') {
    // Day 2, spring morning: the first beds are tilled, Maya is planting the
    // newest sprouts, the seed pouch is full.
    runDays(farm, 1);
    ensureSeeds(farm, 'pea', 8);
    ensureSeeds(farm, 'radish', 8);
    for (let i = 0; i < 4; i++) till(farm, i);
    plant(farm, 0, 'pea');
    plant(farm, 1, 'radish');
    ui.mayaCol = 2;
    ui.mayaRow = 5;
    ui.tool = 'seeds';
    tagReady(farm, ui, 'plant');
    return { screen: 'play', dusk: false, bg: 'bg-plant' };
  }
  if (shot === 'harvest') {
    // Day 8, the first crow day: ripe tomatoes under a flock, the scarecrow
    // up, Barnaby on guard, the basket full.
    runDays(farm, 7);
    ensureSeeds(farm, 'tomato', 8);
    ensureSeeds(farm, 'pepper', 8);
    buyScarecrow(farm);
    ui.mayaCol = 3;
    ui.mayaRow = 5;
    ui.tool = 'harvest';
    ui.watering = false;
    tagReady(farm, ui, 'harvest');
    return { screen: 'play', dusk: false, bg: 'bg-harvest' };
  }
  if (shot === 'end') {
    // Day 28 at dusk: the season ends, lamps glowing, the final tally.
    runDays(farm, 27);
    ui.mayaCol = 2;
    ui.mayaRow = 5;
    tagReady(farm, ui, 'end');
    return { screen: 'end', dusk: true, bg: 'bg-end' };
  }
  // Cover: day 6, late spring morning — the whole farm at work.
  runDays(farm, 5);
  ensureSeeds(farm, 'pea', 8);
  ensureSeeds(farm, 'radish', 8);
  ui.watering = true;
  tagReady(farm, ui, 'play');
  return { screen: 'play', dusk: false, bg: 'bg-play' };
}
