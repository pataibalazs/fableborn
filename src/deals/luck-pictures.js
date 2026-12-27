// What came of a yes that was left to luck, one picture for each outcome, and two ideas for each of them. They are not in the game
// yet: they wait until the king has chosen, then they go into the table of outcome-pictures.js. The brushes are in pictures.js.
const LUCK_SEA = ['#16205a', '#22357c', '#3154a0'];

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

// Somebody who walks or runs.
function putLuckRunner(layer, look, x, { legs, isFlipped = false, isSmiling = false, floor = DEAL_PICTURE.ground }) {
  const pose = { ...STANDING, legs, smiling: isSmiling };
  const parts = personSprite(look, pose, isFlipped, 1);
  const whole = blankSprite();
  [parts.legs, parts.body, parts.head].forEach((part) => whole.stamp(part));
  forgetDrawings(look);
  layer.stamp(whole, x - SPRITE.footX, floor - SPRITE.footY);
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
// The goal of a race: two poles, a banner with squares, and the line on the ground.
function drawLuckGoal(layer, x) {
  const { white, red, black, blue } = PALETTE;
  const { ground } = DEAL_PICTURE;
  const wide = 30;
  const right = x + wide - 2;
  layer.outlined((part) => { // somebody has run through the ribbon, its two ends hang down
    part.line(x + 2, 26, x + 6, 31, red[3]);
    part.line(x + 2, 27, x + 6, 32, red[3]);
    part.line(x + 6, 32, x + 7, 37, red[2]);
    part.line(right - 1, 26, right - 5, 31, red[3]);
    part.line(right - 1, 27, right - 5, 32, red[3]);
    part.line(right - 5, 32, right - 6, 36, red[2]);
  });
  layer.outlined((part) => {
    [x, right].forEach((pole) => {
      part.rect(pole, 5, 2, ground - 5, blue[4]);
      part.rect(pole + 1, 5, 1, ground - 5, blue[3]);
    });
    part.rect(x - 1, 3, wide + 2, 8, white[4]);
  });
  for (let row = 0; row < 4; row += 1) {
    for (let column = 0; column < 16; column += 1) {
      const isDark = (row + column) % 2 === 0;
      if (isDark) layer.rect(x - 1 + column * 2, 3 + row * 2, 2, 2, black[1]);
    }
  }
}

function drawLuckLine(layer, x) {
  const { white, black } = PALETTE;
  for (let row = 0; row < 5; row += 1) {
    layer.rect(x - row, DEAL_PICTURE.ground - 4 + row * 2, 3, 2, row % 2 ? black[1] : white[4]);
    layer.rect(x + 3 - row, DEAL_PICTURE.ground - 4 + row * 2, 3, 2, row % 2 ? white[4] : black[1]);
  }
}

// She races on a tea tray with wheels.
function drawLuckGrannyOnTray(layer, look, x) {
  const { stone, wood, white } = PALETTE;
  const { ground } = DEAL_PICTURE;
  putFigure(layer, look, x, ground - 5);
  layer.outlined((part) => {
    part.rect(x - 13, ground - 6, 25, 2, stone[4]);
    part.rect(x - 14, ground - 7, 2, 2, stone[3]);
    part.rect(x + 11, ground - 7, 2, 2, stone[3]);
    part.rect(x - 13, ground - 4, 25, 1, stone[2]);
  });
  layer.outlined((part) => [x - 8, x + 7].forEach((wheel) => {
    fillDisc(part, wheel, ground - 1, 2, wood[3]);
    part.dot(wheel, ground - 1, white[4]);
  }));
}

function drawLuckRecordStep(layer, { look }) {
  const { red, blue } = PALETTE;
  const [second, , third] = TOWNSPEOPLE;
  drawLuckNight(layer);
  drawLuckFirework(layer, 7, 8, red);
  drawLuckFirework(layer, 89, 9, blue);
  putFigure(layer, second, 18, 36);
  putFigure(layer, third, 79, 38, { isFlipped: true });
  drawLuckStep(layer, { x: 8, top: 37, wide: 21, digit: 2 });
  drawLuckStep(layer, { x: 69, top: 39, wide: 20, digit: 3 });
  drawLuckStep(layer, { x: 29, top: 26, wide: 40, digit: 1 });
  putFigure(layer, look, 46, 25);
  drawLuckCup(layer, 62, 26);
}

function drawLuckRecordRace(layer, { look }) {
  const { white } = PALETTE;
  const [runner, , slowest] = TOWNSPEOPLE;
  drawLuckNight(layer);
  drawLuckLine(layer, 45);
  drawLuckGoal(layer, 31);
  putLuckRunner(layer, slowest, 7, { legs: 'stride' });
  putLuckRunner(layer, runner, 22, { legs: 'reach' });
  [[43, 26, 6], [40, 31, 10], [44, 36, 5]].forEach(([x, y, wide]) => layer.rect(x, y, wide, 1, white[4])); // so fast
  drawLuckGrannyOnTray(layer, look, 79);
}

const LUCK_SNAIL = [
  '....ssss.........',
  '...sSSSSs....e.e.',
  '..sSssssSs...b.b.',
  '..sSsSSsSs...bbb.',
  '..sSsssSSs..bbbk.',
  '..sSSSSSs..bbbbb.',
  '.bbsssssbbbbbbb..',
  'bbbbbbbbbbbbbb...',
];

function drawLuckSlowRace(layer, { look }) {
  const { orange, plaster } = PALETTE;
  const snail = { s: orange[3], S: orange[1], b: plaster[3], k: OUTLINE, e: plaster[4] };
  drawLuckNight(layer);
  drawLuckLine(layer, 54);
  drawLuckGoal(layer, 40);
  drawLuckGrannyOnTray(layer, look, 21);
  layer.outlined((part) => part.map(LUCK_SNAIL, snail, 74, DEAL_PICTURE.ground - 7));
}

function drawLuckWallClock(layer, x, y) {
  const { plaster, wood, red } = PALETTE;
  layer.outlined((part) => fillDisc(part, x, y, 8, wood[3]));
  fillDisc(layer, x, y, 6, plaster[4]);
  [[0, -5], [5, 0], [0, 5], [-5, 0]].forEach(([right, down]) => layer.dot(x + right, y + down, OUTLINE));
  layer.line(x, y, x, y - 4, OUTLINE);
  layer.line(x, y, x + 1, y - 3, OUTLINE);
  layer.dot(x, y, red[2]);
}

// The one who should have measured the time sleeps with his head on the table.
function drawLuckSleepingJudge(layer, { look }) {
  const { wood, white, blue, black, skin } = PALETTE;
  const judge = { hair: 'white', top: 'black', beard: 'white' };
  const small = ['zzzz', '..z.', '.z..', 'zzzz'];
  const large = ['zzzzz', '...z.', '..z..', '.z...', 'zzzzz'];
  drawEveningRoom(layer, blue);
  drawLuckWallClock(layer, 14, 14);
  layer.outlined((part) => { // his back
    fillLuckEllipse(part, 82, 31, 9, 6, black[2]);
    part.rect(79, 26, 7, 1, black[3]);
  });
  putFigure(layer, judge, 76, 46, { isFlipped: true, isTired: true });
  layer.rect(71, 27, 6, 2, skin[3]);
  [71, 75].forEach((x) => layer.rect(x, 28, 2, 1, OUTLINE)); // his eyes are shut
  layer.outlined((part) => { // his arms lie on the table
    part.rect(66, 32, 5, 2, skin[3]);
    part.rect(71, 32, 18, 2, black[2]);
    part.rect(71, 32, 18, 1, black[3]);
  });
  layer.outlined((part) => {
    part.rect(50, 34, 44, 3, wood[4]);
    part.rect(53, 37, 38, 11, wood[2]);
    part.rect(53, 37, 38, 1, wood[1]);
  });
  drawLuckCup(layer, 59, 34);
  layer.map(small, { z: white[4] }, 83, 16);
  layer.map(large, { z: white[4] }, 88, 7);
  putFigure(layer, look, 31);
}

// ---- Captain Forgetbeard
// His own look without the hat, and with something else in his hand. "holds" draws the arm and the thing.
function luckCaptain(look, { holds, id, hasSpade = false, hat = undefined }) {
  const { red, gold } = PALETTE;
  const front = (brush) => {
    brush(1, 10, 10, 3, red[2]);
    [[2, 3], [5, 4], [8, 3]].forEach(([x, long]) => brush(x, 13, 2, long, red[2]));
    [[2, 15], [5, 16], [8, 15]].forEach(([x, y]) => brush(x, y, 2, 1, gold[3])); // the knots
    brush(2, 17, 8, 1, gold[2]);
    holds(brush);
  };
  return { ...look, id: `picture-${id}`, hat, front, back: hasSpade ? look.back : undefined, raised: 'right' };
}

// He lifts his hat, and there it is.
function drawLuckUnderHat(layer, { look }) {
  const { blue, red } = PALETTE;
  const { tan } = SKIN_TONES;
  const captain = luckCaptain(look, { id: 'captain-under-hat', holds: (brush) => {
    brush(11, 9, 3, 2, blue[3]);
    brush(13, 7, 2, 3, blue[3]);
    brush(14, 3, 2, 5, blue[3]);
    brush(14, 1, 2, 2, tan[3]);
  } });
  drawLuckBeach(layer);
  layer.outlined((part) => HATS.todayTricorn((x, y, wide, tall, color) => part.rect(51 + x, 21 + y, wide, tall, color)));
  putFigure(layer, captain, 40, DEAL_PICTURE.ground, { isSmiling: true });
  drawLuckHeap(layer, 40, 24, [2, 4, 5, 6, 7]);
  layer.rect(39, 17, 2, 2, red[3]);
  layer.rect(43, 20, 2, 2, blue[4]);
  drawLuckHeap(layer, 19, 50, [4, 7, 10]);
  drawLuckHeap(layer, 66, 50, [3, 6]);
}

function drawLuckBeach(layer) {
  const { plaster, white } = PALETTE;
  drawLuckNight(layer, 82);
  layer.rect(0, 26, DEAL_PICTURE.width, 12, LUCK_SEA[1]);
  layer.rect(0, 26, DEAL_PICTURE.width, 1, LUCK_SEA[2]);
  [[70, 29, 20], [76, 32, 12], [6, 30, 10], [20, 34, 12]].forEach(([x, y, wide]) => layer.rect(x, y, wide, 1, LUCK_SEA[2]));
  layer.rect(0, 37, DEAL_PICTURE.width, 1, white[2]);
  layer.rect(0, 38, DEAL_PICTURE.width, 14, plaster[1]);
  layer.rect(0, 38, DEAL_PICTURE.width, 1, plaster[2]);
}

function drawLuckHatFullOfGold(layer, { look }) {
  const { wood, black, gold, white, red, blue } = PALETTE;
  const { tan } = SKIN_TONES;
  const captain = luckCaptain(look, { id: 'captain-with-full-hat', holds: (brush) => { brush(10, 13, 4, 2, blue[3]); brush(14, 13, 2, 2, tan[3]); } });
  drawEveningRoom(layer);
  putFigure(layer, captain, 30, DEAL_PICTURE.ground, { isSmiling: true });
  drawLuckHeap(layer, 62, 26, [3, 6, 9, 11, 12]);
  layer.outlined((part) => { // the hat stands on its head
    part.rect(46, 26, 33, 3, black[1]);
    part.rect(46, 25, 33, 1, gold[3]);
    part.rect(51, 29, 23, 4, black[1]);
    part.rect(53, 33, 19, 2, black[1]);
    part.rect(51, 29, 8, 4, black[2]);
  });
  layer.map(['.w.w.', 'wkwkw', 'wwwww', '.www.'], { w: white[4], k: OUTLINE }, 60, 29);
  layer.outlined((part) => {
    part.rect(40, 35, 46, 3, wood[4]);
    part.rect(43, 38, 4, 10, wood[2]);
    part.rect(79, 38, 4, 10, wood[2]);
  });
  layer.rect(61, 18, 2, 2, red[3]);
  layer.rect(67, 22, 2, 2, blue[4]);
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

function drawLuckHole(layer, x, y, halfWide) {
  const { dirt } = PALETTE;
  fillLuckEllipse(layer, x, y, halfWide + 1, 2, dirt[3]);
  fillLuckEllipse(layer, x, y, halfWide, 1, '#1a0e1c');
}

function drawLuckOldBoot(layer, { look }) {
  const { dirt, brown, blue } = PALETTE;
  const { tan } = SKIN_TONES;
  const colors = { m: brown[2], n: brown[4], k: OUTLINE };
  const captain = luckCaptain(look, { id: 'captain-with-boot', hasSpade: true, hat: look.hat, holds: (brush) => {
    brush(10, 12, 4, 2, blue[3]);
    brush(13, 11, 2, 2, tan[3]);
    LUCK_BOOT.forEach((row, y) => [...row].forEach((letter, x) => {
      const color = colors[letter];
      if (color) brush(14 + x, 3 + y, 1, 1, color);
    }));
  } });
  drawLuckNight(layer, 82);
  layer.outlined((part) => { // what he has dug out
    fillCorners(part, [[62, 46], [73, 31], [79, 31], [94, 46]], dirt[2]);
    fillCorners(part, [[62, 46], [73, 31], [76, 31], [72, 46]], dirt[3]);
  });
  [[74, 36], [80, 40], [70, 42], [86, 43]].forEach(([x, y]) => layer.rect(x, y, 2, 1, dirt[1]));
  drawLuckHole(layer, 65, 48, 15);
  putFigure(layer, captain, 30);
}

function drawLuckPalm(layer, x, floor) {
  const { wood, leaf } = PALETTE;
  layer.outlined((part) => {
    [[0, 0], [0, 3], [-1, 6], [-1, 9], [-2, 12], [-3, 15]].forEach(([right, up]) => {
      part.rect(x + right, floor - up - 3, 3, 3, wood[2]);
      part.rect(x + right, floor - up - 1, 3, 1, wood[1]);
    });
  });
  const crown = [x - 2, floor - 19];
  layer.outlined((part) => [[-9, 4], [-8, -2], [-3, -5], [4, -5], [9, -1], [8, 5]].forEach(([right, down], i) => {
    const color = leaf[i % 2 ? 2 : 3];
    const [fromX, fromY] = crown;
    part.line(fromX, fromY, fromX + right, fromY + down, color);
    part.line(fromX, fromY + 1, fromX + right, fromY + down + 1, color);
    part.line(fromX, fromY - 1, fromX + Math.round(right * 0.6), fromY + Math.round(down * 0.6) - 1, color);
  }));
}

// So many holes, and the chest is on the island on the other side.
function drawLuckWrongIsland(layer, { look }) {
  const { plaster, wood, gold } = PALETTE;
  drawLuckNight(layer, 48);
  layer.rect(0, 30, DEAL_PICTURE.width, 22, LUCK_SEA[1]);
  layer.rect(0, 30, DEAL_PICTURE.width, 1, LUCK_SEA[2]);
  [[50, 34, 8], [60, 45, 12], [56, 40, 6], [78, 48, 14], [86, 43, 8]].forEach(([x, y, wide]) => layer.rect(x, y, wide, 1, LUCK_SEA[2]));
  layer.outlined((part) => {
    fillCorners(part, [[-6, 53], [0, 41], [40, 41], [54, 53]], plaster[1]);
    fillCorners(part, [[-2, 43], [0, 41], [40, 41], [42, 43]], plaster[3]);
  });
  layer.outlined((part) => {
    fillCorners(part, [[60, 39], [66, 33], [88, 33], [95, 39]], plaster[1]);
    fillCorners(part, [[64, 35], [66, 33], [88, 33], [90, 35]], plaster[3]);
  });
  drawLuckHole(layer, 8, 48, 6);
  drawLuckHole(layer, 38, 49, 7);
  drawLuckPalm(layer, 70, 35);
  layer.outlined((part) => {
    part.rect(77, 28, 12, 8, wood[2]);
    part.rect(77, 26, 12, 4, wood[4]);
    part.rect(77, 29, 12, 1, wood[1]);
    part.rect(82, 28, 2, 4, gold[3]);
  });
  putFigure(layer, look, 22, 46);
}

// ---- Brock Chain
function drawLuckGoldMountain(layer, { look }) {
  const coins = [[44, 31], [55, 36], [34, 38], [66, 42], [22, 43], [46, 43], [80, 46], [8, 47], [58, 47], [33, 47]];
  drawEveningRoom(layer, PALETTE.purple);
  putFigure(layer, look, 46, 29, { isSmiling: true });
  drawLuckHeap(layer, 48, 52, [9, 13, 17, 21, 26, 31, 36, 41, 45, 48, 48, 48]);
  layer.outlined((part) => coins.forEach(([x, y]) => drawPictureCoin(part, x, y)), PALETTE.gold[0]);
}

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

// A web in the corner of something.
function drawLuckWeb(layer, x, y, color) {
  [[14, 0], [9, 9], [0, 13]].forEach(([right, down]) => layer.line(x, y, x + right, y + down, color));
  [6, 11].forEach((size) => {
    const middle = Math.round(size * 0.35);
    layer.line(x + size, y, x + middle, y + middle, color);
    layer.line(x + middle, y + middle, x, y + size, color);
  });
}

// Nothing but a spider lives in it now.
function drawLuckEmptyChest(layer, { look }) {
  const { wood, gold, white } = PALETTE;
  drawEveningRoom(layer, PALETTE.purple);
  layer.outlined((part) => { // the lid stands open behind it
    fillCorners(part, [[46, 28], [43, 13], [48, 7], [84, 7], [89, 13], [86, 28]], wood[2]);
    fillCorners(part, [[50, 28], [47, 14], [51, 10], [81, 10], [85, 14], [82, 28]], wood[1]);
  });
  layer.outlined((part) => {
    part.rect(43, 26, 46, 8, wood[4]);
    part.rect(43, 34, 46, 14, wood[3]);
    part.rect(43, 46, 46, 2, wood[2]);
  });
  layer.rect(46, 27, 40, 6, '#1a0e1c');
  [48, 80].forEach((x) => { layer.rect(x, 34, 4, 14, gold[2]); layer.rect(x, 34, 1, 14, gold[3]); });
  layer.outlined((part) => part.rect(63, 33, 6, 6, gold[3]));
  layer.rect(65, 35, 2, 3, OUTLINE);
  drawLuckWeb(layer, 51, 11, white[1]);
  layer.line(74, 11, 74, 19, white[1]);
  layer.outlined((part) => part.rect(73, 20, 3, 3, PALETTE.black[3]));
  [[71, 19], [71, 23], [77, 19], [77, 23]].forEach(([x, y]) => layer.dot(x, y, OUTLINE));
  putFigure(layer, luckBrockWithoutCoin(look), 20);
}

// ---- Midnight Mittens
const LUCK_PURSE = [
  '....ttttt....',
  '.....ttt.....',
  '....rrrrr....',
  '...dddddDD...',
  '..dlldddddD..',
  '.dlldddddddD.',
  '.dlddgggdddD.',
  '.ddddggGdddD.',
  '.ddddgGGddDD.',
  '.dddddddddDD.',
  '..ddddddDDD..',
];
const LUCK_MOUSE = [
  '...ppp...............',
  '..gpppg..gggggg......',
  '.ggpppggggggggggg....',
  'gggggggggggggggggGG..',
  'gkkgggggggggggggggGG.',
  'pgggggggggggggggggGG.',
  '.gggGGgggggggggggGG..',
  '..pp...GGGpGGGGGpG...',
];

// A large pillow at the head of the bed, and the red blanket in front of it.
function drawLuckPillow(layer) {
  const { wood, white, red, gold, blue } = PALETTE;
  drawEveningRoom(layer, blue);
  layer.outlined((part) => {
    part.rect(29, 6, 66, 38, wood[2]);
    part.rect(27, 4, 70, 4, wood[4]);
    part.rect(34, 12, 56, 30, wood[1]);
  });
  layer.outlined((part) => {
    part.rect(0, 40, 96, 12, red[2]);
    part.rect(0, 40, 96, 2, red[3]);
  });
  layer.outlined((part) => {
    [[36, 18], [87, 18], [36, 45], [87, 45]].forEach(([x, y]) => part.rect(x, y, 2, 2, gold[3]));
    [[38, 19, 49, 27], [40, 18, 45, 29], [37, 23, 51, 19], [36, 27, 53, 11]].forEach(([x, y, wide, tall]) => part.rect(x, y, wide, tall, white[3]));
    part.rect(40, 42, 45, 5, white[2]);
    part.rect(38, 42, 49, 3, white[2]);
    part.rect(86, 24, 2, 18, white[2]);
    part.rect(43, 19, 38, 1, white[4]);
  });
}

const luckPurseColors = () => {
  const { dirt, red, gold } = PALETTE;
  return { t: dirt[4], r: red[2], d: dirt[3], l: dirt[4], D: dirt[2], g: gold[3], G: gold[1] };
};

// Water drips from the purse. It must have been in a well.
function drawLuckWetPurse(layer, { look }) {
  const { blue } = PALETTE;
  drawLuckPillow(layer);
  fillLuckEllipse(layer, 62, 36, 15, 2, blue[4]);
  fillLuckEllipse(layer, 62, 36, 12, 1, blue[3]);
  layer.outlined((part) => part.map(LUCK_PURSE, luckPurseColors(), 56, 25));
  [[52, 39, 3], [71, 39, 6], [75, 38, 3]].forEach(([x, y, long]) => layer.rect(x, y, 1, long, blue[3]));
  [[57, 32], [60, 35], [66, 33]].forEach(([x, y]) => layer.dot(x, y, blue[4]));
  putFigure(layer, look, 17, 47);
}

function drawLuckMouseGift(layer, { look }) {
  const { grey, pink, white } = PALETTE;
  drawLuckPillow(layer);
  fillLuckEllipse(layer, 62, 38, 14, 1, white[1]);
  layer.outlined((part) => {
    part.map(LUCK_MOUSE, { g: grey[3], G: grey[2], p: pink[3], k: OUTLINE }, 50, 30);
    [[70, 35], [72, 36], [74, 35], [76, 34], [78, 34]].forEach(([x, y]) => part.rect(x, y, 2, 1, pink[2]));
  });
  putFigure(layer, look, 17, 47);
}

// The bed from the front: the king lies on one pillow and looks at the other one. "drawGift" draws what lies there, before
// the blanket covers it.
function drawLuckBedOfKing(layer, look, drawGift) {
  const { wood, white, red, blue } = PALETTE;
  drawEveningRoom(layer, blue);
  layer.outlined((part) => {
    part.rect(3, 8, 74, 34, wood[2]);
    part.rect(1, 5, 78, 4, wood[4]);
    [1, 75].forEach((x) => part.rect(x, 5, 4, 45, wood[3]));
  });
  [7, 41].forEach((x) => layer.outlined((part) => {
    part.rect(x + 1, 19, 30, 20, white[2]);
    part.rect(x, 21, 32, 16, white[2]);
    part.rect(x + 1, 19, 28, 14, white[3]);
  }));
  const kingX = 14;
  const kingY = 17;
  layer.outlined((part) => part.map(KING_ROWS.slice(0, KING_HEAD_ROW_COUNT), kingColors(), kingX, kingY));
  [7, 11].forEach((column) => { // wide awake
    layer.rect(kingX + column, kingY + 7, 3, 2, white[4]);
    layer.rect(kingX + column + 2, kingY + 7, 1, 2, OUTLINE);
  });
  drawGift();
  layer.outlined((part) => {
    part.rect(5, 33, 70, 17, red[2]);
    part.rect(5, 32, 70, 4, white[4]);
    part.rect(5, 35, 70, 1, white[2]);
  });
  [22, 40, 58].forEach((x) => layer.rect(x, 38, 1, 12, red[1]));
  putFigure(layer, look, 85, 49, { isFlipped: true });
}

function drawLuckPurseForKing(layer, { look }) {
  const { blue } = PALETTE;
  drawLuckBedOfKing(layer, look, () => {
    fillLuckEllipse(layer, 57, 30, 12, 1, blue[4]);
    layer.outlined((part) => part.map(LUCK_PURSE, luckPurseColors(), 51, 20));
    [[53, 25], [60, 28], [55, 29]].forEach(([x, y]) => layer.dot(x, y, blue[4]));
  });
  fillLuckEllipse(layer, 57, 33, 9, 1, blue[4]); // the sheet is wet, too
  [[52, 34, 4], [59, 34, 7], [64, 33, 3]].forEach(([x, y, long]) => layer.rect(x, y, 1, long, blue[3]));
}

const LUCK_MOUSE_HEAD = [
  '.ggg.....ggg.',
  'gpppg...gpppg',
  'gpppggggggppg',
  '.gppgggggpgg.',
  '..ggggggggg..',
  '..gkkgggkkg..',
  '..gkkgggkkg..',
  '..ggggggggg..',
  '...ggpppgg...',
  '....ggpgg....',
  '...ggggggg...',
  '..ggggggggg..',
];

// The mouse has the other pillow.
function drawLuckMouseForKing(layer, { look }) {
  const { grey, pink } = PALETTE;
  drawLuckBedOfKing(layer, look, () => {
    layer.outlined((part) => part.map(LUCK_MOUSE_HEAD, { g: grey[3], p: pink[3], k: OUTLINE }, 51, 21));
  });
}

// ---- Coughing Carl
const LUCK_ILL_LIGHT = '150, 210, 90';

function drawLuckCandle(layer, x, floor) {
  const { gold, white } = PALETTE;
  drawGlow(layer, x, floor - 3, 6);
  layer.rect(x, floor - 2, 1, 2, white[4]);
  layer.dot(x, floor - 3, gold[4]);
}

// A house where nobody is up any more, with a white cross on the door.
function drawLuckMarkedHouse(layer, x, y) {
  const { plaster, roof, wood, white, black } = PALETTE;
  layer.outlined((part) => {
    part.rect(x, y, 20, DEAL_PICTURE.ground - 4 - y, plaster[1]);
    part.rect(x + 17, y, 3, DEAL_PICTURE.ground - 4 - y, plaster[0]);
    fillCorners(part, [[x - 2, y], [x + 4, y - 8], [x + 16, y - 8], [x + 22, y]], roof[1]);
    part.rect(x - 2, y - 1, 24, 1, roof[0]);
  });
  layer.rect(x + 2, y + 4, 5, 5, wood[1]);
  layer.rect(x + 3, y + 5, 3, 3, black[0]);
  layer.outlined((part) => part.rect(x + 10, y + 4, 6, DEAL_PICTURE.ground - 8 - y, wood[1]));
  layer.rect(x + 12, y + 6, 2, 8, white[3]);
  layer.rect(x + 11, y + 8, 4, 1, white[3]);
  drawLuckCandle(layer, x + 7, DEAL_PICTURE.ground - 2);
}

function drawLuckWell(layer, x) {
  const { stone, wood, roof, green } = PALETTE;
  const { ground } = DEAL_PICTURE;
  drawGlow(layer, x + 9, ground - 12, 13, LUCK_ILL_LIGHT, 0.09);
  layer.outlined((part) => {
    [x + 1, x + 15].forEach((post) => part.rect(post, ground - 24, 2, 15, wood[2]));
    fillCorners(part, [[x - 3, ground - 23], [x + 5, ground - 30], [x + 13, ground - 30], [x + 21, ground - 23]], roof[2]);
  });
  layer.outlined((part) => {
    part.rect(x, ground - 9, 18, 10, stone[2]);
    part.rect(x - 1, ground - 10, 20, 3, stone[3]);
    part.rect(x + 15, ground - 7, 3, 8, stone[1]);
  });
  layer.rect(x + 2, ground - 10, 14, 2, green[3]);
  [[2, -5], [9, -5], [5, -2], [12, -2]].forEach(([right, down]) => layer.rect(x + right, ground + down, 4, 1, stone[1]));
}

function drawLuckIllTown(layer, { look }) {
  drawLuckNight(layer);
  [3, 28].forEach((x) => drawLuckMarkedHouse(layer, x, 27));
  layer.rect(0, 40, DEAL_PICTURE.width, 6, `rgba(${LUCK_ILL_LIGHT}, .14)`);
  drawLuckWell(layer, 55);
  putFigure(layer, look, 84, 48, { isFlipped: true, isTired: true });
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
