// The places of the evening pictures that have depth: the lane of the night market, the hall of the servers, the museum, the
// meadow with the houses on ropes and the house that is still loading. The brushes for figures are in pictures.js.
const LANE_STONES = ['#322c42', '#514a62', '#716a84', '#918aa0', '#b0a9b8'];
const LANE_GROUND = ['#2a2539', '#454056', '#5a546b', '#6d86b5'];
const LANE_END_STONES = ['#1f1b38', '#2c2849', '#383357', '#443f66', '#524c76'];
const SERVER_CASE = ['#141a33', '#1f2a4a', '#2d3d66', '#456090', '#7fa6cf'];
const LANE_FLOOR = 38; // how far below the eye the ground is

// X to the right and Y down from the vanishing point, both at the front; depth is how far away (0 is the front).
function cameraAt(centerX, horizon) {
  return (X, Y, depth) => {
    const size = 1 / (1 + depth);
    return [centerX + X * size, horizon + Y * size];
  };
}

const between = (from, to, share) => from + (to - from) * share;

// Everything between the first and the last edge on every row.
function fillCorners(layer, corners, color) {
  const rows = corners.map(([, y]) => y);
  const top = Math.round(Math.min(...rows));
  const bottom = Math.round(Math.max(...rows));
  for (let y = top; y < bottom; y += 1) {
    const crossings = crossingsAt(corners, y + 0.5);
    if (crossings.length < 2) continue;
    const left = Math.round(Math.min(...crossings));
    const right = Math.round(Math.max(...crossings));
    layer.rect(left, y, Math.max(1, right - left), 1, color);
  }
}

function crossingsAt(corners, height) {
  const crossings = [];
  corners.forEach(([x0, y0], i) => {
    const [x1, y1] = corners[(i + 1) % corners.length];
    const isCrossed = (y0 <= height) !== (y1 <= height);
    if (!isCrossed) return;
    const share = (height - y0) / (y1 - y0);
    crossings.push(between(x0, x1, share));
  });
  return crossings;
}

function drawGlow(layer, x, y, radius, color = '255, 196, 100', strength = 0.1) {
  for (let size = radius; size > 1; size = Math.round(size * 0.66)) fillDisc(layer, x, y, size, `rgba(${color}, ${strength})`);
}

// ---- the lane between two walls
function drawFlatWall(layer, { x, y, wide, high, ramp, long, course }) {
  for (let row = 0; row * course < high; row += 1) {
    const shift = row % 2 ? Math.floor(long / 2) : 0;
    for (let column = -1; column * long < wide; column += 1) {
      const left = Math.max(0, column * long + shift);
      const right = Math.min(wide, (column + 1) * long + shift);
      if (right <= left) continue;
      const noise = noiseAt(column + x * 3 + 11, row + 5);
      const tone = noise > 0.85 ? 3 : noise < 0.2 ? 1 : 2;
      const tall = Math.min(course, high - row * course);
      layer.rect(x + left, y + row * course, right - left, tall, ramp[1]);
      layer.rect(x + left, y + row * course, right - left - 1, tall - 1, ramp[tone]);
    }
  }
}

