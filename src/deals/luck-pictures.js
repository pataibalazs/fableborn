// What came of a yes that was left to luck, one picture for each outcome that the king has chosen, and the graves of those whom
// Coughing Carl has made ill. The table is in outcome-pictures.js, the brushes are in pictures.js.

// ---- brushes
function drawLuckNight(layer, moonX = null) {
  drawEveningOutside(layer);
  if (moonX !== null) drawPictureMoon(layer, moonX, 10, 6);
}

function fillLuckEllipse(layer, centerX, centerY, halfWide, halfTall, color) {
  for (let row = -halfTall; row <= halfTall; row += 1) {
    const share = row / (halfTall + 0.5);
    const half = Math.round(halfWide * Math.sqrt(1 - share * share));
    layer.rect(centerX - half, centerY + row, half * 2 + 1, 1, color);
  }
}

// Coins in rows, each row a little wider than the one above. "halves" has half the width of every row, from the top.
function drawLuckHeap(layer, centerX, bottom, halves) {
  const { gold } = PALETTE;
  const coinHeight = 2;
  const top = bottom - halves.length * coinHeight;
  layer.outlined((part) => halves.forEach((half, row) => {
    const y = top + row * coinHeight;
    const shift = Math.floor(noiseAt(row, 7) * 5);
    part.rect(centerX - half, y, half * 2, coinHeight, gold[2]);
    for (let x = centerX - half - shift; x < centerX + half; x += 5) {
      const left = Math.max(x, centerX - half);
      const right = Math.min(x + 4, centerX + half);
      if (right <= left) continue;
      const isLit = noiseAt(x, y) > 0.72;
      part.rect(left, y, right - left, 1, isLit ? gold[4] : gold[3]);
      part.rect(left, y + 1, right - left, 1, gold[2]);
    }
  }));
}

function drawLuckCup(layer, x, floor) {
  const { gold, wood } = PALETTE;
  layer.outlined((part) => {
    part.rect(x - 5, floor - 12, 11, 2, gold[3]);
    part.rect(x - 4, floor - 10, 9, 3, gold[3]);
    part.rect(x - 3, floor - 7, 7, 1, gold[2]);
    part.rect(x - 1, floor - 6, 3, 2, gold[2]);
    part.rect(x - 3, floor - 4, 7, 1, gold[3]);
    part.rect(x - 3, floor - 3, 7, 3, wood[2]);
    part.rect(x + 3, floor - 11, 2, 4, gold[1]);
    part.rect(x - 3, floor - 11, 1, 4, gold[4]);
    [x - 7, x + 7].forEach((handle) => part.rect(handle, floor - 11, 1, 3, gold[2]));
    [x - 6, x + 6].forEach((handle) => part.rect(handle, floor - 8, 1, 1, gold[2]));
  });
}

const LUCK_DIGITS = { 1: ['.1.', '11.', '.1.', '.1.', '111'], 2: ['11.', '..1', '.1.', '1..', '111'], 3: ['11.', '..1', '.1.', '..1', '11.'] };

function drawLuckStep(layer, { x, top, wide, digit }) {
  const { plaster, wood } = PALETTE;
  const floor = DEAL_PICTURE.ground + 2;
  layer.outlined((part) => {
    part.rect(x, top, wide, floor - top, plaster[2]);
    part.rect(x, top, wide, 2, plaster[4]);
    part.rect(x + wide - 2, top + 2, 2, floor - top - 2, plaster[1]);
  });
  const middle = x + Math.floor(wide / 2) - 1;
  layer.map(LUCK_DIGITS[digit], { 1: wood[1] }, middle, top + 4);
}

function drawLuckFirework(layer, x, y, ramp) {
  const rays = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]];
  rays.forEach(([right, down]) => {
    const isSlanted = right !== 0 && down !== 0;
    const [near, far] = isSlanted ? [2, 4] : [3, 6];
    layer.line(x + right * near, y + down * near, x + right * (far - 1), y + down * (far - 1), ramp[3]);
    layer.dot(x + right * far, y + down * far, ramp[4]);
  });
}

