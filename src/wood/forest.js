// The forest behind the lumber yard and the trees that are cut there. Measured from the top of the whole picture, as in the bakery.
const FOREST = { left: -30, width: 250, ground: 82, path: 103 }; // it is wider than the room, because a phone shows another part of it
const FOREST_SKY = ['#5f9fae', '#8cc5b8', '#d3e6b4'];
const FOREST_SKY_BANDS = [{ top: 0, high: 26 }, { top: 26, high: 26 }, { top: 52, high: 32 }];
const FAR_TREES = { ink: '#74b0a8', count: 19, every: 15, wander: 5, foot: -6, high: 34, higher: 14, wide: 17, seed: 1 };
const NEAR_TREES = { ink: '#559488', count: 12, every: 24, wander: 8, foot: 1, high: 30, higher: 18, wide: 22, seed: 5 };
const FOREST_FLOOR = { tufts: 80, flowers: ['#f59bb4', '#fccb42', '#fff3cf', '#f59bb4', '#fccb42'] };
const PINES = [{ high: 68, wide: 24, bare: 17 }, { high: 61, wide: 22, bare: 17 }]; // bare: so high up nothing grows
const PINE_PICTURE = { width: 34, height: 76, foot: 75 };
const STUMP_HIGH = 6;
const NEW_TREE = { waits: 0.5, seconds: 0.75, comesOut: 0.6, tooHigh: 4 }; // the stump is alone for a moment, then the next tree jumps out of the ground
const SOIL_INKS = ['#8a5a3c', '#a46c46', '#79bd45'];
const FLYING_CHIPS = [{ side: -6, high: 9 }, { side: 5, high: 11 }, { side: 9, high: 6 }, { side: -3, high: 13 }, { side: 2, high: 8 }];

// The branches: storeys, each one wider than the one above it.
function drawPineBranches(layer, { x, foot, high, wide, trunk }, inks) {
  const storeys = Math.max(3, Math.round(high / 13));
  const crown = high - trunk;
  const tall = Math.round(crown / storeys) + 4;
  for (let storey = storeys - 1; storey >= 0; storey -= 1) {
    const top = foot - high + Math.round((crown / storeys) * storey * 0.92);
    const widest = (wide / 2) * (0.45 + 0.55 * ((storey + 1) / storeys));
    for (let row = 0; row < tall; row += 1) {
      const half = Math.max(1, Math.round(widest * ((row + 1) / tall)));
      const lit = Math.max(1, Math.round(half * 0.55));
      layer.rect(x - half, top + row, half * 2, 1, inks.usual);
      if (inks.light) layer.rect(x - half, top + row, lit, 1, inks.light);
      if (inks.shine && row % 3 === 1) layer.rect(x - half + 1, top + row, 2, 1, inks.shine);
      if (inks.dark && row >= tall - 2) layer.rect(x - half + 1, top + row, half * 2 - 1, 1, inks.dark);
    }
  }
}

function drawForestRow(layer, { ink, count, every, wander, foot, high, higher, wide, seed }) {
  for (let i = 0; i < count; i += 1) {
    const x = i * every + Math.round(noiseAt(i, seed) * wander);
    const tall = high + Math.round(noiseAt(i, seed + 1) * higher);
    const trunk = Math.round(tall * 0.2);
    const base = FOREST.ground + foot;
    layer.rect(x - 2, base - trunk - 2, 4, trunk + 2, ink);
    drawPineBranches(layer, { x, foot: base, high: tall, wide, trunk }, { usual: ink });
  }
}

// Between two colours of the sky every other pair of squares belongs to the other one.
function drawForestSky(layer) {
  FOREST_SKY_BANDS.forEach(({ top, high }, i) => layer.rect(0, top, FOREST.width, high, FOREST_SKY[i]));
  FOREST_SKY_BANDS.slice(1).forEach(({ top }, i) => {
    for (let x = 0; x < FOREST.width; x += 4) {
      layer.rect(x, top, 2, 1, FOREST_SKY[i]);
      layer.rect(x + 2, top - 1, 2, 1, FOREST_SKY[i + 1]);
    }
  });
}

function drawForestFloor(layer) {
  const { grass, dirt } = PALETTE;
  const { width, ground, path } = FOREST;
  layer.rect(0, ground - 5, width, 6, NEAR_TREES.ink);
  layer.rect(0, ground, width, PLACE_HEIGHT - ground, grass[2]);
  layer.rect(0, ground, width, 1, grass[3]);
  layer.rect(0, ground + 1, width, 2, grass[1]);
  for (let i = 0; i < FOREST_FLOOR.tufts; i += 1) {
    const x = Math.floor(noiseAt(i, 11) * width);
    const y = ground + 4 + Math.floor(noiseAt(i, 12) * 16);
    if (noiseAt(i, 13) > 0.5) layer.rect(x, y, 1, 2, grass[3]);
    else layer.rect(x, y, 3, 1, grass[1]);
  }
  for (let x = 0; x < width; x += 1) {
    const top = path + Math.round(Math.sin(x / 13) * 1.2);
    layer.rect(x, top, 1, 8, dirt[3]);
    layer.rect(x, top - 1, 1, 1, grass[1]);
    if (noiseAt(x, 3) > 0.8) layer.rect(x, top + 3, 2, 1, dirt[2]);
  }
  FOREST_FLOOR.flowers.forEach((ink, i) => {
    const x = 26 + i * 47;
    const y = PLACE_HEIGHT - 4 + (i % 2);
    layer.rect(x, y, 1, 3, grass[1]);
    layer.rect(x - 1, y - 1, 3, 1, ink);
  });
}

