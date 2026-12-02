// Barnwood Acres — the isometric renderer: a valley farm drawn tile by tile
// on a 2D canvas, Hay Day style: red barn, apple trees, a fenced pen with
// cows and chickens, a stone path, lamps, hay — all shaded, textured and
// shadowed. Deterministic: every speckle comes from the seed.
import { BED_COLS, BED_ROWS, CROPS, GRID_COLS, GRID_ROWS, TILE_H, TILE_W, cropById, seasonDay, seasonOf, SEASONS } from './config.js';
import { createRandom } from './random.js';
import { isCrowDay } from './rules.js';

const HW = TILE_W / 2;
const HH = TILE_H / 2;
// The farm's top corner on screen (farm area is x 0..896, y 46..480).
export const OX = 448;
export const OY = 92;

// Iso projection: grid (col,row) -> screen point of the tile's top corner.
export function iso(col, row) {
  return { x: OX + (col - row) * HW, y: OY + (col + row) * HH };
}

function diamond(ctx, cx, cy, w, h) {
  ctx.beginPath();
  ctx.moveTo(cx, cy - h / 2);
  ctx.lineTo(cx + w / 2, cy);
  ctx.lineTo(cx, cy + h / 2);
  ctx.lineTo(cx - w / 2, cy);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
}

function shadow(ctx, x, y, rx, ry, a = 0.16) {
  ctx.fillStyle = `rgba(20, 40, 10, ${a})`;
  ellipse(ctx, x, y, rx, ry);
  ctx.fill();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, font, color, align = 'left') {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}

function pill(ctx, x, y, w, h, fill, stroke = null) {
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}

// ---- the top bar: title, day and season, coins, compost, orders ----
function drawTopBar(ctx, farm, dusk) {
  const g = ctx.createLinearGradient(0, 0, 0, 46);
  g.addColorStop(0, dusk ? '#3d2b1f' : '#2e5d23');
  g.addColorStop(1, dusk ? '#2c1e14' : '#234a1a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1280, 46);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(0, 44, 1280, 2);
  text(ctx, 'Barnwood Acres', 16, 31, 'bold 24px Georgia, serif', '#ffe9a8');
  const s = seasonOf(farm.day);
  // Dusk is a time of day, not a weather roll: the season-end frame is
  // shot at dusk, so the top bar says Dusk there instead of the day's
  // rolled weather (which read "Sunny" over a sunset scene).
  const weatherLabel = dusk ? 'Dusk' : farm.weather;
  text(ctx, `Day ${Math.min(farm.day, 28)}/28  •  ${s.name} ${seasonDay(Math.min(farm.day, 28))}/7  •  ${weatherLabel}`, 320, 30, '16px Georgia, serif', '#e8f2d8');
  // Coins.
  ctx.fillStyle = '#f2c14e';
  ellipse(ctx, 700, 23, 11, 11);
  ctx.fill();
  ctx.fillStyle = '#b8860b';
  ellipse(ctx, 700, 23, 6, 6);
  ctx.fill();
  text(ctx, `${farm.coins}c`, 716, 29, 'bold 17px Georgia, serif', '#ffe9a8');
  // Compost — the farm's unifying number, always on screen.
  ctx.fillStyle = '#8a5a2b';
  ellipse(ctx, 800, 27, 11, 8);
  ctx.fill();
  ctx.fillStyle = '#6b4423';
  ellipse(ctx, 796, 24, 4, 3);
  ctx.fill();
  ellipse(ctx, 805, 24, 4, 3);
  ctx.fill();
  text(ctx, `Compost ${farm.compost}kg`, 816, 29, 'bold 17px Georgia, serif', '#ffe9a8');
  // Orders.
  text(ctx, `Orders ${farm.ordersDone}/10`, 990, 29, 'bold 17px Georgia, serif', '#ffe9a8');
  // Level stars from orders done.
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = farm.ordersDone > i * 3 ? '#ffd94d' : 'rgba(255,255,255,0.25)';
    ellipse(ctx, 1150 + i * 22, 23, 8, 8);
    ctx.fill();
  }
  text(ctx, `Lv ${1 + Math.floor(farm.ordersDone / 3)}`, 1220, 29, 'bold 15px Georgia, serif', '#ffe9a8');
}

// ---- grass: two greens in a checker, deterministic speckles and blades ----
function drawGrass(ctx, farm, dusk) {
  const rng = createRandom(farm.seed * 31 + 7);
  for (let row = 0; row < GRID_ROWS; row++) {
    for (let col = 0; col < GRID_COLS; col++) {
      const p = iso(col, row);
      const cx = p.x;
      const cy = p.y + HH;
      const alt = (col + row) % 2 === 0;
      diamond(ctx, cx, cy, TILE_W + 1, TILE_H + 1);
      const g = ctx.createLinearGradient(cx - HW, cy - HH, cx + HW, cy + HH);
      if (dusk) {
        g.addColorStop(0, alt ? '#7d8a3d' : '#75823a');
        g.addColorStop(1, alt ? '#6b7a33' : '#647231');
      } else {
        g.addColorStop(0, alt ? '#79b34a' : '#6da844');
        g.addColorStop(1, alt ? '#67a03e' : '#5f9838');
      }
      ctx.fillStyle = g;
      ctx.fill();
      // Speckles and grass blades, seeded so the frame never changes.
      for (let s = 0; s < 7; s++) {
        const sx = cx - HW + 8 + rng() * (TILE_W - 16);
        const sy = cy - HH + 5 + rng() * (TILE_H - 10);
        ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,220,0.20)' : 'rgba(20,60,10,0.20)';
        ctx.fillRect(sx, sy, 2, 2);
        if (rng() > 0.6) {
          ctx.strokeStyle = 'rgba(30,80,20,0.35)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx + 2, sy - 4);
          ctx.stroke();
        }
      }
    }
  }
}