// ---- Granny Turbo
// The best three of a race. "left" is where the step of the second begins, "wides" are the widths of the steps from left to right.
// Whoever has won is drawn afterwards.
function drawLuckPodium(layer, { left, wides }) {
  const [second, , third] = TOWNSPEOPLE;
  const [secondWide, firstWide, thirdWide] = wides;
  const firstX = left + secondWide;
  const thirdX = firstX + firstWide;
  putFigure(layer, second, left + Math.floor(secondWide / 2), 36);
  putFigure(layer, third, thirdX + Math.floor(thirdWide / 2), 38, { isFlipped: true });
  drawLuckStep(layer, { x: left, top: 37, wide: secondWide, digit: 2 });
  drawLuckStep(layer, { x: thirdX, top: 39, wide: thirdWide, digit: 3 });
  drawLuckStep(layer, { x: firstX, top: 26, wide: firstWide, digit: 1 });
}

function drawLuckRecordStep(layer, { look }) {
  const { red, blue } = PALETTE;
  drawLuckNight(layer);
  drawLuckFirework(layer, 7, 8, red);
  drawLuckFirework(layer, 89, 9, blue);
  drawLuckPodium(layer, { left: 8, wides: [21, 40, 20] });
  putFigure(layer, look, 46, 25);
  drawLuckCup(layer, 62, 26);
}

// Granny Turbo, sad: she looks down, and her scarf has slipped so far that her mouth can be seen.
function putLuckSadGranny(layer, look, x, floor = DEAL_PICTURE.ground) {
  const { white, blue, grey, skin } = PALETTE;
  putFigure(layer, look, x, floor);
  const lenses = [x - 2, x + 2];
  lenses.forEach((left) => {
    layer.rect(left, floor - 14, 3, 3, white[4]);
    layer.rect(left + 1, floor - 13, 1, 2, OUTLINE);
  });
  layer.rect(x - 4, floor - 11, 9, 2, skin[3]);
  layer.rect(x, floor - 11, 3, 1, skin[1]); // the corners of her mouth hang down
  [x - 1, x + 3].forEach((corner) => layer.dot(corner, floor - 10, skin[1]));
  [[x - 2, 15], [x - 1, 16], [x, 16], [x + 2, 16], [x + 3, 16], [x + 4, 15]].forEach(([brow, up]) => layer.dot(brow, floor - up, grey[0]));
  layer.rect(x - 3, floor - 11, 1, 2, blue[3]);
  layer.dot(x - 3, floor - 9, blue[4]);
}

// Others have won, and there is no step for her.
function drawLuckNoStep(layer, { look }) {
  const [, winner] = TOWNSPEOPLE;
  drawLuckNight(layer);
  drawLuckPodium(layer, { left: 28, wides: [18, 30, 18] });
  putFigure(layer, winner, 53, 25, { isSmiling: true });
  drawLuckCup(layer, 67, 26);
  putLuckSadGranny(layer, look, 15);
}

// ---- Captain Forgetbeard
// Captain Forgetbeard without his map. "holds" draws the arm and what he has found.
function luckCaptain(look, { holds, id }) {
  const { red, gold } = PALETTE;
  const front = (brush) => {
    brush(1, 10, 10, 3, red[2]);
    [[2, 3], [5, 4], [8, 3]].forEach(([x, long]) => brush(x, 13, 2, long, red[2]));
    [[2, 15], [5, 16], [8, 15]].forEach(([x, y]) => brush(x, y, 2, 1, gold[3])); // the knots
    brush(2, 17, 8, 1, gold[2]);
    holds(brush);
  };
  return { ...look, id: `picture-${id}`, front, raised: 'right' };
}

function drawLuckArm(brush) {
  const { blue } = PALETTE;
  const { tan } = SKIN_TONES;
  brush(10, 12, 4, 2, blue[3]);
  brush(13, 11, 2, 2, tan[3]);
}