// A wall of stones that runs away from us, from the front to "far". X is below zero for the left one.
function drawDeepWall(layer, see, { X, far, ramp }) {
  const top = -56;
  const courses = 17;
  const [center] = see(0, 0, 0);
  const side = Math.sign(X);
  const depthAt = (x) => X / (x + 0.5 - center) - 1;
  const [nearX] = see(X, 0, 0);
  const [farX] = see(X, 0, far);
  const from = Math.max(0, Math.floor(Math.min(nearX, farX)));
  const to = Math.min(DEAL_PICTURE.width, Math.ceil(Math.max(nearX, farX)));
  for (let x = from; x < to; x += 1) {
    const depth = depthAt(x);
    const nextDepth = depthAt(x + side);
    const [, topY] = see(X, top, depth);
    const [, floorY] = see(X, LANE_FLOOR, depth);
    const courseAt = (y) => Math.floor(((y + 0.5 - topY) / (floorY - topY)) * courses);
    for (let y = Math.max(0, Math.floor(topY)); y < Math.min(DEAL_PICTURE.height, floorY); y += 1) {
      const course = courseAt(y);
      const shift = course % 2 ? 0.5 : 0;
      const stone = Math.floor(depth * 5 + shift);
      const isJoint = courseAt(y + 1) !== course || Math.floor(nextDepth * 5 + shift) !== stone;
      const noise = noiseAt(stone * 7 + 3, course * 5 + 1);
      const tone = noise > 0.86 ? 3 : noise < 0.2 ? 1 : 2;
      const fade = depth / far > 0.5 ? 1 : 0;
      const shown = (isJoint ? 1 : tone) - fade;
      layer.dot(x, y, ramp[Math.max(0, shown)]);
    }
  }
}

// Stones on the ground, smaller far away.
function drawCobbles(layer, see, { far, ramp, wide }) {
  const [centerX, horizon] = see(0, 0, 0);
  const [, farY] = see(0, LANE_FLOOR, far);
  const rowAt = (y) => Math.floor((LANE_FLOOR / (y + 0.5 - horizon) - 1) * 13);
  for (let y = Math.floor(farY); y < DEAL_PICTURE.height; y += 1) {
    const size = (y + 0.5 - horizon) / LANE_FLOOR;
    const row = rowAt(y);
    const isRowJoint = rowAt(y + 1) !== row;
    const shift = row % 2 ? 0.5 : 0;
    const columnAt = (x) => Math.floor((x + 0.5 - centerX) / size / 8 + shift);
    for (let x = 0; x < DEAL_PICTURE.width; x += 1) {
      if (Math.abs((x + 0.5 - centerX) / size) > wide) continue;
      const column = columnAt(x);
      const isJoint = isRowJoint || columnAt(x + 1) !== column;
      const tone = noiseAt(column * 3 + 40, row * 7 + 2) > 0.75 ? 2 : 1;
      layer.dot(x, y, ramp[isJoint ? 0 : tone]);
    }
  }
}

function drawLitWindow(layer, x, y, light) {
  const { stone } = PALETTE;
  layer.rect(x - 1, y - 1, 6, 7, stone[0]);
  layer.rect(x, y, 4, 5, light);
  layer.rect(x + 2, y, 1, 5, stone[0]);
  layer.rect(x, y + 2, 4, 1, stone[0]);
  layer.rect(x - 1, y + 6, 6, 1, stone[3]);
}

// The night above, and the house where the lane ends.
function drawEndOfLane(layer, see, { far, walls }) {
  const { blue, white, gold } = PALETTE;
  const [left, floorY] = see(-walls, LANE_FLOOR, far);
  const [right] = see(walls, LANE_FLOOR, far);
  const top = Math.round(floorY - 25);
  const middle = Math.round((left + right) / 2);
  layer.rect(0, 0, DEAL_PICTURE.width, DEAL_PICTURE.height, blue[0]);
  [[42, 3], [51, 1], [55, 2]].forEach(([x, y]) => layer.dot(x, y, white[2]));
  drawFlatWall(layer, { x: Math.floor(left), y: top, wide: Math.ceil(right - left) + 1, high: 26, ramp: LANE_END_STONES, long: 5, course: 3 });
  layer.rect(left - 1, top - 1, right - left + 3, 2, LANE_END_STONES[4]);
  drawLitWindow(layer, middle - 7, top + 5, gold[3]);
  drawLitWindow(layer, middle + 4, top + 5, gold[2]);
}

