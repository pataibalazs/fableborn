// The small pictures of the deals: what every deal does in the evening. One of them stands on its card before the results of
// the day, see news-cards.js, and all of them are on the page of the deals, see characters/deals.js. Every
// invention has its own.
const DEAL_PICTURE = { width: 96, height: 52, ground: 47 };
const DEAL_BUST = { width: 28, height: 23, headRow: SPRITE.footY - 29, floorRow: SPRITE.footY + 1 };
const HEAD_BELOW = ['doctor-downside']; // he floats head down
const TALLER_BY = { 'professor-oops': 6 }; // squares
const TOWNSPEOPLE = [
  { hair: 'brown', top: 'blue' }, { hair: 'gold', top: 'red', skirt: true }, { hair: 'black', top: 'green' }, { hair: 'red', top: 'purple', skirt: true },
];

function standingFigure(look, { isFlipped = false, isSmiling = false, isTired = false } = {}) {
  const pose = { ...STANDING, smiling: isSmiling, eyesClosed: isTired };
  const { legs, body, head } = personSprite(look, pose, isFlipped, 1);
  const whole = blankSprite();
  [legs, body, head].forEach((part) => whole.stamp(part));
  forgetDrawings(look);
  return whole;
}

// Head and shoulders of somebody, turned towards the words beside the picture.
function dealBust({ id, look }) {
  const { width, height, headRow, floorRow } = DEAL_BUST;
  const whole = standingFigure(look);
  const firstRow = HEAD_BELOW.includes(id) ? floorRow - height : headRow - (TALLER_BY[id] ?? 0);
  const firstColumn = SPRITE.footX - width / 2;
  const bust = new PixelLayer(width, height);
  bust.stamp(whole, -firstColumn, -firstRow);
  bust.canvas.className = 'deal-bust';
  bust.canvas.setAttribute('aria-hidden', 'true');
  return bust.canvas;
}

// ---- brushes for the pictures
function putFigure(layer, look, x, floor = DEAL_PICTURE.ground, options = {}) {
  const figure = standingFigure(look, options);
  layer.stamp(figure, x - SPRITE.footX, floor - SPRITE.footY);
}

function fillDisc(layer, centerX, centerY, radius, color) {
  for (let row = -radius; row <= radius; row += 1) {
    const half = Math.round(Math.sqrt(radius * radius + 1 - row * row));
    layer.rect(centerX - half, centerY + row, half * 2 + 1, 1, color);
  }
}

function drawEveningOutside(layer) {
  const { width, height, ground } = DEAL_PICTURE;
  const { blue, grass, white } = PALETTE;
  layer.rect(0, 0, width, 18, blue[0]);
  layer.rect(0, 18, width, 14, '#24296b');
  layer.rect(0, 32, width, height, blue[1]);
  for (let i = 0; i < 26; i += 1) {
    const x = Math.floor(noiseAt(i, 3) * width);
    const y = Math.floor(noiseAt(i, 4) * 26);
    layer.dot(x, y, i % 4 === 0 ? white[4] : white[0]);
  }
  layer.rect(0, ground - 5, width, height, grass[0]);
  layer.rect(0, ground - 5, width, 1, grass[1]);
}

function drawEveningRoom(layer, wall = PALETTE.warm) {
  const { width, height, ground } = DEAL_PICTURE;
  const { wood } = PALETTE;
  layer.rect(0, 0, width, ground - 5, wall[1]);
  for (let x = 0; x < width; x += 12) layer.rect(x, 0, 1, ground - 5, wall[0]);
  layer.rect(0, ground - 6, width, 1, wood[0]);
  layer.rect(0, ground - 5, width, height, wood[2]);
  layer.rect(0, ground - 5, width, 1, wood[3]);
  layer.rect(0, ground, width, 1, wood[1]);
}

function drawPictureMoon(layer, x, y, radius) {
  const { gold, plaster } = PALETTE;
  fillDisc(layer, x, y, radius, plaster[4]);
  fillDisc(layer, x + 2, y + 1, 1, plaster[2]);
  layer.rect(x - 3, y - 2, 2, 1, gold[4]);
}