const LUCK_BOOT = [
  'mmmmm....',
  'nnnnm....',
  'nnnnm....',
  'nnnnm....',
  'nnnnnnn..',
  'nnnnnnnnk',
  'nnnnnnnkk',
  'mmmmmmmmm',
  'm.m.m.mm.',
];

const LUCK_HOLE = { x: 65, y: 48, halfWide: 15 };

// A large hole in the night, and what he has dug out of it.
function drawLuckDigging(layer) {
  const { dirt } = PALETTE;
  const { x: holeX, y: holeY, halfWide } = LUCK_HOLE;
  drawLuckNight(layer, 82);
  layer.outlined((part) => {
    fillCorners(part, [[62, 46], [73, 31], [79, 31], [94, 46]], dirt[2]);
    fillCorners(part, [[62, 46], [73, 31], [76, 31], [72, 46]], dirt[3]);
  });
  [[74, 36], [80, 40], [70, 42], [86, 43]].forEach(([x, y]) => layer.rect(x, y, 2, 1, dirt[1]));
  fillLuckEllipse(layer, holeX, holeY, halfWide + 1, 2, dirt[3]);
  fillLuckEllipse(layer, holeX, holeY, halfWide, 1, '#1a0e1c');
}

function drawLuckOldBoot(layer, { look }) {
  const { brown } = PALETTE;
  const colors = { m: brown[2], n: brown[4], k: OUTLINE };
  const captain = luckCaptain(look, { id: 'captain-with-boot', holds: (brush) => {
    drawLuckArm(brush);
    LUCK_BOOT.forEach((row, y) => [...row].forEach((letter, x) => {
      const color = colors[letter];
      if (color) brush(14 + x, 3 + y, 1, 1, color);
    }));
  } });
  drawLuckDigging(layer);
  putFigure(layer, captain, 30);
}

// The hole is full of gold, and he holds up the first coin.
function drawLuckTreasure(layer, { look }) {
  const { dirt } = PALETTE;
  const { x, y, halfWide } = LUCK_HOLE;
  const captain = luckCaptain(look, { id: 'captain-with-gold', holds: (brush) => {
    drawLuckArm(brush);
    drawPictureCoin({ rect: brush }, 13, 6);
  } });
  drawLuckDigging(layer);
  drawGlow(layer, x, y - 6, 16);
  drawLuckHeap(layer, x, y + 1, [3, 5, 7, 9, 10]);
  layer.rect(x - halfWide, y + 1, halfWide * 2 + 1, 1, dirt[3]); // the edge in front of it
  putFigure(layer, captain, 30);
}

// ---- Brock Chain
const LUCK_BOARD = { x: 38, y: 5, wide: 55, tall: 34 };

function drawLuckBoard(layer) {
  const { wood } = PALETTE;
  const { x, y, wide, tall } = LUCK_BOARD;
  layer.outlined((part) => {
    [x + 6, x + wide - 9].forEach((leg) => part.rect(leg, y + tall, 3, DEAL_PICTURE.ground - y - tall, wood[2]));
    part.rect(x, y, wide, tall, wood[3]);
  });
  layer.rect(x, y, wide, 1, wood[4]);
  layer.rect(x + 2, y + 2, wide - 4, tall - 4, '#142042');
  for (let row = 1; row < 5; row += 1) layer.rect(x + 2, y + 2 + row * 6, wide - 4, 1, '#22305c');
}

function drawLuckPath(part, points, ramp) {
  points.slice(1).forEach(([x, y], i) => {
    const [fromX, fromY] = points[i];
    part.line(fromX, fromY, x, y, ramp[3]);
    part.line(fromX, fromY + 1, x, y + 1, ramp[3]);
    part.line(fromX, fromY + 2, x, y + 2, ramp[2]);
  });
}