// A stall along a wall, from the depth "near" to the depth "far". side -1 stands at the left wall.
function drawDeepStall(layer, see, { side, wall, near, far, cloth, goods }) {
  const { wood, plaster } = PALETTE;
  const back = side * wall;
  const front = side * (wall - 15);
  const eaves = side * (wall - 19);
  const up = (height) => LANE_FLOOR - height;
  layer.outlined((part) => {
    fillCorners(part, [see(back, up(14), near), see(front, up(14), near), see(front, up(0), near), see(back, up(0), near)], wood[1]);
    fillCorners(part, [see(front, up(14), near), see(front, up(14), far), see(front, up(0), far), see(front, up(0), near)], wood[2]);
    fillCorners(part, [see(back, up(15), near), see(front, up(15), near), see(front, up(15), far), see(back, up(15), far)], wood[4]);
    fillCorners(part, [see(front, up(16), near), see(front, up(16), far), see(front, up(13), far), see(front, up(13), near)], wood[3]);
  });
  goods.forEach((ramp, i) => {
    const depth = between(far, near, (i + 0.5) / goods.length);
    const [x, y] = see(side * (wall - 8), up(16), depth);
    const size = Math.max(2, Math.round(8 / (1 + depth)));
    layer.outlined((part) => {
      part.rect(x - size / 2, y - size + 1, size, size, ramp[2]);
      part.rect(x - size / 2, y - size + 1, size, 1, ramp[4]);
    });
  });
  layer.outlined((part) => fillCorners(part, [see(back, up(52), near), see(eaves, up(36), near), see(eaves, up(32), near), see(back, up(32), near)], cloth[1]));
  layer.outlined((part) => {
    [far, near].forEach((depth) => {
      const [x, y] = see(front, up(0), depth);
      const [, topY] = see(front, up(34), depth);
      part.rect(side < 0 ? x - 1 : x, topY, 2, y - topY, wood[3]);
    });
    const stripes = 6;
    for (let i = stripes - 1; i >= 0; i -= 1) {
      const from = between(near, far, i / stripes);
      const to = between(near, far, (i + 1) / stripes);
      const isColoured = i % 2 === 0;
      fillCorners(part, [see(back, up(53), from), see(eaves, up(36), from), see(eaves, up(36), to), see(back, up(53), to)], isColoured ? cloth[3] : plaster[4]);
      fillCorners(part, [see(eaves, up(36), from), see(eaves, up(36), to), see(eaves, up(31), to), see(eaves, up(31), from)], isColoured ? cloth[2] : plaster[3]);
    }
  });
}

function drawWallLantern(layer, x, y) {
  const { stone, gold, wood } = PALETTE;
  layer.outlined((part) => {
    part.rect(x - 7, y - 4, 7, 1, stone[3]);
    part.rect(x - 1, y - 4, 1, 3, stone[3]);
  });
  drawGlow(layer, x, y + 2, 15);
  layer.outlined((part) => {
    part.rect(x - 1, y, 3, 4, gold[4]);
    part.rect(x - 1, y - 1, 3, 1, wood[1]);
  });
}

// Shady Sid sells something to somebody with a hood. He opens only one side of his coat.
function drawNightMarket(layer, { look }) {
  const { red, green, gold, blue } = PALETTE;
  const walls = 62;
  const far = 2;
  const see = cameraAt(60, 17);
  drawEndOfLane(layer, see, { far, walls });
  drawDeepWall(layer, see, { X: -walls, far, ramp: LANE_STONES });
  drawDeepWall(layer, see, { X: walls, far, ramp: LANE_STONES });
  drawCobbles(layer, see, { far, ramp: LANE_GROUND, wide: walls });
  drawDeepStall(layer, see, { side: 1, wall: walls, near: 0.75, far: 1.5, cloth: green, goods: [red, gold, blue] });
  drawDeepStall(layer, see, { side: -1, wall: walls, near: 0.9, far: 1.7, cloth: red, goods: [gold, green] });
  layer.rect(0, 0, DEAL_PICTURE.width, DEAL_PICTURE.height, 'rgba(18, 12, 48, .18)');
  drawWallLantern(layer, 10, 14);
  putFigure(layer, look, 28, 49);
  putFigure(layer, PICTURE_LOOKS['hooded-buyer'], 66, 49, { isFlipped: true });
  layer.outlined((part) => drawPictureCoin(part, 50, 34));
}

