// How the race of Lightning and Thunder went, the two snails of Nanette Slick. Lightning has a golden shell and Thunder a blue one.
// The brushes are in pictures.js, evening-places.js and luck-pictures.js. There are five pictures for each way to choose from;
// RACE_CHOICE says which one the game shows.
const RACE_CHOICE = { good: 1, bad: 1 };
const TRACK_GROUND = ['#4a2f3a', '#6b4543', '#85584b', '#a06e55'];

const raceShells = () => ({ lightning: PALETTE.gold, thunder: PALETTE.blue });

// ---- brushes
// The shell is a spiral: every turn is "turn" squares wide, with a dark line between the turns.
function drawSnailShell(part, x, y, radius, ramp, isFlipped) {
  const turn = Math.max(3, radius / 2.4);
  for (let row = -radius; row <= radius; row += 1) {
    const half = Math.round(Math.sqrt(radius * radius + 1 - row * row));
    for (let column = -half; column <= half; column += 1) {
      const distance = Math.hypot(column, row);
      const angle = Math.atan2(row, column) / (Math.PI * 2);
      const place = (distance + angle * turn + turn * 2) % turn;
      const isLine = place < 1 && distance < radius - 0.5;
      const toLight = Math.hypot(column + radius * 0.45, row + radius * 0.55);
      const isLit = toLight < radius * 0.55;
      const isShaded = toLight > radius * 1.25;
      const tone = isLit ? 4 : isShaded ? 2 : 3;
      part.rect(x + (isFlipped ? -column : column), y + row, 1, 1, ramp[isLine ? 1 : tone]);
    }
  }
}

// A snail that creeps to the right. "x" is the middle of the shell. When it sleeps, its head lies on the ground and its eyes are closed.
function drawSnail(layer, { x, floor, radius, ramp, isFlipped = false, isAsleep = false }) {
  const { brown, skin, white } = PALETTE;
  const footTall = Math.max(2, Math.round(radius / 3));
  const neckWide = Math.max(3, Math.round(radius * 0.55)) + (isAsleep ? 2 : 0);
  const neckLeft = radius - 1;
  const top = isAsleep ? footTall * 2 + 1 : footTall + Math.round(radius * 1.1);
  const stalkTall = Math.max(2, Math.round(radius * 0.4));
  const farStalk = neckLeft + neckWide - 1;
  const stalks = isAsleep ? [] : [farStalk - Math.max(3, Math.round(neckWide * 0.7)), farStalk];
  const putOn = (part) => (left, up, wide, tall, color) => {
    const from = isFlipped ? x - left - wide + 1 : x + left;
    part.rect(from, floor - up, wide, tall, color);
  };
  layer.outlined((part) => {
    const put = putOn(part);
    put(-radius - 4, 1, radius + 4, 1, skin[2]); // the tail
    put(-radius - 1, footTall, radius * 2 + neckWide, footTall, skin[2]);
    put(-radius - 1, footTall, radius * 2 + neckWide, 1, skin[3]);
    put(neckLeft, top - 1, neckWide, top - 1, skin[3]);
    put(neckLeft + 1, top, neckWide - 2, 1, skin[4]);
    put(neckLeft, footTall, neckWide, footTall, skin[2]);
    stalks.forEach((left) => put(left, top + stalkTall, 1, stalkTall + 1, skin[3]));
    drawSnailShell(part, x, floor - footTall - radius + 1, radius, ramp, isFlipped);
  });
  const put = putOn(layer);
  if (isAsleep) put(farStalk - 2, footTall + 2, 2, 1, brown[1]);
  const eyeWide = radius > 8 ? 3 : radius > 6 ? 2 : 1;
  stalks.forEach((left) => {
    const eyeLeft = eyeWide > 2 ? left - 1 : left;
    put(eyeLeft, top + stalkTall + 2, eyeWide, Math.max(2, eyeWide), white[4]);
    if (eyeWide > 1) put(eyeLeft + eyeWide - (eyeWide > 2 ? 2 : 1), top + stalkTall + 1, 1, eyeWide - 1, OUTLINE);
  });
}

