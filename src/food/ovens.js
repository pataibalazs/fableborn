// The ovens of the bakery: one large oven of bricks that grows with every purchase, two mouths wide and three high.
// Measured from the top of the whole picture.
const OVEN_COLUMNS = [44, 80]; // the middle of each
const OVEN_STOREYS = [{ floor: 77, top: 55 }, { floor: 53, top: 31 }, { floor: 29, top: 7 }];
const OVEN_ORDER = [[1, 0], [0, 0], [1, 1], [0, 1], [1, 2], [0, 2]]; // [column, storey], as they are bought
const OVEN_LOAVES = [[-2], [-9]]; // where the loaf lies in every other one, from the middle
const OVEN_LOAVES_IN_THE_END = [-11, 0]; // there is no room for a seventh oven, so the last purchase puts two loaves into each
const OVEN_FOOT = 94;
const OVEN_HALF = 18;
const OVEN_CHIMNEY = { x: 73, width: 14, height: 60 };
const OVEN_BRICK = { long: 8, course: 4 };
const OVEN_COLORS = {
  usual: '#94614a', dark: '#835342', light: '#aa7657', edge: '#c4936a', gap: '#56323a', // the bricks
  arch: '#dcc6a4', archDark: '#967774',
};
const OVEN_MOUTH_COLORS = [[0.3, '#3a1226'], [0.55, '#5e1c2a'], [0.8, '#8f2f2a'], [1, '#c4502c']]; // [down to this share, color]
const OVEN_FLAMES = [4, 7, 5, 9, 6, 10, 5, 8, 6]; // the height of each tongue
const OVEN_FLAME_ROOM = 11; // they never leave the mouth
const OVEN_LOAF_ROWS = ['..LLLLLL..', '.LwLLwLLwL.', 'LLLwLLwLLLl', 'dllllllllld', '.ddddddddd.'];

const ovensOf = (count) => OVEN_ORDER.slice(0, count);
const storeysOf = (count, column) => ovensOf(count).filter(([own]) => own === column).length;

// The rows of an opening with a round top.
function drawArch(layer, { middle, floor, width, height }, colorAt) {
  const round = Math.min(width / 2, height * 0.62);
  for (let row = 0; row < height; row += 1) {
    const above = Math.max(0, round - row - 0.5) / round;
    const half = Math.round((width / 2) * Math.sqrt(1 - above * above));
    layer.rect(middle - half, floor - height + row, half * 2, 1, colorAt(row / height));
  }
}

function drawBrickRows(part, { x, y, width, height }) {
  const { long, course } = OVEN_BRICK;
  const { usual, dark, light, edge, gap } = OVEN_COLORS;
  const right = x + width;
  part.rect(x, y, width, height, gap);
  for (let top = y; top < y + height; top += course) {
    const isShifted = ((top - y) / course) % 2 === 1;
    for (let start = isShifted ? x - long / 2 : x; start < right; start += long) {
      const from = Math.max(start, x);
      const wide = Math.min(start + long - 1, right) - from;
      const high = Math.min(course - 1, y + height - top);
      const kind = noiseAt(start, top, 3);
      const isLight = kind > 0.8;
      const plain = kind > 0.25 ? usual : dark;
      part.rect(from, top, wide, high, isLight ? light : plain);
      if (isLight) part.rect(from, top, wide, 1, edge);
    }
  }
}

function drawOvenBody(part, column, storeys, trim) {
  const { stone } = PALETTE;
  const { top } = OVEN_STOREYS[storeys - 1];
  const x = OVEN_COLUMNS[column] - OVEN_HALF;
  const width = OVEN_HALF * 2;
  drawBrickRows(part, { x, y: top + 3, width, height: OVEN_FOOT - top - 3 });
  part.rect(x, top, width, 3, trim.light);
  part.rect(x, top + 2, width, 1, trim.dark);
  part.rect(x, OVEN_FOOT - 4, width, 4, stone[1]);
  part.rect(x, OVEN_FOOT - 4, width, 1, stone[2]);
}

const ovenMouthColor = (share) => OVEN_MOUTH_COLORS.find(([to]) => share < to)[1];

function drawOvenMouth(layer, [column, storey], trim) {
  const middle = OVEN_COLUMNS[column];
  const { floor } = OVEN_STOREYS[storey];
  const joints = 8;
  layer.outlined((part) => drawArch(part, { middle, floor, width: 30, height: 18 }, () => trim.light));
  for (let joint = 0; joint <= joints; joint += 1) {
    const angle = Math.PI * (joint / joints);
    const right = Math.cos(angle);
    const up = Math.sin(angle);
    const center = { x: middle - 0.5, y: floor - 8 };
    layer.line(Math.round(center.x + right * 12), Math.round(center.y - up * 7), Math.round(center.x + right * 15), Math.round(center.y - up * 10), trim.dark);
  }
  drawArch(layer, { middle, floor, width: 24, height: 15 }, () => OUTLINE);
  drawArch(layer, { middle, floor, width: 22, height: 14 }, ovenMouthColor);
  layer.outlined((part) => {
    part.rect(middle - 16, floor, 32, 3, trim.light);
    part.rect(middle - 16, floor + 2, 32, 1, trim.dark);
  });
}

function drawOvens(layer, count) {
  const { arch: light, archDark: dark } = OVEN_COLORS;
  const trim = { light, dark };
  const { x, width, height } = OVEN_CHIMNEY;
  layer.outlined((part) => drawBrickRows(part, { x, y: 0, width, height }));
  layer.outlined((part) => {
    OVEN_COLUMNS.forEach((middle, column) => {
      const storeys = storeysOf(count, column);
      if (storeys > 0) drawOvenBody(part, column, storeys, trim);
    });
  });
  ovensOf(count).forEach((place) => drawOvenMouth(layer, place, trim));
}

function ovenLoaves(count, number) {
  const hasEverything = count > OVEN_ORDER.length;
  return hasEverything ? OVEN_LOAVES_IN_THE_END : OVEN_LOAVES[number % 2];
}

// The fire in the ovens with the bread in front of it, one of two pictures.
function drawOvenFire(count, step) {
  const layer = new PixelLayer(VIEW.width, PLACE_HEIGHT);
  ovensOf(count).forEach(([column, storey], number) => {
    const middle = OVEN_COLUMNS[column];
    const { floor } = OVEN_STOREYS[storey];
    const left = middle - OVEN_FLAMES.length;
    OVEN_FLAMES.forEach((_, index) => {
      const usual = OVEN_FLAMES[(index + number * 3) % OVEN_FLAMES.length];
      const fromSide = Math.min(index, OVEN_FLAMES.length - 1 - index);
      const flicker = ((index + step + number) % 2) * 2;
      const high = Math.min(usual + flicker, 5 + fromSide * 2, OVEN_FLAME_ROOM);
      const x = left + index * 2;
      const core = Math.max(2, high - 5);
      layer.rect(x, floor - high, 2, high, '#e9573e');
      layer.rect(x, floor - high + 2, 2, high - 2, '#ff9a3c');
      layer.rect(x, floor - core, 2, core, '#ffe27a');
    });
    ovenLoaves(count, number).forEach((from) => layer.map(OVEN_LOAF_ROWS, BREAD_INKS, middle + from, floor - 5));
  });
  return layer;
}