// ---- the stone path from the gate to the barn door ----
const PATH_TILES = [[4, 5], [4, 4], [3, 4], [3, 3], [4, 3], [3, 2], [4, 2], [3, 1], [4, 1]];

function drawPath(ctx, farm) {
  const rng = createRandom(farm.seed * 17 + 3);
  for (const [col, row] of PATH_TILES) {
    const p = iso(col, row);
    const cx = p.x;
    const cy = p.y + HH;
    diamond(ctx, cx, cy, TILE_W - 6, TILE_H - 4);
    const g = ctx.createLinearGradient(cx - HW, cy - HH, cx + HW, cy + HH);
    g.addColorStop(0, '#c9c2b2');
    g.addColorStop(1, '#a9a294');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = 'rgba(90,80,60,0.5)';
    ctx.lineWidth = 1;
    ctx.stroke();
    for (let s = 0; s < 4; s++) {
      ctx.fillStyle = 'rgba(70,60,45,0.30)';
      ctx.fillRect(cx - HW + 10 + rng() * (TILE_W - 20), cy - HH + 5 + rng() * (TILE_H - 10), 3, 2);
    }
  }
}

// A READY tag pinned on a photographic bed: a small yellow pill centred on
// the calibrated spot, with the crop's sell price — the same marker the
// vector farm draws, placed where the photograph's ripe plants are.
function drawSceneTag(ctx, t) {
  pill(ctx, t.x - 26, t.y - 8, 52, 15, '#f2b705', '#8a6500');
  text(ctx, t.label, t.x, t.y + 4, 'bold 10px Georgia, serif', '#4a3200', 'center');
}

// ---- one bed: soil diamond, crop at its stage, moisture drops, fertility dots ----
function drawCrop(ctx, crop, stage, cx, cy, dusk, bedNo) {
  const ready = stage >= crop.days;
  const h = ready ? 34 : stage === 0 ? 10 : stage === 1 ? 18 : 26;
  const leaf = crop.leaf;
  ctx.strokeStyle = '#3d6b2f';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx, cy - h);
  ctx.stroke();
  // Leaves, layered light-over-dark for depth.
  for (let i = 0; i < (ready ? 5 : 2 + stage); i++) {
    const a = -Math.PI / 2 + (i - (ready ? 2 : stage)) * 0.55;
    const lx = cx + Math.cos(a) * (10 + stage * 2);
    const ly = cy - h * (0.55 + i * 0.08);
    ctx.fillStyle = i % 2 === 0 ? leaf : '#7fb85e';
    ellipse(ctx, lx, ly, 7, 4);
    ctx.fill();
  }
  if (ready || stage >= 2) {
    for (let i = 0; i < 3; i++) {
      const fx = cx - 8 + i * 8;
      const fy = cy - h - 2 + (i % 2) * 5;
      const fg = ctx.createRadialGradient(fx - 2, fy - 2, 1, fx, fy, 6);
      fg.addColorStop(0, '#ffffff');
      fg.addColorStop(0.25, crop.fruit);
      fg.addColorStop(1, '#7a1f14');
      ctx.fillStyle = fg;
      ellipse(ctx, fx, fy, 5, 5);
      ctx.fill();
    }
  }
  if (ready) {
    // Stagger the tag's height by bed so neighbours never collide.
    const lift = (bedNo % 2) * 8;
    pill(ctx, cx - 26, cy - h - 24 - lift, 52, 15, '#f2b705', '#8a6500');
    text(ctx, `READY ${crop.sell}c`, cx, cy - h - 12 - lift, 'bold 10px Georgia, serif', '#4a3200', 'center');
  }
}

function drawBed(ctx, farm, i, dusk) {
  const col = 1 + (i % BED_COLS);
  const row = 2 + Math.floor(i / BED_COLS);
  const b = farm.beds[i];
  const p = iso(col, row);
  const cx = p.x;
  const cy = p.y + HH;
  shadow(ctx, cx, cy + 4, HW - 6, 8, 0.12);
  diamond(ctx, cx, cy, TILE_W - 8, TILE_H - 4);
  const g = ctx.createLinearGradient(cx, cy - HH, cx, cy + HH);
  if (b.withered) {
    g.addColorStop(0, '#8a6a42');
    g.addColorStop(1, '#6b4e2e');
  } else if (!b.tilled) {
    g.addColorStop(0, '#7fae4e');
    g.addColorStop(1, '#69963d');
  } else {
    g.addColorStop(0, '#8a5f36');
    g.addColorStop(1, '#6b4423');
  }
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = 'rgba(40,25,10,0.45)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  if (b.tilled && !b.withered) {
    // Furrows.
    ctx.strokeStyle = 'rgba(50,30,12,0.5)';
    ctx.lineWidth = 1;
    for (let f = -1; f <= 1; f++) {
      ctx.beginPath();
      ctx.moveTo(cx - HW + 12, cy + f * 5);
      ctx.lineTo(cx + HW - 12, cy + f * 5);
      ctx.stroke();
    }
  }
  if (b.crop) {
    const crop = cropById(b.crop);
    drawCrop(ctx, crop, b.stage, cx, cy - 2, dusk, i);
    // Moisture drops under the plant.
    for (let m = 0; m < b.moisture; m++) {
      ctx.fillStyle = '#4db2e8';
      ellipse(ctx, cx - 14 + m * 8, cy + 10, 3, 4);
      ctx.fill();
    }
  }
  if (b.withered) {
    ctx.strokeStyle = '#5a3d1e';
    ctx.lineWidth = 2;
    for (let w = -1; w <= 1; w++) {
      ctx.beginPath();
      ctx.moveTo(cx + w * 10, cy);
      ctx.lineTo(cx + w * 10 - 3, cy - 14);
      ctx.stroke();
    }
  }
  // Fertility dots at the bed's front corner: 3 = rich, 0 = exhausted.
  for (let f = 0; f < 3; f++) {
    ctx.fillStyle = f < b.fertility ? '#7bc043' : '#4a3220';
    ellipse(ctx, cx - 10 + f * 10, cy + HH - 6, 3.5, 3.5);
    ctx.fill();
  }
}