// A head of lettuce: dark leaves outside, light ones inside. "bite" is how much of its left side is gone.
function drawLettuce(layer, x, floor, size, bite = 0) {
  const { leaf } = PALETTE;
  const middle = floor - size;
  const isBitten = (column, row) => Math.hypot(column + size * 1.3, row + size * 0.2) < bite;
  layer.outlined((part) => {
    for (let row = -size; row <= size; row += 1) {
      const curl = Math.abs(row) % 4 === 1 ? 1 : 0;
      const half = Math.round(Math.sqrt(size * size + 1 - row * row) * 1.15) + curl;
      for (let column = -half; column <= half; column += 1) {
        if (isBitten(column, row)) continue;
        const isInside = Math.hypot(column, (row + size * 0.25) * 1.2) < size * 0.62;
        const isShaded = row > size * 0.55;
        const tone = isInside ? 4 : isShaded ? 2 : 3;
        part.rect(x + column, middle + row, 1, 1, leaf[tone]);
      }
    }
  });
  const ribs = [[0, -0.6, 0], [-1, -0.2, -0.45], [1, -0.2, 0.45]];
  ribs.forEach(([side, from, to]) => {
    const endX = x + Math.round(to * size) + side;
    layer.line(x, floor - 2, endX, middle + Math.round(from * size), leaf[side === 0 ? 3 : 2]);
  });
}

// Squares of black and white, for flags and for the line at the end.
function drawChecks(layer, x, y, wide, tall, size = 2) {
  const { white } = PALETTE;
  for (let row = 0; row < tall; row += 1) {
    for (let column = 0; column < wide; column += 1) {
      const isDark = (Math.floor(row / size) + Math.floor(column / size)) % 2 === 0;
      layer.dot(x + column, y + row, isDark ? OUTLINE : white[3]);
    }
  }
}

function drawFinishGate(layer, left, wide, top, floor) {
  const { red } = PALETTE;
  layer.outlined((part) => {
    part.rect(left, top, 2, floor - top, red[2]);
    part.rect(left + wide - 2, top, 2, floor - top, red[2]);
    part.rect(left, top, wide, 8, red[2]);
  });
  drawChecks(layer, left + 1, top + 1, wide - 2, 6);
}

function drawTrack(layer, top) {
  const { width, height } = DEAL_PICTURE;
  layer.rect(0, top, width, height - top, TRACK_GROUND[1]);
  layer.rect(0, top, width, 1, TRACK_GROUND[3]);
  for (let i = 0; i < 26; i += 1) {
    const x = Math.floor(noiseAt(i, 21) * width);
    const y = top + 2 + Math.floor(noiseAt(i, 22) * (height - top - 3));
    layer.rect(x, y, 2, 1, TRACK_GROUND[i % 2 ? 0 : 2]);
  }
}

function drawFence(layer, y) {
  const { wood } = PALETTE;
  layer.outlined((part) => {
    for (let x = 3; x < DEAL_PICTURE.width; x += 14) part.rect(x, y, 2, 7, wood[3]);
    part.rect(0, y + 2, DEAL_PICTURE.width, 2, wood[2]);
  });
}

// ---- Lightning wins
// Through the gate, half a neck in front.
function drawRaceFinish(layer, { look }) {
  const { lightning, thunder } = raceShells();
  drawLuckNight(layer);
  drawPictureMoon(layer, 42, 9, 5);
  drawFence(layer, 33);
  drawTrack(layer, 40);
  drawFinishGate(layer, 60, 20, 10, 42);
  drawChecks(layer, 78, 41, 6, 11);
  drawSnail(layer, { x: 38, floor: 44, radius: 6, ramp: thunder });
  drawSnail(layer, { x: 62, floor: 50, radius: 8, ramp: lightning });
  putFigure(layer, look, 14, 45, { isSmiling: true });
}

// Asleep on the highest step.
function drawRacePodium(layer) {
  const { red, blue } = PALETTE;
  const { lightning, thunder } = raceShells();
  drawLuckNight(layer);
  drawLuckFirework(layer, 9, 9, red);
  drawLuckFirework(layer, 87, 10, blue);
  drawLuckStep(layer, { x: 12, top: 37, wide: 24, digit: 2 });
  drawLuckStep(layer, { x: 36, top: 29, wide: 32, digit: 1 });
  drawSnail(layer, { x: 22, floor: 37, radius: 6, ramp: thunder });
  drawSnail(layer, { x: 50, floor: 29, radius: 9, ramp: lightning, isAsleep: true });
  drawLuckCup(layer, 80, 47);
}