function drawPictureCoin(part, x, y) {
  const { gold } = PALETTE;
  part.rect(x + 1, y, 3, 5, gold[3]);
  part.rect(x, y + 1, 5, 3, gold[3]);
  part.rect(x + 1, y + 1, 1, 2, gold[4]);
  part.rect(x + 3, y + 1, 1, 3, gold[1]);
}

const drawPillar = (part, x, top, bottom, ramp) => {
  part.rect(x, top, 3, bottom - top, ramp[3]);
  part.rect(x + 2, top, 1, bottom - top, ramp[2]);
};

// ---- the pictures
function drawMug(part, x, y) {
  const { gold, white } = PALETTE;
  part.rect(x, y + 1, 4, 4, gold[3]);
  part.rect(x, y, 4, 2, white[4]);
  part.rect(x + 4, y + 2, 1, 2, gold[1]);
}

// ---- the boulder hall
// Everybody on the wall is seen from behind. Hands and feet are where the holds are, measured from the middle of the hair.
const CLIMBING_POSES = [
  { hands: [[-7, -4], [7, 0]], feet: [[-5, 17], [6, 14]] },
  { hands: [[-7, 1], [6, -5]], feet: [[-7, 14], [4, 18]] },
  { hands: [[-6, -5], [8, -3]], feet: [[-3, 18], [7, 15]] },
];

function drawLimb(part, from, to, ramp) {
  const [fromX, fromY] = from;
  const [toX, toY] = to;
  part.line(fromX, fromY, toX, toY, ramp[3]);
  part.line(fromX + 1, fromY, toX + 1, toY, ramp[2]);
}

function drawClimber(layer, { hair, top, hasLongHair = false }, x, y, { hands, feet }) {
  const { skin, brown, black, gold } = PALETTE;
  const hairRamp = PALETTE[hair];
  const topRamp = PALETTE[top];
  layer.outlined((part) => {
    feet.forEach(([footX, footY], i) => {
      const hip = [x - 3 + i * 4, y + 12];
      drawLimb(part, hip, [x + footX, y + footY], brown);
      part.rect(x + footX - 1, y + footY, 4, 2, black[3]);
    });
    hands.forEach(([handX, handY], i) => {
      const shoulder = [x - 5 + i * 8, y + 7];
      drawLimb(part, shoulder, [x + handX, y + handY], topRamp);
      part.rect(x + handX, y + handY - 1, 2, 2, skin[3]);
    });
    part.rect(x - 4, y + 6, 8, 7, topRamp[3]);
    part.rect(x + 2, y + 6, 2, 7, topRamp[2]);
    part.rect(x - 2, y + 5, 4, 1, skin[2]);
    part.rect(x - 5, y + 2, 10, 2, skin[3]); // the ears
    part.rect(x - 4, y - 1, 8, 6, hairRamp[2]);
    part.rect(x - 3, y - 2, 6, 1, hairRamp[3]);
    part.rect(x - 3, y - 1, 3, 2, hairRamp[3]);
    if (hasLongHair) part.rect(x - 3, y + 5, 6, 4, hairRamp[2]);
    part.rect(x + 1, y + 10, 2, 3, gold[2]); // the bag with the chalk
  });
}

// One wall from side to side, with an edge, a steep part and a roof, and soft mats in front of it.
function drawBoulderHall(layer) {
  const { width, height } = DEAL_PICTURE;
  const { stone, wood, blue, red, gold, green, purple, white } = PALETTE;
  const colors = [red[3], blue[3], gold[3], green[3], purple[4]];
  layer.rect(0, 0, width, 41, stone[2]);
  layer.shape([[30, 0], [58, 0], [48, 41], [22, 41]], stone.map((color, i) => stone[Math.min(3, i + 1)]));
  layer.shape([[70, 0], [96, 0], [96, 41], [80, 41]], stone.map((color, i) => stone[Math.max(1, i - 1)]));
  layer.line(30, 0, 22, 41, stone[4]);
  layer.line(58, 0, 48, 41, stone[1]);
  layer.line(70, 0, 80, 41, stone[0]);
  for (let row = 0; row < 6; row += 1) {
    for (let column = 0; column < 12; column += 1) {
      const place = row * 12 + column;
      const x = column * 8 + (row % 2) * 4 + Math.floor(noiseAt(place, 5) * 3);
      const y = 3 + row * 7 + Math.floor(noiseAt(place, 6) * 3);
      const color = colors[Math.floor(noiseAt(place, 7) * colors.length)];
      layer.rect(x, y, 3, 2, color);
      layer.rect(x, y + 2, 3, 1, stone[0]);
    }
  }
  layer.rect(0, 41, width, 5, blue[2]);
  layer.rect(0, 41, width, 1, blue[4]);
  layer.rect(0, 45, width, 1, blue[0]);
  for (let x = 23; x < width; x += 24) layer.rect(x, 42, 1, 3, blue[1]);
  layer.rect(0, 46, width, height - 46, wood[2]);
  layer.rect(0, 46, width, 1, wood[3]);
  layer.rect(0, 0, width, 1, white[1]);
}