// ---- the hall of the servers
// A long row of computers that runs away from us.
function drawServerRow(layer, see, { X, far }) {
  const { green, blue, red } = PALETTE;
  const lights = [green[4], green[3], blue[4], green[4], red[3]];
  const top = -26;
  const shelves = 11;
  const [center] = see(0, 0, 0);
  const side = Math.sign(X);
  const depthAt = (x) => X / (x + 0.5 - center) - 1;
  const [nearX] = see(X, 0, 0);
  const [farX] = see(X, 0, far);
  fillCorners(layer, [see(X, top, 0), see(X, top, far), see(X, LANE_FLOOR, far), see(X, LANE_FLOOR, 0)], SERVER_CASE[2]);
  for (let x = Math.floor(Math.min(nearX, farX)); x < Math.max(nearX, farX); x += 1) {
    const depth = depthAt(x);
    if (depth < 0 || depth > far) continue;
    const [, topY] = see(X, top, depth);
    const [, floorY] = see(X, LANE_FLOOR, depth);
    const shelfTall = (floorY - topY) / shelves;
    const isEdge = Math.floor(depthAt(x + side) * 5) !== Math.floor(depth * 5);
    const place = Math.floor(depth * 26);
    for (let shelf = 0; shelf < shelves; shelf += 1) {
      const y = topY + (shelf + 0.5) * shelfTall;
      const isLit = noiseAt(place, shelf + 3) > 0.42;
      const light = lights[Math.floor(noiseAt(place, shelf) * lights.length)];
      layer.rect(x, y, 1, Math.max(1, shelfTall * 0.6), SERVER_CASE[0]);
      if (isLit && !isEdge) layer.dot(x, y, light);
    }
    if (isEdge) layer.rect(x, topY, 1, floorY - topY, SERVER_CASE[3]);
    layer.dot(x, topY, SERVER_CASE[4]);
  }
}

function drawServerFloor(layer, see, far) {
  const [, farY] = see(0, LANE_FLOOR, far);
  layer.rect(0, farY, DEAL_PICTURE.width, DEAL_PICTURE.height, '#262f52');
  for (let i = 0; i < 9; i += 1) {
    const [, y] = see(0, LANE_FLOOR, i * 0.3);
    layer.rect(0, y, DEAL_PICTURE.width, 1, '#1b2240');
  }
  for (let X = -60; X <= 60; X += 15) {
    const [x0, y0] = see(X, LANE_FLOOR, 0);
    const [x1, y1] = see(X, LANE_FLOOR, far);
    layer.line(x0, y0, x1, y1, '#1b2240');
  }
}

// What is left for the people: a flash for the electricity and a drop for the water, and next to each an almost empty bar.
function drawEmptyGauges(layer, x, y) {
  const { gold, blue, red } = PALETTE;
  layer.outlined((part) => part.rect(x, y, 24, 17, SERVER_CASE[3]));
  layer.rect(x + 1, y + 1, 22, 15, '#101a3c');
  [[4, 0, 2], [3, 1, 2], [2, 2, 4], [4, 3, 2], [3, 4, 2], [3, 5, 1]].forEach(([left, row, wide]) => layer.rect(x + left, y + 2 + row, wide, 1, gold[3]));
  [[4, 0, 1], [4, 1, 1], [3, 2, 3], [2, 3, 5], [2, 4, 5], [3, 5, 3]].forEach(([left, row, wide]) => layer.rect(x + left, y + 9 + row, wide, 1, blue[4]));
  [[3, 3], [10, 1]].forEach(([row, full]) => {
    layer.rect(x + 9, y + row, 13, 4, SERVER_CASE[4]);
    layer.rect(x + 10, y + row + 1, 11, 2, SERVER_CASE[0]);
    layer.rect(x + 10, y + row + 1, full, 2, red[3]);
  });
}