// ---- the red barn: an iso box with a gabled roof, white trim, big X door ----
function drawBarn(ctx, farm, dusk) {
  const p = iso(3, 0);
  const x = p.x;
  const y = p.y + HH - 150;
  shadow(ctx, x, y + 168, 92, 14, 0.18);
  // Left wall (darker red) and right wall (bright red).
  ctx.fillStyle = dusk ? '#7a2a20' : '#a83226';
  ctx.beginPath();
  ctx.moveTo(x - 78, y + 52);
  ctx.lineTo(x, y + 92);
  ctx.lineTo(x, y + 168);
  ctx.lineTo(x - 78, y + 128);
  ctx.closePath();
  ctx.fill();
  const wg = ctx.createLinearGradient(x, y + 52, x + 78, y + 92);
  wg.addColorStop(0, dusk ? '#b23a2a' : '#d64535');
  wg.addColorStop(1, dusk ? '#8a2a20' : '#b93a2c');
  ctx.fillStyle = wg;
  ctx.beginPath();
  ctx.moveTo(x + 78, y + 52);
  ctx.lineTo(x, y + 92);
  ctx.lineTo(x, y + 168);
  ctx.lineTo(x + 78, y + 128);
  ctx.closePath();
  ctx.fill();
  // Gable roof: two dark slopes with a white ridge trim.
  ctx.fillStyle = dusk ? '#2c2a33' : '#3a3f4a';
  ctx.beginPath();
  ctx.moveTo(x - 88, y + 56);
  ctx.lineTo(x, y + 6);
  ctx.lineTo(x, y + 92);
  ctx.lineTo(x - 78, y + 52);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = dusk ? '#38363f' : '#4a4f5e';
  ctx.beginPath();
  ctx.moveTo(x + 88, y + 56);
  ctx.lineTo(x, y + 6);
  ctx.lineTo(x, y + 92);
  ctx.lineTo(x + 78, y + 52);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#f2ede0';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x - 88, y + 56);
  ctx.lineTo(x, y + 6);
  ctx.lineTo(x + 88, y + 56);
  ctx.stroke();
  // Round vent + big white door with an X brace.
  ctx.fillStyle = '#f2ede0';
  ellipse(ctx, x + 39, y + 78, 9, 9);
  ctx.fill();
  ctx.fillStyle = '#f2ede0';
  ctx.beginPath();
  ctx.moveTo(x + 14, y + 118);
  ctx.lineTo(x + 64, y + 100);
  ctx.lineTo(x + 64, y + 158);
  ctx.lineTo(x + 14, y + 168);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#a83226';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(x + 14, y + 118);
  ctx.lineTo(x + 64, y + 158);
  ctx.moveTo(x + 64, y + 100);
  ctx.lineTo(x + 14, y + 168);
  ctx.stroke();
}

// ---- an apple tree: shaded trunk, layered canopy, red fruit, ground shadow ----
function drawAppleTree(ctx, col, row, s, dusk) {
  const p = iso(col, row);
  const x = p.x;
  const y = p.y + HH;
  shadow(ctx, x, y + 4, 34 * s, 9 * s, 0.18);
  ctx.fillStyle = '#6b4423';
  ctx.fillRect(x - 4 * s, y - 26 * s, 8 * s, 28 * s);
  const layers = [
    { dx: -16, dy: -38, r: 20, c: dusk ? '#4a6b2f' : '#5da244' },
    { dx: 14, dy: -40, r: 19, c: dusk ? '#42612b' : '#54963c' },
    { dx: 0, dy: -52, r: 22, c: dusk ? '#557636' : '#6cb84e' },
  ];
  for (const L of layers) {
    const g = ctx.createRadialGradient(x + L.dx * s - 5, y + L.dy * s - 6, 2, x + L.dx * s, y + L.dy * s, L.r * s);
    g.addColorStop(0, '#a5d67e');
    g.addColorStop(0.4, L.c);
    g.addColorStop(1, '#2f5c22');
    ctx.fillStyle = g;
    ellipse(ctx, x + L.dx * s, y + L.dy * s, L.r * s, L.r * s * 0.85);
    ctx.fill();
  }
  const rng = createRandom(1000 + col * 7 + row * 13);
  for (let i = 0; i < 8; i++) {
    const ax = x + (rng() - 0.5) * 56 * s;
    const ay = y - 30 * s - rng() * 30 * s;
    ctx.fillStyle = '#d63a2a';
    ellipse(ctx, ax, ay, 3.5 * s, 3.5 * s);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ellipse(ctx, ax - 1, ay - 1, 1.2 * s, 1.2 * s);
    ctx.fill();
  }
}