function drawMugs(part, x, y, count) {
  for (let i = 0; i < count; i += 1) drawMug(part, x + i * 8, y);
}

// Somebody who sits on the floor, with the legs to the front: the upper half of a standing figure, and new legs.
function drawSitter(layer, look, x, floor, options = {}) {
  const { brown, black } = PALETTE;
  const hips = SPRITE.footY - 6;
  const upper = new PixelLayer(SPRITE.width, hips);
  upper.stamp(standingFigure(look, options));
  layer.stamp(upper, x - SPRITE.footX, floor - 3 - hips);
  layer.outlined((part) => {
    const { isFlipped } = options;
    part.rect(isFlipped ? x - 8 : x - 4, floor - 3, 12, 3, brown[3]);
    part.rect(isFlipped ? x - 11 : x + 8, floor - 5, 3, 5, black[3]);
  });
}

// Two climb, one sits on the mat, and one has a rest and a mug and talks with the trainer.
function drawBarNight(layer) {
  const { wood, skin } = PALETTE;
  const [low, reaching] = CLIMBING_POSES;
  const [climber, otherClimber, sitter, drinker] = TOWNSPEOPLE;
  drawBoulderHall(layer);
  drawClimber(layer, climber, 32, 4, low);
  drawClimber(layer, { ...otherClimber, hasLongHair: true }, 62, 6, reaching);
  drawSitter(layer, sitter, 80, 45, { isSmiling: true });
  layer.outlined((part) => {
    part.rect(-2, 37, 16, 2, wood[4]);
    part.rect(-2, 39, 15, 9, wood[2]);
    part.rect(6, 39, 1, 9, wood[1]);
    drawMugs(part, 2, 32, 1);
  });
  putFigure(layer, drinker, 21, 50, { isSmiling: true });
  putFigure(layer, PICTURE_LOOKS['adam-wondra'], 49, 50, { isFlipped: true, isSmiling: true });
  layer.outlined((part) => {
    drawMug(part, 27, 35);
    part.rect(25, 37, 2, 2, skin[3]);
  });
}

function drawSmallHouse(layer, x, y, light) {
  const { plaster, roof } = PALETTE;
  const roofHeight = 4;
  layer.outlined((part) => {
    part.rect(x, y, 12, 9, plaster[2]);
    part.rect(x + 10, y, 2, 9, plaster[1]);
    for (let row = 0; row < roofHeight; row += 1) {
      const inset = Math.round((roofHeight - 1 - row) * 1.5);
      part.rect(x - 1 + inset, y - roofHeight + row, 14 - inset * 2, 1, row === 2 ? roof[1] : roof[2]);
    }
    part.rect(x + 3, y + 3, 3, 3, light);
  });
}

function drawHousesOnStrings(layer, { look }) {
  const { blue, wood } = PALETTE;
  const houses = [[4, 33], [22, 35], [62, 35], [80, 33]];
  drawEveningOutside(layer);
  houses.forEach(([x, y]) => layer.line(x + 6, y - 5, 48, 16, blue[4]));
  houses.forEach(([x, y]) => drawSmallHouse(layer, x, y, blue[4]));
  layer.outlined((part) => {
    part.rect(44, 40, 9, 8, wood[2]);
    part.rect(40, 38, 17, 3, wood[3]);
    part.rect(40, 38, 17, 1, wood[4]);
  });
  putFigure(layer, look, 48, 38, { isSmiling: true });
  fillDisc(layer, 48, 5, 3, blue[4]);
}

