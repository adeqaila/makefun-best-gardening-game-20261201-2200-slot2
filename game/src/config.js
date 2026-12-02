// Barnwood Acres — the numbers: crops, seasons, tools, the farm's shape.
// One unifying number runs the whole farm: COMPOST (kg). Tilling an
// exhausted bed costs compost, every harvest drops scraps into the pile,
// and the animals turn feed into manure. Every panel shows it.
export const TILE_W = 96;
export const TILE_H = 48;
export const GRID_COLS = 8;
export const GRID_ROWS = 6;
export const BED_COLS = 4;
export const BED_ROWS = 3;
export const DAYS_TOTAL = 28;
export const DAYS_PER_SEASON = 7;
export const GOAL_ORDERS = 10;
export const START_COINS = 60;
export const START_COMPOST = 20;
export const SEED_COST = 3;
export const COMPOST_PACK_KG = 5;
export const COMPOST_PACK_COST = 10;
export const SCARECROW_COST = 25;

export const SEASONS = [
  { id: 'spring', name: 'Spring', short: 'Spr' },
  { id: 'summer', name: 'Summer', short: 'Sum' },
  { id: 'autumn', name: 'Autumn', short: 'Aut' },
  { id: 'winter', name: 'Winter', short: 'Win' },
];

// id, name, season, days to grow, sell price, colour, fruit colour.
export const CROPS = [
  { id: 'pea', name: 'Pea', season: 'spring', days: 3, sell: 9, leaf: '#5da244', fruit: '#7cc24f' },
  { id: 'radish', name: 'Radish', season: 'spring', days: 2, sell: 7, leaf: '#4c8f3d', fruit: '#e2546a' },
  { id: 'tomato', name: 'Tomato', season: 'summer', days: 4, sell: 14, leaf: '#4a8a3a', fruit: '#e23b2e' },
  { id: 'pepper', name: 'Pepper', season: 'summer', days: 3, sell: 11, leaf: '#558f3f', fruit: '#f2a007' },
  { id: 'squash', name: 'Squash', season: 'autumn', days: 4, sell: 13, leaf: '#6b7f2e', fruit: '#e8862e' },
  { id: 'kale', name: 'Kale', season: 'autumn', days: 3, sell: 10, leaf: '#3f7a4a', fruit: '#2f6b3a' },
  { id: 'leek', name: 'Leek', season: 'winter', days: 3, sell: 12, leaf: '#7ba05b', fruit: '#dfe8c8' },
  { id: 'cabbage', name: 'Cabbage', season: 'winter', days: 4, sell: 15, leaf: '#6f9e57', fruit: '#a8c686' },
];

export function cropById(id) {
  return CROPS.find((c) => c.id === id) ?? null;
}

export function cropsOfSeason(seasonId) {
  return CROPS.filter((c) => c.season === seasonId);
}

export function seasonOf(day) {
  return SEASONS[Math.min(3, Math.floor((day - 1) / DAYS_PER_SEASON))];
}

export function seasonDay(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

export const TOOLS = [
  { id: 'hoe', name: 'Hoe', key: '1', hint: 'till soil' },
  { id: 'seeds', name: 'Seeds', key: '2', hint: 'plant' },
  { id: 'can', name: 'Watering can', key: '3', hint: 'water · 1L' },
  { id: 'harvest', name: 'Harvest', key: '4', hint: 'pick ripe' },
];

// The named buyers. An order pays 1.5x the crop's sell price per unit.
export const BUYERS = [
  { id: 'market', name: 'Sunny Market', what: 'fresh veg' },
  { id: 'bakery', name: 'Old Mill Bakery', what: 'pie fillings' },
  { id: 'cafe', name: 'Riverside Café', what: 'salads' },
];

// The named threat: a crow flock raids ripe beds on these days, announced
// the day before. A scarecrow guards its 6 nearest beds; Barnaby the dog
// guards the 4 beds by the pen.
export const CROW_DAYS = [8, 15, 22];
export const CROW_EAT_MAX = 3;

export const WEATHERS = ['Sunny', 'Sunny', 'Cloudy', 'Rain', 'Sunny', 'Cloudy', 'Sunny'];