function drawShed(ctx, farm, dusk) {
  const p = iso(0, 5);
  const x = p.x;
  const y = p.y + HH - 52;
  shadow(ctx, x, y + 56, 40, 8, 0.16);
  ctx.fillStyle = '#8a6a42';
  ctx.beginPath();
  ctx.moveTo(x - 34, y + 16);
  ctx.lineTo(x, y + 34);
  ctx.lineTo(x, y + 56);
  ctx.lineTo(x - 34, y + 38);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#a5825a';
  ctx.beginPath();
  ctx.moveTo(x + 34, y + 16);
  ctx.lineTo(x, y + 34);
  ctx.lineTo(x, y + 56);
  ctx.lineTo(x + 34, y + 38);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#4a3a28';
  ctx.beginPath();
  ctx.moveTo(x - 40, y + 18);
  ctx.lineTo(x, y - 6);
  ctx.lineTo(x + 40, y + 18);
  ctx.lineTo(x + 34, y + 16);
  ctx.lineTo(x, y - 2);
  ctx.lineTo(x - 34, y + 16);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5a4630';
  ctx.fillRect(x - 8, y + 34, 16, 22);
}

function drawHaystack(ctx, col, row, dusk) {
  const p = iso(col, row);
  const x = p.x;
  const y = p.y + HH;
  shadow(ctx, x, y + 2, 30, 8, 0.16);
  const g = ctx.createLinearGradient(x - 24, y - 44, x + 24, y);
  g.addColorStop(0, '#f2cf5e');
  g.addColorStop(0.6, '#e0aa34');
  g.addColorStop(1, '#b8860b');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x - 26, y);
  ctx.quadraticCurveTo(x - 20, y - 40, x, y - 48);
  ctx.quadraticCurveTo(x + 20, y - 40, x + 26, y);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(120,80,10,0.5)';
  ctx.lineWidth = 1.5;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(x + i * 9, y - 4);
    ctx.quadraticCurveTo(x + i * 10, y - 26, x + i * 4, y - 44);
    ctx.stroke();
  }
}

function drawLamp(ctx, col, row, dusk) {
  const p = iso(col, row);
  const x = p.x;
  const y = p.y + HH;
  if (dusk) {
    const glow = ctx.createRadialGradient(x, y - 34, 2, x, y - 34, 34);
    glow.addColorStop(0, 'rgba(255,220,120,0.55)');
    glow.addColorStop(1, 'rgba(255,220,120,0)');
    ctx.fillStyle = glow;
    ellipse(ctx, x, y - 34, 34, 34);
    ctx.fill();
  }
  ctx.fillStyle = '#2e2a26';
  ctx.fillRect(x - 2, y - 32, 4, 34);
  ctx.fillStyle = dusk ? '#ffe08a' : '#f2e2a0';
  ellipse(ctx, x, y - 36, 7, 8);
  ctx.fill();
  ctx.fillStyle = '#2e2a26';
  ellipse(ctx, x, y - 43, 5, 3);
  ctx.fill();
}

// ---- the animal pen: wooden fence, trough, cows, chickens, Barnaby ----
function fenceRail(ctx, x1, y1, x2, y2) {
  ctx.strokeStyle = '#9a7b4f';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x1, y1 - 8);
  ctx.lineTo(x2, y2 - 8);
  ctx.moveTo(x1, y1 - 16);
  ctx.lineTo(x2, y2 - 16);
  ctx.stroke();
  ctx.strokeStyle = '#7a5c38';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x1, y1 - 8);
  ctx.lineTo(x2, y2 - 8);
  ctx.stroke();
}

function fencePost(ctx, x, y) {
  ctx.fillStyle = '#8a6a42';
  ctx.fillRect(x - 3, y - 22, 6, 24);
  ctx.fillStyle = '#a5825a';
  ellipse(ctx, x, y - 22, 4, 3);
  ctx.fill();
}