function drawLuckRisingChart(layer, { look }) {
  const { gold, green } = PALETTE;
  const { x, y, tall } = LUCK_BOARD;
  drawEveningRoom(layer);
  drawLuckBoard(layer);
  [2, 3, 5, 8, 12, 18, 27].forEach((high, i) => {
    layer.rect(x + 5 + i * 7, y + tall - 3 - high, 5, high, gold[3]);
    layer.rect(x + 5 + i * 7, y + tall - 3 - high, 1, high, gold[4]);
    layer.rect(x + 9 + i * 7, y + tall - 3 - high, 1, high, gold[1]);
  });
  layer.outlined((part) => {
    drawLuckPath(part, [[42, 27], [53, 23], [58, 25], [70, 13], [74, 15], [85, 5]], green);
    fillCorners(part, [[79, 2], [91, 1], [90, 13]], green[3]);
  });
  putFigure(layer, look, 16, DEAL_PICTURE.ground, { isSmiling: true });
}

// The line falls out of the board and through the floor.
function drawLuckFallingChart(layer, { look }) {
  const { red, wood } = PALETTE;
  drawEveningRoom(layer);
  drawLuckBoard(layer);
  layer.outlined((part) => fillCorners(part, [[64, 46], [82, 46], [79, 49], [84, 51], [62, 51], [66, 49]], '#1a0e1c'));
  layer.rect(66, 46, 4, 1, wood[4]);
  layer.outlined((part) => drawLuckPath(part, [[42, 13], [49, 8], [54, 14], [60, 11], [67, 27], [70, 24], [74, 48]], red));
  putFigure(layer, luckBrockWithoutCoin(look), 19);
}

// When the gold is gone, the large coin in his hand is gone, too: whatever his look draws right of the arm is left out.
function luckBrockWithoutCoin(look) {
  const coinStart = 13;
  const front = (brush, pose) => {
    const brushWithoutCoin = (x, ...rest) => {
      if (x < coinStart) brush(x, ...rest);
    };
    look.front(brushWithoutCoin, pose);
  };
  return { ...look, id: 'picture-brock-without-coin', front };
}

// ---- Coughing Carl
function drawLuckCandle(layer, x, floor) {
  const { gold, white } = PALETTE;
  drawGlow(layer, x, floor - 3, 6);
  layer.rect(x, floor - 2, 1, 2, white[4]);
  layer.dot(x, floor - 3, gold[4]);
}

// "size" is the height of the stone.
function drawLuckGrave(layer, x, floor, size, hasCandle) {
  const { stone } = PALETTE;
  const wide = Math.round(size * 0.7);
  layer.outlined((part) => {
    part.rect(x, floor - size + 1, wide, size - 1, stone[3]);
    part.rect(x + 1, floor - size, wide - 2, 1, stone[3]);
    part.rect(x + wide - 1, floor - size + 2, 1, size - 2, stone[2]);
  });
  const middle = x + Math.floor(wide / 2);
  layer.rect(middle, floor - size + 2, 1, Math.round(size * 0.5), stone[1]);
  layer.rect(middle - 1, floor - size + 3, 3, 1, stone[1]);
  if (hasCandle) drawLuckCandle(layer, x + wide + 2, floor);
}

// Many new graves on the hill, with candles.
function drawLuckGraves(layer, { look }) {
  const { grass } = PALETTE;
  drawLuckNight(layer, 57);
  fillLuckEllipse(layer, 34, 46, 60, 16, grass[1]);
  fillLuckEllipse(layer, 34, 47, 60, 16, grass[0]);
  layer.rect(0, 47, DEAL_PICTURE.width, 5, grass[0]);
  [10, 20, 30, 40, 50].forEach((x, i) => drawLuckGrave(layer, x, 35, 6, i % 2 === 1));
  [4, 17, 30, 43, 56].forEach((x, i) => drawLuckGrave(layer, x, 48, 10, i % 2 === 0));
  putFigure(layer, look, 82, 48, { isFlipped: true, isTired: true });
}