// Somebody without water and light: he sits on the floor, his bucket is empty and his lamp is dark.
function drawThirstyMan(layer, x, floor) {
  const { blue, red, wood, stone, orange } = PALETTE;
  layer.line(x + 13, floor - 1, 95, floor - 5, orange[2]); // his electricity goes to the machines
  layer.outlined((part) => {
    part.rect(x + 9, floor - 3, 5, 3, stone[2]);
    part.rect(x + 10, floor - 8, 3, 5, stone[1]);
    part.rect(x + 9, floor - 7, 5, 3, stone[1]);
  });
  drawSitter(layer, { hair: 'black', top: 'green' }, x, floor, { isFlipped: true, isTired: true });
  layer.outlined((part) => {
    part.rect(x - 22, floor - 6, 8, 6, wood[3]);
    part.rect(x - 22, floor - 6, 1, 6, wood[4]);
    part.rect(x - 19, floor - 6, 1, 6, wood[1]);
    part.rect(x - 15, floor - 6, 2, 6, wood[0]);
  });
  layer.dot(x - 12, floor - 1, blue[4]); // the last drop
  layer.rect(x - 3, floor - 11, 2, 3, red[3]); // the tongue
  layer.outlined((part) => [[-10, 20], [8, 21], [10, 15]].forEach(([right, up]) => part.rect(x + right, floor - up, 1, 2, blue[4]))); // he sweats
}

function drawServerHall(layer, { look }) {
  const { blue } = PALETTE;
  const far = 4;
  const see = cameraAt(48, 19);
  layer.rect(0, 0, DEAL_PICTURE.width, DEAL_PICTURE.height, '#0e1430');
  drawServerFloor(layer, see, far);
  for (let i = 0; i < 3; i += 1) {
    const [left, y] = see(-14, -30, i * 0.45);
    const [right] = see(14, -30, i * 0.45);
    if (y >= 0) layer.rect(left, y, right - left, 1, blue[4]);
  }
  drawServerRow(layer, see, { X: -44, far });
  drawServerRow(layer, see, { X: 44, far });
  drawEmptyGauges(layer, 36, 5);
  drawGlow(layer, 48, 18, 14, '147, 216, 246', 0.05);
  putFigure(layer, look, 25, 49, { isSmiling: true });
  drawThirstyMan(layer, 70, 49);
}

// ---- the museum of the beetles
// A beetle seen from above, with the head up.
function drawBeetleAbove(layer, x, y, ramp, { hasOneHorn, isSpotted }) {
  const { black } = PALETTE;
  layer.outlined((part) => {
    part.rect(x - 2, y - 1, 5, 5, ramp[2]);
    part.rect(x - 1, y + 4, 3, 1, ramp[2]);
    part.rect(x - 2, y - 1, 2, 3, ramp[3]);
    part.dot(x - 1, y - 1, ramp[4]);
    part.rect(x + 2, y, 1, 4, ramp[1]);
    part.rect(x - 1, y - 3, 3, 2, black[1]);
  });
  layer.rect(x, y, 1, 4, ramp[0]);
  [[-4, 0], [-4, 3], [4, 0], [4, 3]].forEach(([right, down]) => layer.dot(x + right, y + down, OUTLINE));
  if (hasOneHorn) layer.rect(x, y - 6, 1, 2, OUTLINE);
  else [-2, -1, 1, 2].forEach((right) => layer.dot(x + right, y - 5, OUTLINE));
  if (isSpotted) [[-1, 1], [1, 1], [-1, 3], [1, 3]].forEach(([right, down]) => layer.dot(x + right, y + down, black[1]));
}