function drawPen(ctx, farm, dusk) {
  // Pen corners in grid coords: (5,3) .. (7,5). Fence along two iso edges.
  const a = iso(5, 3);
  const b = iso(7, 3);
  const c = iso(7, 5);
  const d = iso(5, 5);
  const gy = (p) => p.y + HH;
  // Straw floor inside the pen.
  ctx.fillStyle = dusk ? '#a8894a' : '#d9c078';
  ctx.beginPath();
  ctx.moveTo(a.x, gy(a));
  ctx.lineTo(b.x, gy(b));
  ctx.lineTo(c.x, gy(c));
  ctx.lineTo(d.x, gy(d));
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(120,90,40,0.6)';
  ctx.lineWidth = 1;
  ctx.stroke();
  fenceRail(ctx, a.x, gy(a), b.x, gy(b));
  fenceRail(ctx, b.x, gy(b), c.x, gy(c));
  for (const [col, row] of [[5, 3], [6, 3], [7, 3], [7, 4], [7, 5]]) {
    const p = iso(col, row);
    fencePost(ctx, p.x, gy(p));
  }
  // Trough.
  const t = iso(6, 3);
  ctx.fillStyle = '#7a5c38';
  ctx.beginPath();
  ctx.moveTo(t.x - 18, gy(t) + 2);
  ctx.lineTo(t.x + 18, gy(t) + 2);
  ctx.lineTo(t.x + 14, gy(t) + 10);
  ctx.lineTo(t.x - 14, gy(t) + 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#7ec8e8';
  ctx.beginPath();
  ctx.moveTo(t.x - 15, gy(t) + 3);
  ctx.lineTo(t.x + 15, gy(t) + 3);
  ctx.lineTo(t.x + 12, gy(t) + 7);
  ctx.lineTo(t.x - 12, gy(t) + 7);
  ctx.closePath();
  ctx.fill();
}

function drawCow(ctx, x, y, s, flip, dusk) {
  shadow(ctx, x, y + 2, 26 * s, 7 * s, 0.16);
  const dir = flip ? -1 : 1;
  const g = ctx.createLinearGradient(x - 24 * s, y - 20 * s, x + 24 * s, y);
  g.addColorStop(0, '#a97a4e');
  g.addColorStop(1, '#7a5230');
  ctx.fillStyle = g;
  ellipse(ctx, x, y - 16 * s, 24 * s, 14 * s);
  ctx.fill();
  // Legs.
  ctx.fillStyle = '#6b4423';
  for (const lx of [-16, -6, 6, 16]) ctx.fillRect(x + lx * s - 2, y - 8 * s, 4 * s, 10 * s);
  // Head + muzzle + horns.
  ctx.fillStyle = '#a97a4e';
  ellipse(ctx, x + dir * 24 * s, y - 22 * s, 10 * s, 9 * s);
  ctx.fill();
  ctx.fillStyle = '#e8c9a8';
  ellipse(ctx, x + dir * 30 * s, y - 18 * s, 6 * s, 5 * s);
  ctx.fill();
  ctx.fillStyle = '#f2ede0';
  ctx.beginPath();
  ctx.moveTo(x + dir * 18 * s, y - 30 * s);
  ctx.lineTo(x + dir * 15 * s, y - 36 * s);
  ctx.lineTo(x + dir * 21 * s, y - 31 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2e2018';
  ellipse(ctx, x + dir * 27 * s, y - 24 * s, 1.8 * s, 1.8 * s);
  ctx.fill();
  // Back patch.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ellipse(ctx, x - 6 * s, y - 22 * s, 9 * s, 6 * s);
  ctx.fill();
}

function drawChicken(ctx, x, y, s, dusk) {
  shadow(ctx, x, y + 1, 9 * s, 3 * s, 0.16);
  ctx.fillStyle = '#f2ede0';
  ellipse(ctx, x, y - 7 * s, 9 * s, 8 * s);
  ctx.fill();
  ctx.fillStyle = '#e2543a';
  ellipse(ctx, x - 1 * s, y - 15 * s, 3 * s, 4 * s);
  ctx.fill();
  ctx.fillStyle = '#f2a007';
  ctx.beginPath();
  ctx.moveTo(x + 8 * s, y - 9 * s);
  ctx.lineTo(x + 13 * s, y - 7 * s);
  ctx.lineTo(x + 8 * s, y - 5 * s);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#e2543a';
  ctx.lineWidth = 1.5 * s;
  ctx.beginPath();
  ctx.moveTo(x - 3 * s, y);
  ctx.lineTo(x - 3 * s, y + 4 * s);
  ctx.moveTo(x + 3 * s, y);
  ctx.lineTo(x + 3 * s, y + 4 * s);
  ctx.stroke();
}

function drawDog(ctx, x, y, s, dusk) {
  shadow(ctx, x, y + 2, 20 * s, 6 * s, 0.16);
  ctx.fillStyle = '#8a5a2b';
  ellipse(ctx, x, y - 10 * s, 18 * s, 9 * s);
  ctx.fill();
  ctx.fillStyle = '#f2ede0';
  ellipse(ctx, x - 8 * s, y - 12 * s, 8 * s, 6 * s);
  ctx.fill();
  ctx.fillStyle = '#8a5a2b';
  ellipse(ctx, x + 17 * s, y - 16 * s, 8 * s, 7 * s);
  ctx.fill();
  ctx.fillStyle = '#8a5a2b';
  ctx.beginPath();
  ctx.moveTo(x + 12 * s, y - 22 * s);
  ctx.lineTo(x + 14 * s, y - 28 * s);
  ctx.lineTo(x + 17 * s, y - 22 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2e2018';
  ellipse(ctx, x + 20 * s, y - 17 * s, 1.5 * s, 1.5 * s);
  ctx.fill();
}

function drawScarecrow(ctx, col, row, dusk) {
  const p = iso(col, row);
  const x = p.x;
  const y = p.y + HH;
  shadow(ctx, x, y + 2, 12, 4, 0.15);
  ctx.strokeStyle = '#6b4423';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y - 34);
  ctx.moveTo(x - 14, y - 24);
  ctx.lineTo(x + 14, y - 24);
  ctx.stroke();
  ctx.fillStyle = '#c94f32';
  ctx.beginPath();
  ctx.moveTo(x - 14, y - 24);
  ctx.lineTo(x + 14, y - 24);
  ctx.lineTo(x + 10, y - 12);
  ctx.lineTo(x - 10, y - 12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f2d8a0';
  ellipse(ctx, x, y - 40, 7, 7);
  ctx.fill();
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath();
  ctx.moveTo(x - 12, y - 44);
  ctx.lineTo(x + 12, y - 44);
  ctx.lineTo(x, y - 52);
  ctx.closePath();
  ctx.fill();
}

function drawCrow(ctx, x, y, s) {
  ctx.fillStyle = '#1c1c22';
  ellipse(ctx, x, y, 9 * s, 6 * s);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - 4 * s, y - 2);
  ctx.quadraticCurveTo(x - 12 * s, y - 10 * s, x - 16 * s, y - 2);
  ctx.quadraticCurveTo(x - 8 * s, y + 2, x - 4 * s, y + 2);
  ctx.closePath();
  ctx.fill();
  ellipse(ctx, x + 9 * s, y - 3 * s, 4 * s, 4 * s);
  ctx.fill();
  ctx.fillStyle = '#f2a007';
  ctx.beginPath();
  ctx.moveTo(x + 12 * s, y - 3 * s);
  ctx.lineTo(x + 17 * s, y - 1 * s);
  ctx.lineTo(x + 12 * s, y + 1 * s);
  ctx.closePath();
  ctx.fill();
}

// ---- Maya, the keeper, straw hat and watering can in hand ----
function drawMaya(ctx, col, row, watering, dusk) {
  const p = iso(col, row);
  const x = p.x;
  const y = p.y + HH;
  shadow(ctx, x, y + 2, 14, 4, 0.2);
  // Legs (blue overalls), shirt, arms, head, straw hat.
  ctx.fillStyle = '#2e4a8a';
  ctx.fillRect(x - 7, y - 18, 6, 18);
  ctx.fillRect(x + 1, y - 18, 6, 18);
  ctx.fillStyle = '#4a8a3a';
  roundRect(ctx, x - 9, y - 32, 18, 16, 4);
  ctx.fill();
  ctx.fillStyle = '#f2c9a0';
  ellipse(ctx, x, y - 38, 7, 7);
  ctx.fill();
  ctx.fillStyle = '#f2c14e';
  ellipse(ctx, x, y - 42, 13, 4);
  ctx.fill();
  ctx.fillStyle = '#e0aa34';
  ctx.beginPath();
  ctx.moveTo(x - 6, y - 43);
  ctx.lineTo(x + 6, y - 43);
  ctx.lineTo(x + 4, y - 50);
  ctx.lineTo(x - 4, y - 50);
  ctx.closePath();
  ctx.fill();
  // Watering can in her right hand, spout tipped forward.
  ctx.fillStyle = '#3a7bd5';
  roundRect(ctx, x + 8, y - 26, 14, 10, 3);
  ctx.fill();
  ctx.strokeStyle = '#2e5da8';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(x + 20, y - 22);
  ctx.lineTo(x + 30, y - 16);
  ctx.stroke();
  if (watering) {
    ctx.fillStyle = 'rgba(90,180,240,0.8)';
    for (let i = 0; i < 5; i++) {
      ellipse(ctx, x + 32 + i * 3, y - 12 + i * 5, 2.5, 3.5);
      ctx.fill();
    }
  }
}

// ---- the right panel: orders, threat, seed pouch, basket, tools, calendar ----
function drawOrderCard(ctx, farm, o, x, y, w) {
  const crop = cropById(o.crop);
  const done = o.have >= o.count;
  roundRect(ctx, x, y, w, 54, 8);
  ctx.fillStyle = done ? '#2e5d23' : '#fbf6e8';
  ctx.fill();
  ctx.strokeStyle = done ? '#7bc043' : '#d8cba8';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = crop.leaf;
  ellipse(ctx, x + 16, y + 14, 8, 8);
  ctx.fill();
  ctx.fillStyle = done ? '#d8f2c8' : '#3a2e18';
  text(ctx, o.buyerName, x + 30, y + 18, 'bold 14px Georgia, serif', done ? '#d8f2c8' : '#3a2e18');
  text(ctx, `${o.count}× ${crop.name} — have ${o.have}`, x + 30, y + 34, '13px Georgia, serif', done ? '#b8e8a0' : '#6b5a38');
  text(ctx, `by Day ${o.deadline}`, x + 30, y + 48, '12px Georgia, serif', done ? '#b8e8a0' : '#a08a5e');
  text(ctx, done ? 'DONE · click to deliver' : `+${o.reward}c`, x + w - 12, y + 20, 'bold 15px Georgia, serif', done ? '#d8f2c8' : '#b8860b', 'right');
}

function drawRightPanel(ctx, farm, ui, dusk) {
  const x0 = 904;
  const w = 368;
  ctx.fillStyle = dusk ? '#2c2118' : '#fbf6e8';
  ctx.fillRect(x0, 46, w, 434);
  ctx.fillStyle = dusk ? '#4a3826' : '#e8dcc0';
  ctx.fillRect(x0, 46, 2, 434);
  let y = 66;
  text(ctx, `Orders — fill ${10} by Day 28`, x0 + 14, y, 'bold 15px Georgia, serif', dusk ? '#ffe9a8' : '#3a2e18');
  y += 12;
  for (let s = 0; s < farm.orders.length; s++) {
    drawOrderCard(ctx, farm, farm.orders[s], x0 + 14, y, w - 28);
    y += 54;
  }
  // Threat banner: crows tomorrow, or crows today.
  if (farm.crowsWarned || isCrowDay(farm.day)) {
    const today = isCrowDay(farm.day);
    pill(ctx, x0 + 14, y, w - 28, 30, today ? '#c0392b' : '#f2b705', '#8a6500');
    text(ctx, today ? (farm.crowsToday > 0 ? `CROW FLOCK TODAY — ${farm.crowsToday} crops eaten!` : 'CROW FLOCK TODAY — guard the ripe beds!') : 'CROWS TOMORROW — ripe beds at risk!', x0 + w / 2, y + 20, 'bold 13px Georgia, serif', today ? '#fff' : '#4a3200', 'center');
    y += 34;
  }
  // Compost meter: the unifying number, with what it buys.
  text(ctx, `Compost ${farm.compost}kg`, x0 + 14, y + 14, 'bold 14px Georgia, serif', dusk ? '#ffe9a8' : '#3a2e18');
  text(ctx, 'till 1kg · dry bed 2kg · harvest +1kg · manure +1kg', x0 + 14, y + 28, '11px Georgia, serif', dusk ? '#cbb98e' : '#8a7a58');
  roundRect(ctx, x0 + 14, y + 32, w - 28, 8, 4);
  ctx.fillStyle = dusk ? '#4a3826' : '#e0d4b8';
  ctx.fill();
  roundRect(ctx, x0 + 14, y + 32, Math.min(w - 28, (w - 28) * farm.compost / 60), 8, 4);
  ctx.fillStyle = '#8a5a2b';
  ctx.fill();
  y += 44;
  // Seed pouch.
  text(ctx, 'Seed pouch', x0 + 14, y + 12, 'bold 14px Georgia, serif', dusk ? '#ffe9a8' : '#3a2e18');
  y += 16;
  const season = seasonOf(farm.day).id;
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 4; c++) {
      const crop = CROPS[r * 4 + c];
      const bx = x0 + 14 + c * 86;
      const inSeason = crop.season === season;
      roundRect(ctx, bx, y, 80, 24, 6);
      ctx.fillStyle = inSeason ? '#e8f2d8' : '#f0e8d4';
      ctx.fill();
      ctx.strokeStyle = inSeason ? '#7bc043' : '#d8cba8';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = crop.leaf;
      ellipse(ctx, bx + 11, y + 12, 6, 6);
      ctx.fill();
      text(ctx, `${crop.name} ${farm.seeds[crop.id] ?? 0}×`, bx + 21, y + 16, '11px Georgia, serif', '#3a2e18');
    }
    y += 26;
  }
  // Harvest basket, one line.
  const basketCount = Object.values(farm.basket).reduce((a, b) => a + b, 0);
  const basketWorth = Object.entries(farm.basket).reduce((a, [id, n]) => a + n * (cropById(id)?.sell ?? 0), 0);
  text(ctx, `Basket — ${basketCount} crops · ${basketWorth}c · Milk ${farm.animals.milk} · Eggs ${farm.animals.eggs} · [B] sell [F] feed`, x0 + 14, y + 14, '12px Georgia, serif', dusk ? '#ffe9a8' : '#3a2e18');
  y += 20;
  // Tools.
  text(ctx, "Maya's tools", x0 + 14, y + 12, 'bold 14px Georgia, serif', dusk ? '#ffe9a8' : '#3a2e18');
  y += 16;
  const tools = [['Hoe', '1 till'], ['Seeds', '2 plant'], ['Watering can', '3 water · 1L'], ['Harvest', '4 pick ripe']];
  for (let i = 0; i < 4; i++) {
    const bx = x0 + 14 + i * 86;
    const active = ui.tool === ['hoe', 'seeds', 'can', 'harvest'][i];
    roundRect(ctx, bx, y, 80, 26, 6);
    ctx.fillStyle = active ? '#7bc043' : '#f0e8d4';
    ctx.fill();
    ctx.strokeStyle = active ? '#4a8a3a' : '#d8cba8';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    text(ctx, tools[i][0], bx + 40, y + 11, 'bold 11px Georgia, serif', active ? '#fff' : '#3a2e18', 'center');
    text(ctx, tools[i][1], bx + 40, y + 22, '10px Georgia, serif', active ? '#e8f2d8' : '#8a7a58', 'center');
  }
  // The season calendar lives as a strip along the farm's bottom edge
  // (drawSeasonStrip), so the panel ends here with the tools.
}