// ---- supper with a friend from another country. Behind the table it looks like there.
function drawEveningSky(layer, colors) {
  const { width } = DEAL_PICTURE;
  colors.forEach((color, i) => layer.rect(0, i * 8, width, 40, color));
}

function drawDesert(layer) {
  const { purple, orange, gold, plaster, dirt } = PALETTE;
  drawEveningSky(layer, [purple[1], purple[2], orange[1], orange[2], orange[3]]);
  fillDisc(layer, 72, 17, 7, gold[4]);
  layer.shape([[30, 28], [45, 12], [60, 28]], [dirt[2], dirt[2], dirt[3], dirt[3], dirt[4]]);
  layer.shape([[45, 12], [60, 28], [50, 28]], [dirt[1], dirt[1], dirt[2], dirt[2], dirt[2]]);
  for (let x = 0; x < DEAL_PICTURE.width; x += 1) {
    const top = 27 + Math.round(Math.sin(x / 9) * 2);
    layer.rect(x, top, 1, 30, plaster[1]);
    layer.rect(x, top, 1, 1, plaster[3]);
  }
}

function drawTeaRoom(layer) {
  const { plaster, wood, red, gold, leaf } = PALETTE;
  layer.rect(0, 0, DEAL_PICTURE.width, 52, plaster[3]);
  for (let x = 0; x < DEAL_PICTURE.width; x += 16) {
    layer.rect(x, 0, 2, 52, wood[2]);
    [8, 20, 32].forEach((y) => layer.rect(x, y, 16, 1, wood[3]));
  }
  layer.rect(0, 0, DEAL_PICTURE.width, 2, wood[1]);
  [10, 84].forEach((x) => {
    layer.rect(x + 3, 2, 1, 3, wood[0]);
    layer.outlined((part) => { part.rect(x, 5, 7, 8, red[3]); part.rect(x + 1, 6, 2, 6, gold[4]); });
  });
  layer.outlined((part) => { part.rect(81, 35, 8, 5, red[2]); part.rect(84, 28, 2, 7, wood[1]); fillDisc(part, 81, 27, 3, leaf[2]); fillDisc(part, 88, 24, 3, leaf[3]); });
}

function drawMistyHills(layer) {
  const { stone, leaf, grass, white, blue } = PALETTE;
  drawEveningSky(layer, [blue[1], stone[2], stone[3], stone[4], stone[4]]);
  layer.shape([[0, 26], [20, 8], [44, 30], [0, 40]], [leaf[0], leaf[0], leaf[1], leaf[1], leaf[2]]);
  layer.shape([[34, 34], [66, 10], [96, 26], [96, 44], [34, 44]], [leaf[0], leaf[1], leaf[1], leaf[2], leaf[2]]);
  [[6, 24], [13, 20], [27, 22], [58, 24], [66, 20], [74, 22], [84, 27]].forEach(([x, y]) => {
    layer.rect(x, y, 1, 7, leaf[0]);
    layer.rect(x - 1, y + 2, 3, 2, grass[0]);
    layer.rect(x - 2, y + 4, 5, 2, grass[0]);
  });
  [[0, 17, 40], [38, 15, 58], [10, 28, 70]].forEach(([x, y, wide]) => layer.rect(x, y, wide, 1, white[1]));
  layer.rect(0, 31, DEAL_PICTURE.width, 3, stone[4]);
  layer.rect(0, 34, DEAL_PICTURE.width, 18, grass[0]);
}

function drawHighMountains(layer) {
  const { blue, stone, white, leaf } = PALETTE;
  drawEveningSky(layer, [blue[2], blue[2], blue[3], blue[3], blue[4]]);
  [[18, 6, 22], [50, 2, 26], [80, 8, 22]].forEach(([x, top, half]) => {
    layer.shape([[x - half, 36], [x, top], [x + half, 36]], [stone[1], stone[1], stone[2], stone[2], stone[3]]);
    layer.shape([[x, top], [x + half, 36], [x + 4, 36]], [stone[0], stone[0], stone[1], stone[1], stone[1]]);
    for (let row = 0; row < 7; row += 1) layer.rect(x - Math.floor(row * 0.8), top + row, 1 + Math.floor(row * 1.4), 1, white[4]);
  });
  [[0, 27, 30], [24, 30, 40], [58, 27, 38]].forEach(([x, y, wide]) => { layer.rect(x, y, wide, 5, white[3]); layer.rect(x + 3, y - 2, wide - 8, 2, white[4]); });
  layer.rect(0, 34, DEAL_PICTURE.width, 18, leaf[2]);
}