// At home, on the best cushion of the house.
function drawRaceCushion(layer) {
  const { purple, gold, blue } = PALETTE;
  const { lightning } = raceShells();
  drawEveningRoom(layer);
  layer.outlined((part) => part.rect(66, 8, 18, 18, blue[1]));
  drawPictureMoon(layer, 76, 15, 4);
  layer.rect(74, 8, 1, 18, OUTLINE);
  layer.outlined((part) => {
    part.rect(12, 42, 62, 6, purple[3]);
    part.rect(15, 40, 56, 3, purple[4]);
    part.rect(14, 47, 58, 2, purple[2]);
    [[9, 42], [74, 42]].forEach(([x, y]) => part.rect(x, y, 3, 4, gold[3]));
  });
  drawSnail(layer, { x: 40, floor: 41, radius: 13, ramp: lightning, isAsleep: true });
  drawLuckCup(layer, 86, 48);
}

// The town pulls him home on a cart, because he cannot creep any more.
function drawRaceParade(layer) {
  const { wood } = PALETTE;
  const { lightning } = raceShells();
  const [first, second] = TOWNSPEOPLE;
  drawLuckNight(layer);
  drawPictureMoon(layer, 84, 8, 5);
  putFigure(layer, second, 13, 47, { isSmiling: true });
  putFigure(layer, first, 82, 47, { isSmiling: true });
  layer.outlined((part) => {
    part.rect(66, 36, 13, 2, wood[4]); // the pole
    part.rect(22, 34, 46, 7, wood[3]);
    part.rect(22, 34, 46, 1, wood[4]);
    part.rect(22, 38, 46, 1, wood[1]);
  });
  [32, 58].forEach((x) => {
    layer.outlined((part) => fillDisc(part, x, 43, 5, wood[2]));
    fillDisc(layer, x, 43, 3, wood[4]);
    layer.rect(x - 3, 43, 7, 1, wood[2]);
    layer.rect(x, 40, 1, 7, wood[2]);
  });
  drawSnail(layer, { x: 42, floor: 33, radius: 9, ramp: lightning, isAsleep: true });
}

// Tired on top of all that gold.
function drawRaceGold(layer, { look }) {
  const { lightning } = raceShells();
  drawLuckNight(layer);
  drawPictureMoon(layer, 84, 9, 5);
  drawGlow(layer, 60, 36, 24);
  drawLuckHeap(layer, 60, 49, [8, 12, 16, 19, 21, 23, 24, 25]);
  drawSnail(layer, { x: 58, floor: 33, radius: 8, ramp: lightning, isAsleep: true });
  putFigure(layer, look, 18, 48, { isSmiling: true });
}

// ---- Lightning stops for a salad
// In somebody's garden, while Thunder goes on behind the fence.
function drawRaceGarden(layer) {
  const { dirt } = PALETTE;
  const { lightning, thunder } = raceShells();
  drawLuckNight(layer);
  drawPictureMoon(layer, 14, 9, 5);
  drawFinishGate(layer, 72, 18, 12, 36);
  drawSnail(layer, { x: 58, floor: 36, radius: 5, ramp: thunder });
  layer.rect(0, 36, DEAL_PICTURE.width, 16, dirt[1]);
  layer.rect(0, 36, DEAL_PICTURE.width, 1, dirt[3]);
  [40, 45].forEach((y) => layer.rect(0, y, DEAL_PICTURE.width, 1, dirt[0]));
  drawSnail(layer, { x: 24, floor: 49, radius: 9, ramp: lightning });
  drawLettuce(layer, 47, 49, 6, 5);
  drawLettuce(layer, 66, 49, 6);
  drawLettuce(layer, 85, 49, 6);
}

// Right in the bowl, and the table is laid.
function drawRaceBowl(layer) {
  const { wood, white, leaf, red } = PALETTE;
  const { lightning } = raceShells();
  drawEveningRoom(layer);
  layer.rect(0, 38, DEAL_PICTURE.width, 14, white[2]);
  layer.rect(0, 38, DEAL_PICTURE.width, 1, white[4]);
  for (let x = 4; x < DEAL_PICTURE.width; x += 12) layer.rect(x, 39, 5, 13, red[2]);
  drawSnail(layer, { x: 44, floor: 30, radius: 10, ramp: lightning });
  layer.outlined((part) => {
    for (let i = 0; i < 9; i += 1) fillDisc(part, 24 + i * 6, 28 + (i % 2), 3, leaf[i % 3 === 0 ? 4 : 3]);
  });
  layer.outlined((part) => {
    [29, 28, 27, 25, 23, 20, 16].forEach((half, row) => {
      part.rect(48 - half, 30 + row * 2, half * 2, 2, wood[3]);
      part.rect(48 + Math.round(half * 0.5), 30 + row * 2, Math.round(half * 0.5), 2, wood[2]);
    });
    part.rect(19, 30, 58, 1, wood[4]);
  });
}

