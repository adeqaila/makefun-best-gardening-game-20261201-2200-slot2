// Barnwood Acres — the farm's rules: beds, compost, animals, orders, crows.
// The loop: till -> plant -> water -> grow overnight (only while damp and
// fertile) -> harvest -> scraps to compost, crops to feed or sell -> the
// animals turn feed into manure -> manure is compost -> the beds stay rich.
import {
  BED_COLS, BED_ROWS, BUYERS, COMPOST_PACK_COST, COMPOST_PACK_KG, CROW_DAYS,
  CROW_EAT_MAX, GOAL_ORDERS, SCARECROW_COST, SEED_COST, START_COINS,
  START_COMPOST, WEATHERS, cropById, cropsOfSeason, seasonOf,
} from './config.js';
import { createRandom } from './random.js';

export function bedIndex(col, row) {
  return row * BED_COLS + col;
}

export function newFarm(seed) {
  const rng = createRandom(seed * 7919 + 13);
  const beds = [];
  for (let i = 0; i < BED_COLS * BED_ROWS; i++) {
    beds.push({ tilled: false, crop: null, stage: 0, moisture: 0, fertility: 3, withered: false });
  }
  const farm = {
    seed,
    day: 1,
    beds,
    coins: START_COINS,
    compost: START_COMPOST,
    water: 12,
    ordersDone: 0,
    orders: [],
    seeds: {},
    basket: {},
    animals: { cows: 2, chickens: 3, milk: 0, eggs: 0, fedToday: 0 },
    scarecrow: false,
    crowsWarned: false,
    crowsToday: 0,
    harvested: 0,
    earned: 0,
    weather: WEATHERS[0],
    rngState: 0,
  };
  farm.rng = rng;
  for (let i = 0; i < 3; i++) farm.orders.push(makeOrder(farm, i));
  return farm;
}

function makeOrder(farm, slot) {
  const buyer = BUYERS[(farm.day + slot * 2 + farm.ordersDone) % BUYERS.length];
  const seasonCrops = cropsOfSeason(seasonOf(farm.day).id);
  const crop = seasonCrops[(farm.day + slot + farm.ordersDone) % seasonCrops.length];
  const count = 3 + ((farm.day + slot) % 3);
  const deadline = Math.min(28, farm.day + 3 + slot);
  return { buyer: buyer.id, buyerName: buyer.name, crop: crop.id, count, have: 0, deadline, reward: Math.round(crop.sell * count * 1.5) };
}

export function isCrowDay(day) {
  return CROW_DAYS.includes(day);
}

export function isFinished(farm) {
  return farm.day > 28 || farm.ordersDone >= GOAL_ORDERS;
}

export function till(farm, i) {
  const b = farm.beds[i];
  if (!b || b.tilled) return false;
  // Tilling costs compost: 1kg to enrich, 2kg to revive an exhausted bed.
  const cost = b.fertility === 0 ? 2 : 1;
  if (farm.compost < cost) return false;
  farm.compost -= cost;
  if (b.fertility === 0) b.fertility = 3;
  b.tilled = true;
  b.withered = false;
  return true;
}

export function plant(farm, i, cropId) {
  const b = farm.beds[i];
  const crop = cropById(cropId);
  if (!b || !b.tilled || b.crop || !crop) return false;
  if ((farm.seeds[cropId] ?? 0) <= 0) return false;
  farm.seeds[cropId] -= 1;
  b.crop = cropId;
  b.stage = 0;
  b.withered = false;
  return true;
}

export function buySeed(farm, cropId) {
  if (farm.coins < SEED_COST) return false;
  farm.coins -= SEED_COST;
  farm.seeds[cropId] = (farm.seeds[cropId] ?? 0) + 1;
  return true;
}

export function buyCompost(farm) {
  if (farm.coins < COMPOST_PACK_COST) return false;
  farm.coins -= COMPOST_PACK_COST;
  farm.compost = Math.min(60, farm.compost + COMPOST_PACK_KG);
  return true;
}

export function buyScarecrow(farm) {
  if (farm.scarecrow || farm.coins < SCARECROW_COST) return false;
  farm.coins -= SCARECROW_COST;
  farm.scarecrow = true;
  return true;
}

export function water(farm, i) {
  const b = farm.beds[i];
  if (!b || !b.crop || b.withered || b.moisture >= 2) return false;
  if (farm.water < 1) return false;
  farm.water -= 1;
  b.moisture = 2;
  return true;
}

export function readyBeds(farm) {
  return farm.beds.filter((b) => b.crop && !b.withered && b.stage >= cropById(b.crop).days);
}