function drawGreatPlain(layer) {
  const { red, orange, gold, grass, wood, brown, dirt } = PALETTE;
  drawEveningSky(layer, [red[1], red[2], orange[2], orange[3], gold[3]]);
  fillDisc(layer, 50, 27, 8, gold[4]);
  layer.rect(0, 29, DEAL_PICTURE.width, 23, grass[1]);
  layer.rect(0, 29, DEAL_PICTURE.width, 1, grass[2]);
  layer.outlined((part) => { // a well with a long pole
    part.rect(12, 11, 2, 21, wood[1]);
    part.line(4, 5, 21, 17, wood[2]);
    part.rect(4, 6, 1, 18, wood[2]);
    part.rect(1, 27, 8, 5, dirt[3]);
  });
  layer.outlined((part) => { // a horse, far away
    part.rect(76, 21, 12, 4, brown[2]);
    part.rect(77, 25, 10, 1, brown[2]);
    part.line(86, 22, 89, 17, brown[2]);
    part.line(87, 22, 90, 17, brown[2]);
    part.line(88, 22, 91, 17, brown[2]);
    part.rect(90, 15, 2, 3, brown[2]);
    part.rect(91, 16, 4, 2, brown[2]);
    part.line(85, 21, 89, 14, brown[0]);
    [76, 78, 85, 87].forEach((x) => part.rect(x, 25, 1, 7, brown[1]));
    part.rect(74, 21, 2, 1, brown[0]);
    part.rect(74, 22, 1, 5, brown[0]);
  });
}

const COUNTRIES = { 'desert-queen': drawDesert, 'tea-master': drawTeaRoom, highlander: drawMistyHills, 'llama-trader': drawHighMountains, hussar: drawGreatPlain };

function drawSoupWith(envoy) {
  return (layer) => {
    const { wood, white, orange } = PALETTE;
    const plates = [14, 38, 62];
    const isWithAnimal = envoy === 'llama-trader';
    COUNTRIES[envoy](layer);
    putFigure(layer, PICTURE_LOOKS['al-liance'], 30, 46, { isSmiling: true });
    putFigure(layer, PICTURE_LOOKS[`al-liance ${envoy}`], isWithAnimal ? 74 : 66, 46, { isFlipped: true, isSmiling: true });
    layer.outlined((part) => {
      part.rect(4, 40, 88, 3, wood[4]);
      part.rect(8, 43, 80, 9, wood[2]);
    });
    layer.outlined((part) => plates.forEach((x) => {
      part.rect(x, 36, 11, 2, white[4]);
      part.rect(x + 1, 38, 9, 2, white[2]);
    }));
    plates.forEach((x) => layer.rect(x + 1, 36, 9, 1, orange[3]));
  };
}

function drawMachine(part, x, y, width, height, ramp) {
  part.rect(x, y, width, height, ramp[2]);
  part.rect(x, y, width, 2, ramp[4]);
  part.rect(x + width - 3, y + 2, 3, height - 2, ramp[1]);
  [[2, 4], [width - 6, 4], [2, height - 4], [width - 6, height - 4]].forEach(([left, top]) => part.rect(x + left, y + top, 2, 2, ramp[4]));
}

function drawCoinWasher(layer, { look }) {
  const { black, stone, blue, white } = PALETTE;
  drawEveningRoom(layer);
  layer.outlined((part) => {
    part.rect(0, 34, 70, 4, black[2]);
    [4, 18, 52, 66].forEach((x) => part.rect(x, 38, 2, 8, stone[2]));
  });
  for (let x = 1; x < 70; x += 5) layer.rect(x, 35, 2, 1, black[4]);
  layer.outlined((part) => drawMachine(part, 20, 10, 24, 24, blue));
  layer.rect(26, 17, 12, 8, blue[4]);
  [[28, 19], [33, 21]].forEach(([x, y]) => layer.rect(x, y, 2, 2, white[4]));
  layer.outlined((part) => { // one goes in, and two come out
    drawPictureCoin(part, 8, 28);
    [[50, 28], [57, 28]].forEach(([x, y]) => drawPictureCoin(part, x, y));
  });
  putFigure(layer, look, 79);
}