// The one leaf that was better than winning.
function drawRaceLeaf(layer) {
  const { leaf } = PALETTE;
  const { lightning } = raceShells();
  drawLuckNight(layer);
  drawTrack(layer, 42);
  drawSnail(layer, { x: 32, floor: 49, radius: 16, ramp: lightning });
  layer.outlined((part) => {
    fillCorners(part, [[54, 34], [66, 25], [84, 22], [92, 28], [86, 40], [70, 46], [58, 44]], leaf[3]);
  });
  layer.line(56, 39, 88, 28, leaf[4]);
}

// The whole way from above: one shining trail goes to the line, the other one to the garden.
function drawRaceTrails(layer) {
  const { grass, white, dirt, wood } = PALETTE;
  const { lightning, thunder } = raceShells();
  const { width, height } = DEAL_PICTURE;
  layer.rect(0, 0, width, height, grass[1]);
  for (let i = 0; i < 30; i += 1) layer.rect(Math.floor(noiseAt(i, 31) * width), Math.floor(noiseAt(i, 32) * height), 2, 1, grass[0]);
  layer.rect(0, 5, width, 19, TRACK_GROUND[0]);
  layer.rect(0, 6, width, 17, TRACK_GROUND[2]);
  drawChecks(layer, 70, 6, 6, 17);
  layer.outlined((part) => part.rect(38, 32, 55, 17, dirt[1]));
  [36, 41, 46].forEach((y) => layer.rect(39, y, 53, 1, dirt[0]));
  layer.rect(38, 31, 55, 1, wood[3]);
  const thundersTrail = [[0, 19], [73, 19]];
  const lightningsTrail = [[0, 11], [16, 11], [23, 14], [27, 20], [28, 30], [30, 40], [34, 45], [44, 46]];
  [thundersTrail, lightningsTrail].forEach((trail) => trail.slice(1).forEach(([toX, toY], i) => {
    const [fromX, fromY] = trail[i];
    layer.line(fromX, fromY, toX, toY, white[2]);
    layer.line(fromX, fromY + 1, toX, toY + 1, white[1]);
  }));
  drawSnail(layer, { x: 83, floor: 20, radius: 5, ramp: thunder });
  drawSnail(layer, { x: 49, floor: 47, radius: 5, ramp: lightning });
  drawLettuce(layer, 65, 47, 4, 3.6);
  drawLettuce(layer, 76, 47, 4);
  drawLettuce(layer, 87, 47, 4);
}

// The seller has found him between the vegetables.
function drawRaceStall(layer) {
  const { wood, red, white } = PALETTE;
  const { lightning } = raceShells();
  const [seller] = TOWNSPEOPLE;
  drawLuckNight(layer);
  layer.outlined((part) => [14, 80].forEach((x) => part.rect(x, 8, 2, 40, wood[2])));
  putFigure(layer, seller, 26, 46);
  layer.outlined((part) => {
    for (let i = 0; i < 9; i += 1) part.rect(12 + i * 8, 5, 8, 9, i % 2 ? white[3] : red[2]);
  });
  layer.outlined((part) => {
    part.rect(12, 38, 72, 11, wood[3]);
    part.rect(12, 38, 72, 1, wood[4]);
    part.rect(12, 43, 72, 1, wood[1]);
  });
  drawSnail(layer, { x: 46, floor: 37, radius: 7, ramp: lightning });
  drawLettuce(layer, 73, 37, 5);
  drawLettuce(layer, 61, 37, 5, 4.4);
}

const RACE_PICTURES = {
  good: { 1: drawRaceFinish, 2: drawRacePodium, 3: drawRaceCushion, 4: drawRaceParade, 5: drawRaceGold },
  bad: { 1: drawRaceGarden, 2: drawRaceBowl, 3: drawRaceLeaf, 4: drawRaceTrails, 5: drawRaceStall },
};

const racePictures = () => ({ good: RACE_PICTURES.good[RACE_CHOICE.good], bad: RACE_PICTURES.bad[RACE_CHOICE.bad] });