export function harvest(farm, i) {
  const b = farm.beds[i];
  if (!b || !b.crop || b.withered) return null;
  const crop = cropById(b.crop);
  if (b.stage < crop.days) return null;
  farm.basket[b.crop] = (farm.basket[b.crop] ?? 0) + 1;
  farm.compost = Math.min(60, farm.compost + 1);
  farm.harvested += 1;
  b.fertility = Math.max(0, b.fertility - 1);
  b.crop = null;
  b.stage = 0;
  b.moisture = 0;
  b.tilled = false; // a harvested bed needs tilling again before replanting
  return crop.id;
}

// Feed one animal a harvested crop: milk or eggs to sell, manure to compost.
export function feedAnimal(farm, cropId) {
  if ((farm.basket[cropId] ?? 0) <= 0) return null;
  if (farm.animals.fedToday >= farm.animals.cows + farm.animals.chickens) return null;
  farm.basket[cropId] -= 1;
  farm.animals.fedToday += 1;
  const kind = farm.animals.fedToday % 2 === 1 ? 'milk' : 'eggs';
  if (kind === 'milk') farm.animals.milk += 1;
  else farm.animals.eggs += 1;
  // Only the cows' manure feeds the pile.
  if (kind === 'milk') farm.compost = Math.min(60, farm.compost + 1);
  return kind;
}

export function sellSurplus(farm) {
  let gain = 0;
  for (const [id, n] of Object.entries(farm.basket)) {
    const crop = cropById(id);
    if (!crop || n <= 0) continue;
    // Keep what the open orders still need.
    let keep = 0;
    for (const o of farm.orders) if (o.crop === id) keep = Math.max(keep, o.count - o.have);
    const sell = Math.max(0, n - keep);
    if (sell > 0) {
      gain += sell * crop.sell;
      farm.basket[id] = n - sell;
    }
  }
  gain += farm.animals.milk * 8 + farm.animals.eggs * 4;
  farm.animals.milk = 0;
  farm.animals.eggs = 0;
  farm.coins += gain;
  farm.earned += gain;
  return gain;
}

export function deliver(farm, slot) {
  const o = farm.orders[slot];
  if (!o) return false;
  const have = (farm.basket[o.crop] ?? 0) + o.have;
  if (have < o.count) return false;
  const use = o.count - o.have;
  farm.basket[o.crop] = (farm.basket[o.crop] ?? 0) - use;
  o.have = o.count;
  farm.coins += o.reward;
  farm.earned += o.reward;
  farm.ordersDone += 1;
  farm.orders[slot] = makeOrder(farm, slot);
  return true;
}

export function crowRaid(farm) {
  // The flock eats up to CROW_EAT_MAX ripe crops on unguarded beds: the
  // scarecrow shields its 6 nearest beds, Barnaby the dog the 4 by the pen.
  const ripe = farm.beds
    .map((b, i) => ({ b, i }))
    .filter(({ b }) => b.crop && !b.withered && b.stage >= cropById(b.crop).days);
  const guarded = new Set();
  if (farm.scarecrow) [2, 3, 5, 6, 7, 10].forEach((i) => guarded.add(i));
  [8, 9, 10, 11].forEach((i) => guarded.add(i));
  let eaten = 0;
  for (const { b, i } of ripe) {
    if (eaten >= CROW_EAT_MAX) break;
    if (guarded.has(i)) continue;
    b.crop = null;
    b.stage = 0;
    b.withered = true;
    eaten += 1;
  }
  farm.crowsToday = eaten;
  return eaten;
}

export function endDay(farm) {
  if (isCrowDay(farm.day)) crowRaid(farm);
  for (const b of farm.beds) {
    if (!b.crop || b.withered) continue;
    if (b.moisture > 0 && b.fertility > 0) b.stage = Math.min(4, b.stage + 1);
    b.moisture = Math.max(0, b.moisture - 1);
  }
  farm.day += 1;
  farm.weather = WEATHERS[(farm.day - 1) % WEATHERS.length];
  farm.water = 12 + (farm.weather === 'Rain' ? 6 : 0);
  farm.animals.fedToday = 0;
  if (farm.weather === 'Rain') {
    for (const b of farm.beds) if (b.crop) b.moisture = 2;
  }
  farm.crowsWarned = isCrowDay(farm.day + 1);
  farm.orders = farm.orders.filter((o) => o.deadline >= farm.day || o.have >= o.count);
  while (farm.orders.length < 3 && farm.day <= 28) farm.orders.push(makeOrder(farm, farm.orders.length));
}