// ---- the frame: grass lawn, sky band, farm, props, panel, overlays ----
function drawSeasonStrip(ctx, farm, dusk) {
  // A thin season calendar along the farm's bottom edge, so the calendar is
  // always on screen without eating panel space.
  const y = 452;
  ctx.fillStyle = dusk ? 'rgba(44,30,20,0.85)' : 'rgba(251,246,232,0.92)';
  roundRect(ctx, 12, y, 872, 22, 8);
  ctx.fill();
  const cur = SEASONS.indexOf(seasonOf(farm.day));
  let x = 24;
  text(ctx, 'Season', x, y + 15, 'bold 12px Georgia, serif', dusk ? '#ffe9a8' : '#3a2e18');
  x += 58;
  for (let s = 0; s < 4; s++) {
    const active = s === cur;
    pill(ctx, x, y + 4, 64, 14, active ? '#7bc043' : '#e0d4b8');
    text(ctx, SEASONS[s].name, x + 32, y + 15, 'bold 11px Georgia, serif', active ? '#fff' : '#6b5a38', 'center');
    x += 72;
    for (let d = 0; d < 7; d++) {
      ctx.fillStyle = active && d < seasonDay(farm.day) ? '#4a8a3a' : '#c8b898';
      ellipse(ctx, x + d * 8, y + 11, 2.5, 2.5);
      ctx.fill();
    }
    x += 62;
  }
  text(ctx, `Day ${Math.min(farm.day, 28)}/28  •  Water ${farm.water}L in the can`, x + 8, y + 15, '12px Georgia, serif', dusk ? '#ffe9a8' : '#3a2e18');
}