function drawLitCabinet(layer, x, light, beetles) {
  const { wood } = PALETTE;
  layer.outlined((part) => part.rect(x, 2, 26, 41, wood[1]));
  layer.rect(x + 1, 3, 24, 37, wood[3]);
  layer.rect(x + 2, 4, 22, 35, light);
  [15, 27].forEach((y) => layer.rect(x + 2, y, 22, 1, wood[2]));
  beetles.forEach((ramp, i) => {
    const column = i % 2;
    const shelf = Math.floor(i / 2);
    const hasOneHorn = (shelf + column) % 2 === 1;
    drawBeetleAbove(layer, x + 7 + column * 11, 10 + shelf * 12, ramp, { hasOneHorn, isSpotted: ramp === PALETTE.red });
  });
  for (let i = 0; i < 9; i += 1) { // light on the glass
    layer.dot(x + 4 + i, 36 - i, 'rgba(255, 255, 255, .45)');
    if (i < 5) layer.dot(x + 7 + i, 36 - i, 'rgba(255, 255, 255, .3)');
  }
  fillCorners(layer, [[x + 2, 43], [x + 24, 43], [x + 29, 52], [x - 3, 52]], 'rgba(255, 233, 176, .2)');
}

// Somebody who stands with the back to us.
function drawFromBehind(layer, { hair, top }, x, floor) {
  const { skin, brown, black, [hair]: hairRamp, [top]: topRamp } = PALETTE;
  const crown = floor - 24;
  layer.outlined((part) => {
    part.rect(x - 5, crown + 5, 10, 3, skin[3]); // the ears
    part.rect(x - 4, crown + 1, 8, 9, hairRamp[2]);
    part.rect(x - 3, crown, 6, 1, hairRamp[3]);
    part.rect(x - 3, crown + 1, 3, 3, hairRamp[3]);
    part.rect(x - 2, crown + 10, 4, 1, skin[2]);
    part.rect(x - 4, crown + 11, 8, 8, topRamp[2]);
    part.rect(x - 4, crown + 11, 3, 8, topRamp[3]);
    part.rect(x - 6, crown + 12, 2, 6, topRamp[3]);
    part.rect(x + 4, crown + 12, 2, 6, topRamp[1]);
    part.rect(x - 6, crown + 18, 2, 1, skin[3]);
    part.rect(x + 4, crown + 18, 2, 1, skin[2]);
    part.rect(x - 4, floor - 5, 3, 4, brown[2]);
    part.rect(x + 1, floor - 5, 3, 4, brown[1]);
    part.rect(x - 4, floor - 1, 3, 1, black[2]);
    part.rect(x + 1, floor - 1, 3, 1, black[2]);
  });
}

function drawBeetleMuseum(layer, { look }) {
  const { green, red, blue, purple, orange, gold, teal } = PALETTE;
  layer.rect(0, 0, DEAL_PICTURE.width, DEAL_PICTURE.height, '#17142e');
  layer.rect(0, 42, DEAL_PICTURE.width, 10, '#231d3e');
  drawLitCabinet(layer, 4, '#ffe9b0', [green, red, blue, purple, orange, gold]);
  drawLitCabinet(layer, 35, '#c9f0ff', [purple, orange, gold, teal, green, red]);
  drawLitCabinet(layer, 66, '#e8d2ff', [teal, green, red, blue, purple, orange]);
  putFigure(layer, look, 82, 50, { isFlipped: true, isSmiling: true });
  drawFromBehind(layer, { hair: 'brown', top: 'blue' }, 48, 51);
}

// ---- the houses that Doctor Downside has let go up, and a neighbour
function drawFloatShadow(layer, x, y, wide) {
  layer.rect(x, y, wide, 1, 'rgba(20, 10, 40, .4)');
  layer.rect(x + 2, y + 1, wide - 4, 1, 'rgba(20, 10, 40, .4)');
}

function drawHouseOnRopes(layer, { x, y, ground, light }) {
  const { gold, brown, wood } = PALETTE;
  layer.line(x + 2, y + 9, x - 1, ground, gold[1]);
  layer.line(x + 11, y + 9, x + 14, ground, gold[1]);
  layer.outlined((part) => { // some earth came along
    part.rect(x, y + 9, 14, 2, brown[2]);
    part.rect(x + 3, y + 11, 8, 1, brown[1]);
  });
  drawSmallHouse(layer, x + 1, y, light);
  drawFloatShadow(layer, x, ground, 13);
  layer.outlined((part) => [x - 2, x + 13].forEach((peg) => part.rect(peg, ground - 2, 2, 4, wood[3])));
}