function drawTickleEngine(layer) {
  const { purple, red, gold, white, blue } = PALETTE;
  drawEveningOutside(layer);
  const feather = (part, x, y, ramp) => {
    part.rect(x, y, 3, 8, ramp[3]);
    part.rect(x + 1, y - 2, 2, 12, ramp[4]);
    part.rect(x - 1, y + 2, 2, 5, ramp[2]);
  };
  layer.outlined((part) => {
    drawMachine(part, 35, 16, 26, 27, purple);
    part.rect(41, 9, 3, 7, gold[2]);
    part.rect(39, 7, 7, 2, gold[3]);
    part.line(35, 22, 24, 13, gold[2]);
    part.line(35, 23, 24, 14, gold[1]);
    part.line(60, 22, 72, 13, gold[2]);
    part.line(60, 23, 72, 14, gold[1]);
  });
  layer.outlined((part) => {
    fillDisc(part, 48, 30, 6, gold[3]);
    part.rect(47, 26, 2, 5, red[2]);
  });
  [[12, false], [84, true]].forEach(([x, isFlipped], i) => {
    putFigure(layer, TOWNSPEOPLE[i], x, 45, { isFlipped, isSmiling: true });
    layer.rect(x - 9, 9, 3, 1, white[4]); // they laugh
    layer.rect(x + 6, 9, 3, 1, white[4]);
    layer.rect(x - 2, 6, 1, 3, white[4]);
  });
  layer.outlined((part) => feather(part, 21, 16, red));
  layer.outlined((part) => feather(part, 72, 16, blue));
}

function drawCoinEater(layer, { look }) {
  const { green, white, red, black } = PALETTE;
  drawEveningRoom(layer);
  layer.outlined((part) => {
    drawMachine(part, 6, 6, 38, 37, green);
    part.rect(10, 43, 6, 3, green[1]);
    part.rect(34, 43, 6, 3, green[1]);
  });
  [14, 29].forEach((x) => {
    layer.rect(x, 11, 7, 6, white[4]);
    layer.rect(x + 4, 13, 3, 3, black[0]);
  });
  layer.rect(12, 21, 26, 17, black[0]);
  layer.rect(17, 33, 16, 5, red[3]);
  for (let x = 12; x < 38; x += 4) {
    layer.rect(x, 21, 3, 3, white[4]);
    layer.rect(x + 1, 24, 1, 1, white[4]);
  }
  layer.outlined((part) => [[22, 27], [40, 25], [49, 19], [55, 27], [58, 13]].forEach(([x, y]) => drawPictureCoin(part, x, y)));
  putFigure(layer, look, 81);
}

function drawToastCannon(layer, { look }) {
  const { black, wood, stone, orange } = PALETTE;
  drawEveningOutside(layer);
  drawPictureMoon(layer, 84, 10, 7);
  putFigure(layer, look, 13);
  layer.outlined((part) => {
    for (let step = 0; step < 24; step += 1) {
      const y = 38 - Math.round(step * 0.6);
      part.rect(28 + step, y - 5, 2, 10, black[2]);
      part.rect(28 + step, y - 5, 2, 2, black[4]);
    }
    part.rect(50, 17, 4, 13, stone[3]);
  });
  layer.outlined((part) => {
    fillDisc(part, 37, 41, 5, wood[3]);
    fillDisc(part, 37, 41, 1, wood[1]);
  });
  const toast = (part, x, y) => {
    part.rect(x, y, 7, 7, orange[1]);
    part.rect(x + 1, y + 1, 5, 5, orange[4]);
  };
  layer.outlined((part) => [[57, 16], [67, 9], [77, 12]].forEach(([x, y]) => toast(part, x, y)));
  [[53, 13], [55, 27], [58, 25]].forEach(([x, y]) => layer.rect(x, y, 2, 2, stone[4]));
}