export function render(ctx, farm, ui, screen, dusk, photo, fullScene) {
  ctx.clearRect(0, 0, 1280, 480);
  if (photo) {
    // Full photographic scene: the photo fills exactly the farm area
    // (x 0..896, y 46..480) — the right panel and the top bar cover the
    // rest, so no photo pixel hides behind them. The source window is the
    // left part of the 1280x480 asset, cropped to the farm area's aspect
    // ratio, which keeps the barn, the beds and the animal pen in frame.
    const sh = photo.naturalHeight || 480;
    const sw = sh * (896 / 434);
    const sx = Math.max(0, Math.min(100, (photo.naturalWidth || 1280) - sw));
    ctx.drawImage(photo, sx, 0, sw, sh, 0, 46, 896, 434);
  } else {
    // Fallback when a backdrop failed to load: the painted valley.
    const lawn = ctx.createLinearGradient(0, 46, 0, 480);
    if (dusk) {
      lawn.addColorStop(0, '#8a7a45');
      lawn.addColorStop(1, '#6b5f33');
    } else {
      lawn.addColorStop(0, '#7ab54e');
      lawn.addColorStop(1, '#5f9838');
    }
    ctx.fillStyle = lawn;
    ctx.fillRect(0, 46, 896, 434);
    const sky = ctx.createLinearGradient(0, 46, 0, 150);
    sky.addColorStop(0, dusk ? '#e8a35e' : '#cfe8f2');
    sky.addColorStop(1, dusk ? '#c98a4a' : '#bfe3f2');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 46, 896, 104);
    // A few clouds for depth.
    ctx.fillStyle = dusk ? 'rgba(255,200,140,0.5)' : 'rgba(255,255,255,0.65)';
    ellipse(ctx, 120, 78, 46, 12);
    ctx.fill();
    ellipse(ctx, 760, 66, 54, 13);
    ctx.fill();
  }
  drawTopBar(ctx, farm, dusk);
  if (!photo) drawGrass(ctx, farm, dusk);
  if (fullScene) {
    // The photograph IS the farm: beds, barn, animals and Maya are all in
    // it. Only the state markers the photo cannot know — the READY tags
    // for the beds that are ripe right now — are drawn by the code, at the
    // calibrated positions stages.js worked out from the photograph.
    if (ui.tags) for (const t of ui.tags) drawSceneTag(ctx, t);
  } else {
    drawPath(ctx, farm);
    for (let i = 0; i < farm.beds.length; i++) drawBed(ctx, farm, i, dusk);
    // Back props first (barn, trees), then the pen and the gardener.
    drawBarn(ctx, farm, dusk);
    drawAppleTree(ctx, 0, 0, 1.15, dusk);
    drawAppleTree(ctx, 6, 0, 1.0, dusk);
    drawAppleTree(ctx, 7, 1, 0.9, dusk);
    drawAppleTree(ctx, 0, 3, 0.85, dusk);
    drawShed(ctx, farm, dusk);
    drawHaystack(ctx, 6, 2, dusk);
    drawLamp(ctx, 4, 4, dusk);
    drawLamp(ctx, 3, 2, dusk);
    drawPen(ctx, farm, dusk);
    const pen = iso(6, 4);
    drawCow(ctx, pen.x - 30, pen.y + HH + 6, 1, false, dusk);
    drawCow(ctx, pen.x + 26, pen.y + HH + 14, 0.9, true, dusk);
    drawChicken(ctx, pen.x - 6, pen.y + HH + 22, 1, dusk);
    drawChicken(ctx, pen.x + 8, pen.y + HH + 26, 0.9, dusk);
    drawChicken(ctx, pen.x + 40, pen.y + HH + 20, 1, dusk);
    const dog = iso(5, 5);
    drawDog(ctx, dog.x + 10, dog.y + HH - 6, 1, dusk);
    if (farm.scarecrow) drawScarecrow(ctx, 2, 1, dusk);
    if (isCrowDay(farm.day)) {
      const rng = createRandom(farm.seed * 5 + farm.day);
      for (let i = 0; i < 5; i++) {
        drawCrow(ctx, 180 + rng() * 560, 90 + rng() * 90, 1);
      }
    }
    drawMaya(ctx, ui.mayaCol, ui.mayaRow, ui.watering, dusk);
  }
  drawRightPanel(ctx, farm, ui, dusk);
  drawSeasonStrip(ctx, farm, dusk);
  if (screen === 'title') {
    ctx.fillStyle = 'rgba(20,40,10,0.45)';
    ctx.fillRect(0, 46, 896, 434);
    text(ctx, 'Barnwood Acres', 448, 200, 'bold 52px Georgia, serif', '#ffe9a8', 'center');
    text(ctx, 'Maya keeps the valley farm — 10 orders in 28 days, crows on the wing', 448, 238, '18px Georgia, serif', '#e8f2d8', 'center');
    pill(ctx, 348, 262, 200, 40, '#7bc043', '#4a8a3a');
    text(ctx, 'Press Space to play', 448, 288, 'bold 16px Georgia, serif', '#fff', 'center');
  }
  if (screen === 'end') {
    ctx.fillStyle = 'rgba(20,30,10,0.55)';
    ctx.fillRect(0, 46, 896, 434);
    const grade = farm.ordersDone >= 10 ? 'S' : farm.ordersDone >= 7 ? 'A' : farm.ordersDone >= 4 ? 'B' : 'C';
    text(ctx, `Season over — Grade ${grade}`, 448, 190, 'bold 44px Georgia, serif', '#ffe9a8', 'center');
    text(ctx, `${farm.ordersDone}/10 orders  •  ${farm.harvested} crops harvested  •  ${farm.earned}c earned  •  ${farm.compost}kg compost left`, 448, 232, '17px Georgia, serif', '#e8f2d8', 'center');
    text(ctx, 'Press R to play again', 448, 266, '15px Georgia, serif', '#cbb98e', 'center');
  }
}