function drawFloatingHouses(layer, { look }) {
  const { grass, gold, blue, stone } = PALETTE;
  const [, neighbour] = TOWNSPEOPLE;
  drawEveningOutside(layer);
  fillCorners(layer, [[0, 40], [24, 36], [60, 38], [96, 35], [96, 52], [0, 52]], grass[1]);
  [[0, 40, 24, 36], [24, 36, 60, 38], [60, 38, 96, 35]].forEach((edge) => layer.line(...edge, grass[2]));
  drawHouseOnRopes(layer, { x: 4, y: 22, ground: 43, light: gold[3] });
  drawHouseOnRopes(layer, { x: 24, y: 10, ground: 46, light: blue[4] });
  drawHouseOnRopes(layer, { x: 41, y: 24, ground: 43, light: gold[4] });
  drawFloatShadow(layer, 60, 48, 13);
  layer.line(65, 36, 61, 45, gold[2]);
  layer.outlined((part) => {
    part.rect(58, 44, 6, 5, stone[2]);
    part.rect(58, 44, 6, 1, stone[4]);
  });
  putFigure(layer, neighbour, 65, 38, { isSmiling: true });
  putFigure(layer, look, 81, 50, { isFlipped: true });
}

// ---- the house of Glenn: the left half is there, the right half is only lines so far
function drawGlennsHouse(part, x, floor) {
  const { plaster, stone, roof, wood, gold } = PALETTE;
  const wide = 38;
  const tall = 27;
  part.rect(x, floor - tall, wide, tall, plaster[3]);
  part.rect(x, floor - 3, wide, 3, stone[2]);
  for (let row = 0; row < 11; row += 1) {
    const inset = 10 - row;
    const y = floor - tall - 11 + row;
    part.rect(x - 3 + inset, y, wide + 6 - inset * 2, 1, roof[row % 3 === 2 ? 1 : 2]);
    part.rect(x - 3 + inset, y, 4, 1, roof[3]);
  }
  part.rect(x + 4, floor - tall + 5, 8, 8, wood[2]);
  part.rect(x + 5, floor - tall + 6, 6, 6, gold[4]);
  part.rect(x + 8, floor - tall + 6, 1, 6, wood[2]);
  part.rect(x + 14, floor - 13, 9, 13, wood[2]);
  part.rect(x + 14, floor - 13, 1, 13, wood[3]);
}

function drawHalfLoadedHouse(layer, { look }) {
  const { white } = PALETTE;
  const { width, height } = DEAL_PICTURE;
  const half = 30;
  const whole = new PixelLayer(width, height);
  whole.outlined((part) => drawGlennsHouse(part, 11, 46));
  const { data } = whole.context.getImageData(0, 0, width, height);
  const isHouse = (x, y) => data[(y * width + x) * 4 + 3] > 0;
  drawEveningOutside(layer);
  layer.context.drawImage(whole.canvas, 0, 0, half, height, 0, 0, half, height);
  for (let y = 1; y < 47; y += 1) {
    for (let x = half; x < 60; x += 1) {
      if (!isHouse(x, y)) continue;
      const isEdge = !isHouse(x + 1, y) || !isHouse(x, y - 1) || !isHouse(x, y + 1);
      const isLine = (x - half) % 6 === 0 || y % 6 === 0;
      const color = isEdge ? '#c9ffff' : isLine ? '#2f8fa8' : '#142a4d';
      layer.dot(x, y, color);
    }
  }
  layer.rect(half, 6, 1, 41, white[4]);
  drawGlow(layer, half + 1, 26, 9, '79, 224, 224');
  putFigure(layer, look, 76, 50);
}