function drawScreamingClock(layer) {
  const { wood, plaster, red, black, gold, blue, white, skin, brown } = PALETTE;
  drawEveningRoom(layer, PALETTE.blue);
  layer.outlined((part) => {
    part.rect(10, 3, 26, 41, wood[2]);
    part.rect(8, 2, 30, 3, wood[4]);
    part.rect(8, 42, 30, 3, wood[3]);
  });
  layer.outlined((part) => fillDisc(part, 23, 18, 11, plaster[4]));
  [[23, 8], [33, 18], [13, 18]].forEach(([x, y]) => layer.dot(x, y, black[0]));
  [18, 27].forEach((x) => layer.rect(x, 12, 2, 4, black[0]));
  layer.rect(20, 19, 7, 7, red[1]);
  layer.rect(21, 23, 5, 3, red[3]);
  layer.outlined((part) => {
    part.rect(22, 33, 1, 5, gold[2]);
    fillDisc(part, 22, 38, 2, gold[3]);
  });
  [[41, 13, 48, 8], [42, 18, 51, 18], [41, 23, 48, 28]].forEach(([x0, y0, x1, y1]) => layer.line(x0, y0, x1, y1, gold[4]));
  layer.outlined((part) => { // nobody sleeps
    part.rect(54, 20, 3, 25, wood[3]);
    part.rect(91, 28, 3, 17, wood[3]);
    part.rect(57, 36, 34, 6, wood[2]);
    part.rect(57, 29, 12, 6, white[3]);
    part.rect(67, 31, 24, 7, blue[3]);
    part.rect(67, 31, 24, 1, blue[4]);
  });
  layer.outlined((part) => {
    part.rect(58, 22, 9, 9, skin[3]);
    part.rect(58, 21, 9, 3, brown[2]);
  });
  [60, 64].forEach((x) => {
    layer.rect(x - 1, 25, 3, 3, white[4]);
    layer.dot(x, 26, black[0]);
  });
}

// "words" stand on the card when the owner of the deal has nothing to say himself.
const DEAL_PICTURES = {
  'telon-pusk': { draw: drawServerHall, words: 'The machines learned a new word today. They drank the well for it.' },
  'shady-sid': { draw: drawNightMarket, words: 'Business was good tonight. Nobody has seen anything.' },
  'adam-wondra': { draw: drawBarNight, words: 'A full wall and a full bar. Nobody fell on anybody.' },
  'barnaby-bugg': { draw: drawBeetleMuseum, words: 'The people love the beetles. The beetles love their supper.' },
  'zark-muckerberg': { draw: drawHousesOnStrings, words: 'Every house is connected now. Nobody has left one for days.' },
  'doctor-downside': { draw: drawFloatingHouses, words: 'Three houses are up in the air, and a neighbour, too.' },
};
const ALLIANCE_PICTURES = Object.fromEntries(ALLIANCES.map(({ envoy, title }) => [title, { draw: drawSoupWith(envoy) }]));
const EVENT_PICTURES = { 'glitchy-glenn': { draw: drawHalfLoadedHouse } }; // for what happens only once, see EVENING_EVENTS
const INVENTION_PICTURES = {
  'Coin washer': { draw: drawCoinWasher, words: 'The coins are clean, and there are more of them.' },
  'Tickle engine': { draw: drawTickleEngine, words: 'The whole town laughed. It had no choice.' },
  'Coin eater': { draw: drawCoinEater, words: 'It was hungry again. It only likes gold.' },
  'Toast cannon': { draw: drawToastCannon, words: 'The moon got its toast. It did not say thank you.' },
  'Screaming clock': { draw: drawScreamingClock, words: 'It was three o\u2019clock. Everybody knows it.' },
};

const pictureOfDeal = (id, title) => INVENTION_PICTURES[title] ?? ALLIANCE_PICTURES[title] ?? DEAL_PICTURES[id] ?? EVENT_PICTURES[id];

// { id, look, title }: a canvas, drawn anew every time because the card moves it in anew.
function dealPicture({ id, look, title }) {
  const { draw } = pictureOfDeal(id, title);
  const layer = new PixelLayer(DEAL_PICTURE.width, DEAL_PICTURE.height);
  draw(layer, { look });
  layer.canvas.className = 'deal-picture';
  layer.canvas.style.setProperty('--wide', DEAL_PICTURE.width);
  layer.canvas.setAttribute('aria-hidden', 'true');
  return layer.canvas;
}