function drawForestPicture() {
  const layer = new PixelLayer(FOREST.width, PLACE_HEIGHT);
  drawForestSky(layer);
  drawForestRow(layer, FAR_TREES);
  drawForestRow(layer, NEAR_TREES);
  drawForestFloor(layer);
  return layer;
}

function drawPine(part, { high, wide, bare }) {
  const { wood, leaf } = PALETTE;
  const x = PINE_PICTURE.width / 2;
  const { foot } = PINE_PICTURE;
  part.rect(x - 3, foot - bare - 2, 6, bare + 2, wood[2]);
  part.rect(x - 3, foot - bare, 2, bare, wood[3]);
  [4, 9, 13].forEach((up) => part.rect(x + (up % 2), foot - up, 2, 1, wood[1]));
  drawPineBranches(part, { x, foot, high, wide, trunk: bare }, { usual: leaf[1], light: leaf[2], shine: leaf[3], dark: leaf[0] });
}

const drawForestThings = () => ({
  pines: PINES.map((pine) => outlinedThing(PINE_PICTURE.width, PINE_PICTURE.height, (part) => drawPine(part, pine))),
  stump: outlinedThing(12, 9, (part) => {
    const { wood } = PALETTE;
    part.rect(3, 2, 6, 5, wood[2]);
    part.rect(3, 2, 2, 5, wood[3]);
    part.rect(2, 6, 8, 1, wood[2]);
    part.rect(3, 1, 6, 2, wood[4]);
    part.rect(5, 1, 2, 1, wood[3]);
  }),
  log: outlinedThing(19, 8, (part) => {
    const { wood } = PALETTE;
    part.rect(1, 1, 17, 6, wood[2]);
    part.rect(1, 1, 17, 2, wood[3]);
    part.rect(6, 4, 5, 1, wood[1]);
    part.rect(14, 1, 4, 6, wood[4]);
    part.rect(15, 3, 2, 2, wood[3]);
  }),
  logEnd: outlinedThing(9, 9, (part) => {
    const { wood } = PALETTE;
    part.rect(2, 1, 5, 7, wood[4]);
    part.rect(1, 2, 7, 5, wood[4]);
    part.rect(3, 3, 3, 3, wood[3]);
    part.rect(4, 4, 1, 1, wood[2]);
    part.rect(2, 7, 5, 1, wood[2]);
  }),
});

// They are drawn when the king enters the yard for the first time.
let forestThings = null;
function forestThing(name) {
  forestThings ??= drawForestThings();
  return forestThings[name];
}

// Little pieces that jump away from a place and fall down. seconds: since they began.
function drawFlyingChips(painter, x, y, seconds, inks) {
  if (seconds < 0 || seconds >= 1) return;
  FLYING_CHIPS.forEach(({ side, high }, i) => {
    const wide = i % 2 === 1 ? 2 : 1;
    const ink = inks[i % inks.length];
    const top = y - arch(seconds) * high + seconds * 7;
    painter.rect(x + side * seconds, top, wide, 1, ink);
  });
}

// turn: how far it leans, up: how high it is above its place, cut: how many squares of the foot are missing, hidden: how many of them are
// still in the ground.
function putPine(painter, { x, y, kind }, { turn = 0, up = 0, opacity = 1, cut = 0, hidden = 0 } = {}) {
  const { context } = painter;
  const pine = forestThing('pines')[kind];
  const rows = PINE_PICTURE.foot + 1 - cut - hidden;
  if (rows < 2) return;
  const wide = pine.width * ROOM_SCALE;
  const high = rows * ROOM_SCALE;
  context.save();
  context.globalAlpha = opacity;
  context.translate(x * ROOM_SCALE, (y + CEILING_HEIGHT - cut - up) * ROOM_SCALE);
  context.rotate(turn);
  context.drawImage(pine.canvas, 0, 0, pine.width, rows, -wide / 2, -high, wide, high);
  context.restore();
}

const drawStump = (painter, { x, y }) => painter.stamp(forestThing('stump'), x - 6, y - 7);

// The next tree in the place of the stump. seconds: since the last one was gone.
function drawNewPine(painter, tree, seconds) {
  const { waits, seconds: long, comesOut, tooHigh } = NEW_TREE;
  const share = shareOf(seconds, waits, long);
  if (share === 0) {
    drawStump(painter, tree);
    return;
  }
  if (share === 1) {
    putPine(painter, tree);
    return;
  }
  const rise = slowDown(Math.min(1, share / comesOut));
  const settling = Math.max(0, (share - comesOut) / (1 - comesOut));
  const up = Math.sin(settling * Math.PI) * tooHigh;
  const hidden = Math.round((1 - rise) * PINE_PICTURE.foot);
  putPine(painter, tree, { hidden, up });
  drawFlyingChips(painter, tree.x, tree.y - 2, share * 1.4, SOIL_INKS);
  drawFlyingChips(painter, tree.x + 2, tree.y - 2, share * 1.1, SOIL_INKS);
}
